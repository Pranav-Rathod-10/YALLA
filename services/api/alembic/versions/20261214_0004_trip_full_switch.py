"""trip full switch and trip_cancelled alerts

Revision ID: 0004a1b2c3d4
Revises: 5c1e0b7d2a44
Create Date: 2026-12-14 12:25:05.657358

"""
from typing import Sequence, Union

from alembic import op
import geoalchemy2
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0004a1b2c3d4'
down_revision: Union[str, Sequence[str], None] = '5c1e0b7d2a44'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


OLD_KINDS = "'request', 'accepted', 'declined', 'query', 'new_trip'"
NEW_KINDS = OLD_KINDS + ", 'trip_cancelled'"


def upgrade() -> None:
    op.add_column(
        "trips",
        sa.Column("closed", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.drop_constraint("alert_kind", "alerts", type_="check")
    op.create_check_constraint("alert_kind", "alerts", f"kind IN ({NEW_KINDS})")


def downgrade() -> None:
    op.execute("DELETE FROM alerts WHERE kind = 'trip_cancelled'")
    op.drop_constraint("alert_kind", "alerts", type_="check")
    op.create_check_constraint("alert_kind", "alerts", f"kind IN ({OLD_KINDS})")
    op.drop_column("trips", "closed")
