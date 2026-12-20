from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import rate_limit
from app.catalog import CATALOG, GAMES
from app.main import app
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
    for _ in range(10):
        assert client.post("/api/auth/login", json={
            "email": CREDENTIALS["email"], "password": "wrong"
        }).status_code == 401
    assert client.post("/api/auth/login", json={
        "email": CREDENTIALS["email"], "password": "wrong"
    }).status_code == 429


def test_account_rate_limit(client):
    original = rate_limit.LIMITS["ip"]
    rate_limit.LIMITS["ip"] = 1000
    try:
        for _ in range(10):
            assert client.post("/api/auth/login", json={
                "email": "victim@example.org", "password": "wrong"
            }).status_code == 401
        assert client.post("/api/auth/login", json={
            "email": "victim@example.org", "password": "wrong"
        }).status_code == 429
    finally:
        rate_limit.LIMITS["ip"] = original


def test_common_password_rejected(client):
    weak = client.post("/api/auth/register", json={
        "email": "student@example.org", "password": "qwerty12345678", "name": "Ученик"})
    assert weak.status_code == 422
    assert "qwerty12345678" not in weak.text


def test_password_and_email_change(client, database):
    register(client)
    with TestClient(app, headers={"Origin": "http://localhost:5173", "X-CSRF-Token": "cyberlab"}) as other:
        assert other.post("/api/auth/register", json={
            "email": "second@example.org", "password": "another fixture password", "name": "Второй"}).status_code == 201
    assert client.patch("/api/me/password", json={
        "current_password": "wrong", "new_password": "correct horse battery"}).status_code == 403
    assert client.patch("/api/me/password", json={
        "current_password": "test fixture password", "new_password": "password1234567"}).status_code == 422
    assert client.patch("/api/me/password", json={
        "current_password": "test fixture password", "new_password": "correct horse battery"}).status_code == 200
    login = {key: CREDENTIALS[key] for key in ["email", "password"]}
    assert client.post("/api/auth/login", json=login).status_code == 401
    assert client.post("/api/auth/login", json={
        **login, "password": "correct horse battery"}).status_code == 200
    assert client.patch("/api/me/email", json={
        "email": "second@example.org", "current_password": "correct horse battery"}).status_code == 409
    assert client.patch("/api/me/email", json={
        "email": "fresh@example.org", "current_password": "wrong"}).status_code == 403
    assert client.patch("/api/me/email", json={
        "email": "Fresh@Example.ORG", "current_password": "correct horse battery"}).json()["email"] == "fresh@example.org"
    assert client.post("/api/auth/login", json={
        "email": "fresh@example.org", "password": "correct horse battery"}).status_code == 200
    with Session(database) as db:
        assert db.scalar(select(User).where(User.email == "fresh@example.org")) is not None


def test_session_listing_and_revocation(client, database):
    register(client)
    current_token = client.cookies.get("cyberlab_session")
    sessions = client.get("/api/me/sessions").json()
    assert len(sessions) == 1 and sessions[0]["current"]
    assert sessions[0]["created"] > 0
    # A second login rotates sessions instead of stacking them.
    assert client.post("/api/auth/login", json={
        "email": CREDENTIALS["email"], "password": "test fixture password"}).status_code == 200
    assert len(client.get("/api/me/sessions").json()) == 1
    # Revoke the current session: the old cookie stops working.
    target = client.get("/api/me/sessions").json()[0]["id"]
    assert client.delete(f"/api/me/sessions/{target}").status_code == 204
    assert client.get("/api/me", headers={"Cookie": f"cyberlab_session={current_token}"}).status_code == 401
    assert client.get("/api/me/sessions").status_code == 401
    assert client.post("/api/auth/login", json={
        "email": CREDENTIALS["email"], "password": "test fixture password"}).status_code == 200
    stranger = client.post("/api/auth/demo").json()
    assert client.delete(f"/api/me/sessions/{stranger['id']}").status_code == 404



def test_password_change_keeps_progress_and_revokes_other_sessions(client):
    register(client)
    assert mission_attempt(client, "mail-inbox", ["2"]).json()["result"]["xp_awarded"] == 25
    progress_before = client.get("/api/progress").json()
    assert client.patch("/api/me/password", json={
        "current_password": "test fixture password", "new_password": "correct horse battery"}).status_code == 200
    assert client.get("/api/progress").json() == progress_before
    assert client.post("/api/auth/login", json={
        "email": CREDENTIALS["email"], "password": "correct horse battery"}).status_code == 200
    assert client.get("/api/progress").json() == progress_before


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
    register(client)
    public_catalog = client.get("/api/catalog").json()
    assert len(public_catalog["modules"]) == 4
    assert len(public_catalog["missions"]) == 12
    assert len({mission["mechanic"] for mission in public_catalog["missions"]}) == 5
    assert sum(len(module["questions"]) for module in public_catalog["modules"]) == 20
    assert all("correct" not in mission for mission in public_catalog["missions"])
    for module in CATALOG["modules"]:
        assert all("correct" not in question for public in public_catalog["modules"] for question in public["questions"])
        quiz_id = f'quiz-{module["id"]}'
        quiz_answers = {question["id"]: question["correct"] for question in module["questions"]}
        # The module test stays locked until every mini-game of its lesson is completed.
        assert client.post("/api/attempts", json=submission(quiz_id, quiz_answers)).status_code == 403
        for game_id in [item for item, game in GAMES.items() if game["module"] == module["id"]]:
            game = GAMES[game_id]
            answers = {game_id: game["example"]} if game["mode"] == "build" else {game_id: game["correct"]}
            response = client.post("/api/attempts", json=submission(game_id, answers))
            assert response.json()["result"]["passed"], game_id
        response = client.post("/api/attempts", json=submission(quiz_id, quiz_answers))
        assert response.json()["result"]["score"] == 5
    for mission in CATALOG["missions"]:
        response = client.post("/api/attempts", json=submission(mission["id"], {mission["id"]: mission["correct"]}))
        assert response.json()["result"]["passed"], mission["id"]
    assert client.get("/api/progress").status_code == 200
    bad = client.post("/api/attempts", json=submission("privacy-call", {"privacy-call": ["1", "1"]}))
    assert bad.status_code == 422


