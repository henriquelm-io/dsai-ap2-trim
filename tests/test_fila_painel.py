"""
Rotas da fila usadas pelo painel, sem banco (#123).

Spec: SPEC/2026-11-29-fila-walkin.md

O banco é trocado por uma sessão falsa e o usuário logado por um objeto com o perfil. Os testes com
o PostgreSQL de verdade ficam em tests/test_walkin_integracao.py (rodam na CI).
"""

import uuid
from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from src.backend.database import get_db
from src.backend.main import app
from src.backend.modules.auth.dependencies import get_current_user
from src.backend.modules.auth.models import UserRole
from src.backend.modules.walkin.models import WalkInQueue, WalkInStatus

pytestmark = pytest.mark.asyncio

URL = "/api/queue"
NOT_IN_QUEUE = "Registro na fila não encontrado."


class Result:
    def __init__(self, rows):
        self.rows = rows

    def scalar_one_or_none(self):
        return None

    def all(self):
        return self.rows


class FakeSession:
    """Sessão em que toda consulta devolve `rows` (nenhuma, por padrão)."""

    def __init__(self):
        self.rows = []

    async def execute(self, *_args, **_kwargs):
        return Result(self.rows)


@pytest_asyncio.fixture
async def session():
    return FakeSession()


@pytest_asyncio.fixture
async def api(session):
    async def fake_db():
        yield session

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


# ── GET /api/queue: a fila da equipe ────────────────────


def waiting(name, position, barber_id=None):
    return WalkInQueue(
        id=uuid.uuid4(), customer_name=name, user_id=None, requested_service_id=uuid.uuid4(),
        requested_barber_id=barber_id, status=WalkInStatus.WAITING, position=position,
        joined_at=datetime(2026, 11, 29, 17, 5, tzinfo=timezone.utc), finished_at=None,
    )


@pytest.mark.parametrize("role", [UserRole.BARBER, UserRole.ADMIN])
async def test_staff_sees_the_queue_with_ids_service_and_barber(api, session, role):
    ana, bia = waiting("Ana Souza", 1), waiting("Bia Lima", 2, barber_id=uuid.uuid4())
    session.rows = [(ana, "Corte", None), (bia, "Barba", "João Silva")]
    log_in_as(role)

    response = await api.get(URL)

    assert response.status_code == 200, response.text
    body = response.json()
    assert [(i["id"], i["customer_name"], i["position"]) for i in body] == [
        (str(ana.id), "Ana Souza", 1), (str(bia.id), "Bia Lima", 2)
    ]
    assert [(i["service_name"], i["requested_barber_name"]) for i in body] == [("Corte", None), ("Barba", "João Silva")]
    assert body[1]["requested_barber_id"] == str(bia.requested_barber_id)
    assert body[0]["status"] == "waiting"


async def test_empty_staff_queue(api):
    log_in_as(UserRole.ADMIN)
    response = await api.get(URL)
    assert (response.status_code, response.json()) == (200, [])


async def test_staff_queue_without_token_gets_403(api):
    response = await api.get(URL)
    assert response.status_code == 403
    assert response.json()["detail"] == "Not authenticated"


async def test_staff_queue_with_invalid_token_gets_401(api):
    response = await api.get(URL, headers={"Authorization": "Bearer token-invalido"})
    assert response.status_code == 401


async def test_staff_queue_is_forbidden_to_the_client(api, session):
    session.rows = [(waiting("Ana Souza", 1), "Corte", None)]
    log_in_as(UserRole.CLIENT)
    response = await api.get(URL)
    assert response.status_code == 403
    assert "Ana" not in response.text
