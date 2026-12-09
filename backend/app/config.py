import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = BASE_DIR / ".env"
if ENV_FILE.exists():
    load_dotenv(ENV_FILE)
else:
    load_dotenv()

IS_SERVERLESS: bool = bool(os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME"))
_DEFAULT_SQLITE_URL: str = (
    "sqlite:////tmp/traffic_intel.db"
    if (IS_SERVERLESS or not os.access(BASE_DIR, os.W_OK))
    else "sqlite:///./traffic_intel.db"
)


class Settings:
    APP_ENV: str = os.getenv("APP_ENV", "production" if IS_SERVERLESS else "development")
    APP_NAME: str = os.getenv("APP_NAME", "TrafficIntel AI")
    DEBUG: bool = os.getenv("DEBUG", "False" if IS_SERVERLESS else "True").lower() in ("true", "1", "yes")

    HOST: str = os.getenv("HOST", "127.0.0.1")
    PORT: int = int(os.getenv("PORT", "8000"))

    SECRET_KEY: str = os.getenv("SECRET_KEY", "9a48b3f2c5e7d1a603951fbc42e8870192e105e6bcf129a08e13467f5b82c3d4")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))

    _raw_db_url: str = os.getenv("DATABASE_URL", _DEFAULT_SQLITE_URL)
    if IS_SERVERLESS and _raw_db_url.startswith("sqlite:///./"):
        _raw_db_url = "sqlite:////tmp/" + _raw_db_url[len("sqlite:///./"):]
    DATABASE_URL: str = _raw_db_url
    SQLITE_FALLBACK_URL: str = _DEFAULT_SQLITE_URL if IS_SERVERLESS else os.getenv("SQLITE_FALLBACK_URL", _DEFAULT_SQLITE_URL)

    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:8000,http://127.0.0.1:8000,http://localhost:5500,http://127.0.0.1:5500,https://ragavimanickam0-dev.github.io"
        ).split(",")
        if origin.strip()
    ]
    CORS_ALLOW_ALL: bool = os.getenv("CORS_ALLOW_ALL", "True").lower() in ("true", "1", "yes")

    OPENWEATHER_API_KEY: str = os.getenv("OPENWEATHER_API_KEY", "")
    TOMTOM_API_KEY: str = os.getenv("TOMTOM_API_KEY", "")
    OSRM_BASE_URL: str = os.getenv("OSRM_BASE_URL", "https://router.project-osrm.org")

settings = Settings()
