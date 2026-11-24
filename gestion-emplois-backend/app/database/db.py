import logging

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

log = logging.getLogger(__name__)

Base = declarative_base()

engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def ensure_main_schema() -> None:
    """Create the main-database tables (users, time_tables) if they are missing.

    The timetablegen schema lives in one database per user and is created by the
    package itself, but the two application tables must exist before the first
    login/register request. Creating them on startup keeps the API usable even
    when the main database was recreated from a per-user dump.
    """
    # Import here so the models are registered on Base before create_all().
    from app.models.time_table import TimeTable  # noqa: F401
    from app.models.user import User  # noqa: F401

    Base.metadata.create_all(bind=engine, checkfirst=True)
    log.info("main database schema ready: %s", sorted(Base.metadata.tables))


def main_url():
    """The main DATABASE_URL as a SQLAlchemy URL object."""
    return make_url(settings.DATABASE_URL)