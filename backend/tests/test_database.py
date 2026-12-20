"""Tests for SQLAlchemy 2.0 engine, pooling, Base conventions, transactions, and /health/db."""

from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy import Integer, String, UniqueConstraint, text
from sqlalchemy.orm import Mapped, Session, mapped_column, sessionmaker

from app.core.config import Settings
from app.db.base import NAMING_CONVENTION, Base
from app.db.session import (
    build_engine,
    check_database_connectivity,
    dispose_db_engine,
    get_db,
    session_scope,
)
from app.main import create_app


class _SampleAuditModel(Base):
    """Temporary declarative model verifying naming conventions without creating DB migrations."""

    __tablename__ = "sample_test_entities"
    __table_args__ = (UniqueConstraint("code"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(32), index=True)


def test_database_url_escapes_special_characters_and_preserves_pooling() -> None:
    """Settings constructs safe Psycopg 3 URLs with special characters cleanly."""
    settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        POSTGRES_USER="fleetvoice_user",
        POSTGRES_PASSWORD="p@ss:w/rd#2026",
        POSTGRES_HOST="localhost",
        POSTGRES_PORT=5433,
        POSTGRES_DB="fleetvoice_db",
        DB_POOL_SIZE=7,
        DB_MAX_OVERFLOW=14,
    )
    url = settings.sqlalchemy_database_url
    assert not isinstance(url, str)
    rendered = url.render_as_string(hide_password=False)
    assert rendered.startswith("postgresql+psycopg://fleetvoice_user:")
    assert "@localhost:5433/fleetvoice_db" in rendered
    assert "p%40ss%3Aw%2Frd%232026" in rendered

    engine = build_engine(settings)
    assert engine.dialect.name == "postgresql"
    assert engine.pool._pre_ping is True  # type: ignore[attr-defined]
    engine.dispose()


def test_declarative_base_naming_conventions() -> None:
    """Base metadata applies deterministic Alembic naming conventions."""
    assert Base.metadata.naming_convention == NAMING_CONVENTION
    table = Base.metadata.tables["sample_test_entities"]
    constraint_names = {c.name for c in table.constraints if c.name}
    assert "pk_sample_test_entities" in constraint_names
    assert "uq_sample_test_entities_code" in constraint_names
    assert any(idx.name == "ix_sample_test_entities_code" for idx in table.indexes)


def test_session_scope_commit_and_rollback_semantics() -> None:
    """Transactional context commits valid work and rolls back on exception."""
    settings = Settings(_env_file=None, DATABASE_URL="sqlite+pysqlite:///:memory:")  # type: ignore[call-arg]
    engine = build_engine(settings)
    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT NOT NULL)"))

    factory = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)

    with session_scope(factory) as session:
        session.execute(text("INSERT INTO items (id, name) VALUES (1, 'committed')"))

    try:
        with session_scope(factory) as session:
            session.execute(text("INSERT INTO items (id, name) VALUES (2, 'rolled_back')"))
            raise RuntimeError("Simulated mid-transaction failure")
    except RuntimeError:
        pass

    with engine.connect() as conn:
        rows = conn.execute(text("SELECT id, name FROM items ORDER BY id")).fetchall()
    assert rows == [(1, "committed")]
    engine.dispose()


def test_database_health_endpoint_handles_unreachable_and_healthy_states(
    monkeypatch,
) -> None:
    """GET /api/v1/health/db returns 503 safely when unreachable and 200 when connected."""
    settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        POSTGRES_PASSWORD="super-secret-password-never-expose",
        POSTGRES_PORT=59999,
        DB_CONNECT_TIMEOUT=1,
    )
    dispose_db_engine()
    app = create_app(settings)

    with TestClient(app) as client:
        fail_res = client.get("/api/v1/health/db")
        assert fail_res.status_code == 503
        fail_json = fail_res.json()
        assert fail_json["status"] == "unhealthy"
        assert fail_json["connected"] is False
        assert "super-secret-password" not in fail_json["detail"]

        monkeypatch.setattr(
            "app.api.v1.endpoints.health.check_database_connectivity",
            lambda: (True, "healthy"),
        )
        ok_res = client.get("/api/v1/health/db")
        assert ok_res.status_code == 200
        assert ok_res.json()["status"] == "healthy"
        assert ok_res.json()["connected"] is True

        ready_res = client.get("/api/v1/health/ready")
        assert ready_res.status_code == 503
        assert ready_res.json()["dependencies"]["postgresql"] == "healthy"

    dispose_db_engine()


def test_get_db_dependency_and_connectivity_helper() -> None:
    """FastAPI get_db dependency yields an operational SQLAlchemy Session."""
    settings = Settings(_env_file=None, DATABASE_URL="sqlite+pysqlite:///:memory:")  # type: ignore[call-arg]
    engine = build_engine(settings)
    ok, msg = check_database_connectivity(engine)
    assert ok is True
    assert msg == "healthy"
    engine.dispose()

    app = create_app(settings)

    @app.get("/_test/db-session")
    def read_probe(db: Session = Depends(get_db)) -> dict[str, int]:  # noqa: B008
        val = db.execute(text("SELECT 42")).scalar_one()
        return {"answer": int(val)}

    with TestClient(app) as client:
        res = client.get("/_test/db-session")
        assert res.status_code == 200
        assert res.json() == {"answer": 42}
    dispose_db_engine()
