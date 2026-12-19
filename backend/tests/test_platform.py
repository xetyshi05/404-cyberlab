from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.catalog import CATALOG
from app.models import User

CREDENTIALS = {"email": "student@example.org", "password": "test fixture password", "name": "Ученик"}


def register(client):
    response = client.post("/api/auth/register", json=CREDENTIALS)
    assert response.status_code == 201
    return response


def submission(item, answers, identifier=None):
    return {"request_id": identifier or str(uuid4()), "item_id": item, "answers": answers}


def mission_attempt(client, item, answer):
    return client.post("/api/attempts", json=submission(item, {item: answer}))


def test_sessions_and_profile(client, database):
    assert client.get("/api/me").status_code == 401
    assert client.get("/api/progress").status_code == 401
    assert mission_attempt(client, "mail-inbox", ["2"]).status_code == 401
    registration = register(client)
    cookie = registration.headers["Set-Cookie"]
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie and "Path=/api" in cookie
    assert "password" not in registration.json()
    with Session(database) as db:
        assert db.scalar(select(User)).password_hash.startswith("$argon2id$")
    assert client.post("/api/auth/register", json=CREDENTIALS).status_code == 409
    assert client.patch("/api/me", json={"name": "Новое имя", "xp": 999}).status_code == 422
    assert client.patch("/api/me", json={"name": "Новое имя"}).json()["name"] == "Новое имя"
    token = client.cookies.get("cyberlab_session")
    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/me", headers={"Cookie": f"cyberlab_session={token}"}).status_code == 401
    login = {key: CREDENTIALS[key] for key in ["email", "password"]}
    assert client.post("/api/auth/login", json={**login, "password": "wrong"}).status_code == 401
    response = client.post("/api/auth/login", json=login)
    assert response.json()["name"] == "Новое имя"
    assert client.get("/api/me").json()["email"] == CREDENTIALS["email"]


def test_csrf_cors_and_validation(client):
    assert client.post("/api/auth/register", json=CREDENTIALS, headers={"Origin": "https://other.invalid"}).status_code == 403
    assert client.post("/api/auth/register", json=CREDENTIALS, headers={"X-CSRF-Token": ""}).status_code == 403
    response = client.options("/api/auth/register", headers={
        "Origin": "https://other.invalid", "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "X-CSRF-Token",
    })
    assert response.status_code == 400
    assert "Access-Control-Allow-Origin" not in response.headers
    invalid = client.post("/api/auth/register", json={**CREDENTIALS, "password": "marker"})
    assert invalid.status_code == 422
    assert "marker" not in invalid.text


def test_auth_rate_limit(client):
    for _ in range(8):
        assert client.post("/api/auth/login", json={
            "email": CREDENTIALS["email"], "password": "wrong"
        }).status_code == 401
    assert client.post("/api/auth/demo").status_code == 429


def test_xp_unlock_idempotence_persistence_and_isolation(client):
    register(client)
    assert mission_attempt(client, "mail-order", ["4"]).status_code == 403
    body = submission("mail-inbox", {"mail-inbox": ["2"]})
    first = client.post("/api/attempts", json=body)
    assert first.json()["result"]["xp_awarded"] == 25
    assert client.post("/api/attempts", json=body).json() == first.json()
    assert client.post("/api/attempts", json={**body, "answers": {"mail-inbox": ["1"]}}).status_code == 409
    assert mission_attempt(client, "mail-inbox", ["2"]).json()["result"]["xp_awarded"] == 0
    assert mission_attempt(client, "mail-library", ["2"]).json()["result"]["passed"] is False
    assert mission_attempt(client, "mail-library", ["5"]).json()["result"]["xp_awarded"] == 25
    assert mission_attempt(client, "mail-order", ["4"]).json()["result"]["xp_awarded"] == 35
    progress = client.get("/api/progress").json()
    assert progress["xp"] == 85 and len(progress["history"]) == 5
    assert set(progress["achievements"]) == {"first", "anti"}
    assert client.post("/api/auth/logout").status_code == 204
    assert client.post("/api/auth/demo").json()["demo"]
    assert client.get("/api/progress").json()["xp"] == 0
    login = {key: CREDENTIALS[key] for key in ["email", "password"]}
    assert client.post("/api/auth/login", json=login).status_code == 200
    assert client.get("/api/progress").json() == progress


