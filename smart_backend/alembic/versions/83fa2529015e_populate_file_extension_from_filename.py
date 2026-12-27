"""populate file_extension from filename

Revision ID: 83fa2529015e
Revises: 6aca1c503ee1
Create Date: 2026-12-27 22:58:15.054924

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "83fa2529015e"
down_revision: Union[str, Sequence[str], None] = "6aca1c503ee1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Extract file extension from filename and populate file_extension column.
    #
    # PostgreSQL string functions:
    #   SPLIT_PART(filename, '.', -1)  → splits on '.' and takes last part
    #   Example: "report.pdf" → "pdf"
    #            "data.backup.tar.gz" → "gz"
    #
    # LOWER() ensures consistent lowercase storage.
    op.execute("""
        UPDATE documents
        SET file_extension = LOWER(SPLIT_PART(filename, '.', -1))
        WHERE file_extension IS NULL
          AND filename LIKE '%.%'
    """)
    # The WHERE clause:
    #   file_extension IS NULL  → only update rows not already processed
    #   filename LIKE '%.%'     → only update files that have an extension
    #                              (skips files with no dot in the name)


def downgrade() -> None:
    # Reverse: clear the file_extension values.
    # In practice you rarely downgrade data migrations because you lose
    # the computed data. But we write this for completeness.
    op.execute("""
        UPDATE documents
        SET file_extension = NULL
    """)
