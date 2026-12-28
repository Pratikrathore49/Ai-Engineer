# app/alembic_runner.py
#
# Runs Alembic migrations programmatically on app startup.
#
# WHY THIS FILE?
#   Before: we used migrations.py with Base.metadata.create_all()
#   Problem: create_all() doesn't track changes, can't alter tables, conflicts with Alembic
#   Now: we use Alembic as the single source of truth for all schema changes
#
# This file replaces the old run_migrations() function.

import logging
from pathlib import Path

from alembic import command
from alembic.config import Config

logger = logging.getLogger(__name__)


def run_alembic_migrations() -> None:
    """
    Run Alembic migrations programmatically on application startup.
    
    Equivalent to running: alembic upgrade head
    But called from Python instead of shell command.
    
    WHY RUN MIGRATIONS ON STARTUP?
      - Developers don't have to remember to run alembic upgrade head manually
      - Works in Docker containers where you want zero manual steps
      - Ensures database is always up to date before the app accepts requests
    
    ALTERNATIVE APPROACH (also valid):
      Some teams prefer NOT to run migrations on startup. Instead they:
      - Run migrations in a separate step before deploying the app
      - Use CI/CD pipelines to run: alembic upgrade head
      - Gives more control over when migrations happen in production
      
    Both approaches are correct. This one is simpler for development.
    """
    try:
        # Find alembic.ini relative to this file
        # app/alembic_runner.py -> app/ -> smart_backend/ -> alembic.ini
        project_root = Path(__file__).resolve().parent.parent
        alembic_ini_path = project_root / "alembic.ini"
        
        if not alembic_ini_path.exists():
            raise FileNotFoundError(
                f"alembic.ini not found at {alembic_ini_path}. "
                "Check your project structure."
            )
        
        # Create Alembic config object
        # This is the same config that alembic CLI uses
        alembic_cfg = Config(str(alembic_ini_path))
        
        # Run upgrade to head (apply all pending migrations)
        # command.upgrade is the Python API equivalent of: alembic upgrade head
        logger.info("Running Alembic migrations...")
        command.upgrade(alembic_cfg, "head")
        logger.info("Alembic migrations complete")
        
    except Exception as exc:
        logger.critical(
            "Alembic migration FAILED | detail=%s", str(exc)
        )
        raise
