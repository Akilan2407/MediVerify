"""
config.py — Central configuration via environment variables.

Copy .env.example → .env and fill in your PostgreSQL credentials.

Logging formats
---------------
  LEDGER_LOG_FORMAT=text  (default) → human-readable lines
  LEDGER_LOG_FORMAT=json            → structured JSON lines, one per record.
                                      Suitable for Loki / Datadog / CloudWatch.
"""
from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timezone


# ── JSON log formatter ─────────────────────────────────────────────────────────

class _JsonFormatter(logging.Formatter):
    """Emit one compact JSON object per log record.

    Fields emitted:
        ts      — ISO-8601 UTC timestamp
        level   — DEBUG | INFO | WARNING | ERROR | CRITICAL
        logger  — logger name (e.g. ``api.access``)
        msg     — formatted log message
        exc     — formatted traceback (only when exc_info is set)
    """

    def format(self, record: logging.LogRecord) -> str:
        obj: dict = {
            "ts":     datetime.now(timezone.utc).isoformat(),
            "level":  record.levelname,
            "logger": record.name,
            "msg":    record.getMessage(),
        }
        if record.exc_info:
            obj["exc"] = self.formatException(record.exc_info)
        if record.stack_info:
            obj["stack"] = self.formatStack(record.stack_info)
        return json.dumps(obj, ensure_ascii=False)


# ── Public helpers ─────────────────────────────────────────────────────────────

def get_dsn() -> str:
    """Build the PostgreSQL DSN from environment variables.

    Priority order:
    1. LEDGER_DATABASE_URL   (full DSN — takes precedence)
    2. Individual LEDGER_DB_* variables
    """
    full_url = os.getenv("LEDGER_DATABASE_URL")
    if full_url:
        return full_url

    host     = os.getenv("LEDGER_DB_HOST",     "localhost")
    port     = os.getenv("LEDGER_DB_PORT",     "5432")
    name     = os.getenv("LEDGER_DB_NAME",     "medverify")
    user     = os.getenv("LEDGER_DB_USER",     "postgres")
    password = os.getenv("LEDGER_DB_PASSWORD", "")

    return f"postgresql://{user}:{password}@{host}:{port}/{name}"


def configure_logging(level: str = "INFO", fmt: str | None = None) -> None:
    """Configure the root logger.

    Args:
        level: Log level string (DEBUG/INFO/WARNING/ERROR/CRITICAL).
               Also read from the ``LEDGER_LOG_LEVEL`` environment variable.
        fmt:   Log format — ``"text"`` (default) or ``"json"``.
               Also read from the ``LEDGER_LOG_FORMAT`` environment variable.
               Pass ``None`` to auto-detect from the environment.
    """
    # Resolve level and format (env vars take precedence over arguments)
    resolved_level = os.getenv("LEDGER_LOG_LEVEL", level).upper()
    resolved_fmt   = (os.getenv("LEDGER_LOG_FORMAT", fmt or "text")).lower()

    handler = logging.StreamHandler()

    if resolved_fmt == "json":
        handler.setFormatter(_JsonFormatter())
    else:
        handler.setFormatter(logging.Formatter(
            fmt="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
            datefmt="%Y-%m-%dT%H:%M:%S",
        ))

    root = logging.getLogger()
    root.setLevel(getattr(logging, resolved_level, logging.INFO))
    # Replace any existing handlers to avoid duplicate output
    root.handlers.clear()
    root.addHandler(handler)
