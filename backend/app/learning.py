from datetime import datetime, timezone
from typing import Annotated
from uuid import UUID

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import select, update

from .catalog import ACHIEVEMENTS, ACTIVITIES, MISSIONS, MODULES, QUIZ_XP
from .models import Attempt, User, UserAchievement, UserProgress

Identifier = Annotated[str, StringConstraints(pattern=r"^[a-z0-9-]{1,48}$")]


class Submission(BaseModel):
    model_config = ConfigDict(extra="forbid")

    request_id: UUID
    item_id: Identifier
    answers: dict[Identifier, Annotated[list[Identifier], Field(max_length=8)]] = Field(max_length=20)


def grade(submission):
    item_id = submission.item_id
    activity = ACTIVITIES.get(item_id)
    module_id = activity["module"] if activity else item_id.removeprefix("quiz-")
    if not activity and (not item_id.startswith("quiz-") or module_id not in MODULES):
        raise HTTPException(404, "Задание не найдено.")
    questions = [activity] if activity else MODULES[module_id]["questions"]
    if set(submission.answers) != {question["id"] for question in questions}:
        raise HTTPException(422, "Ответьте на все вопросы.")

    feedback = []
    for question in questions:
        selected = submission.answers[question["id"]]
        allowed = {option["id"] for option in question["options"]}
        kind = question["kind"]
        expected_count = len(allowed) if kind == "ordered" else 1
        if (len(selected) != len(set(selected)) or not allowed.issuperset(selected)
                or kind != "multiple" and len(selected) != expected_count):
            raise HTTPException(422, "Проверьте выбранные варианты.")
        solution = question["correct"]
        correct = selected == solution if kind == "ordered" else set(selected) == set(solution)
        feedback.append({
            "id": question["id"], "correct": correct,
            "selected": selected, "solution": question["correct"], "explanation": question["explanation"],
        })
        if "rationales" in question:
            feedback[-1]["rationales"] = question["rationales"]
    score = sum(answer["correct"] for answer in feedback)
    return {
        "item_id": item_id, "module": module_id,
        "title": activity["title"] if activity else f'Тест · {MODULES[module_id]["title"]}',
        "score": score, "total": len(feedback),
        "passed": score * 5 >= len(feedback) * 4,
        "possible_xp": activity["xp"] if activity else QUIZ_XP,
        "feedback": feedback, "xp_awarded": 0,
    }


def achievement_ids(completed):
    metrics = dict.fromkeys([*MODULES, "wins", "spot", "quizzes", "games"], 0)
    for item_id in completed:
        metrics["wins"] += 1
        if item_id.startswith("quiz-"):
            metrics["quizzes"] += 1
            metrics[item_id.removeprefix("quiz-")] += 1
        elif activity := ACTIVITIES.get(item_id):
            metrics[activity["module"]] += 1
            metrics["spot"] += activity.get("mechanic") == "spot"
            metrics["games"] += item_id.startswith("game-")
    return [achievement["id"] for achievement in ACHIEVEMENTS
            if metrics[achievement["metric"]] >= achievement["threshold"]]


def record(db, user, submission):
    result = grade(submission)
    # A portable write lock serializes rewards for a user across simultaneous requests.
    xp = db.execute(update(User).where(User.id == user.id).values(xp=User.xp)
                    .returning(User.xp), execution_options={"synchronize_session": False}).scalar_one()
    request_id = str(submission.request_id)
    existing = db.scalar(select(Attempt).where(Attempt.user_id == user.id, Attempt.request_id == request_id))
    if existing:
        if existing.item_id != submission.item_id or any(
            answer["selected"] != submission.answers[answer["id"]] for answer in existing.result["feedback"]
        ):
            raise HTTPException(409, "Идентификатор попытки уже использован.")
        return {"result": existing.result, "created": existing.created}
    item_id = submission.item_id
    if item_id in MISSIONS and MISSIONS[item_id]["unlock"] > xp:
        raise HTTPException(403, "Сначала наберите нужное количество XP.")
    if result["passed"] and not db.get(UserProgress, (user.id, item_id)):
        db.add(UserProgress(user_id=user.id, item_id=item_id))
        result["xp_awarded"] = result["possible_xp"]
        user.xp = xp + result["xp_awarded"]
        completed = db.scalars(select(UserProgress.item_id).where(UserProgress.user_id == user.id)).all()
        for achievement_id in achievement_ids(completed):
            if not db.get(UserAchievement, (user.id, achievement_id)):
                db.add(UserAchievement(user_id=user.id, achievement_id=achievement_id))
    created = datetime.now(timezone.utc).isoformat()
    db.add(Attempt(user_id=user.id, request_id=request_id, item_id=item_id, result=result, created=created))
    db.commit()
    return {"result": result, "created": created}


def progress(db, user):
    completed = db.scalars(select(UserProgress.item_id).where(UserProgress.user_id == user.id)).all()
    achievements = db.scalars(select(UserAchievement.achievement_id)
                              .where(UserAchievement.user_id == user.id)).all()
    attempts = db.scalars(select(Attempt).where(Attempt.user_id == user.id)
                          .order_by(Attempt.id.desc())).yield_per(100)
    best = {}
    history = []
    correct = total = 0
    for attempt in attempts:
        result = attempt.result
        correct += result["score"]
        total += result["total"]
        best[attempt.item_id] = max(best.get(attempt.item_id, 0), result["score"] / result["total"])
        if len(history) < 30:
            history.append({"result": result, "created": attempt.created})
    return {"xp": user.xp, "completed": completed, "achievements": achievements,
            "history": history, "best": best, "correct": correct, "total": total}
