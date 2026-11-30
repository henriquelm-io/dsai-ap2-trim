"""Histórico das ações do admin sobre cada conta: tabela user_admin_events (#125).

Uma linha por ação (criar, mudar o perfil, ativar, desativar, gerar a senha temporária), sem a
senha (SPEC/2026-11-30-admin-usuarios-gestao.md). Como a 0002 e a 0004, tolera o banco antigo que
o `create_all` já criou com a tabela: ele recebe o `stamp` da 0001 e passa por aqui sem falhar.

Revision ID: 0005
Revises: 0004
Create Date: 2026-11-30
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLE = "user_admin_events"


def upgrade() -> None:
    if sa.inspect(op.get_bind()).has_table(TABLE):
        return
    op.create_table(
        TABLE,
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("admin_id", sa.UUID(), nullable=False),
        sa.Column("action", sa.String(length=32), nullable=False),
        sa.Column("detail", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["admin_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_user_admin_events_user_id"), TABLE, ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_user_admin_events_user_id"), table_name=TABLE)
    op.drop_table(TABLE)
