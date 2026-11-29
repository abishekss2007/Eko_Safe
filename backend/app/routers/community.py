"""Neighbourhood clean-air circles. Every route needs a signed-in account."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status

from app.config import get_settings
from app.dependencies import get_community_service
from app.routers.auth import OptionalUser, SameOrigin
from app.schemas.auth import User
from app.schemas.community import (
    CommunityCreate,
    CommunityDetail,
    CommunitySummary,
    JoinRequest,
    PledgeRequest,
)
from app.schemas.shield import Language
from app.security import limiter
from app.services.community_service import CommunityError, CommunityService

router = APIRouter(prefix="/api/communities", tags=["community"])
Communities = Annotated[CommunityService, Depends(get_community_service)]


async def member(user: OptionalUser) -> User:
    """Require a signed-in user for community actions."""
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Log in or sign up to join or start a community.")
    return user


Member = Annotated[User, Depends(member)]


def _data_limit() -> str:
    return get_settings().data_rate_limit


def _auth_limit() -> str:
    return get_settings().auth_rate_limit


def _raise(exc: CommunityError) -> HTTPException:
    return HTTPException(exc.status, str(exc))


@router.get("", response_model=list[CommunitySummary])
async def my_communities(user: Member, service: Communities) -> list[CommunitySummary]:
    """Communities this account belongs to."""
    return await service.mine(user.id)


@router.post("", response_model=CommunitySummary, status_code=201, dependencies=[SameOrigin])
@limiter.limit(_data_limit)
async def create_community(
    request: Request, body: CommunityCreate, user: Member, service: Communities
) -> CommunitySummary:
    """Start a circle for a society, street or school; share its invite code."""
    try:
        return await service.create(user.id, body)
    except CommunityError as exc:
        raise _raise(exc) from exc


@router.post("/join", response_model=CommunitySummary, dependencies=[SameOrigin])
@limiter.limit(_auth_limit)  # tight, so invite codes cannot be guessed
async def join_community(request: Request, body: JoinRequest, user: Member, service: Communities) -> CommunitySummary:
    """Join a community by its invite code."""
    try:
        return await service.join(user.id, body.code)
    except CommunityError as exc:
        raise _raise(exc) from exc


@router.get("/{community_id}", response_model=CommunityDetail)
@limiter.limit(lambda: get_settings().ai_rate_limit)
async def community_detail(
    request: Request,
    community_id: int,
    user: Member,
    service: Communities,
    *,
    language: Annotated[Language, Query()] = "en",
    simulate: bool = False,
) -> CommunityDetail:
    """The shared alert, shared plan, AI bulletin, pledge tallies and collective impact."""
    try:
        return await service.detail(user.id, community_id, language, simulate)
    except CommunityError as exc:
        raise _raise(exc) from exc


@router.put("/{community_id}/pledges", status_code=204, dependencies=[SameOrigin])
@limiter.limit(_data_limit)
async def pledge(
    request: Request, community_id: int, body: PledgeRequest, user: Member, service: Communities
) -> Response:
    """Mark (or unmark) a clean-air action for today."""
    try:
        await service.pledge(user.id, community_id, body.action_id, body.day, body.done)
    except CommunityError as exc:
        raise _raise(exc) from exc
    return Response(status_code=204)


@router.delete("/{community_id}/membership", status_code=204, dependencies=[SameOrigin])
async def leave(community_id: int, user: Member, service: Communities) -> Response:
    """Leave; the last member leaving deletes the community."""
    await service.leave(user.id, community_id)
    return Response(status_code=204)
