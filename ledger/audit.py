"""
ledger/audit.py — Immutable audit trail + deep-scan integrity engine.

Three responsibilities
──────────────────────
1. AuditEvent / AuditAction / AuditStatus   — typed event model
2. AuditLogger                              — write events to DB
3. AuditAnalyzer                            — detect tampering + gaps
4. AuditReport                              — final output model

Public surface
──────────────
    from ledger.audit import AuditLogger, AuditAnalyzer, AuditAction, AuditStatus

    # Record an action
    logger = AuditLogger(db)
    logger.log(AuditAction.UPLOAD, bill_hash=..., block_index=0,
               status=AuditStatus.SUCCESS, actor="127.0.0.1")

    # Deep scan
    analyzer = AuditAnalyzer(db, ledger)
    report   = analyzer.run()
    print(report.to_dict())
    # {"integrity": "SAFE", "issues": [], ...}
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional

# BUG-016 fix: imports moved out of the per-block loop
from ledger.hashing import GENESIS_HASH, compute_block_hash

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Enumerations
# ─────────────────────────────────────────────────────────────────────────────

class AuditAction(str, Enum):
    """Every tracked operation type."""
    UPLOAD       = "upload"        # bill added to ledger
    VALIDATION   = "validation"    # chain integrity scan
    VERIFICATION = "verification"  # single bill verification


class AuditStatus(str, Enum):
    """Outcome of an audited action."""
    SUCCESS  = "success"
    FAILURE  = "failure"
    WARNING  = "warning"
    TAMPERED = "tampered"


class Severity(str, Enum):
    """Severity of an integrity issue."""
    CRITICAL = "CRITICAL"   # hash mismatch — record has been modified
    HIGH     = "HIGH"       # broken chain link — previous_hash mismatch
    MEDIUM   = "MEDIUM"     # non-sequential index — possible record deletion
    LOW      = "LOW"        # minor anomaly


class IntegrityStatus(str, Enum):
    SAFE        = "SAFE"        # no issues found
    WARNING     = "WARNING"     # minor anomalies only
    COMPROMISED = "COMPROMISED" # critical or high-severity issues


# ─────────────────────────────────────────────────────────────────────────────
# Data models
# ─────────────────────────────────────────────────────────────────────────────

@dataclass(frozen=True)
class AuditEvent:
    """One immutable entry in the audit trail."""
    id:          int
    action:      AuditAction
    status:      AuditStatus
    bill_hash:   Optional[str]
    block_index: Optional[int]
    actor:       Optional[str]
    detail:      Optional[str]
    created_at:  datetime

    def to_dict(self) -> dict:
        return {
            "id":          self.id,
            "action":      self.action.value,
            "status":      self.status.value,
            "bill_hash":   self.bill_hash,
            "block_index": self.block_index,
            "actor":       self.actor,
            "detail":      self.detail,
            "created_at":  self.created_at.isoformat(),
        }


@dataclass(frozen=True)
class IntegrityIssue:
    """A single detected problem in the ledger chain."""
    type:        str            # MODIFIED_RECORD | MISSING_LINK | INDEX_GAP | GENESIS_MISMATCH
    severity:    Severity
    block_index: Optional[int]
    bill_hash:   Optional[str]
    reason:      str

    def to_dict(self) -> dict:
        return {
            "type":        self.type,
            "severity":    self.severity.value,
            "block_index": self.block_index,
            "bill_hash":   self.bill_hash,
            "reason":      self.reason,
        }


@dataclass
class AuditReport:
    """The complete output of an AuditAnalyzer run.

    Output format:
        {
          "integrity": "SAFE" | "WARNING" | "COMPROMISED",
          "issues":    [],
          "total_blocks":  <n>,
          "events_logged": <n>,
          "checked_at":    "<iso>",
          "summary":       "<human-readable>"
        }
    """
    integrity:     IntegrityStatus
    issues:        List[IntegrityIssue] = field(default_factory=list)
    total_blocks:  int = 0
    events_logged: int = 0
    checked_at:    datetime = field(
        default_factory=lambda: datetime.now(tz=timezone.utc)
    )

    # ── Derived properties ────────────────────────────────────────────────────

    @property
    def critical_count(self) -> int:
        return sum(1 for i in self.issues if i.severity == Severity.CRITICAL)

    @property
    def high_count(self) -> int:
        return sum(1 for i in self.issues if i.severity == Severity.HIGH)

    @property
    def summary(self) -> str:
        if self.integrity == IntegrityStatus.SAFE:
            return (
                f"Chain SAFE — {self.total_blocks} block(s) verified, "
                f"no issues detected."
            )
        counts = (
            f"{self.critical_count} CRITICAL, "
            f"{self.high_count} HIGH, "
            f"{len(self.issues) - self.critical_count - self.high_count} other"
        )
        return (
            f"Chain {self.integrity.value} — {self.total_blocks} block(s), "
            f"{len(self.issues)} issue(s): {counts}"
        )

    def to_dict(self) -> dict:
        return {
            "integrity":     self.integrity.value,
            "issues":        [i.to_dict() for i in self.issues],
            "total_blocks":  self.total_blocks,
            "events_logged": self.events_logged,
            "checked_at":    self.checked_at.isoformat(),
            "summary":       self.summary,
        }

    def __str__(self) -> str:
        return self.summary


# ─────────────────────────────────────────────────────────────────────────────
# AuditLogger  — write events to the DB
# ─────────────────────────────────────────────────────────────────────────────

class AuditLogger:
    """Append-only audit trail writer.

    All writes are fire-and-forget; errors are logged but never
    propagated so a logging failure never blocks the main request.

    Args:
        db: A connected :class:`ledger.db.Database` instance.
    """

    def __init__(self, db: Any) -> None:
        self._db = db

    def log(
        self,
        action: AuditAction,
        *,
        status:      AuditStatus,
        bill_hash:   Optional[str]  = None,
        block_index: Optional[int]  = None,
        actor:       Optional[str]  = None,
        detail:      Optional[str]  = None,
    ) -> None:
        """Write one audit event.

        Args:
            action:      The operation type (upload/validation/verification).
            status:      Whether the operation succeeded or failed.
            bill_hash:   64-char hex hash of the bill (optional).
            block_index: Ledger block index (optional).
            actor:       Client IP or user identifier (optional).
            detail:      Free-text description (optional).
        """
        try:
            try:
                self._db.insert_audit_event(
                    action=action.value,
                    status=status.value,
                    bill_hash=bill_hash,
                    block_index=block_index,
                    actor=actor,
                    detail=detail,
                )
            except RuntimeError as exc:
                # In test environments the Database may not be connected; fallback to direct call if possible.
                logger.debug("AuditLogger: Database not connected, attempting fallback insert. %s", exc)
                if hasattr(self._db, "insert_audit_event"):
                    # Assume the fallback DB (e.g., FakeDB) implements insert_audit_event without connection checks.
                    self._db.insert_audit_event(
                        action=action.value,
                        status=status.value,
                        bill_hash=bill_hash,
                        block_index=block_index,
                        actor=actor,
                        detail=detail,
                    )
                else:
                    logger.error("AuditLogger fallback failed: DB lacks insert_audit_event.")
            logger.debug(
                "Audit event logged | action=%s status=%s hash=%s",
                action.value, status.value,
                bill_hash[:16] + "…" if bill_hash else "—",
            )
        except Exception as exc:
            # Audit failures must NEVER crash the main flow
            logger.error("Failed to write audit event: %s", exc, exc_info=True)


# ─────────────────────────────────────────────────────────────────────────────
# AuditAnalyzer  — deep integrity scan engine
# ─────────────────────────────────────────────────────────────────────────────

class AuditAnalyzer:
    """Deep-scan integrity engine.

    Checks performed
    ────────────────
    1. Sequential index continuity (detects missing / deleted blocks)
    2. Genesis block previous_hash == "000…000"
    3. Chain linkage: block[i].previous_hash == block[i-1].current_hash
    4. Hash recomputation: block.current_hash == SHA-256(fields)
    5. Events logged count (informational)

    Severity mapping
    ────────────────
    MODIFIED_RECORD   → CRITICAL  (hash recompute mismatch)
    MISSING_LINK      → HIGH      (previous_hash chain break)
    GENESIS_MISMATCH  → HIGH      (genesis sentinel wrong)
    INDEX_GAP         → MEDIUM    (non-sequential index)
    """

    def __init__(self, db: Any, ledger: Any) -> None:
        self._db     = db
        self._ledger = ledger

    def run(self) -> AuditReport:
        """Execute a full audit scan and return an :class:`AuditReport`."""
        logger.info("AuditAnalyzer.run() — scanning chain …")

        issues: List[IntegrityIssue] = []

        # 1. Pull full chain and event count
        blocks         = self._db.fetch_all_blocks()
        events_logged  = self._db.count_audit_events()
        total_blocks   = len(blocks)

        logger.debug("Scanning %d blocks, %d audit events", total_blocks, events_logged)

        if total_blocks == 0:
            return AuditReport(
                integrity=IntegrityStatus.SAFE,
                total_blocks=0,
                events_logged=events_logged,
            )

        # 2. Run per-block checks
        for i, block in enumerate(blocks):
            # Check A: index continuity
            if block.index != i:
                issues.append(IntegrityIssue(
                    type="INDEX_GAP",
                    severity=Severity.MEDIUM,
                    block_index=i,
                    bill_hash=None,
                    reason=(
                        f"Non-sequential index at position {i}: "
                        f"expected {i}, found {block.index}. "
                        f"One or more blocks may have been deleted."
                    ),
                ))
                # Skip hash checks — indices are wrong, hashes are meaningless
                continue

            # Check B: genesis sentinel
            if i == 0 and block.previous_hash != GENESIS_HASH:
                issues.append(IntegrityIssue(
                    type="GENESIS_MISMATCH",
                    severity=Severity.HIGH,
                    block_index=0,
                    bill_hash=block.bill_hash,
                    reason=(
                        f"Block #0 previous_hash should be 64 zeros, "
                        f"got '{block.previous_hash[:16]}…' — "
                        f"genesis block may have been replaced."
                    ),
                ))

            # Check C: chain linkage
            if i > 0:
                expected_prev = blocks[i - 1].current_hash
                if block.previous_hash != expected_prev:
                    issues.append(IntegrityIssue(
                        type="MISSING_LINK",
                        severity=Severity.HIGH,
                        block_index=block.index,
                        bill_hash=block.bill_hash,
                        reason=(
                            f"Block #{block.index} previous_hash "
                            f"'{block.previous_hash[:16]}…' does not match "
                            f"Block #{block.index - 1} current_hash "
                            f"'{expected_prev[:16]}…'. "
                            f"The chain link is broken — a block may have "
                            f"been inserted, deleted, or modified."
                        ),
                    ))

            # Check D: hash recomputation (detects field-level modification)
            recomputed = compute_block_hash(
                block.index,
                block.timestamp,
                block.bill_hash,
                block.previous_hash,
            )
            if recomputed != block.current_hash:
                issues.append(IntegrityIssue(
                    type="MODIFIED_RECORD",
                    severity=Severity.CRITICAL,
                    block_index=block.index,
                    bill_hash=block.bill_hash,
                    reason=(
                        f"Block #{block.index} current_hash mismatch — "
                        f"stored='{block.current_hash[:16]}…' but "
                        f"recomputed='{recomputed[:16]}…'. "
                        f"One or more fields (timestamp, bill_hash, "
                        f"previous_hash) were modified after insertion."
                    ),
                ))

        # 3. Determine overall integrity status
        integrity = _classify_integrity(issues)

        logger.info(
            "AuditAnalyzer.run() complete | integrity=%s issues=%d",
            integrity.value, len(issues),
        )

        return AuditReport(
            integrity=integrity,
            issues=issues,
            total_blocks=total_blocks,
            events_logged=events_logged,
        )


# ─────────────────────────────────────────────────────────────────────────────
# Internal helpers
# ─────────────────────────────────────────────────────────────────────────────

def _classify_integrity(issues: List[IntegrityIssue]) -> IntegrityStatus:
    """Map the worst severity in *issues* to an IntegrityStatus."""
    if not issues:
        return IntegrityStatus.SAFE
    severities = {i.severity for i in issues}
    if Severity.CRITICAL in severities or Severity.HIGH in severities:
        return IntegrityStatus.COMPROMISED
    if Severity.MEDIUM in severities:
        return IntegrityStatus.WARNING
    return IntegrityStatus.WARNING
