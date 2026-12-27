from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.config import settings
from app.database import Base, engine
from app.routers import auth, users, jobs, resume, dashboard, ai

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Creates tables on startup if they don't exist yet (SQLite-friendly).
    # For PostgreSQL in production, run `alembic upgrade head`.
    if settings.is_production is False and settings.secret_key == "dev-secret-change-me":
        logger.warning(
            "Using default development SECRET_KEY. Set a strong SECRET_KEY in backend/.env before deploying."
        )
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="HireIQ API",
    description="AI-Powered Career Intelligence & Job Matching Platform — backend API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(jobs.router)
app.include_router(resume.router)
app.include_router(dashboard.router)
app.include_router(ai.router)


@app.get("/")
def root():
    return {"message": "HireIQ API is running. Visit /docs for interactive API documentation."}


@app.get("/api/health")
def health_check():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "ok", "database": "connected"}
    except Exception:
        logger.exception("Database health check failed")
        return JSONResponse(
            status_code=503,
            content={"status": "error", "database": "unavailable"},
        )
