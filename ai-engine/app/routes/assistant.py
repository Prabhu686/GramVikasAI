from fastapi import APIRouter
from typing import Optional

from pydantic import BaseModel, Field

from app.services.assistant_engine import answer

router = APIRouter()


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    context: Optional[dict] = None  # {role, user_id, cluster_id} - set by the verified proxy


@router.get("/status")
def assistant_status():
    return {
        "feature": "business_assistant",
        "implemented": True,
        "engine": "rule_based_retrieval",
        "grounded_in": "live_database",
        "note": "Answers are computed from real MongoDB data; no generated/hallucinated numbers.",
    }


@router.post("/ask")
def ask(req: AskRequest):
    return answer(req.question, req.context or {})
