"""
Gestão de usuários no painel do admin (#125): criar usuário com senha temporária, desativar a conta
de um barbeiro sem deixar agendamentos órfãos e o histórico das ações do admin.

Spec: SPEC/2026-11-30-admin-usuarios-gestao.md
"""

import logging
import uuid
from datetime import datetime, timezone

import pytest
import pytest_asyncio
from pydantic import ValidationError
from sqlalchemy import func, select

from src.backend.modules.appointments.models import AppointmentStatus
from src.backend.modules.auth.models import User, UserAdminEvent, UserRole
from src.backend.modules.auth.schemas import UserCreateRequest
from src.backend.modules.auth.service import AuthService
from src.backend.modules.barbers.service import BarberService
from tests.agenda_fixtures import add_appointment, create_shop, needs_db
from tests.api_helpers import add_barber, add_user, auth

URL = "/api/auth"
FUTURE = datetime(2099, 1, 5, 13, 0, tzinfo=timezone.utc)
PAST = datetime(2000, 1, 5, 13, 0, tzinfo=timezone.utc)
PENDING_MESSAGE = "O barbeiro tem 1 agendamento(s) futuro(s). Cancele ou remaneje antes de desativá-lo."


@pytest_asyncio.fixture
async def admin(sessionmaker):
    return await add_user(sessionmaker, "dono@teste.com", UserRole.ADMIN, full_name="Dono")


async def user_in_db(maker, user_id):
    async with maker() as db:
        return await db.get(User, user_id)


def set_status(client, admin, user_id, is_active):
    return client.put(f"{URL}/users/{user_id}/status", json={"is_active": is_active}, headers=auth(admin))


# ── regra, sem banco ────────────────────────────────────


class FakeResult:
    def __init__(self, value):
        self.value = value

    def scalar_one_or_none(self):
        return self.value


class FakeDB:
    """Sessão que responde à busca do perfil de barbeiro da conta."""

    def __init__(self, barber_id):
        self.barber_id = barber_id

    async def execute(self, stmt):
        return FakeResult(self.barber_id)


@pytest.mark.asyncio
async def test_rule_refuses_a_barber_account_with_open_appointments(monkeypatch):
    async def one(self, barber_id):
        return 1

    monkeypatch.setattr(BarberService, "count_open_appointments", one)

    with pytest.raises(ValueError, match="Cancele ou remaneje antes de desativá-lo"):
        await AuthService(FakeDB(uuid.uuid4()))._ensure_no_open_appointments(uuid.uuid4())


@pytest.mark.asyncio
async def test_rule_ignores_accounts_without_barber_profile(monkeypatch):
    async def fail(self, barber_id):
        raise AssertionError("não devia contar agendamentos")

    monkeypatch.setattr(BarberService, "count_open_appointments", fail)

    await AuthService(FakeDB(None))._ensure_no_open_appointments(uuid.uuid4())


class RecordingDB:
    """Sessão que só guarda o que a ação põe na transação."""

    def __init__(self):
        self.added = []
        self.committed = False

    def add(self, obj):
        self.added.append(obj)

    async def commit(self):
        self.committed = True

    async def refresh(self, obj):
        pass


@pytest.mark.asyncio
async def test_role_change_puts_the_event_in_the_same_transaction(monkeypatch):
    admin_user = User(id=uuid.uuid4(), role=UserRole.ADMIN)
    ana = User(id=uuid.uuid4(), role=UserRole.CLIENT)

    async def get_user(self, user_id):
        return ana

    monkeypatch.setattr(AuthService, "get_user_by_id", get_user)
    db = RecordingDB()

    await AuthService(db).set_role(admin_user, ana.id, UserRole.BARBER)

    [event] = db.added
    assert (event.user_id, event.admin_id, event.action, event.detail) == (
        ana.id, admin_user.id, "role_changed", "Cliente → Barbeiro",
    )
    assert db.committed


# ── desativação pela aba Usuários (banco) ───────────────


@pytest.mark.asyncio
@needs_db
@pytest.mark.parametrize("status", [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED])
async def test_deactivating_a_barber_with_future_appointment_is_refused(status, client, sessionmaker, admin):
    shop = await create_shop(sessionmaker)
    await add_appointment(sessionmaker, shop, start=FUTURE, status=status)

    response = await set_status(client, admin, shop["barber_user"].id, False)

    assert response.status_code == 400
    assert response.json()["detail"] == PENDING_MESSAGE
    assert (await user_in_db(sessionmaker, shop["barber_user"].id)).is_active is True


