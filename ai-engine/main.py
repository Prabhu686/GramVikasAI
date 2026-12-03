"""
GramVikas AI - FastAPI AI Engine
Serves ML models for: demand forecasting, artisan task allocation,
quality inspection, inventory shortage prediction, and the business assistant.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import health, forecast, allocation, quality, inventory, assistant

app = FastAPI(
    title="GramVikas AI Engine",
    description="AI services for the GramVikas rural manufacturing ERP",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api/ai", tags=["health"])
app.include_router(forecast.router, prefix="/api/ai/forecast", tags=["forecast"])
app.include_router(allocation.router, prefix="/api/ai/allocation", tags=["allocation"])
app.include_router(quality.router, prefix="/api/ai/quality", tags=["quality"])
app.include_router(inventory.router, prefix="/api/ai/inventory", tags=["inventory"])
app.include_router(assistant.router, prefix="/api/ai/assistant", tags=["assistant"])


@app.get("/")
def root():
    return {"service": "GramVikas AI Engine", "status": "running"}
