from fastapi import APIRouter

router = APIRouter()


@router.get("/status")
def allocation_status():
    """Placeholder - artisan task allocation is implemented in Phase 9."""
    return {"feature": "artisan_allocation", "implemented": False}
