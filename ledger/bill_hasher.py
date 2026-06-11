"""
bill_hasher.py — Standalone bill hashing module.

Responsibilities
────────────────
• Canonicalise a bill JSON (deep sort, no floats ambiguity)
• Produce a deterministic SHA-256 hash
• Return a structured HashResult(hash, timestamp)
• Reject duplicate bills already stored in the ledger

Public API
──────────
    from ledger.bill_hasher import BillHasher, HashResult, DuplicateBillError

    hasher = BillHasher(db)                         # db is optional
    result = hasher.hash_bill({"patient": "P001"})  # → HashResult
    print(result.to_dict())
    # {"hash": "a3f…", "timestamp": "2024-01-01T00:00:00+00:00"}
"""
from __future__ import annotations

import hashlib
import json
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Optional

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────────────────────────────────────
# Exceptions
# ──────────────────────────────────────────────────────────────────────────────

class DuplicateBillError(ValueError):
    """Raised when a bill with the same hash already exists in the ledger."""

    def __init__(self, bill_hash: str) -> None:
        self.bill_hash = bill_hash
        super().__init__(
            f"Duplicate bill detected — hash {bill_hash[:16]}… already exists in the ledger."
        )


class InvalidBillError(TypeError):
    """Raised when the input cannot be serialised to a canonical JSON object."""

    def __init__(self, detail: str) -> None:
        super().__init__(f"Invalid bill payload: {detail}")


# ──────────────────────────────────────────────────────────────────────────────
# Output type
# ──────────────────────────────────────────────────────────────────────────────

@dataclass(frozen=True)
class HashResult:
    """The output produced by :class:`BillHasher`.

    Attributes:
        hash:      64-character lowercase hex SHA-256 digest of the canonical bill.
        timestamp: UTC datetime at which the hash was computed.
        canonical: The exact JSON string that was hashed (useful for audit logs).
    """
    hash: str
    timestamp: datetime
    canonical: str          # the exact bytes that were hashed

    # ── Serialisation ────────────────────────────────────────────────────────

    def to_dict(self) -> dict:
        """Return the public-facing dict (hash + timestamp only)."""
        return {
            "hash":      self.hash,
            "timestamp": self.timestamp.isoformat(),
        }

    def to_full_dict(self) -> dict:
        """Return full dict including the canonical string (for debugging/audit)."""
        return {
            "hash":      self.hash,
            "timestamp": self.timestamp.isoformat(),
            "canonical": self.canonical,
        }

    def __repr__(self) -> str:
        return f"HashResult(hash={self.hash[:16]}…, timestamp={self.timestamp.isoformat()})"


# ──────────────────────────────────────────────────────────────────────────────
# Core hasher
# ──────────────────────────────────────────────────────────────────────────────

