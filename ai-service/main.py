import hmac
import logging
import uuid
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import config
from rag_engine import rag_engine

logger = logging.getLogger("ai_service")

@asynccontextmanager
async def lifespan(app: FastAPI):
    config.validate_server_startup()
    yield

app = FastAPI(
    title="VISTA Python LLM Microservice",
    description="Microservice Python cung cấp khả năng xử lý LLM và trả lời câu hỏi dựa trên dữ liệu địa điểm du lịch Việt Nam.",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS using ALLOWED_ORIGINS (no wildcard when allow_credentials=True)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def verify_internal_token(request: Request, call_next):
    if request.url.path.startswith("/api/v1/"):
        token = request.headers.get("X-Internal-Token", "")
        expected = config.INTERNAL_TOKEN
        if not expected and config.DEV:
            pass
        elif not expected or not hmac.compare_digest(token, expected):
            return JSONResponse(status_code=401, content={"error": "Unauthorized: Invalid or missing X-Internal-Token"})
    return await call_next(request)

class ChatRequest(BaseModel):
    question: str = Field(..., description="Câu hỏi hoặc yêu cầu từ du khách")
    province: Optional[str] = Field("", description="Tỉnh/thành phố du lịch")

class ChatResponse(BaseModel):
    answer: str
    grounded_destinations: List[Dict[str, Any]]
    model: str
    degraded: Optional[bool] = False

class RecommendRequest(BaseModel):
    province: str
    query: Optional[str] = ""
    limit: Optional[int] = Field(default=10, ge=1, le=50)

class PlanRequest(BaseModel):
    destination: str
    days: int = 3
    people: int = 2
    interests: Optional[List[str]] = []
    budget_tier: Optional[str] = "standard"

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "vista-python-llm",
        "model": config.LLM_MODEL,
        "loaded_destinations_count": len(rag_engine.destinations)
    }

@app.post("/api/v1/chat", response_model=ChatResponse)
async def chat_with_data(req: ChatRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    grounded_places = rag_engine.search_destinations(req.province, req.question, limit=5)
    answer = await rag_engine.generate_grounded_answer(req.question, req.province)

    return ChatResponse(
        answer=answer,
        grounded_destinations=grounded_places,
        model=config.LLM_MODEL,
        degraded=not bool(config.LLM_API_KEY and config.LLM_API_KEY.strip())
    )

@app.post("/api/v1/recommend")
def recommend_places(req: RecommendRequest):
    clamped_limit = max(1, min(50, req.limit or 10))
    places = rag_engine.search_destinations(req.province, req.query or "", limit=clamped_limit)
    return {
        "province": req.province,
        "count": len(places),
        "results": places
    }

@app.post("/api/v1/plan")
async def plan_trip(request: Request):
    from api.handlers import handle_plan_request
    try:
        body = await request.json()
    except Exception:
        body = {}
    status_code, payload = handle_plan_request(body, request.headers.get("X-Admin-Inspect", ""))
    return JSONResponse(status_code=status_code, content=payload)

class ParseIntentRequest(BaseModel):
    prompt: str = Field(..., description="Câu yêu cầu tự do của du khách bằng tiếng Việt")
    session_id: Optional[str] = None
    current_plan: Optional[Dict[str, Any]] = None

@app.post("/api/v1/parse-intent")
async def parse_user_intent(req: ParseIntentRequest):
    from api.handlers import handle_parse_intent_request
    status_code, payload = handle_parse_intent_request(req.model_dump())
    return JSONResponse(status_code=status_code, content=payload)

class ReplanRequest(BaseModel):
    plan: Dict[str, Any] = Field(..., description="Dữ liệu lịch trình hiện tại")
    instruction: str = Field(..., description="Lệnh điều chỉnh (ví dụ: trời mưa đổi điểm trong nhà, ngủ nướng, đổi điểm ăn)")
    constraints: Optional[Dict[str, Any]] = None

@app.post("/api/v1/replan")
async def replan_trip(req: ReplanRequest):
    from api.handlers import handle_replan_request
    status_code, payload = handle_replan_request(req.model_dump())
    return JSONResponse(status_code=status_code, content=payload)


