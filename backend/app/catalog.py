import json
from pathlib import Path

from .models import Achievement, Lesson, Mission, Module, Question

CATALOG = json.loads(Path(__file__).with_name("content.json").read_text(encoding="utf-8"))
GAMES = {game["id"]: game for game in json.loads(Path(__file__).with_name("games.json").read_text(encoding="utf-8"))}
MODULES = {module["id"]: module for module in CATALOG["modules"]}
MISSIONS = {mission["id"]: mission for mission in CATALOG["missions"]}
ACTIVITIES = {**MISSIONS, **GAMES}
ACHIEVEMENTS = CATALOG["achievements"]
QUIZ_XP = 60


def public_item(item):
    public = {key: value for key, value in item.items()
              if key not in {"correct", "explanation", "rationales", "example"}}
    if item.get("mode") == "build":
        rules = item["rules"]
        public["rules"] = {key: value for key, value in rules.items() if key != "forbid_ids"}
        public["rules"]["avoid_predictable"] = bool(rules.get("forbid_ids"))
    return public


PUBLIC_CATALOG = {
    "modules": [
        {**module, "questions": [public_item(question) for question in module["questions"]]}
        for module in MODULES.values()
    ],
    "missions": [public_item(mission) for mission in MISSIONS.values()],
    "games": [public_item(game) for game in GAMES.values()],
    "achievements": ACHIEVEMENTS,
}


def seed(db):
    for module in MODULES.values():
        module_id = module["id"]
        db.merge(Module(id=module_id, data={
            key: value for key, value in module.items() if key not in {"lesson", "questions"}
        }))
        db.flush()
        db.merge(Lesson(id=module_id, module_id=module_id, data={"sections": module["lesson"]}))
        for question in module["questions"]:
            db.merge(Question(id=question["id"], module_id=module_id, data=question))
    for mission in ACTIVITIES.values():
        db.merge(Mission(id=mission["id"], module_id=mission["module"], data=mission))
    for achievement in ACHIEVEMENTS:
        db.merge(Achievement(id=achievement["id"], data=achievement))
    db.commit()
