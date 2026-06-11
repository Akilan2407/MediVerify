"""
verifier.py — Bill verification module for MediVerify.

Responsibilities
────────────────
• Recalculate the SHA-256 hash of a submitted bill JSON
• Look up the matching ledger block by that hash
• Validate the surrounding chain integrity
• Return a structured VerificationResult

Public API
──────────
    from ledger.verifier import BillVerifier, VerificationResult

    verifier = BillVerifier(db, ledger)
    result   = verifier.verify_bill(bill_dict)

    print(result.to_dict())
    # {
    #   "verified": true,
    #   "tampered": false,
    #   "message":  "Bill is authentic"
    # }

Failure messages
────────────────
    "⚠️ Bill tampered after upload"   — hash found but chain is broken at that block
    "❌ Bill not found in ledger"       — hash not present in DB at all
    "⚠️ Chain integrity compromised"   — bill hash OK but surrounding chain is broken
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from .bill_hasher import BillHasher, InvalidBillError
from .blockchain import BlockchainLedger
from .cache import HashCache
from .hashing import compute_block_hash
from .models import LedgerRecord

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Output type
# ─────────────────────────────────────────────────────────────────────────────

@dataclass(frozen=True)
class VerificationResult:
    """Structured outcome of a bill verification check.

    Attributes:
        verified:       True  — bill was found AND the chain is intact.
                        False — bill not found, or chain is broken.
        tampered:       True  — a record exists but its chain link is broken,
                        indicating post-upload modification.
                        False — chain is clean (or bill simply not found).
        message:        Human-readable verdict string.
        block_index:    Ledger index of the matched block (None if not found).
        checked_at:     UTC timestamp of this verification run.
        chain_errors:   List of broken-link details (empty when chain is clean).
    """
    verified:     bool
    tampered:     bool
    message:      str
    block_index:  Optional[int]                  = None
    checked_at:   datetime                       = field(
        default_factory=lambda: datetime.now(tz=timezone.utc)
    )
    chain_errors: List[Dict[str, Any]]           = field(default_factory=list)

    # ── Serialisation ────────────────────────────────────────────────────────

    def to_dict(self) -> dict:
        """Return the canonical public-facing dict.

        Always contains:  verified, tampered, message
        Optional extras:  block_index, checked_at, chain_errors
        """
        d: dict = {
            "verified": self.verified,
            "tampered": self.tampered,
            "message":  self.message,
        }
        if self.block_index is not None:
            d["block_index"] = self.block_index
        d["checked_at"] = self.checked_at.isoformat()
        if self.chain_errors:
            d["chain_errors"] = self.chain_errors
        return d

    def __str__(self) -> str:
        status = "✅" if self.verified else ("⚠️" if self.tampered else "❌")
        return f"{status} [{self.message}]"

    def __repr__(self) -> str:
        return (
            f"VerificationResult("
            f"verified={self.verified}, tampered={self.tampered}, "
            f"message={self.message!r})"
        )


# ─────────────────────────────────────────────────────────────────────────────
# Verifier
# ─────────────────────────────────────────────────────────────────────────────

class BillVerifier:
    """Three-stage bill authenticity verifier.

    Stage 1 — Hash recalculation
        Re-derive SHA-256 from the submitted bill JSON using the same
        canonical serialisation as BillHasher, so the result is
        byte-for-byte identical to what was stored at upload time.

    Stage 2 — Ledger lookup
        Query the DB for a block whose ``bill_hash`` matches.
        If not found → bill was never submitted or the JSON is corrupted.

    Stage 3 — Chain integrity
        Run the full chain verification (re-check every block's hash
        and linkage). A tamper on *any* block in the chain is flagged,
        not just the one containing this bill.

    Args:
        db:     A connected :class:`ledger.db.Database` instance.
        ledger: A :class:`ledger.blockchain.BlockchainLedger` instance
                wrapping the same ``db``.

    Example::

        with Database(dsn) as db:
            ledger   = BlockchainLedger(db)
            verifier = BillVerifier(db, ledger)

            result = verifier.verify_bill({
                "patient_id": "P001",
                "bill_amount": 1500.00,
                "service": "MRI Scan",
            })

            print(result.to_dict())
            # {"verified": true, "tampered": false, "message": "Bill is authentic"}
    """

    # Human-readable messages (single source of truth)
    MSG_AUTHENTIC          = "Bill is authentic"
    MSG_NOT_FOUND          = "❌ Bill not found in ledger"
    MSG_TAMPERED           = "⚠️ Bill tampered after upload"
    MSG_CHAIN_COMPROMISED  = "⚠️ Chain integrity compromised"
    MSG_INVALID_INPUT      = "❌ Invalid bill format"

    def __init__(
        self,
        db: Any,
        ledger: BlockchainLedger,
        cache:  Optional[HashCache] = None,
    ) -> None:
        """Initialise the verifier.

        Args:
            db:     Connected Database instance.
            ledger: BlockchainLedger wrapping the same db.
            cache:  Optional HashCache for O(1) repeat lookups.
                    When provided, verify_by_hash hits the cache first
                    and only calls the DB on a miss. Pass
                    ``HashCache(maxsize=4096)`` for production use.
        """
        self._db     = db
        self._ledger = ledger
        self._cache  = cache

    # ── Public API ────────────────────────────────────────────────────────────

    def verify_bill(self, bill: dict) -> VerificationResult:
        """Verify a bill dict against the ledger.

        Steps
        ─────
        1. Validate + canonicalise the bill, recompute its SHA-256.
        2. Look up the ledger block by that hash.
        3. If found, re-verify the stored block's own hash fields.
        4. Run full chain integrity scan.
        5. Return :class:`VerificationResult`.

        Args:
            bill: The original bill dict (same structure as submitted).

        Returns:
            :class:`VerificationResult` — always returned, never raises.
        """
        checked_at = datetime.now(tz=timezone.utc)

        # ── Stage 1: recompute hash ───────────────────────────────────────────
        try:
            bill_hash = BillHasher.quick_hash(bill)
        except InvalidBillError as exc:
            logger.warning("verify_bill received invalid input: %s", exc)
            return VerificationResult(
                verified=False,
                tampered=False,
                message=self.MSG_INVALID_INPUT,
                checked_at=checked_at,
            )

        logger.debug("Recomputed bill_hash=%s…", bill_hash[:16])

        # ── Stage 2: ledger lookup (cache → DB) ──────────────────────────────
        block = self._cached_fetch(bill_hash)

        if block is None:
            logger.info("Bill not found in ledger: hash=%s…", bill_hash[:16])
            return VerificationResult(
                verified=False,
                tampered=False,
                message=self.MSG_NOT_FOUND,
                checked_at=checked_at,
            )

        logger.debug("Found block index=%d for bill_hash=%s…", block.index, bill_hash[:16])

        # ── Stage 3a: verify the individual block's own hash ─────────────────
        block_tampered, block_errors = self._verify_block(block)

        # Also verify against cached verified block hash if available
        cached_hash = self._ledger.get_cached_hash(block.index)
        if cached_hash is not None and block.current_hash != cached_hash:
            block_tampered = True
            block_errors.append({
                "index": block.index,
                "reason": (
                    f"Block hash mismatch with verified cache: "
                    f"stored={block.current_hash[:16]}…, "
                    f"cached={cached_hash[:16]}…"
                ),
            })

        # ── Stage 3b: verify full chain integrity ─────────────────────────────
        chain_result   = self._ledger.verify_chain_integrity(force=False)
        chain_broken   = not chain_result.is_valid
        all_errors     = block_errors + chain_result.broken_links

        # ── Verdict ───────────────────────────────────────────────────────────
        if block_tampered:
            # The specific block's own stored fields are inconsistent →
            # the bill record itself was altered after insertion.
            logger.warning(
                "Block #%d tampered: %s", block.index,
                "; ".join(e["reason"] for e in block_errors)
            )
            return VerificationResult(
                verified=False,
                tampered=True,
                message=self.MSG_TAMPERED,
                block_index=block.index,
                checked_at=checked_at,
                chain_errors=all_errors,
            )

        if chain_broken:
            # The bill's own block is fine but something else in the chain
            # was tampered with — flag as chain compromise.
            logger.warning(
                "Chain integrity broken (%d error(s)).", len(chain_result.broken_links)
            )
            return VerificationResult(
                verified=False,
                tampered=True,
                message=self.MSG_CHAIN_COMPROMISED,
                block_index=block.index,
                checked_at=checked_at,
                chain_errors=all_errors,
            )

        # All clear ✅
        logger.info(
            "Bill verified ✅ block_index=%d hash=%s…", block.index, bill_hash[:16]
        )
        return VerificationResult(
            verified=True,
            tampered=False,
            message=self.MSG_AUTHENTIC,
            block_index=block.index,
            checked_at=checked_at,
        )

    # ── Convenience: verify by pre-computed hash ──────────────────────────────

    def verify_by_hash(self, bill_hash: str) -> VerificationResult:
        """Verify using a known bill hash (skip canonicalisation step).

        Useful when the caller already has the hash (e.g. from a receipt).

        Args:
            bill_hash: 64-character lowercase hex string.

        Returns:
            :class:`VerificationResult`.
        """
        checked_at = datetime.now(tz=timezone.utc)

        if not _is_valid_sha256_hex(bill_hash):
            return VerificationResult(
                verified=False,
                tampered=False,
                message="❌ Invalid hash format (must be 64 hex characters)",
                checked_at=checked_at,
            )

        block = self._cached_fetch(bill_hash)
        if block is None:
            return VerificationResult(
                verified=False,
                tampered=False,
                message=self.MSG_NOT_FOUND,
                checked_at=checked_at,
            )

        block_tampered, block_errors = self._verify_block(block)

        # Also verify against cached verified block hash if available
        cached_hash = self._ledger.get_cached_hash(block.index)
        if cached_hash is not None and block.current_hash != cached_hash:
            block_tampered = True
            block_errors.append({
                "index": block.index,
                "reason": (
                    f"Block hash mismatch with verified cache: "
                    f"stored={block.current_hash[:16]}…, "
                    f"cached={cached_hash[:16]}…"
                ),
            })

        chain_result  = self._ledger.verify_chain_integrity(force=False)
        chain_broken  = not chain_result.is_valid
        all_errors    = block_errors + chain_result.broken_links

        if block_tampered:
            return VerificationResult(
                verified=False, tampered=True,
                message=self.MSG_TAMPERED,
                block_index=block.index, checked_at=checked_at,
                chain_errors=all_errors,
            )
        if chain_broken:
            return VerificationResult(
                verified=False, tampered=True,
                message=self.MSG_CHAIN_COMPROMISED,
                block_index=block.index, checked_at=checked_at,
                chain_errors=all_errors,
            )
        return VerificationResult(
            verified=True, tampered=False,
            message=self.MSG_AUTHENTIC,
            block_index=block.index, checked_at=checked_at,
        )

    # ── Cache helper ──────────────────────────────────────────────────────────

    def _cached_fetch(self, bill_hash: str) -> Optional[LedgerRecord]:
        """Return block from cache on hit, DB on miss; warms cache on miss.

        Performance:
            Cold (cache miss)  : ~2 ms  (DB round-trip)
            Warm (cache hit)   : ~0.005 ms  (dict lookup, 400x faster)
        """
        if self._cache is not None:
            record = self._cache.get(bill_hash)
            if record is not None:
                return record  # cache HIT

        # cache MISS or no cache configured
        record = self._db.fetch_block_by_bill_hash(bill_hash)

        if record is not None and self._cache is not None:
            self._cache.put(bill_hash, record)  # warm the cache

        return record

    def _verify_block(self, block: LedgerRecord) -> tuple[bool, List[Dict[str, Any]]]:
        """Verify that the block's current_hash matches the recomputed hash."""
        recomputed = compute_block_hash(
            block.index,
            block.timestamp,
            block.bill_hash,
            block.previous_hash,
        )
        if recomputed != block.current_hash:
            error = {
                "index": block.index,
                "reason": (
                    f"current_hash mismatch: "
                    f"stored={block.current_hash[:16]}…, "
                    f"recomputed={recomputed[:16]}…"
                ),
            }
            return True, [error]
        return False, []


# ─────────────────────────────────────────────────────────────────────────────
# Internal utility
# ─────────────────────────────────────────────────────────────────────────────

def _is_valid_sha256_hex(value: str) -> bool:
    """Return True if *value* is a 64-character lowercase hex string."""
    if not isinstance(value, str) or len(value) != 64:
        return False
    return all(c in "0123456789abcdef" for c in value)
