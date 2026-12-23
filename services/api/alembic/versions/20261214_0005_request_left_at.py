"""trip request left_at

Revision ID: 0005c3d4e5f6
Revises: 0004a1b2c3d4
Create Date: 2026-12-14 12:28:02.109150

"""
from typing import Sequence, Union

from alembic import op
import geoalchemy2
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0005c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '0004a1b2c3d4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "trip_requests", sa.Column("left_at", sa.DateTime(timezone=True), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("trip_requests", "left_at")
