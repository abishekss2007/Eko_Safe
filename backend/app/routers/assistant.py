"""The AI assistant chat and the lifestyle-based low-emission routine."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.config import get_settings
from app.dependencies import get_assistant_service
from app.routers.auth import OptionalUser
from app.schemas.assistant import AssistantRequest, AssistantResponse, RoutineRequest, RoutineResponse
from app.security import limiter
from app.services.assistant_service import AssistantService

router = APIRouter(prefix="/api", tags=["assistant"])
Assistant = Annotated[AssistantService, Depends(get_assistant_service)]


def _ai_limit() -> str:
    return get_settings().ai_rate_limit


@router.post("/routine", response_model=RoutineResponse)
@limiter.limit(_ai_limit)
async def routine(request: Request, body: RoutineRequest, service: Assistant) -> RoutineResponse:
    """Low-emission routine, indoor hacks and sustainable switches for this family's lifestyle."""
    return await service.routine(body)


@router.post("/assistant", response_model=AssistantResponse)
@limiter.limit(_ai_limit)
async def ask(request: Request, body: AssistantRequest, user: OptionalUser, service: Assistant) -> AssistantResponse:
    """Answer a question using today's air, the family's plan, their lifestyle and cited factors.

    Guests can chat; answers about specific family members need an account.
    """
    if body.members and user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Log in or sign up to ask about your family members.")
    return await service.ask(body)
