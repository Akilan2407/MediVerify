"""
ledger/cache.py — Thread-safe LRU hash cache with statistics.

Eliminates redundant DB round-trips for repeated bill lookups.

Architecture
────────────
    BillVerifier.verify_by_hash(h)
        │
        ├─► HashCache.get(h)   ← hit: return immediately (no DB)
        │
        └─► Database.fetch_block_by_bill_hash(h)
                │
                └─► HashCache.put(h, record)   ← warm cache for next call

Performance impact
──────────────────
  Cold lookup : ~2–5 ms  (DB round-trip)
  Warm lookup : ~0.005 ms (dict lookup, 400–1000x faster)
  Hit rate    : >90% for audit scans (same bills re-verified repeatedly)

Public API
──────────
    cache = HashCache(maxsize=4096)
    record = cache.get("a3f4b2…")   # None on miss
    cache.put("a3f4b2…", record)
    print(cache.stats())
"""
from __future__ import annotations

import logging
import threading
from collections import OrderedDict
from dataclasses import dataclass
from typing import Optional

from ledger.models import LedgerRecord

logger = logging.getLogger(__name__)


@dataclass
class CacheStats:
    """Snapshot of cache performance metrics."""
    hits:       int
    misses:     int
    evictions:  int
    size:       int
    maxsize:    int

    @property
    def hit_rate(self) -> float:
        total = self.hits + self.misses
        return self.hits / total if total else 0.0

    def to_dict(self) -> dict:
        return {
            "hits":      self.hits,
            "misses":    self.misses,
            "evictions": self.evictions,
            "size":      self.size,
            "maxsize":   self.maxsize,
            "hit_rate":  round(self.hit_rate, 4),
        }


class HashCache:
    """Thread-safe LRU (Least Recently Used) cache for LedgerRecord lookups.

    Uses an OrderedDict as the backing store so we get O(1) access,
    O(1) LRU eviction, and no external dependencies.

    Args:
        maxsize: Maximum number of records to keep in memory.
                 When full, the least-recently-used entry is evicted.
                 Default 4096 ≈ ~1 MB of memory (each LedgerRecord ~256 bytes).
    """

    def __init__(self, maxsize: int = 4096) -> None:
        if maxsize < 1:
            raise ValueError(f"maxsize must be >= 1, got {maxsize}")
        self._maxsize  = maxsize
        self._store: OrderedDict[str, LedgerRecord] = OrderedDict()
        self._lock     = threading.Lock()
        self._hits     = 0
        self._misses   = 0
        self._evictions = 0

    # ── Read ─────────────────────────────────────────────────────────────────

    def get(self, bill_hash: str) -> Optional[LedgerRecord]:
        """Return the cached LedgerRecord for *bill_hash*, or None on miss.

        On hit, the entry is promoted to MRU (most-recently-used) position.
        """
        with self._lock:
            record = self._store.get(bill_hash)
            if record is not None:
                # Promote to MRU end
                self._store.move_to_end(bill_hash)
                self._hits += 1
                logger.debug("cache HIT  | %s…", bill_hash[:16])
                return record
            self._misses += 1
            logger.debug("cache MISS | %s…", bill_hash[:16])
            return None

    # ── Write ─────────────────────────────────────────────────────────────────

    def put(self, bill_hash: str, record: LedgerRecord) -> None:
        """Insert or update *bill_hash → record* in the cache.

        If at capacity, the LRU entry is evicted first.
        """
        with self._lock:
            if bill_hash in self._store:
                self._store.move_to_end(bill_hash)
                self._store[bill_hash] = record
                return

            if len(self._store) >= self._maxsize:
                # Evict LRU (leftmost) entry
                evicted_key, _ = self._store.popitem(last=False)
                self._evictions += 1
                logger.debug("cache EVICT | %s…", evicted_key[:16])

            self._store[bill_hash] = record

    # ── Invalidate ────────────────────────────────────────────────────────────

    def invalidate(self, bill_hash: str) -> bool:
        """Remove a specific entry. Returns True if it was present."""
        with self._lock:
            removed = self._store.pop(bill_hash, None)
            return removed is not None

    def clear(self) -> None:
        """Flush all entries and reset counters."""
        with self._lock:
            self._store.clear()
            self._hits = self._misses = self._evictions = 0
        logger.info("HashCache cleared.")

    # ── Introspection ─────────────────────────────────────────────────────────

    def stats(self) -> CacheStats:
        """Return a snapshot of cache performance metrics."""
        with self._lock:
            return CacheStats(
                hits=self._hits,
                misses=self._misses,
                evictions=self._evictions,
                size=len(self._store),
                maxsize=self._maxsize,
            )

    def __contains__(self, bill_hash: str) -> bool:
        with self._lock:
            return bill_hash in self._store

    def __len__(self) -> int:
        with self._lock:
            return len(self._store)

    def __repr__(self) -> str:
        s = self.stats()
        return (
            f"HashCache(size={s.size}/{s.maxsize}, "
            f"hit_rate={s.hit_rate:.1%}, "
            f"hits={s.hits}, misses={s.misses})"
        )
