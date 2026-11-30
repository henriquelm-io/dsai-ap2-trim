"""
Trim — Auth Service

Camada de serviço (regras de negócio) para o módulo de autenticação.
Manipula usuários, tokens, e controla taxa de login.
"""

import logging
import secrets
import string
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.backend.config import settings
from src.backend.modules.auth import security
from src.backend.modules.auth.models import (
    EmailVerificationToken,
    PasswordResetToken,
    RefreshToken,
    User,
    UserAdminAction,
    UserAdminEvent,
    UserRole,
)
from src.backend.modules.auth.schemas import (
    UserAdminEventResponse,
    UserCreateRequest,
    UserRegisterRequest,
    UserUpdateRequest,
)
from src.backend.modules.barbers.models import Barber
from src.backend.modules.barbers.service import BarberService

logger = logging.getLogger(__name__)

# Um refresh token trocado há menos que isto e apresentado de novo é tratado como corrida entre
# abas, não como reuso de um token copiado (SPEC/2026-11-22-auth-refresh-logout.md).
REFRESH_REUSE_GRACE = timedelta(seconds=10)


class WrongCurrentPassword(Exception):
    """A senha atual informada na troca de senha não confere."""


class SamePassword(Exception):
    """A senha nova é igual à atual."""


class EmailTaken(Exception):
    """Já existe uma conta com o e-mail (sem diferenciar maiúsculas)."""


class TemporaryPasswordRefused(Exception):
    """O admin não pode gerar a senha temporária para esta conta (a mensagem diz por quê)."""


TEMPORARY_PASSWORD_LENGTH = 12
TEMPORARY_PASSWORD_ALPHABET = string.ascii_letters + string.digits


def generate_temporary_password() -> str:
    """Senha aleatória de 12 letras e dígitos, com pelo menos uma de cada (regra de senha forte)."""
    while True:
        password = "".join(secrets.choice(TEMPORARY_PASSWORD_ALPHABET) for _ in range(TEMPORARY_PASSWORD_LENGTH))
        if any(c.isalpha() for c in password) and any(c.isdigit() for c in password):
            return password


# Nomes dos perfis no detalhe do histórico ("Cliente → Barbeiro"), como a tela mostra.
ROLE_LABELS = {UserRole.ADMIN: "Administrador", UserRole.BARBER: "Barbeiro", UserRole.CLIENT: "Cliente"}


class InvalidRefreshToken(Exception):
    """O refresh token não serve para renovar a sessão (ausente, inválido, revogado ou vencido)."""


@dataclass
class IssuedTokens:
    """Tokens emitidos no login, no cadastro ou no refresh."""

    user: User
    access_token: str
    expires_in: int
    refresh_token: str
    refresh_max_age: int


TOKEN_OMITTED = "envio de email nao configurado (token omitido fora de development)."


def log_mock_email(user: User, subject: str, dev_message: str, *dev_args) -> None:
    """Registra o "e-mail falso" no lugar do envio, que ainda não existe (#30).

    Em development, mostra o e-mail e o token, para testar sem servidor de e-mail. Fora dele, o log
    do servidor não pode ter o token: quem lesse o log tomaria a conta. Fica só o id do usuário.
    """
    if settings.is_development:
        logger.info(dev_message, *dev_args)
    else:
        logger.info("[MOCK EMAIL] %s gerada para o usuario %s; %s", subject, user.id, TOKEN_OMITTED)


