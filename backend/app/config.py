from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT / ".env", extra="ignore")

    database_url: str = "sqlite:///./cyberlab.sqlite3"
    jwt_secret: str = ""
    redis_url: str = ""
    public_origin: str = "http://localhost:5173"
    secure_cookies: bool = True
    production: bool = True
    demo_enabled: bool = False

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip().rstrip("/") for origin in self.public_origin.split(",") if origin.strip()]


settings = Settings()
