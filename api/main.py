"""
api/main.py — FastAPI application factory.

Startup sequence:
  1. Load .env (python-dotenv)
  2. Configure structured logging
  3. Connect to PostgreSQL (shared singleton on app.state)
  4. Register middleware, routers, and exception handlers
  5. Expose OpenAPI docs at /docs and /redoc

Shutdown sequence:
  1. Close the database connection gracefully
"""
from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager
from typing import AsyncGenerator, List

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

# Load .env before anything else
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from ledger.audit import AuditLogger
from ledger.blockchain import BlockchainLedger
from ledger.cache import HashCache
from ledger.config import configure_logging, get_dsn
from ledger.db import Database
from ledger.verifier import BillVerifier

from api.middleware import RequestLoggingMiddleware
from api.routers import ledger as ledger_router
from api.routers import audit as audit_router
from api.routers import users as users_router
from api.routers import claims as claims_router

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Lifespan (replaces deprecated on_event)
# ─────────────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Manage application-wide resources."""
    configure_logging(os.getenv("LEDGER_LOG_LEVEL", "INFO"))
    logger.info("🚀 MediVerify API starting up …")

    dsn = get_dsn()
    logger.info("Connecting to PostgreSQL @ %s", dsn.split("@")[-1])  # mask creds

    db = Database(dsn)
    db.connect()

    cache         = HashCache(maxsize=4096)
    ledger        = BlockchainLedger(db)
    verifier      = BillVerifier(db, ledger, cache)
    audit_logger  = AuditLogger(db)

    # Attach to app.state so dependencies can retrieve them
    app.state.db           = db
    app.state.ledger       = ledger
    app.state.verifier     = verifier
    app.state.audit_logger = audit_logger

    logger.info("✅ Connected. Ledger length = %d block(s).", ledger.chain_length())

    yield  # ← application runs here

    logger.info("🛑 MediVerify API shutting down …")
    db.close()
    logger.info("Database connection closed.")


# ─────────────────────────────────────────────────────────────────────────────
# App factory
# ─────────────────────────────────────────────────────────────────────────────

def create_app() -> FastAPI:
    app = FastAPI(
        title="MediVerify Ledger API",
        description=(
            "Append-only blockchain ledger for medical bill verification.\n\n"
            "## Endpoints\n"
            "| Method | Path | Purpose |\n"
            "|--------|------|---------|\n"
            "| POST   | `/ledger/add`            | Hash and store a bill |\n"
            "| GET    | `/ledger/verify/{hash}`  | Verify bill authenticity |\n"
            "| GET    | `/ledger/audit`           | Full chain integrity audit |\n"
            "| GET    | `/audit/report`           | Deep-scan integrity report |\n"
            "| GET    | `/audit/log`              | Paginated audit event trail |\n"
        ),
        version="1.0.0",
        contact={"name": "MediVerify Team"},
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # ── Middleware ────────────────────────────────────────────────────────────
    # BUG-007 FIX: Cannot combine allow_origins=["*"] with allow_credentials=True.
    # Load explicit allowed origins from environment; fall back to localhost dev origins.
    _origins_env = os.getenv("FRONTEND_ORIGINS", "")
    allowed_origins: List[str] = (
        [o.strip() for o in _origins_env.split(",") if o.strip()]
        if _origins_env
        else ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"]
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RequestLoggingMiddleware)

    # ── Routers ───────────────────────────────────────────────────────────────
    app.include_router(ledger_router.router)
    app.include_router(audit_router.router)
    app.include_router(users_router.router, prefix="/api")
    app.include_router(claims_router.router, prefix="/api")

    # ── Exception handlers ────────────────────────────────────────────────────
    _register_exception_handlers(app)

    return app


# ─────────────────────────────────────────────────────────────────────────────
# Exception handlers
# ─────────────────────────────────────────────────────────────────────────────

def _register_exception_handlers(app: FastAPI) -> None:

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        """Return a clean 422 body instead of FastAPI's verbose default."""
        logger.warning("Validation error on %s: %s", request.url.path, exc.errors())
        first = exc.errors()[0] if exc.errors() else {}
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "error":  "Validation error",
                "detail": first.get("msg", "Invalid input"),
                "code":   422,
            },
        )

    @app.exception_handler(Exception)
    async def generic_error_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        """Catch-all: log the full traceback, return a safe 500."""
        logger.error(
            "Unhandled exception on %s %s: %s",
            request.method, request.url.path, exc,
            exc_info=True,
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error":  "Internal server error",
                "detail": "An unexpected error occurred. Please try again later.",
                "code":   500,
            },
        )


# ─────────────────────────────────────────────────────────────────────────────
# ASGI entry point
# ─────────────────────────────────────────────────────────────────────────────

app = create_app()