class AuthService:
    """Serviço com regras de negócio de autenticação e usuários."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_user_by_email(self, email: str) -> Optional[User]:
        """Busca um usuário pelo email."""
        stmt = select(User).where(User.email == email)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_user_by_id(self, user_id: uuid.UUID) -> Optional[User]:
        """Busca um usuário pelo ID."""
        stmt = select(User).where(User.id == user_id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create_user(self, user_in: UserRegisterRequest) -> User:
        """
        Cria um novo usuário.
        O primeiro usuário do sistema será automaticamente ADMIN.
        """
        # Verifica se o email já existe
        existing_user = await self.get_user_by_email(user_in.email)
        if existing_user:
            raise ValueError("Email já cadastrado.")

        # Verifica se é o primeiro usuário (para ser admin)
        stmt_count = select(User.id).limit(1)
        result_count = await self.db.execute(stmt_count)
        is_first_user = result_count.first() is None

        role = UserRole.ADMIN if is_first_user else UserRole.CLIENT

        # Hash da senha
        hashed_password = security.get_password_hash(user_in.password)

        # Criação do usuário
        new_user = User(
            email=user_in.email,
            hashed_password=hashed_password,
            full_name=user_in.full_name,
            phone=user_in.phone,
            role=role,
        )

        self.db.add(new_user)
        await self.db.flush()  # Para obter o ID do usuário sem commitar a transação

        # Geração do token de verificação de email
        token_str = str(uuid.uuid4())
        expire_at = datetime.now(timezone.utc) + timedelta(hours=24)
        verification_token = EmailVerificationToken(
            user_id=new_user.id,
            token=token_str,
            expires_at=expire_at
        )
        self.db.add(verification_token)
        
        log_mock_email(
            new_user,
            "Verificacao de email",
            "[MOCK EMAIL] Para verificar o email de %s, use o token: %s",
            new_user.email,
            token_str,
        )

        await self.db.commit()
        await self.db.refresh(new_user)
        return new_user

    async def verify_email(self, token_str: str) -> bool:
        """Verifica o e-mail do usuário através do token."""
        stmt = select(EmailVerificationToken).where(
            EmailVerificationToken.token == token_str,
            EmailVerificationToken.is_used == False,
            EmailVerificationToken.expires_at > datetime.now(timezone.utc)
        )
        result = await self.db.execute(stmt)
        token_obj = result.scalar_one_or_none()

        if not token_obj:
            return False

        # Marca token como usado
        token_obj.is_used = True
        
        # Atualiza usuário
        stmt_update_user = update(User).where(User.id == token_obj.user_id).values(email_verified=True)
        await self.db.execute(stmt_update_user)
        
        await self.db.commit()
        return True

    async def resend_verification(self, email: str) -> Optional[str]:
        """Novo token de verificação de e-mail (24 h) para uma conta ativa ainda não verificada.
        Os tokens anteriores deixam de valer (#35). Devolve None quando não há o que reenviar."""
        user = await self.get_user_by_email(email)
        if not user or not user.is_active or user.email_verified:
            return None

        await self.db.execute(
            update(EmailVerificationToken)
            .where(EmailVerificationToken.user_id == user.id, EmailVerificationToken.is_used.is_(False))
            .values(is_used=True)
        )
        token_str = str(uuid.uuid4())
        self.db.add(EmailVerificationToken(
            user_id=user.id, token=token_str, expires_at=datetime.now(timezone.utc) + timedelta(hours=24)
        ))
        await self.db.commit()
        log_mock_email(
            user,
            "Verificacao de email",
            "[MOCK EMAIL] Novo token de verificacao para %s: %s",
            user.email,
            token_str,
        )
        return token_str

    # ── administração de usuários (#35) ──────────────────

    async def list_users(
        self, *, role: UserRole | None = None, is_active: bool | None = None, search: str | None = None,
        page: int = 1, per_page: int = 20,
    ) -> tuple[list[User], int]:
        """Usuários com filtros e paginação, do cadastro mais novo para o mais antigo."""
        conditions = []
        if role is not None:
            conditions.append(User.role == role)
        if is_active is not None:
            conditions.append(User.is_active.is_(is_active))
        if search:
            pattern = f"%{search.strip().lower()}%"
            conditions.append(or_(func.lower(User.full_name).like(pattern), func.lower(User.email).like(pattern)))
        total = (await self.db.execute(select(func.count(User.id)).where(*conditions))).scalar_one()
        stmt = (
            select(User).where(*conditions).order_by(User.created_at.desc(), User.email)
            .limit(per_page).offset((page - 1) * per_page)
        )
        return list((await self.db.execute(stmt)).scalars().all()), total

    async def create_user_by_admin(self, admin: User, data: UserCreateRequest) -> tuple[User, str]:
        """Cria a conta com uma senha temporária e a troca obrigatória no primeiro login (#125).

        Devolve o usuário e a senha em texto, que só vai na resposta da rota: nunca para o log nem
        para o histórico. O e-mail fica não verificado: o admin não confirmou que a pessoa é dona dele.
        """
        taken = select(User.id).where(func.lower(User.email) == data.email.lower())
        if (await self.db.execute(taken)).first() is not None:
            raise EmailTaken()

        role = UserRole(data.role)
        password = generate_temporary_password()
        user = User(
            email=data.email, full_name=data.full_name, role=role,
            hashed_password=security.get_password_hash(password), must_change_password=True,
        )
        self.db.add(user)
        try:
            await self.db.flush()
            self._record(admin, user, UserAdminAction.CREATED, f"perfil {ROLE_LABELS[role]}")
            await self.db.commit()
        except IntegrityError:
            # Outra criação com o mesmo e-mail ganhou a corrida (restrição unique do banco).
            await self.db.rollback()
            raise EmailTaken()
        await self.db.refresh(user)
        return user, password

    async def set_role(self, admin: User, user_id: uuid.UUID, role: UserRole) -> Optional[User]:
        user = await self.get_user_by_id(user_id)
        if user is None:
            return None
        if user.id == admin.id and role != UserRole.ADMIN:
            # Sem isso, o último admin podia se rebaixar e ninguém mais administraria o sistema.
            raise ValueError("Você não pode tirar o seu próprio acesso de administrador.")
        if user.role != role:
            self._record(admin, user, UserAdminAction.ROLE_CHANGED, f"{ROLE_LABELS[user.role]} → {ROLE_LABELS[role]}")
        user.role = role
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def set_status(self, admin: User, user_id: uuid.UUID, is_active: bool) -> Optional[User]:
        user = await self.get_user_by_id(user_id)
        if user is None:
            return None
        if user.id == admin.id and not is_active:
            raise ValueError("Você não pode desativar a sua própria conta.")
        if user.is_active and not is_active:
            await self._ensure_no_open_appointments(user.id)
        if user.is_active != is_active:
            self._record(admin, user, UserAdminAction.ACTIVATED if is_active else UserAdminAction.DEACTIVATED)
        user.is_active = is_active
        if not is_active:
            # A conta desativada sai de todas as sessões: o refresh dela para de funcionar.
            await self.revoke_user_sessions(user.id)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    def _record(self, admin: User, user: User, action: UserAdminAction, detail: str | None = None) -> None:
        """Põe o evento do histórico na transação da ação (não faz commit). Nunca recebe a senha."""
        self.db.add(UserAdminEvent(user_id=user.id, admin_id=admin.id, action=action.value, detail=detail))

    async def admin_history(self, user_id: uuid.UUID) -> list[UserAdminEventResponse]:
        """Eventos da conta, do mais recente para o mais antigo, com o nome do admin que agiu."""
        stmt = (
            select(UserAdminEvent, User.full_name)
            .join(User, User.id == UserAdminEvent.admin_id)
            .where(UserAdminEvent.user_id == user_id)
            .order_by(UserAdminEvent.created_at.desc())
        )
        return [
            UserAdminEventResponse(
                id=event.id, action=event.action, detail=event.detail,
                admin_id=event.admin_id, admin_name=admin_name, created_at=event.created_at,
            )
            for event, admin_name in (await self.db.execute(stmt)).all()
        ]

    async def _ensure_no_open_appointments(self, user_id: uuid.UUID) -> None:
        """A conta com perfil de barbeiro só é desativada sem agendamentos futuros, com a mesma
        regra e mensagem da aba Barbeiros (SPEC/2026-11-30-admin-usuarios-gestao.md)."""
        barber_id = (await self.db.execute(select(Barber.id).where(Barber.user_id == user_id))).scalar_one_or_none()
        if barber_id is not None:
            await BarberService(self.db).ensure_can_deactivate(barber_id)

    async def set_temporary_password(self, admin: User, user_id: uuid.UUID) -> Optional[tuple[User, str]]:
        """Gera uma senha temporária para a conta e obriga a troca no próximo login (#99).

        Devolve o usuário e a senha em texto, que só vai na resposta da rota: nunca para o log.
        As sessões da conta e os links de redefinição pendentes deixam de valer.
        """
        user = await self.get_user_by_id(user_id)
        if user is None:
            return None
        if user.id == admin.id:
            raise TemporaryPasswordRefused("Você não pode gerar uma senha temporária para a sua própria conta.")
        if not user.is_active:
            raise TemporaryPasswordRefused("Ative a conta antes de gerar uma senha temporária.")

        password = generate_temporary_password()
        user.hashed_password = security.get_password_hash(password)
        user.must_change_password = True
        await self.revoke_user_sessions(user.id)
        await self._retire_reset_tokens(user.id)
        self._record(admin, user, UserAdminAction.TEMPORARY_PASSWORD)
        await self.db.commit()
        await self.db.refresh(user)
        return user, password

    async def _retire_reset_tokens(self, user_id: uuid.UUID) -> None:
        """Os links de redefinição de senha ainda não usados deixam de valer (não faz commit)."""
        await self.db.execute(
            update(PasswordResetToken)
            .where(PasswordResetToken.user_id == user_id, PasswordResetToken.is_used.is_(False))
            .values(is_used=True)
        )

    async def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """Verifica credenciais e retorna o usuário se forem válidas."""
        user = await self.get_user_by_email(email)
        if not user:
            return None
        if not user.is_active:
            # Soft delete ou banido
            return None
        if not security.verify_password(password, user.hashed_password):
            return None
        return user

    async def create_password_reset_token(self, email: str) -> Optional[str]:
        """Cria token de reset de senha se o e-mail existir. O pedido novo invalida os anteriores
        ainda não usados: só o link mais recente troca a senha (#35)."""
        user = await self.get_user_by_email(email)
        if not user:
            return None

        await self._retire_reset_tokens(user.id)

        token_str = str(uuid.uuid4())
        expire_at = datetime.now(timezone.utc) + timedelta(hours=1)
        reset_token = PasswordResetToken(
            user_id=user.id,
            token=token_str,
            expires_at=expire_at
        )
        self.db.add(reset_token)
        await self.db.commit()
        
        log_mock_email(
            user,
            "Redefinicao de senha",
            "[MOCK EMAIL] Link de reset para %s: /reset-password?token=%s",
            user.email,
            token_str,
        )
        return token_str

    async def reset_password(self, token_str: str, new_password: str) -> bool:
        """Redefine a senha se o token for válido e não expirado."""
        stmt = select(PasswordResetToken).where(
            PasswordResetToken.token == token_str,
            PasswordResetToken.is_used == False,
            PasswordResetToken.expires_at > datetime.now(timezone.utc)
        )
        result = await self.db.execute(stmt)
        token_obj = result.scalar_one_or_none()

        if not token_obj:
            return False

        # Marca token como usado
        token_obj.is_used = True
        
        # Atualiza senha do usuário
        hashed_password = security.get_password_hash(new_password)
        # Quem escolheu a senha pelo link não precisa trocar uma senha temporária (#99).
        stmt_update_user = update(User).where(User.id == token_obj.user_id).values(
            hashed_password=hashed_password, must_change_password=False
        )
        await self.db.execute(stmt_update_user)

        # Quem redefiniu a senha pode estar tirando alguém da conta: encerra todas as sessões.
        await self.revoke_user_sessions(token_obj.user_id)

        await self.db.commit()
        return True

    # ── perfil e troca de senha ──────────────────────────

    async def update_profile(self, user: User, data: UserUpdateRequest) -> User:
        """Atualiza só os campos enviados (nome, telefone e foto) do próprio usuário."""
        changes = data.model_dump(exclude_unset=True)
        for field, value in changes.items():
            setattr(user, field, value)
        if changes:
            await self.db.commit()
            await self.db.refresh(user)
        return user

    async def change_password(
        self, user: User, current_password: str, new_password: str, refresh_token: str | None
    ) -> None:
        """Troca a senha conferindo a atual e encerra as outras sessões.

        A sessão do cookie de quem fez a troca (`refresh_token`), se houver, continua valendo. Os
        tokens de redefinição pendentes deixam de valer.
        """
        if not security.verify_password(current_password, user.hashed_password):
            raise WrongCurrentPassword()
        if security.verify_password(new_password, user.hashed_password):
            raise SamePassword()

        user.hashed_password = security.get_password_hash(new_password)
        user.must_change_password = False
        current = await self._refresh_row(refresh_token)
        # A revogação filtra por user_id: o cookie de outra pessoa não preserva nenhuma sessão.
        keep = current.family_id if current is not None else None
        await self.revoke_user_sessions(user.id, except_family=keep)
        await self._retire_reset_tokens(user.id)
        await self.db.commit()

    # ── sessões (refresh tokens) ─────────────────────────

    async def issue_tokens(self, user: User, family_id: uuid.UUID | None = None) -> IssuedTokens:
        """Grava um refresh token novo (numa família nova ou na informada) e emite os dois JWT."""
        expires_at = datetime.now(timezone.utc) + security.refresh_token_lifetime(user.role)
        row = RefreshToken(
            id=uuid.uuid4(),
            user_id=user.id,
            family_id=family_id or uuid.uuid4(),
            expires_at=expires_at,
        )
        self.db.add(row)

        payload = {"user_id": str(user.id), "email": user.email, "role": user.role}
        access_token, expires_in = security.create_access_token(payload, user.role)
        refresh_token, max_age = security.create_refresh_token(
            payload, user.role, jti=str(row.id), expire=expires_at
        )
        await self.db.commit()
        await self.db.refresh(user)
        return IssuedTokens(user, access_token, expires_in, refresh_token, max_age)

    async def _refresh_row(self, token: str | None, *, lock: bool = False) -> RefreshToken | None:
        """Linha de `refresh_tokens` do JWT, ou None se ele não for um refresh token nosso."""
        payload = security.decode_token(token) if token else None
        if not payload or payload.get("type") != "refresh":
            return None
        try:
            jti = uuid.UUID(str(payload.get("jti")))
        except ValueError:
            return None
        stmt = select(RefreshToken).where(RefreshToken.id == jti)
        if lock:
            stmt = stmt.with_for_update()
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def rotate_refresh_token(self, token: str | None) -> IssuedTokens:
        """Troca um refresh token válido por um novo na mesma família (rotação).

        Um token já trocado indica cópia: a família inteira é revogada, salvo dentro da janela de
        corrida `REFRESH_REUSE_GRACE`. Levanta `InvalidRefreshToken` em qualquer recusa.
        """
        row = await self._refresh_row(token, lock=True)
        if row is None:
            raise InvalidRefreshToken()

        now = datetime.now(timezone.utc)
        if row.revoked_at is not None:
            if now - row.revoked_at > REFRESH_REUSE_GRACE:
                logger.warning("Reuso de refresh token; sessao %s revogada", row.family_id)
                await self.revoke_family(row.family_id)
                await self.db.commit()
            raise InvalidRefreshToken()
        if row.expires_at <= now:
            raise InvalidRefreshToken()

        user = await self.get_user_by_id(row.user_id)
        if user is None or not user.is_active:
            raise InvalidRefreshToken()

        row.revoked_at = now
        return await self.issue_tokens(user, family_id=row.family_id)

    async def logout(self, token: str | None) -> None:
        """Revoga a sessão (família) do refresh token, se ele for válido. Nunca falha."""
        row = await self._refresh_row(token)
        if row is not None:
            await self.revoke_family(row.family_id)
            await self.db.commit()

    async def revoke_family(self, family_id: uuid.UUID) -> None:
        """Revoga todos os tokens ainda ativos de uma sessão."""
        await self.db.execute(
            update(RefreshToken)
            .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=datetime.now(timezone.utc))
        )

    async def revoke_user_sessions(
        self, user_id: uuid.UUID, except_family: uuid.UUID | None = None
    ) -> None:
        """Revoga as sessões de um usuário, menos `except_family` se houver (não faz commit)."""
        stmt = update(RefreshToken).where(
            RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None)
        )
        if except_family is not None:
            stmt = stmt.where(RefreshToken.family_id != except_family)
        await self.db.execute(stmt.values(revoked_at=datetime.now(timezone.utc)))
