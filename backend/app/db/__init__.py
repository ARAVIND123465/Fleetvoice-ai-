"""Database package exposing sync & async SQLAlchemy 2.x engines, sessions, and health."""

from app.db.async_session import (
    async_session_scope,
    build_async_engine,
    dispose_async_db_engine,
    get_async_db,
    get_async_engine,
    get_async_session_factory,
    init_async_db_engine,
)
from app.db.base import Base
from app.db.health import DatabaseHealthCheckResult, check_async_database_health
from app.db.session import (
    build_engine,
    check_database_connectivity,
    dispose_db_engine,
    get_db,
    get_engine,
    get_session_factory,
    init_db_engine,
    session_scope,
)

__all__ = [
    "Base",
    "DatabaseHealthCheckResult",
    "async_session_scope",
    "build_async_engine",
    "build_engine",
    "check_async_database_health",
    "check_database_connectivity",
    "dispose_async_db_engine",
    "dispose_db_engine",
    "get_async_db",
    "get_async_engine",
    "get_async_session_factory",
    "get_db",
    "get_engine",
    "get_session_factory",
    "init_async_db_engine",
    "init_db_engine",
    "session_scope",
]
