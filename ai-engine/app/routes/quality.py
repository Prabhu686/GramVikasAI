from fastapi import APIRouter

router = APIRouter()


@router.get("/status")
def quality_status():
    """Placeholder - AI quality inspection is implemented in Phase 9."""
    return {"feature": "quality_inspection", "implemented": False}
