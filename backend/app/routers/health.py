"""Liveness probe, plus whether AI text is live and, if not, why (no secrets)."""

from typing import Any

from fastapi import APIRouter, Request

router = APIRouter(prefix="/api", tags=["meta"])


@router.get("/health")
async def health(request: Request) -> dict[str, Any]:
    """Report liveness, the AI model chain and its last success or error (never the key)."""
    narrator = request.app.state.narrator
    model = narrator.model
    ai: dict[str, Any] = {"enabled": narrator.enabled}
    if model is not None:
        ai["models"] = list(getattr(model, "models", (model.model_name,)))
        status = getattr(model, "status", None)
        if status is not None:
            ai.update(status.to_json())
        ai["last_rejected"] = narrator.rejected
    return {"status": "ok", "ai_enabled": narrator.enabled, "ai": ai}
