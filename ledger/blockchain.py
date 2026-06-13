"""
blockchain.py — Core BlockchainLedger class.

Responsibilities
────────────────
• add_record(data)        — hash the payload, build a new block, persist it
• verify_chain_integrity() — re-compute hashes and confirm linkage
• detect_tampering()      — returns a structured report of any broken links
"""
from __future__ import annotations

import logging
import threading
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from .db import Database
from .hashing import GENESIS_HASH, compute_block_hash
from .bill_hasher import BillHasher
from .models import LedgerRecord


logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Result types (avoid bare dicts in production code)
# ---------------------------------------------------------------------------

@dataclass
class IntegrityResult:
    """Outcome of a full chain-integrity scan."""
    is_valid: bool
    total_blocks: int
    broken_links: List[Dict[str, Any]] = field(default_factory=list)
    error_message: Optional[str] = None

    def __str__(self) -> str:
        if self.is_valid:
            return f"✅ Chain VALID — {self.total_blocks} block(s) verified."
        broken = "\n".join(
            f"  Block #{b['index']}: {b['reason']}" for b in self.broken_links
        )
        return (
            f"❌ Chain INVALID — {len(self.broken_links)} broken link(s) "
            f"in {self.total_blocks} block(s):\n{broken}"
        )


@dataclass
class TamperReport:
    """Structured report returned by detect_tampering()."""
    tampered: bool
    suspicious_blocks: List[Dict[str, Any]] = field(default_factory=list)

    def __str__(self) -> str:
        if not self.tampered:
            return "✅ No tampering detected."
        lines = [f"🚨 Tampering detected in {len(self.suspicious_blocks)} block(s):"]
        for b in self.suspicious_blocks:
            lines.append(f"  Block #{b['index']}: {b['reason']}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Main class
# ---------------------------------------------------------------------------

class BlockchainLedger:
    """Append-only, hash-linked ledger backed by PostgreSQL.

    Usage
    -----
    >>> db = Database("postgresql://user:pass@localhost/medverify")
    >>> ledger = BlockchainLedger(db)
    >>> ledger.add_record({"patient_id": "P001", "bill_amount": 1500.00})
    >>> print(ledger.verify_chain_integrity())
    """

    def __init__(self, db: Database) -> None:
        self._db = db
        # Application-level lock to prevent TOCTOU race condition in add_record.
        # (BUG-012 fix: concurrent calls could fetch the same tip index and then
        #  one insert would silently fail with ON CONFLICT DO NOTHING.)
        self._write_lock = threading.Lock()
        # Incremental verification cache
        self._last_verified_index: int = -1
        self._last_verified_hash: str = ""
        self._verified_chain_valid: bool = True
        self._verified_blocks_cache: Dict[int, str] = {} # index -> current_hash
        self._cached_broken_links: List[Dict[str, Any]] = []

    def get_cached_hash(self, index: int) -> Optional[str]:
        """Return the verified hash for a given block index, or None if not cached/verified."""
        return self._verified_blocks_cache.get(index)

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def add_record(self, data: Any) -> LedgerRecord:
        """Append a new block to the chain (thread-safe).

        Args:
            data: Any JSON-serialisable value (dict, str, list, …).
                  The SHA-256 of this payload becomes *bill_hash*.

        Returns:
            The newly created :class:`LedgerRecord`.

        Raises:
            RuntimeError: If the insert conflicts (should never happen
                          in normal operation — signals a DB issue).
        """
        with self._write_lock:  # BUG-012 fix: serialise concurrent inserts
            return self._add_record_locked(data)

    def _add_record_locked(self, data: Any) -> LedgerRecord:
        """Internal implementation — caller MUST hold self._write_lock."""
        # 1. Derive bill_hash from raw payload using the same canonicaliser as
        #    BillHasher / BillVerifier so hashes are consistent end-to-end.
        #    (BUG-013 fix: was hash_payload(data) which used plain json.dumps
        #     without float normalisation, producing different hashes from the
        #     verify path for payloads containing floats.)
        if isinstance(data, dict):
            bill_hash = BillHasher.quick_hash(data)
        else:
            # Non-dict payloads (str/bytes) fall back to hash_payload behaviour
            from .hashing import hash_payload
            bill_hash = hash_payload(data)


        # 2. Fetch chain tip to get previous_hash and next index
        tip = self._db.fetch_latest_block()
        if tip is None:
            # Genesis block
            index = 0
            previous_hash = GENESIS_HASH
        else:
            index = tip.index + 1
            previous_hash = tip.current_hash

        # 3. Timestamp (UTC, microsecond precision)
        timestamp = datetime.now(tz=timezone.utc)

        # 4. Compute deterministic block hash
        current_hash = compute_block_hash(index, timestamp, bill_hash, previous_hash)

        # 5. Build the immutable record
        record = LedgerRecord(
            index=index,
            timestamp=timestamp,
            bill_hash=bill_hash,
            previous_hash=previous_hash,
            current_hash=current_hash,
        )

        # 6. Persist
        inserted = self._db.insert_block(record)
        if not inserted:
            raise RuntimeError(
                f"Block at index {index} already exists — possible race condition."
            )

        logger.info("✔ Block #%d added. current_hash=%s…", index, current_hash[:16])

        # Update cache if it is in a clean state
        if self._verified_chain_valid and (self._last_verified_index == index - 1 or (index == 0 and self._last_verified_index == -1)):
            self._last_verified_index = index
            self._last_verified_hash = current_hash
            self._verified_blocks_cache[index] = current_hash

        return record

    # ------------------------------------------------------------------

    def verify_chain_integrity(self, force: bool = True) -> IntegrityResult:
        """Verify the integrity of the blockchain ledger.

        If force=False, performs an incremental validation starting from the
        last verified tip block, which is extremely efficient (O(1) in the common case).
        If force=True, runs a full O(N) scan from scratch (required for audits).
        """
        # Get chain tip first to see if anything changed or if the chain is empty
        tip = self._db.fetch_latest_block()
        if tip is None:
            # Chain is empty
            self._last_verified_index = -1
            self._last_verified_hash = ""
            self._verified_chain_valid = True
            self._verified_blocks_cache.clear()
            self._cached_broken_links.clear()
            return IntegrityResult(is_valid=True, total_blocks=0)

        # ── Case 1: Incremental check (force=False) ──
        if not force and self._verified_chain_valid and self._last_verified_index >= 0:
            # Verify the tip block's own hash to ensure it hasn't been tampered with
            tip_recomputed = compute_block_hash(
                tip.index,
                tip.timestamp,
                tip.bill_hash,
                tip.previous_hash,
            )
            if tip_recomputed != tip.current_hash:
                broken = [{
                    "index": tip.index,
                    "reason": f"current_hash mismatch at tip: stored={tip.current_hash[:16]}…, recomputed={tip_recomputed[:16]}…",
                }]
                self._verified_chain_valid = False
                self._cached_broken_links = broken
                return IntegrityResult(
                    is_valid=False,
                    total_blocks=tip.index + 1,
                    broken_links=broken,
                )

            # Check if the tip in the DB matches our cached tip index and hash
            if tip.index == self._last_verified_index and tip.current_hash == self._last_verified_hash:
                # The tip is unchanged, so the entire cached chain is valid!
                return IntegrityResult(
                    is_valid=True,
                    total_blocks=tip.index + 1,
                    broken_links=[],
                )
            
            # If the tip index is ahead of our cache, incrementally verify the new blocks
            if tip.index > self._last_verified_index:
                # Fetch new blocks since the last verified index
                new_blocks = self._db.fetch_blocks_since(self._last_verified_index)
                
                # We need the previous block's hash to check linkage.
                prev_hash = self._last_verified_hash
                broken: List[Dict[str, Any]] = []

                for block in new_blocks:
                    expected_idx = self._last_verified_index + 1
                    if block.index != expected_idx:
                        broken.append({
                            "index": block.index,
                            "reason": f"Non-sequential index: expected {expected_idx}, got {block.index}",
                        })
                        break
                    
                    if block.previous_hash != prev_hash:
                        broken.append({
                            "index": block.index,
                            "reason": f"previous_hash mismatch: expected {prev_hash[:16]}…, got {block.previous_hash[:16]}…",
                        })
                        break

                    recomputed = compute_block_hash(
                        block.index,
                        block.timestamp,
                        block.bill_hash,
                        block.previous_hash,
                    )
                    if recomputed != block.current_hash:
                        broken.append({
                            "index": block.index,
                            "reason": f"current_hash mismatch: stored={block.current_hash[:16]}…, recomputed={recomputed[:16]}…",
                        })
                        break

                    # Valid, update cache state
                    self._last_verified_index = block.index
                    self._last_verified_hash = block.current_hash
                    self._verified_blocks_cache[block.index] = block.current_hash
                    prev_hash = block.current_hash

                if not broken:
                    return IntegrityResult(
                        is_valid=True,
                        total_blocks=tip.index + 1,
                        broken_links=[],
                    )
                else:
                    self._verified_chain_valid = False
                    self._cached_broken_links = broken
                    return IntegrityResult(
                        is_valid=False,
                        total_blocks=tip.index + 1,
                        broken_links=broken,
                    )

        # ── Case 2: Full check (force=True, or cache is cold/invalid) ──
        blocks = self._db.fetch_all_blocks()
        n = len(blocks)
        if n == 0:
            self._last_verified_index = -1
            self._last_verified_hash = ""
            self._verified_chain_valid = True
            self._verified_blocks_cache.clear()
            self._cached_broken_links.clear()
            return IntegrityResult(is_valid=True, total_blocks=0)

        broken = []
        verified_cache = {}

        for i, block in enumerate(blocks):
            # --- Check 1: sequential indices ---
            if block.index != i:
                broken.append({
                    "index": block.index,
                    "reason": f"Non-sequential index: expected {i}, got {block.index}",
                })
                continue

            # --- Check 2: genesis previous_hash ---
            if i == 0 and block.previous_hash != GENESIS_HASH:
                broken.append({
                    "index": block.index,
                    "reason": f"Genesis block previous_hash mismatch: expected {GENESIS_HASH[:16]}…, got {block.previous_hash[:16]}…",
                })

            # --- Check 3: chain linkage ---
            if i > 0:
                expected_prev = blocks[i - 1].current_hash
                if block.previous_hash != expected_prev:
                    broken.append({
                        "index": block.index,
                        "reason": f"previous_hash mismatch: expected {expected_prev[:16]}…, got {block.previous_hash[:16]}…",
                    })

            # --- Check 4: recompute current_hash ---
            recomputed = compute_block_hash(
                block.index,
                block.timestamp,
                block.bill_hash,
                block.previous_hash,
            )
            if recomputed != block.current_hash:
                broken.append({
                    "index": block.index,
                    "reason": f"current_hash mismatch: stored={block.current_hash[:16]}…, recomputed={recomputed[:16]}…",
                })

            if not broken:
                verified_cache[block.index] = block.current_hash

        is_valid = len(broken) == 0
        self._verified_chain_valid = is_valid
        self._cached_broken_links = broken

        if is_valid:
            self._last_verified_index = blocks[-1].index
            self._last_verified_hash = blocks[-1].current_hash
            self._verified_blocks_cache = verified_cache
        else:
            # Cache is invalidated
            self._verified_blocks_cache.clear()

        return IntegrityResult(
            is_valid=is_valid,
            total_blocks=n,
            broken_links=broken,
        )

    # ------------------------------------------------------------------

    def detect_tampering(self) -> TamperReport:
        """High-level tampering detector built on top of verify_chain_integrity().

        Internally calls verify_chain_integrity(); broken links are reported
        as *suspicious_blocks*.

        Returns:
            :class:`TamperReport` indicating whether the chain has been altered.
        """
        result = self.verify_chain_integrity()
        return TamperReport(
            tampered=not result.is_valid,
            suspicious_blocks=result.broken_links,
        )

    # ------------------------------------------------------------------
    # Convenience helpers
    # ------------------------------------------------------------------

    def get_block(self, index: int) -> Optional[LedgerRecord]:
        """Fetch a single block by its index. Returns None if not found."""
        return self._db.fetch_block_by_index(index)

    def get_latest_block(self) -> Optional[LedgerRecord]:
        """Return the most recent block, or None if the chain is empty."""
        return self._db.fetch_latest_block()

    def chain_length(self) -> int:
        """Return total number of blocks currently in the ledger.

        Delegates to db.chain_length() which uses COUNT(*) — O(1) via
        the primary-key index, faster than fetching the latest block.
        """
        return self._db.chain_length()