@pytest.mark.asyncio
@needs_db
async def test_inactive_barber_profile_still_blocks_the_account(client, sessionmaker, admin):
    barber = await add_barber(sessionmaker, "joao@teste.com", is_active=False)
    shop = await create_shop(sessionmaker)
    await add_appointment(sessionmaker, shop, start=FUTURE, barber_id=barber.id)

    response = await set_status(client, admin, barber.user_id, False)

    assert response.status_code == 400
    assert response.json()["detail"] == PENDING_MESSAGE


@pytest.mark.asyncio
@needs_db
async def test_past_or_closed_appointments_do_not_block(client, sessionmaker, admin):
    shop = await create_shop(sessionmaker)
    await add_appointment(sessionmaker, shop, start=PAST, status=AppointmentStatus.CONFIRMED)
    for status in (AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED, AppointmentStatus.NO_SHOW):
        await add_appointment(sessionmaker, shop, start=FUTURE, status=status)

    response = await set_status(client, admin, shop["barber_user"].id, False)

    assert response.status_code == 200, response.text
    assert response.json()["is_active"] is False


@pytest.mark.asyncio
@needs_db
async def test_client_with_appointments_is_deactivated(client, sessionmaker, admin):
    """O agendamento futuro é do cliente, não de um barbeiro: a regra não se aplica."""
    shop = await create_shop(sessionmaker)
    await add_appointment(sessionmaker, shop, start=FUTURE)

    response = await set_status(client, admin, shop["client"].id, False)

    assert response.status_code == 200, response.text


# ── histórico das ações do admin (banco) ────────────────


def history(client, who, user_id):
    return client.get(f"{URL}/users/{user_id}/history", headers=auth(who) if who else {})


async def events_in_db(maker):
    async with maker() as db:
        return list((await db.execute(select(UserAdminEvent))).scalars().all())


@pytest.mark.asyncio
@needs_db
async def test_each_admin_action_is_recorded_newest_first(client, sessionmaker, admin):
    ana = await add_user(sessionmaker, "ana@teste.com")
    headers = auth(admin)

    assert (await client.put(f"{URL}/users/{ana.id}/role", json={"role": "barber"}, headers=headers)).status_code == 200
    assert (await set_status(client, admin, ana.id, False)).status_code == 200
    assert (await set_status(client, admin, ana.id, True)).status_code == 200
    generated = await client.post(f"{URL}/users/{ana.id}/temporary-password", headers=headers)
    assert generated.status_code == 200

    response = await history(client, admin, ana.id)

    assert response.status_code == 200, response.text
    events = response.json()
    assert [(e["action"], e["detail"]) for e in events] == [
        ("temporary_password", None),
        ("activated", None),
        ("deactivated", None),
        ("role_changed", "Cliente → Barbeiro"),
    ]
    assert {(e["admin_id"], e["admin_name"]) for e in events} == {(str(admin.id), "Dono")}
    # A senha nunca vai para o histórico.
    password = generated.json()["temporary_password"]
    assert all(password not in (e.detail or "") for e in await events_in_db(sessionmaker))


@pytest.mark.asyncio
@needs_db
async def test_refused_or_unchanged_actions_are_not_recorded(client, sessionmaker, admin):
    shop = await create_shop(sessionmaker)
    await add_appointment(sessionmaker, shop, start=FUTURE)
    barber_user = shop["barber_user"]
    headers = auth(admin)

    assert (await set_status(client, admin, barber_user.id, False)).status_code == 400
    assert (await set_status(client, admin, barber_user.id, True)).status_code == 200
    same_role = await client.put(f"{URL}/users/{barber_user.id}/role", json={"role": "barber"}, headers=headers)
    assert same_role.status_code == 200
    own = await client.put(f"{URL}/users/{admin.id}/role", json={"role": "client"}, headers=headers)
    assert own.status_code == 400

    assert await events_in_db(sessionmaker) == []
    assert (await history(client, admin, barber_user.id)).json() == []


