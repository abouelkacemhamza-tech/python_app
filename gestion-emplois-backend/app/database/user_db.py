"""Per-user PostgreSQL databases holding the timetablegen schema.

The timetablegen package reads ALL rows of its 8 input tables, so each user of the
application gets their own database (``emploi_u<user_id>``) created with the exact
schema bundled in the wheel (``timetablegen.create_schema``). The main database only
holds accounts and PDF metadata.
"""
from __future__ import annotations

import logging
from typing import Dict

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from timetablegen import create_schema

from app.database.db import engine as main_engine, main_url

log = logging.getLogger(__name__)

_engines: Dict[int, Engine] = {}
_session_factories: Dict[int, sessionmaker] = {}


def user_db_name(user_id: int) -> str:
    return f"emploi_u{user_id}"


def get_user_engine(user_id: int) -> Engine:
    """Cached engine pointing at the user's own timetablegen database."""
    if user_id not in _engines:
        url = main_url().set(database=user_db_name(user_id))
        _engines[user_id] = create_engine(url, pool_pre_ping=True, pool_size=5, max_overflow=10)
        _session_factories[user_id] = sessionmaker(autocommit=False, autoflush=False,
                                                   bind=_engines[user_id])
    return _engines[user_id]


def create_user_database(user_id: int) -> None:
    """Create the user's database and the timetablegen tables (called at registration)."""
    name = user_db_name(user_id)  # safe: emploi_u<int>
    with main_engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
        conn.execute(text(f'CREATE DATABASE "{name}"'))
    try:
        create_schema(get_user_engine(user_id))
    except Exception:
        drop_user_database(user_id)
        raise
    log.info("created timetable database %s", name)


def drop_user_database(user_id: int) -> None:
    """Drop the user's database (called when the account is deleted)."""
    name = user_db_name(user_id)
    engine = _engines.pop(user_id, None)
    _session_factories.pop(user_id, None)
    if engine is not None:
        engine.dispose()
    with main_engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
        conn.execute(text(
            "SELECT pg_terminate_backend(pid) FROM pg_stat_activity "
            "WHERE datname = :name AND pid <> pg_backend_pid()"), {"name": name})
        conn.execute(text(f'DROP DATABASE IF EXISTS "{name}"'))
    log.info("dropped timetable database %s", name)


def user_session(user_id: int) -> Session:
    get_user_engine(user_id)
    return _session_factories[user_id]()