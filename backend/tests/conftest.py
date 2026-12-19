import os
from collections import defaultdict, deque

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session

os.environ["PRODUCTION"] = "false"
os.environ["SECURE_COOKIES"] = "false"
os.environ["PUBLIC_ORIGIN"] = "http://localhost:5173"
os.environ["DEMO_ENABLED"] = "true"

from app.auth import rate_limit  # noqa: E402
from app.catalog import seed  # noqa: E402
from app.db import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture
def database(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'test.sqlite3'}")

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    with Session(engine) as db:
        seed(db)
    yield engine
    engine.dispose()


@pytest.fixture
def client(database):
    def session():
        with Session(database) as db:
            yield db

    app.dependency_overrides[get_db] = session
    rate_limit.by_ip = defaultdict(deque)
    rate_limit.global_events.clear()
    with TestClient(app, headers={"Origin": "http://localhost:5173", "X-CSRF-Token": "cyberlab"}) as client:
        yield client
    app.dependency_overrides.clear()
