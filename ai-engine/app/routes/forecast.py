from fastapi import APIRouter

router = APIRouter()


@router.get("/status")
def forecast_status():
    """Placeholder - demand forecasting is implemented in Phase 9."""
    return {"feature": "demand_forecast", "implemented": False}