def test_lesson_achievements_and_quiz_gate(client):
    register(client)
    games = [game_id for game_id, game in GAMES.items() if game["module"] == "devices"]
    module = next(item for item in CATALOG["modules"] if item["id"] == "devices")
    answers = {question["id"]: question["correct"] for question in module["questions"]}
    assert client.post("/api/attempts", json=submission("quiz-devices", answers)).status_code == 403
    for game_id in games[:-1]:
        mission_attempt(client, game_id, GAMES[game_id]["correct"])
    assert client.post("/api/attempts", json=submission("quiz-devices", answers)).status_code == 403
    mission_attempt(client, games[-1], GAMES[games[-1]]["correct"])
    result = client.post("/api/attempts", json=submission("quiz-devices", answers)).json()["result"]
    assert result["passed"] and result["xp_awarded"] == 60
    achievements = client.get("/api/progress").json()["achievements"]
    assert "lesson-devices" in achievements and len(achievements) >= 2


def test_quiz_threshold_and_per_answer_feedback(client):
    register(client)
    module = CATALOG["modules"][0]
    questions = module["questions"]
    for game_id, game in GAMES.items():
        if game["module"] != module["id"]:
            continue
        answers = {game_id: game["example"]} if game["mode"] == "build" else {game_id: game["correct"]}
        assert client.post("/api/attempts", json=submission(game_id, answers)).json()["result"]["passed"]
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

    register(client)
    public = client.get("/api/catalog").json()
    assert len(public["games"]) == 41
    assert {game["mode"] for game in public["games"]} == {
        "scan", "route", "choice", "sort", "build",
        "friend-catch", "profile-builder", "banner-defense", "privacy-reveal", "network-map"}
    per_module = {}
    for game in public["games"]:
        per_module[game["module"]] = per_module.get(game["module"], 0) + 1
    assert per_module == {"accounts": 9, "phishing": 10, "privacy": 11, "devices": 11}
    for game in public["games"]:
        assert "correct" not in game and "explanation" not in game and "example" not in game
        assert "rationales" not in game
        if game["mode"] == "build":
            assert "forbid_ids" not in game["rules"]
            assert game["rules"]["avoid_predictable"]
        item_id = game["id"]
        source = GAMES[item_id]
        answers = {item_id: source["example"]} if source["mode"] == "build" else {item_id: source["correct"]}
        response = client.post("/api/attempts", json=submission(item_id, answers))
        assert response.json()["result"]["passed"], game["title"]


def test_visual_games_hide_answers_and_explain_choices(client):
    register(client)
    public = {game["id"]: game for game in client.get("/api/catalog").json()["games"]}
    for mode in ["friend-catch", "profile-builder", "banner-defense", "privacy-reveal", "network-map"]:
        game = public[f"game-{mode}"]
        assert "correct" not in game and "rationales" not in game
        if mode == "network-map":
            assert "nodes" in game and len(game["nodes"]) == 6
    # A wrong pick on the network map fails the game but explains each connection.
    game = GAMES["game-network-map"]
    wrong = client.post("/api/attempts", json=submission("game-network-map", {"game-network-map": ["1", "2", "3", "5"]}))
    result = wrong.json()["result"]
    assert not result["passed"]
    rationale = result["feedback"][0]["rationales"]["3"]
    assert "знакомую сеть" in rationale
    good = client.post("/api/attempts", json=submission("game-network-map", {"game-network-map": game["correct"]}))
    assert good.json()["result"]["passed"] and good.json()["result"]["xp_awarded"] == game["xp"]


def test_password_builder_rejects_traps_and_scores_rules(client):
    register(client)
    game = GAMES["game-build-mail-password"]
    trap = client.post("/api/attempts", json=submission(game["id"], {"game-build-mail-password": ["5", "6"]}))
    result = trap.json()["result"]
    assert not result["passed"]
    assert any(not item["correct"] and item["id"] == "forbid_ids" for item in result["feedback"])
    all_parts = {game["id"]: [option["id"] for option in game["options"]]}
    full = client.post("/api/attempts", json=submission(game["id"], all_parts))
    assert full.status_code == 200 and not full.json()["result"]["passed"]

    body = submission(game["id"], {game["id"]: game["example"]})
    good = client.post("/api/attempts", json=body)
    assert good.json()["result"]["passed"]
    assert good.json()["result"]["xp_awarded"] == game["xp"]
    assert "assembled" not in good.json()["result"]
    assert client.post("/api/attempts", json=body).json() == good.json()
    changed = {**body, "answers": {game["id"]: list(reversed(game["example"]))}}
    assert client.post("/api/attempts", json=changed).status_code == 409
    missing = client.post("/api/attempts", json=submission(game["id"], {}))
    assert missing.status_code == 422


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
