"""FastAPI dependencies. Services live on `app.state`, so tests can swap them."""

from fastapi import Request

from app.services.air_service import AirService
from app.services.assistant_service import AssistantService
from app.services.community_service import CommunityService
from app.services.family_service import FamilyService
from app.services.history_service import HistoryService
from app.services.planner_service import PlannerService
from app.services.shield_service import ShieldService


def get_air_service(request: Request) -> AirService:
    """Return the shared AirService created at startup."""
    service: AirService = request.app.state.air_service
    return service


def get_shield_service(request: Request) -> ShieldService:
    """Return the shared ShieldService created at startup."""
    service: ShieldService = request.app.state.shield_service
    return service


def get_planner_service(request: Request) -> PlannerService:
    """Return the shared PlannerService created at startup."""
    service: PlannerService = request.app.state.planner_service
    return service


def get_family_service(request: Request) -> FamilyService:
    """Return the shared FamilyService created at startup."""
    service: FamilyService = request.app.state.family_service
    return service


def get_history_service(request: Request) -> HistoryService:
    """Return the shared HistoryService created at startup."""
    service: HistoryService = request.app.state.history_service
    return service


def get_assistant_service(request: Request) -> AssistantService:
    """Return the shared AssistantService created at startup."""
    service: AssistantService = request.app.state.assistant_service
    return service


def get_community_service(request: Request) -> CommunityService:
    """Return the shared CommunityService created at startup."""
    service: CommunityService = request.app.state.community_service
    return service
