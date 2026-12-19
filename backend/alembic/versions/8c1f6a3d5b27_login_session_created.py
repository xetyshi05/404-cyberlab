"""login-session-created

Revision ID: 8c1f6a3d5b27
Revises: 4a9bc2427dcd
Create Date: 2026-12-19 20:10:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = '8c1f6a3d5b27'
down_revision: Union[str, Sequence[str], None] = '4a9bc2427dcd'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('login_sessions',
                  sa.Column('created', sa.Integer(), nullable=False, server_default='0'))
    op.create_index(op.f('ix_login_sessions_user_id'), 'login_sessions', ['user_id'])


def downgrade() -> None:
    op.drop_index(op.f('ix_login_sessions_user_id'), table_name='login_sessions')
    op.drop_column('login_sessions', 'created')