def test_concurrent_attempts_reward_once(client):
    register(client)

    def send(_):
        return mission_attempt(client, "mail-inbox", ["2"]).json()["result"]["xp_awarded"]

    with ThreadPoolExecutor(max_workers=2) as workers:
        assert sorted(workers.map(send, range(2))) == [0, 25]
    assert client.get("/api/progress").json()["xp"] == 25


def test_grading_for_all_content(client):
    public_catalog = client.get("/api/catalog").json()
    assert len(public_catalog["modules"]) == 4
    assert len(public_catalog["missions"]) == 12
    assert len({mission["mechanic"] for mission in public_catalog["missions"]}) == 5
    assert sum(len(module["questions"]) for module in public_catalog["modules"]) == 20
    assert all("correct" not in mission for mission in public_catalog["missions"])
    for mission in CATALOG["missions"]:
        response = client.post("/api/guest/grade", json=submission(mission["id"], {mission["id"]: mission["correct"]}))
        assert response.json()["passed"]
        assert response.json()["xp_awarded"] == 0
    for module in CATALOG["modules"]:
        assert all("correct" not in question for public in public_catalog["modules"] for question in public["questions"])
        answers = {question["id"]: question["correct"] for question in module["questions"]}
        response = client.post("/api/guest/grade", json=submission(f'quiz-{module["id"]}', answers))
        assert response.json()["score"] == 5
    assert client.get("/api/progress").status_code == 401
    bad = client.post("/api/guest/grade", json=submission("privacy-call", {"privacy-call": ["1", "1"]}))
    assert bad.status_code == 422


def test_quiz_threshold_and_per_answer_feedback(client):
    register(client)
    module = CATALOG["modules"][0]
    questions = module["questions"]
    answers = {question["id"]: question["correct"] for question in questions}
    answers[questions[0]["id"]] = ["3"]
    body = submission("quiz-accounts", answers)
    result = client.post("/api/attempts", json=body).json()["result"]
    assert result["score"] == 4 and result["total"] == 5 and result["xp_awarded"] == 60
    assert result["feedback"][0]["solution"] == ["1"]
    assert result["feedback"][0]["explanation"]
    answers[questions[1]["id"]] = ["1"]
    result = client.post("/api/attempts", json=submission("quiz-accounts", answers)).json()["result"]
    assert result["score"] == 3 and not result["passed"] and result["xp_awarded"] == 0


def test_mini_games_cover_every_lesson_and_hide_solutions(client):
    from app.catalog import GAMES

    public = client.get("/api/catalog").json()
    assert len(public["games"]) == 24
    assert {game["mode"] for game in public["games"]} == {"scan", "route", "choice"}
    for module in public["modules"]:
        for section in range(len(module["lesson"])):
            assert sum(game["module"] == module["id"] and game["section"] == section
                       for game in public["games"]) == 2
    for game in public["games"]:
        assert "correct" not in game and "explanation" not in game
        item_id = game["id"]
        response = client.post("/api/guest/grade",
                               json=submission(item_id, {item_id: GAMES[item_id]["correct"]}))
        assert response.json()["passed"], game["title"]


def test_ordered_game_grading_and_single_reward(client):
    register(client)
    item_id = "game-manager-route"
    assert mission_attempt(client, item_id, ["3", "2"]).status_code == 422
    wrong = mission_attempt(client, item_id, ["1", "2", "3"]).json()["result"]
    assert not wrong["passed"]
    assert wrong["feedback"][0]["solution"] == ["3", "2", "1"]
    right = mission_attempt(client, item_id, ["3", "2", "1"]).json()["result"]
    assert right["passed"] and right["xp_awarded"] == 10
    assert mission_attempt(client, item_id, ["3", "2", "1"]).json()["result"]["xp_awarded"] == 0
    progress = client.get("/api/progress").json()
    assert item_id in progress["completed"] and progress["xp"] == 10
