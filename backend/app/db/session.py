"""Synchronous SQLAlchemy 2.0 + Psycopg 3 engine, pooling, session factory, and transactions."""

import logging
from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.core.exceptions import DatabaseConnectionError

logger = logging.getLogger("fleetvoice.api.db")

_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def build_engine(settings: Settings) -> Engine:
    """Create a configured SQLAlchemy 2.0 Engine supporting PostgreSQL pooling."""
    db_url = settings.sqlalchemy_database_url
    url_str = db_url if isinstance(db_url, str) else db_url.render_as_string(hide_password=True)

    if url_str.startswith("sqlite"):
        return create_engine(
            db_url,
            echo=settings.DB_ECHO,
            connect_args={"check_same_thread": False},
        )

    return create_engine(
        db_url,
        echo=settings.DB_ECHO,
        pool_size=settings.DB_POOL_SIZE,
        max_overflow=settings.DB_MAX_OVERFLOW,
        pool_timeout=settings.DB_POOL_TIMEOUT,
        pool_recycle=settings.DB_POOL_RECYCLE,
        pool_pre_ping=True,
        connect_args={"connect_timeout": settings.DB_CONNECT_TIMEOUT},
    )


def init_db_engine(settings: Settings | None = None) -> Engine:
    """Initialize global engine and session factory explicitly without eager DB connect."""
    global _engine, _session_factory
    cfg = settings or get_settings()
    _engine = build_engine(cfg)
    _session_factory = sessionmaker(
        bind=_engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )
    return _engine


def get_engine() -> Engine:
    """Return initialized SQLAlchemy engine or create it lazily from runtime settings."""
    if _engine is None:
        return init_db_engine()
    return _engine


def get_session_factory() -> sessionmaker[Session]:
    """Return configured SQLAlchemy session factory."""
    if _session_factory is None:
        init_db_engine()
    assert _session_factory is not None
    return _session_factory


def dispose_db_engine() -> None:
    """Dispose connection pool cleanly during application shutdown or test reset."""
    global _engine, _session_factory
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _session_factory = None


@contextmanager
def session_scope(
    custom_factory: sessionmaker[Session] | None = None,
) -> Iterator[Session]:
    """Transactional context manager guaranteeing commit on success and rollback on failure."""
    factory = custom_factory or get_session_factory()
    session = factory()
    try:
        yield session
        session.commit()
    except SQLAlchemyError as exc:
        session.rollback()
        logger.warning("Database transaction error (%s)", type(exc).__name__)
        raise
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def get_db() -> Iterator[Session]:
    """FastAPI dependency providing a scoped SQLAlchemy Session with automatic cleanup."""
    factory = get_session_factory()
    session = factory()
    try:
        yield session
    except SQLAlchemyError as exc:
        session.rollback()
        logger.warning("Database session failure (%s)", type(exc).__name__)
        raise DatabaseConnectionError() from exc
    finally:
        session.close()


def check_database_connectivity(custom_engine: Engine | None = None) -> tuple[bool, str]:
    """Execute lightweight SELECT 1 probe returning health status without leaking credentials."""
    engine = custom_engine or get_engine()
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, "healthy"
    except SQLAlchemyError as exc:
        logger.warning("PostgreSQL readiness probe failed (%s)", type(exc).__name__)
        return False, f"PostgreSQL connection unavailable ({type(exc).__name__})."
