# alembic/env.py
#
# Runs every time you execute an alembic command.
# Two jobs:
#   1. Tell Alembic the database URL (from .env file)
#   2. Tell Alembic about your SQLAlchemy models (via Base.metadata)

import os
import sys
from logging.config import fileConfig
from pathlib import Path

from alembic import context
from dotenv import load_dotenv
from sqlalchemy import engine_from_config, pool

# ── 1. Add smart_backend/ to sys.path ────────────────────────────────────────
# Without this, "from app.core.db import Base" fails because Python
# does not know where the "app" package is.
# Path(__file__) is  alembic/env.py
# .parent          is  alembic/
# .parent          is  smart_backend/   <-- we need this on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# ── 2. Load .env BEFORE importing anything from app/ ─────────────────────────
# db.py calls os.getenv() when it builds the engine.
# If .env is not loaded first, it gets empty strings for the credentials.
load_dotenv(
    dotenv_path=Path(__file__).resolve().parent.parent / ".env",
    override=True,
)

# ── 3. Import Base and all models ─────────────────────────────────────────────
# Base.metadata is a registry of every table your models define.
# Models must be imported so SQLAlchemy registers them in Base.metadata.
# If you skip a model import, Alembic will not see that table.
import pgvector.sqlalchemy  # noqa: F401  — registers Vector type with SQLAlchemy

from app.core.db import Base  # noqa: E402
from app.documents.models import (  # noqa: E402, F401
    ChunkEmbedding,
    Document,
    DocumentChunk,
    DocumentTag
)

# ── 4. Standard Alembic config setup ─────────────────────────────────────────
config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# ── 5. Point Alembic at your model metadata ───────────────────────────────────
# This is what makes --autogenerate work.
# Alembic compares Base.metadata (your models) vs the real DB and writes the diff.
target_metadata = Base.metadata


# ── 6. Build DB URL from environment variables ────────────────────────────────
# We never hardcode credentials. alembic.ini has sqlalchemy.url left blank.
# This function builds the URL from .env values at runtime.
def get_url() -> str:
    host = os.getenv("POSTGRES_HOST", "127.0.0.1")
    port = os.getenv("POSTGRES_PORT", "5432")
    db = os.getenv("POSTGRES_DB", "smart_reply_local")
    user = os.getenv("POSTGRES_USER", "smart_reply_owner")
    password = os.getenv("POSTGRES_PASSWORD", "")
    return f"postgresql+psycopg2://{user}:{password}@{host}:{port}/{db}"


# ── 7. Offline mode ───────────────────────────────────────────────────────────
# Generates SQL scripts without connecting to the DB.
# Useful when you want a DBA to review SQL before running it.
def run_migrations_offline() -> None:
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


# ── 8. Online mode ────────────────────────────────────────────────────────────
# Connects to the real DB and runs migrations live.
# This is the mode you use 99% of the time.
def run_migrations_online() -> None:
    # Inject our URL into the config so engine_from_config uses it
    configuration = config.get_section(config.config_ini_section, {})
    configuration["sqlalchemy.url"] = get_url()

    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        # NullPool: don't keep connections open between migrations.
        # Migration scripts run once and exit — no need for a pool.
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            # compare_type=True detects column type changes (e.g. String -> Text)
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()


# ── 9. Entry point ────────────────────────────────────────────────────────────
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
