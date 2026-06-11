"""
models.py — Pydantic data model for a single ledger record.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass(frozen=True)
class LedgerRecord:
    """Immutable representation of one block in the chain."""

    index: int
    timestamp: datetime
    bill_hash: str          # SHA-256 of the raw payload
    previous_hash: str      # hash of the previous block's current_hash
    current_hash: str       # SHA-256( index + timestamp + bill_hash + previous_hash )

    def to_dict(self) -> dict:
        return {
            "index": self.index,
            "timestamp": self.timestamp.isoformat(),
            "bill_hash": self.bill_hash,
            "previous_hash": self.previous_hash,
            "current_hash": self.current_hash,
        }

    def __repr__(self) -> str:
        return (
            f"LedgerRecord(index={self.index}, "
            f"timestamp={self.timestamp.isoformat()}, "
            f"current_hash={self.current_hash[:16]}…)"
        )
