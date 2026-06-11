"""
config.py — Central configuration via environment variables.

Copy .env.example → .env and fill in your PostgreSQL credentials.
"""
from __future__ import annotations

import os
import logging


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


def configure_logging(level: str = "INFO") -> None:
    logging.basicConfig(
        level=getattr(logging, level.upper(), logging.INFO),
        format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%S",
    )
