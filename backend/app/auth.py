import re
import time
from collections import defaultdict, deque
from threading import BoundedSemaphore, Lock
from typing import Annotated
from uuid import uuid4

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import HTTPException, Request, Response
from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, StringConstraints
from sqlalchemy import delete

from .config import settings
from .models import LoginSession

COOKIE = "cyberlab_session"
SESSION_SECONDS = 12 * 60 * 60
hasher = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)
DUMMY_HASH = hasher.hash(str(uuid4()))
hash_slots = BoundedSemaphore(4)

# The most common passwords from public breach corpora. Registration rejects them
# even when the length requirement is technically met.
COMMON_PASSWORDS = frozenset({
    "123456", "password", "123456789", "12345678", "12345", "qwerty", "1234567890", "1234567",
    "111111", "123123", "abc123", "1234", "password1", "iloveyou", "000000", "qwerty123",
    "1q2w3e4r", "qwertyuiop", "monkey", "dragon", "654321", "666666", "123321", "654321q",
    "azerty", "sunshine", "princess", "letmein", "welcome", "admin123", "administrator",
    "root", "toor", "pass123", "master", "hello", "freedom", "whatever", "qazwsx",
    "trustno1", "batman", "superman", "michael", "football", "baseball", "soccer", "hockey",
    "shadow", "mypass", "lovely", "ninja", "loveyou", "zaq12wsx", "changeme", "secret",
    "qwerty1", "пароль", "привет", "пароль123", "йцукен", "йцукенг", "любовь",
})


def common_password_check(value: str) -> str:
    folded = value.casefold()
    # Long variants of common passwords ("password12345678") share the base word.
    base = re.sub(r"\d+$", "", folded) or folded
    if folded in COMMON_PASSWORDS or base in COMMON_PASSWORDS:
        raise ValueError("Этот пароль слишком распространён. Придумайте более уникальный.")
    return value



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
    password: Annotated[str, StringConstraints(min_length=12, max_length=128),
                        AfterValidator(common_password_check)]


class PasswordInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    current_password: Annotated[str, StringConstraints(min_length=1, max_length=128)]
    new_password: Annotated[str, StringConstraints(min_length=12, max_length=128),
                            AfterValidator(common_password_check)]


class EmailInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    current_password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class AuthLimiter:
    """In-process fallback for development and tests without Redis."""

    WINDOW = 60
    LIMITS = {"ip": 30, "global": 300, "account": 10}
    MESSAGE = "Слишком много попыток. Повторите через минуту."

    def __init__(self):
        self.events = defaultdict(deque)
        self.lock = Lock()

    def _hit(self, key, limit):
        now = time.monotonic()
        cutoff = now - self.WINDOW
        with self.lock:
            events = self.events[key]
            while events and events[0] <= cutoff:
                events.popleft()
            if len(events) >= limit:
                raise HTTPException(429, self.MESSAGE)
            events.append(now)
            for stale in [name for name, bucket in self.events.items() if not bucket]:
                del self.events[stale]

    def check(self, client_ip):
        self._hit("global", self.LIMITS["global"])
        self._hit(f"ip:{client_ip}", self.LIMITS["ip"])

    def check_account(self, email):
        self._hit(f"account:{email.casefold()}", self.LIMITS["account"])

    def reset(self):
        with self.lock:
            self.events.clear()


class RedisLimiter:
    """Fixed-window counters in Redis: correct across multiple API workers."""

    LIMITS = {"ip": 30, "global": 300, "account": 10}
    MESSAGE = "Слишком много попыток. Повторите через минуту."

    def __init__(self, url):
        import redis

        self.client = redis.Redis.from_url(url, decode_responses=True,
                                           socket_connect_timeout=2, socket_timeout=2)

    def _hit(self, key, limit, window=60):
        name = f"auth:{key}"
        count = self.client.incr(name)
        if count == 1:
            self.client.expire(name, window)
        if count > limit:
            raise HTTPException(429, self.MESSAGE)

    def check(self, client_ip):
        self._hit("global", self.LIMITS["global"])
        self._hit(f"ip:{client_ip}", self.LIMITS["ip"])

    def check_account(self, email):
        self._hit(f"account:{email.casefold()}", self.LIMITS["account"])

    def reset(self):
        keys = list(self.client.scan_iter("auth:*"))
        if keys:
            self.client.delete(*keys)


if settings.redis_url:
    rate_limit = RedisLimiter(settings.redis_url)
else:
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
    session = LoginSession(id=str(uuid4()), user_id=user.id, expires=now + SESSION_SECONDS, created=now)
    db.add(session)
    token = jwt.encode({"sub": user.id, "jti": session.id, "exp": session.expires, "iat": now,
                        "iss": "404-cyberlab", "aud": "404-web"}, request.app.state.jwt_secret,
                       algorithm="HS256")
    db.commit()
    response.set_cookie(COOKIE, token, max_age=SESSION_SECONDS, httponly=True,
                        secure=settings.secure_cookies, samesite="lax", path="/api")
