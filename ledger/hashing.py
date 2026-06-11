"""
hashing.py — Deterministic SHA-256 helpers used by the ledger.
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime


GENESIS_HASH = "0" * 64  # canonical sentinel for the first block


def hash_payload(data: dict | str | bytes) -> str:
    """Return SHA-256 hex-digest of *data*.

    Accepts:
    - dict  → serialised with sorted keys (deterministic)
    - str   → encoded as UTF-8
    - bytes → used as-is
    """
    if isinstance(data, dict):
        raw = json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode()
    elif isinstance(data, str):
        raw = data.encode("utf-8")
    elif isinstance(data, bytes):
        raw = data
    else:
        raise TypeError(f"Unsupported payload type: {type(data)}")

    return hashlib.sha256(raw).hexdigest()


def compute_block_hash(
    index: int,
    timestamp: datetime,
    bill_hash: str,
    previous_hash: str,
) -> str:
    """Compute the *current_hash* for a block.

    The canonical string that is hashed is:
        '<index>|<iso-timestamp>|<bill_hash>|<previous_hash>'

    Using a pipe delimiter avoids any ambiguity between fields.
    """
    canonical = f"{index}|{timestamp.isoformat()}|{bill_hash}|{previous_hash}"
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()