class BillHasher:
    """Deterministic, duplicate-aware SHA-256 hasher for bill JSON payloads.

    Args:
        db: Optional database instance (``ledger.db.Database``).
            When provided, :meth:`hash_bill` checks for duplicates before
            returning. Pass ``None`` (or omit) to skip duplicate checking —
            useful in unit tests or offline scenarios.

    Example::

        with Database(dsn) as db:
            hasher = BillHasher(db)
            result = hasher.hash_bill({
                "patient_id": "P001",
                "bill_amount": 1500.00,
                "service": "MRI Scan",
            })
            print(result.to_dict())
            # {"hash": "a3f4…", "timestamp": "2024-01-01T12:00:00+00:00"}
    """

    def __init__(self, db: Optional[Any] = None) -> None:
        self._db = db  # duck-typed: needs bill_hash_exists(hash) → bool

    # ── Public ───────────────────────────────────────────────────────────────

    def hash_bill(
        self,
        bill: dict,
        *,
        allow_duplicates: bool = False,
    ) -> HashResult:
        """Hash a bill JSON and optionally guard against duplicates.

        Steps
        ─────
        1. Validate — must be a non-empty dict.
        2. Canonicalise — ``json.dumps(sorted_keys=True, separators=(',', ':'))``
           + deep-sort any nested structures for full determinism.
        3. Hash — SHA-256 of the UTF-8-encoded canonical string.
        4. Duplicate check — if ``self._db`` is set and ``allow_duplicates``
           is False, raise :class:`DuplicateBillError` on collision.
        5. Return :class:`HashResult`.

        Args:
            bill:             A ``dict`` representing the bill payload.
            allow_duplicates: If ``True``, skip the duplicate check even when
                              a database is configured. Defaults to ``False``.

        Returns:
            :class:`HashResult` with ``hash`` and ``timestamp`` fields.

        Raises:
            InvalidBillError:   Input is not a non-empty dict.
            DuplicateBillError: A record with the same hash already exists.
        """
        # ── Step 1: validate ─────────────────────────────────────────────────
        self._validate(bill)

        # ── Step 2: canonicalise ─────────────────────────────────────────────
        canonical = self._canonicalise(bill)

        # ── Step 3: hash ─────────────────────────────────────────────────────
        bill_hash = self._sha256(canonical)
        timestamp = datetime.now(tz=timezone.utc)

        logger.debug("Canonical: %s", canonical[:120])
        logger.debug("SHA-256  : %s", bill_hash)

        # ── Step 4: duplicate guard ───────────────────────────────────────────
        if not allow_duplicates and self._db is not None:
            if self._db.bill_hash_exists(bill_hash):
                logger.warning("Duplicate bill rejected: %s…", bill_hash[:16])
                raise DuplicateBillError(bill_hash)

        # ── Step 5: return result ─────────────────────────────────────────────
        result = HashResult(hash=bill_hash, timestamp=timestamp, canonical=canonical)
        logger.info("Bill hashed → %s… at %s", bill_hash[:16], timestamp.isoformat())
        return result

    # ── Stateless helpers (also usable standalone) ───────────────────────────

    @staticmethod
    def canonicalise(bill: dict) -> str:
        """Public static wrapper — canonicalise without instantiating the class."""
        BillHasher._validate(bill)
        return BillHasher._canonicalise(bill)

    @staticmethod
    def quick_hash(bill: dict) -> str:
        """Return just the hex hash string (no timestamp, no DB check)."""
        BillHasher._validate(bill)
        canonical = BillHasher._canonicalise(bill)
        return BillHasher._sha256(canonical)

    # ── Private helpers ───────────────────────────────────────────────────────

    @staticmethod
    def _validate(bill: Any) -> None:
        if not isinstance(bill, dict):
            raise InvalidBillError(f"expected dict, got {type(bill).__name__}")
        if not bill:
            raise InvalidBillError("bill must not be empty")

    @staticmethod
    def _canonicalise(obj: Any) -> str:
        """Recursively sort all dict keys and serialise to compact JSON.

        Rules
        ─────
        - dict  → keys sorted lexicographically (recursive)
        - list  → order preserved (lists are ordered by definition)
        - float → serialised with full precision via repr() to avoid
                  IEEE-754 rounding differences across platforms
        - str   → passed as-is (no normalisation, callers must normalise case
                  before hashing if case-insensitivity is desired)

        The output uses ``separators=(',', ':')`` (no spaces) for maximum
        compactness and to eliminate any whitespace ambiguity.
        """
        normalised = BillHasher._normalise(obj)
        return json.dumps(normalised, sort_keys=True, separators=(",", ":"), ensure_ascii=True)

    @staticmethod
    def _normalise(obj: Any) -> Any:
        """Recursively normalise values so JSON serialisation is deterministic."""
        if isinstance(obj, dict):
            return {k: BillHasher._normalise(v) for k in sorted(obj.keys()) for v in [obj[k]]}
        if isinstance(obj, (list, tuple)):
            return [BillHasher._normalise(v) for v in obj]
        if isinstance(obj, float):
            # Use repr to preserve exact IEEE-754 value; avoids 1.1 → 1.1000000000000001
            return float(repr(obj))
        return obj

    @staticmethod
    def _sha256(canonical: str) -> str:
        return hashlib.sha256(canonical.encode("utf-8")).hexdigest()
