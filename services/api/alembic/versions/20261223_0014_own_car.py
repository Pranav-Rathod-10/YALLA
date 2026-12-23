"""own car rides

Revision ID: 0014f2a3b4c5
Revises: 0013e1f2a3b4
Create Date: 2026-12-23 11:20:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0014f2a3b4c5"
down_revision: str | Sequence[str] | None = "0013e1f2a3b4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    kind = sa.Enum(
        "cab", "own_car", name="ride_type", native_enum=False, create_constraint=True, length=20
    )
    op.add_column("trips", sa.Column("ride_type", kind, server_default="cab", nullable=False))
    op.add_column("users", sa.Column("car_confirmed_at", sa.DateTime(timezone=True)))
    op.drop_constraint("passenger_seats", "trips", type_="check")
    op.create_check_constraint("passenger_seats", "trips", "passenger_seats BETWEEN 1 AND 6")


def downgrade() -> None:
    # Own car rides cannot exist without the column (or with more than 3 seats).
    op.execute("DELETE FROM trips WHERE ride_type = 'own_car'")
    op.drop_constraint("passenger_seats", "trips", type_="check")
    op.create_check_constraint("passenger_seats", "trips", "passenger_seats BETWEEN 1 AND 3")
    op.drop_column("users", "car_confirmed_at")
    op.drop_column("trips", "ride_type")
