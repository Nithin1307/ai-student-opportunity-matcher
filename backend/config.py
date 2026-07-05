import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    def __init__(self):
        self.DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./student_matcher.db")
        self.RAPIDAPI_KEY = os.getenv("RAPIDAPI_KEY", "")
        self.GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
        self.APIFY_API_KEY = os.getenv("APIFY_API_KEY", "")
        self.LINKEDIN_API_KEY = os.getenv("LINKEDIN_API_KEY", "")
        self.REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
        self.JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-secret")
        self.APP_ENV = os.getenv("APP_ENV", "development")
        self.DEBUG = os.getenv("DEBUG", "true").lower() == "true"

settings = Settings()