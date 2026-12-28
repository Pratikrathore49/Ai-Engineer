"""add notes column to documents

Revision ID: 0a3893795a85
Revises: 83fa2529015e
Create Date: 2026-12-28 21:34:49.180757

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0a3893795a85'
down_revision: Union[str, Sequence[str], None] = "6aca1c503ee1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("documents",sa.Column("notes",sa.Text(),nullable=True))

def downgrade() -> None:
   op.drop_column("documents","notes")