@pytest.mark.asyncio
@needs_db
async def test_history_of_unknown_user_is_404(client, admin):
    response = await history(client, admin, uuid.uuid4())
    assert response.status_code == 404
    assert response.json()["detail"] == "Usuário não encontrado."


@pytest.mark.asyncio
@needs_db
@pytest.mark.parametrize("role", [None, UserRole.CLIENT, UserRole.BARBER])
async def test_history_is_admin_only(role, client, sessionmaker, admin):
    who = await add_user(sessionmaker, "outro@teste.com", role) if role else None
    assert (await history(client, who, admin.id)).status_code == 403


# ── criar usuário ───────────────────────────────────────

NEW_USER = {"full_name": "  Bruno Lima ", "email": "bruno@teste.com", "role": "barber"}


def create(client, who, payload=NEW_USER):
    return client.post(f"{URL}/users", json=payload, headers=auth(who) if who else {})


def test_create_request_trims_name_and_email():
    data = UserCreateRequest(full_name="  Bruno ", email=" bruno@teste.com ", role="client")
    assert (data.full_name, data.email, data.role) == ("Bruno", "bruno@teste.com", "client")


@pytest.mark.parametrize("payload", [
    {**NEW_USER, "full_name": "B"},
    {**NEW_USER, "email": "não-é-email"},
    {**NEW_USER, "role": "dono"},
    {"full_name": "Bruno", "email": "bruno@teste.com"},
])
def test_create_request_rejects_invalid_data(payload):
    with pytest.raises(ValidationError):
        UserCreateRequest(**payload)


async def users_with_email(maker, email):
    async with maker() as db:
        stmt = select(func.count()).select_from(User).where(func.lower(User.email) == email.lower())
        return (await db.execute(stmt)).scalar_one()


@pytest.mark.asyncio
@needs_db
async def test_admin_creates_a_user_with_a_temporary_password(client, sessionmaker, admin, caplog):
    caplog.set_level(logging.DEBUG)

    response = await create(client, admin)

    assert response.status_code == 201, response.text
    assert response.headers["cache-control"] == "no-store"
    body = response.json()
    password = body["temporary_password"]
    assert len(password) == 12 and password.isalnum()
    assert {k: body["user"][k] for k in ("full_name", "email", "role", "is_active")} == {
        "full_name": "Bruno Lima", "email": "bruno@teste.com", "role": "barber", "is_active": True,
    }
    assert body["user"]["must_change_password"] is True
    assert body["user"]["email_verified"] is False
    assert password not in caplog.text

    logged = await client.post(f"{URL}/login", json={"email": "bruno@teste.com", "password": password})
    assert logged.status_code == 200, logged.text
    assert logged.json()["user"]["must_change_password"] is True

    [event] = (await history(client, admin, body["user"]["id"])).json()
    assert (event["action"], event["detail"], event["admin_name"]) == ("created", "perfil Barbeiro", "Dono")
    assert all(password not in (e.detail or "") for e in await events_in_db(sessionmaker))


@pytest.mark.asyncio
@needs_db
@pytest.mark.parametrize("email", ["bruno@teste.com", "Bruno@Teste.com"])
async def test_email_already_used_is_409(email, client, sessionmaker, admin):
    await add_user(sessionmaker, "bruno@teste.com")

    response = await create(client, admin, {**NEW_USER, "email": email})

    assert response.status_code == 409
    assert response.json()["detail"] == "Já existe um usuário com este e-mail."
    assert await users_with_email(sessionmaker, email) == 1
    assert await events_in_db(sessionmaker) == []


@pytest.mark.asyncio
@needs_db
async def test_invalid_data_is_422_and_creates_nothing(client, sessionmaker, admin):
    response = await create(client, admin, {**NEW_USER, "role": "dono"})

    assert response.status_code == 422
    assert await users_with_email(sessionmaker, NEW_USER["email"]) == 0


@pytest.mark.asyncio
@needs_db
@pytest.mark.parametrize("role", [None, UserRole.CLIENT, UserRole.BARBER])
async def test_only_the_admin_creates_users(role, client, sessionmaker):
    who = await add_user(sessionmaker, "outro@teste.com", role) if role else None

    assert (await create(client, who)).status_code == 403
    assert await users_with_email(sessionmaker, NEW_USER["email"]) == 0
