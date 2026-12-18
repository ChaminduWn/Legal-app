"""Keep tests isolated from developer and production database settings."""
import os

os.environ["DATABASE_URL"] = ""
os.environ["ENVIRONMENT"] = "development"

from app.config import get_settings

get_settings.cache_clear()
