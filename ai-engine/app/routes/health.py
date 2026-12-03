from fastapi import APIRouter

from app.services.model_registry import registry

router = APIRouter()


@router.get("/health")
def health():
    return {
        "status": "ok",
        "service": "gramvikas-ai-engine",
        "version": "0.1.0",
        "loaded_models": registry.list_models(),
    }
