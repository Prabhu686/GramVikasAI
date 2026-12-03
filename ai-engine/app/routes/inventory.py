from fastapi import APIRouter

router = APIRouter()


@router.get("/status")
def inventory_status():
    """Placeholder - shortage prediction is implemented in Phase 9."""
    return {"feature": "inventory_shortage", "implemented": False}
