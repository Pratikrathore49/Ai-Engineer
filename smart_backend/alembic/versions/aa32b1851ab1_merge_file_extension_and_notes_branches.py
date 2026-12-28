"""merge file_extension and notes branches

Revision ID: aa32b1851ab1
Revises: 0a3893795a85, 83fa2529015e
Create Date: 2026-12-28 21:41:00.340407

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'aa32b1851ab1'
down_revision: Union[str, Sequence[str], None] = ('0a3893795a85', '83fa2529015e')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
