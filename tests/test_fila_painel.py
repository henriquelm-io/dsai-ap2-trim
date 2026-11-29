"""
Rotas da fila usadas pelo painel, sem banco (#123).

Spec: SPEC/2026-11-29-fila-walkin.md

O banco é trocado por uma sessão falsa e o usuário logado por um objeto com o perfil. Os testes com
o PostgreSQL de verdade ficam em tests/test_walkin_integracao.py (rodam na CI).
"""

import uuid
from types import SimpleNamespace

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from src.backend.database import get_db
from src.backend.main import app
from src.backend.modules.auth.dependencies import get_current_user
from src.backend.modules.auth.models import UserRole

pytestmark = pytest.mark.asyncio

URL = "/api/queue"
NOT_IN_QUEUE = "Registro na fila não encontrado."


class EmptyResult:
    def scalar_one_or_none(self):
        return None


class EmptySession:
    """Sessão em que nenhuma consulta encontra nada."""

    async def execute(self, *_args, **_kwargs):
        return EmptyResult()


@pytest_asyncio.fixture
async def api():
    async def fake_db():
        yield EmptySession()

    app.dependency_overrides[get_db] = fake_db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
    app.dependency_overrides.clear()


def log_in_as(role):
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=uuid.uuid4(), role=role)


# ── 404 para um id desconhecido ─────────────────────────


async def test_assign_unknown_walkin_gets_404(api):
    log_in_as(UserRole.ADMIN)
    response = await api.put(f"{URL}/{uuid.uuid4()}/assign", json={"barber_id": str(uuid.uuid4())})
    assert response.status_code == 404
    assert response.json()["detail"] == NOT_IN_QUEUE


async def test_cancel_unknown_walkin_gets_404(api):
    log_in_as(UserRole.BARBER)
    response = await api.put(f"{URL}/{uuid.uuid4()}/cancel")
    assert response.status_code == 404
    assert response.json()["detail"] == NOT_IN_QUEUE
