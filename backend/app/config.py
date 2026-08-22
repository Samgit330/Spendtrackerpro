import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Central configuration loaded from environment variables (.env)."""
    PROJECT_NAME: str = "Smart Expense Tracker API"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-only-secret-change-me-in-production-0123456789")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "mysql+pymysql://root:root@localhost:3306/smart_expense_tracker",
    )


settings = Settings()
