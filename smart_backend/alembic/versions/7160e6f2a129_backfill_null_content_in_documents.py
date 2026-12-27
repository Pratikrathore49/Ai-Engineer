"""backfill null content in documents

Revision ID: 7160e6f2a129
Revises: 954d8e059cc0
Create Date: 2026-12-27 22:30:03.726606

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "7160e6f2a129"
down_revision: Union[str, Sequence[str], None] = "954d8e059cc0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Backfill: set empty string for any documents where content is NULL.
    # WHY empty string instead of leaving NULL?
    #   Because in the next migration we will make this column NOT NULL.
    #   We need every row to have a value first.
    op.execute("""
        UPDATE documents
        SET content = ''
        WHERE content IS NULL
    """)


def downgrade() -> None:
    # Reverse: set content back to NULL for rows that had empty string.
    # In practice you rarely downgrade a data migration because you lose
    # information — we don't know which rows were originally NULL vs
    # which were intentionally set to empty string.
    # But we write this for completeness.
    op.execute("""
        UPDATE documents
        SET content = NULL
        WHERE content = ''
    """)
