import time
from collections import defaultdict, deque
from threading import BoundedSemaphore, Lock
from typing import Annotated
from uuid import uuid4

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints
from sqlalchemy import delete

from .config import settings
from .models import LoginSession

COOKIE = "cyberlab_session"
SESSION_SECONDS = 12 * 60 * 60
hasher = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)
DUMMY_HASH = hasher.hash(str(uuid4()))
hash_slots = BoundedSemaphore(4)


def hash_password(password):
    with hash_slots:
        return hasher.hash(password)


class Login(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class ProfileInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=64)]


class Registration(Login, ProfileInput):
    password: Annotated[str, StringConstraints(min_length=12, max_length=128)]


class AuthLimiter:
    def __init__(self):
        self.by_ip = defaultdict(deque)
        self.global_events = deque()
        self.lock = Lock()

    def check(self, client_ip):
        now = time.monotonic()
        cutoff = now - 60
        with self.lock:
            while self.global_events and self.global_events[0] <= cutoff:
                self.global_events.popleft()
            if len(self.global_events) >= 60:
                raise HTTPException(429, "Слишком много попыток. Повторите через минуту.")
            for address in list(self.by_ip):
                events = self.by_ip[address]
                while events and events[0] <= cutoff:
                    events.popleft()
                if not events:
                    del self.by_ip[address]
            events = self.by_ip[client_ip]
            if len(events) >= 8:
                raise HTTPException(429, "Слишком много попыток. Повторите через минуту.")
            events.append(now)
            self.global_events.append(now)


rate_limit = AuthLimiter()


def check_rate(request: Request):
    rate_limit.check(request.client.host if request.client else "unknown")


def verify_password(user, password):
    encoded = user.password_hash if user and user.password_hash else DUMMY_HASH
    try:
        with hash_slots:
            valid = hasher.verify(encoded, password)
    except VerificationError:
        return False
    return bool(valid and user and user.password_hash)


def session_for(db, request):
    token = request.cookies.get(COOKIE, "")
    if not token:
        return None
    try:
        payload = jwt.decode(token, request.app.state.jwt_secret, algorithms=["HS256"],
                             issuer="404-cyberlab", audience="404-web",
                             options={"require": ["sub", "exp", "iat", "jti"]})
    except jwt.InvalidTokenError:
        return None
    session = db.get(LoginSession, payload["jti"])
    if session and session.user_id == payload["sub"] and session.expires > time.time():
        return session
    return None


def start_session(db, request, response: Response, user):
    old_session = session_for(db, request)
    if old_session:
        db.delete(old_session)
    now = int(time.time())
    db.execute(delete(LoginSession).where(LoginSession.expires <= now))
    session = LoginSession(id=str(uuid4()), user_id=user.id, expires=now + SESSION_SECONDS)
    db.add(session)
    token = jwt.encode({"sub": user.id, "jti": session.id, "exp": session.expires, "iat": now,
                        "iss": "404-cyberlab", "aud": "404-web"}, request.app.state.jwt_secret,
                       algorithm="HS256")
    db.commit()
    response.set_cookie(COOKIE, token, max_age=SESSION_SECONDS, httponly=True,
                        secure=settings.secure_cookies, samesite="lax", path="/api")
