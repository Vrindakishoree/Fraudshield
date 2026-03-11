import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import admin, invoices, reviewer

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up Accounts Payable Fraud Detection API...")
    yield
    logger.info("Shutting down Accounts Payable Fraud Detection API...")


app = FastAPI(
    title="Accounts Payable Fraud Detection API",
    description="Backend service for detecting and reviewing fraudulent AP invoices.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(invoices.router, prefix="/api/v1/invoices", tags=["Invoices"])
app.include_router(reviewer.router, prefix="/api/v1/reviewer", tags=["Reviewer"])
app.include_router(admin.router,    prefix="/api/v1/admin",    tags=["Admin"])


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/health", tags=["Health"], summary="Service liveness probe")
async def health_check() -> dict:
    return {"status": "ok", "service": "ap-fraud-detection", "version": "1.0.0"}