"""
tests/test_blockchain.py — Integration-style tests for BlockchainLedger.

Uses an in-memory fake Database so no real PostgreSQL is required.
"""
from __future__ import annotations

import pytest
from datetime import datetime, timezone
from typing import Dict, List, Optional
from unittest.mock import MagicMock

from ledger.blockchain import BlockchainLedger
from ledger.hashing import GENESIS_HASH, compute_block_hash, hash_payload
from ledger.models import LedgerRecord


# ---------------------------------------------------------------------------
# In-memory fake database
# ---------------------------------------------------------------------------

class FakeDatabase:
    """Minimal in-memory replacement for ledger.db.Database."""

    def __init__(self):
        self._blocks: List[LedgerRecord] = []

    def insert_block(self, record: LedgerRecord) -> bool:
        if any(b.index == record.index for b in self._blocks):
            return False
        self._blocks.append(record)
        self._blocks.sort(key=lambda b: b.index)
        return True

    def fetch_all_blocks(self) -> List[LedgerRecord]:
        return list(self._blocks)

    def fetch_latest_block(self) -> Optional[LedgerRecord]:
        return self._blocks[-1] if self._blocks else None

    def fetch_block_by_index(self, index: int) -> Optional[LedgerRecord]:
        for b in self._blocks:
            if b.index == index:
                return b
        return None

    def chain_length(self) -> int:
        return len(self._blocks)

    # Allow direct mutation for tampering tests
    def _replace_block(self, index: int, block: LedgerRecord) -> None:
        self._blocks[index] = block


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def ledger():
    db = FakeDatabase()
    return BlockchainLedger(db), db


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

class TestAddRecord:
    def test_first_block_is_genesis(self, ledger):
        bl, db = ledger
        rec = bl.add_record({"bill": 100})
        assert rec.index == 0
        assert rec.previous_hash == GENESIS_HASH

    def test_second_block_links_to_first(self, ledger):
        bl, db = ledger
        r1 = bl.add_record({"bill": 100})
        r2 = bl.add_record({"bill": 200})
        assert r2.index == 1
        assert r2.previous_hash == r1.current_hash

    def test_current_hash_is_correct(self, ledger):
        bl, db = ledger
        rec = bl.add_record({"x": 1})
        expected = compute_block_hash(
            rec.index, rec.timestamp, rec.bill_hash, rec.previous_hash
        )
        assert rec.current_hash == expected

    def test_bill_hash_matches_payload(self, ledger):
        bl, _ = ledger
        payload = {"patient": "P001", "amount": 999}
        rec = bl.add_record(payload)
        assert rec.bill_hash == hash_payload(payload)

    def test_multiple_blocks_sequential(self, ledger):
        bl, _ = ledger
        for i in range(5):
            bl.add_record(f"record_{i}")
        assert bl.chain_length() == 5

    def test_string_payload_accepted(self, ledger):
        bl, _ = ledger
        rec = bl.add_record("plain text payload")
        assert len(rec.bill_hash) == 64

    def test_bytes_payload_accepted(self, ledger):
        bl, _ = ledger
        rec = bl.add_record(b"binary payload")
        assert len(rec.bill_hash) == 64


class TestVerifyChainIntegrity:
    def test_empty_chain_is_valid(self, ledger):
        bl, _ = ledger
        result = bl.verify_chain_integrity()
        assert result.is_valid
        assert result.total_blocks == 0

    def test_single_block_valid(self, ledger):
        bl, _ = ledger
        bl.add_record("first")
        result = bl.verify_chain_integrity()
        assert result.is_valid
        assert result.total_blocks == 1

    def test_multi_block_valid(self, ledger):
        bl, _ = ledger
        for i in range(10):
            bl.add_record({"i": i})
        result = bl.verify_chain_integrity()
        assert result.is_valid
        assert result.total_blocks == 10

    def test_tampered_bill_hash_detected(self, ledger):
        bl, db = ledger
        bl.add_record("original")
        original = db.fetch_all_blocks()[0]
        # Tamper: replace bill_hash with garbage
        tampered = LedgerRecord(
            index=original.index,
            timestamp=original.timestamp,
            bill_hash="deadbeef" * 8,       # 64 chars of junk
            previous_hash=original.previous_hash,
            current_hash=original.current_hash,  # stored hash unchanged
        )
        db._replace_block(0, tampered)
        result = bl.verify_chain_integrity()
        assert not result.is_valid
        assert len(result.broken_links) >= 1

    def test_tampered_previous_hash_detected(self, ledger):
        bl, db = ledger
        bl.add_record("block0")
        bl.add_record("block1")
        blocks = db.fetch_all_blocks()
        original = blocks[1]
        # Break the chain link
        tampered = LedgerRecord(
            index=original.index,
            timestamp=original.timestamp,
            bill_hash=original.bill_hash,
            previous_hash="0" * 64,         # wrong previous_hash
            current_hash=original.current_hash,
        )
        db._replace_block(1, tampered)
        result = bl.verify_chain_integrity()
        assert not result.is_valid

    def test_result_str_valid(self, ledger):
        bl, _ = ledger
        bl.add_record("x")
        result = bl.verify_chain_integrity()
        assert "VALID" in str(result)

    def test_result_str_invalid(self, ledger):
        bl, db = ledger
        bl.add_record("x")
        original = db.fetch_all_blocks()[0]
        tampered = LedgerRecord(
            index=original.index,
            timestamp=original.timestamp,
            bill_hash="ff" * 32,
            previous_hash=original.previous_hash,
            current_hash=original.current_hash,
        )
        db._replace_block(0, tampered)
        result = bl.verify_chain_integrity()
        assert "INVALID" in str(result)


class TestDetectTampering:
    def test_no_tampering_clean_chain(self, ledger):
        bl, _ = ledger
        for i in range(3):
            bl.add_record({"i": i})
        report = bl.detect_tampering()
        assert not report.tampered
        assert report.suspicious_blocks == []
        assert "No tampering" in str(report)

    def test_tampering_detected(self, ledger):
        bl, db = ledger
        bl.add_record("data")
        orig = db.fetch_all_blocks()[0]
        tampered = LedgerRecord(
            index=orig.index,
            timestamp=orig.timestamp,
            bill_hash="cc" * 32,
            previous_hash=orig.previous_hash,
            current_hash=orig.current_hash,
        )
        db._replace_block(0, tampered)
        report = bl.detect_tampering()
        assert report.tampered
        assert len(report.suspicious_blocks) >= 1
        assert "Tampering detected" in str(report)


class TestHelpers:
    def test_get_block_returns_record(self, ledger):
        bl, _ = ledger
        bl.add_record("x")
        block = bl.get_block(0)
        assert block is not None
        assert block.index == 0

    def test_get_block_missing_returns_none(self, ledger):
        bl, _ = ledger
        assert bl.get_block(999) is None

    def test_get_latest_block_none_on_empty(self, ledger):
        bl, _ = ledger
        assert bl.get_latest_block() is None

    def test_chain_length(self, ledger):
        bl, _ = ledger
        assert bl.chain_length() == 0
        bl.add_record("a")
        assert bl.chain_length() == 1
        bl.add_record("b")
        assert bl.chain_length() == 2
