"""
Trim — Walk-in Router

Endpoints de fila de espera.
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.backend.database import get_db
from src.backend.modules.auth.dependencies import get_current_barber_or_admin
from src.backend.modules.auth.models import User, UserRole
from src.backend.modules.barbers.models import Barber
from src.backend.modules.walkin.schemas import (
    WalkInAssignRequest,
    WalkInCreateRequest,
    WalkInLiveResponse,
    WalkInResponse,
    WalkInStaffResponse,
)
from src.backend.modules.walkin.service import NotFound, WalkInService

router = APIRouter()

# ── Endpoints Públicos (Display TV) ──────────────────────

@router.get("/live", response_model=list[WalkInLiveResponse])
async def get_live_queue(db: AsyncSession = Depends(get_db)):
    """(Público) Retorna a lista de quem está esperando hoje (nomes mascarados)."""
    service = WalkInService(db)
    queue = await service.list_live_queue()
    
    # Mascarar o nome para privacidade na TV (João Silva -> Joã***)
    response = []
    for item in queue:
        # Um nome só com espaços derrubava a fila inteira com 500 (#69); o schema já recusa,
        # mas a TV não pode cair por causa de um registro antigo.
        name_parts = item.customer_name.split() or ["?"]
        first_name = name_parts[0]
        masked = first_name[:3] + "***" if len(first_name) >= 3 else first_name + "***"
        
        response.append(WalkInLiveResponse(
            customer_name_masked=masked,
            position=item.position,
            joined_at=item.joined_at
        ))
    return response


# ── Endpoints Autenticados (Recepção / Barbeiros) ────────

@router.get("", response_model=list[WalkInStaffResponse])
async def list_staff_queue(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_barber_or_admin)
):
    """A fila de hoje que espera, com o id, o serviço e o barbeiro pedido (painel da equipe)."""
    return await WalkInService(db).list_staff_queue()


@router.post("", response_model=WalkInResponse, status_code=status.HTTP_201_CREATED)
async def add_to_queue(
    data: WalkInCreateRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_barber_or_admin)
):
    """Adiciona um cliente na fila."""
    service = WalkInService(db)
    try:
        return await service.add_to_queue(data)
    except NotFound as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.put("/{walkin_id}/assign", response_model=WalkInResponse)
async def assign_to_barber(
    walkin_id: uuid.UUID,
    data: WalkInAssignRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_barber_or_admin)
):
    """Inicia o atendimento (vira Appointment). O barbeiro só puxa para a própria cadeira."""
    acting_barber_id = None
    if user.role != UserRole.ADMIN:
        stmt = select(Barber.id).where(Barber.user_id == user.id)
        acting_barber_id = (await db.execute(stmt)).scalar_one_or_none()
        if acting_barber_id is None:
            raise HTTPException(status_code=403, detail="Perfil de barbeiro não encontrado.")
    service = WalkInService(db)
    try:
        return await service.assign_to_barber(walkin_id, data, acting_barber_id)
    except NotFound as e:
        raise HTTPException(status_code=404, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{walkin_id}/cancel", response_model=WalkInResponse)
async def cancel_walkin(
    walkin_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_barber_or_admin)
):
    """Cancela a entrada na fila."""
    service = WalkInService(db)
    try:
        return await service.cancel_walkin(walkin_id)
    except NotFound as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
