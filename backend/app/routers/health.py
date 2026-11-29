"""Liveness probe, plus whether AI text is live and, if not, why (no secrets)."""

from fastapi import APIRouter, Request

from app.json_types import JsonObject

router = APIRouter(prefix="/api", tags=["meta"])


@router.get("/health")
async def health(request: Request) -> JsonObject:
    """Report liveness, the AI model chain and its last success or error (never the key)."""
    narrator = request.app.state.narrator
    model = narrator.model
    ai: JsonObject = {"enabled": narrator.enabled}
    if model is not None:
        ai["models"] = list(getattr(model, "models", (model.model_name,)))
        status = getattr(model, "status", None)
        if status is not None:
            ai.update(status.to_json())
        ai["last_rejected"] = narrator.rejected
    return {"status": "ok", "ai_enabled": narrator.enabled, "ai": ai}
