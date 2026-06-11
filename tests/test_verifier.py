"""
tests/test_verifier.py — Full test coverage for BillVerifier.

All tests are offline (no PostgreSQL required).
Two fakes drive the tests:
    FakeDB     — in-memory block store with bill_hash index
    FakeLedger — thin wrapper that delegates integrity checks to FakeDB
"""
from __future__ import annotations

import pytest
from datetime import datetime, timezone
from typing import Dict, List, Optional
from unittest.mock import MagicMock

from ledger.bill_hasher import BillHasher
from ledger.blockchain import BlockchainLedger, IntegrityResult
from ledger.hashing import GENESIS_HASH, compute_block_hash
from ledger.models import LedgerRecord
from ledger.verifier import BillVerifier, VerificationResult, _is_valid_sha256_hex


# ─────────────────────────────────────────────────────────────────────────────
# Fakes
# ─────────────────────────────────────────────────────────────────────────────

class FakeDB:
    """In-memory block store — duck-typed to match Database's interface."""

    def __init__(self):
        self._blocks: List[LedgerRecord] = []
        # bill_hash → LedgerRecord (direct reference, never stale)
        self._bill_index: Dict[str, LedgerRecord] = {}

    # Called by BillHasher duplicate check
    def bill_hash_exists(self, bill_hash: str) -> bool:
        return bill_hash in self._bill_index

    # Called by BillVerifier
    def fetch_block_by_bill_hash(self, bill_hash: str) -> Optional[LedgerRecord]:
        return self._bill_index.get(bill_hash)

    # Called by BlockchainLedger internals
    def fetch_all_blocks(self) -> List[LedgerRecord]:
        return list(self._blocks)

    def fetch_latest_block(self) -> Optional[LedgerRecord]:
        return self._blocks[-1] if self._blocks else None

    def fetch_block_by_index(self, index: int) -> Optional[LedgerRecord]:
        return next((b for b in self._blocks if b.index == index), None)

    def insert_block(self, record: LedgerRecord) -> bool:
        if any(b.index == record.index for b in self._blocks):
            return False
        self._blocks.append(record)
        self._blocks.sort(key=lambda b: b.index)
        self._bill_index[record.bill_hash] = record
        return True

    def chain_length(self) -> int:
        return len(self._blocks)

    # Test helper: silently replace a block at list position (simulate tampering)
    def _tamper_block(self, list_index: int, block: LedgerRecord) -> None:
        old = self._blocks[list_index]
        # Remove old hash reference
        self._bill_index.pop(old.bill_hash, None)
        self._blocks[list_index] = block
        # Register new hash reference
        self._bill_index[block.bill_hash] = block



# ─────────────────────────────────────────────────────────────────────────────
# Fixtures
# ─────────────────────────────────────────────────────────────────────────────

SAMPLE_BILL = {
    "patient_id": "P001",
    "bill_amount": 1500.00,
    "service": "MRI Scan",
    "date": "2024-01-15",
}

OTHER_BILL = {
    "patient_id": "P999",
    "bill_amount": 250.00,
    "service": "Blood Test",
}


@pytest.fixture
def setup():
    """Return (db, ledger, verifier) with an empty chain."""
    db     = FakeDB()
    ledger = BlockchainLedger(db)
    verifier = BillVerifier(db, ledger)
    return db, ledger, verifier


@pytest.fixture
def setup_with_bill(setup):
    """Return (db, ledger, verifier) with SAMPLE_BILL already in the chain."""
    db, ledger, verifier = setup
    ledger.add_record(SAMPLE_BILL)
    return db, ledger, verifier


# ─────────────────────────────────────────────────────────────────────────────
# VerificationResult
# ─────────────────────────────────────────────────────────────────────────────

class TestVerificationResult:
    def _make(self, verified=True, tampered=False, msg="Bill is authentic",
              block_index=0, errors=None):
        return VerificationResult(
            verified=verified, tampered=tampered, message=msg,
            block_index=block_index,
            chain_errors=errors or [],
        )

    def test_to_dict_always_has_three_keys(self):
        r = self._make()
        d = r.to_dict()
        assert "verified"  in d
        assert "tampered"  in d
        assert "message"   in d

    def test_to_dict_verified_true(self):
        r = self._make(verified=True, tampered=False, msg="Bill is authentic")
        d = r.to_dict()
        assert d["verified"] is True
        assert d["tampered"] is False
        assert d["message"]  == "Bill is authentic"

    def test_to_dict_tampered(self):
        r = self._make(verified=False, tampered=True, msg="⚠️ Bill tampered after upload")
        d = r.to_dict()
        assert d["verified"] is False
        assert d["tampered"] is True

    def test_to_dict_includes_block_index_when_set(self):
        r = self._make(block_index=3)
        assert r.to_dict()["block_index"] == 3

    def test_to_dict_omits_block_index_when_none(self):
        r = VerificationResult(verified=False, tampered=False, message="x")
        assert "block_index" not in r.to_dict()

    def test_to_dict_includes_chain_errors_when_present(self):
        r = self._make(errors=[{"index": 0, "reason": "bad hash"}])
        assert "chain_errors" in r.to_dict()

    def test_to_dict_omits_chain_errors_when_empty(self):
        r = self._make(errors=[])
        assert "chain_errors" not in r.to_dict()

    def test_str_contains_message(self):
        r = self._make(msg="Bill is authentic")
        assert "Bill is authentic" in str(r)

    def test_repr(self):
        r = self._make()
        assert "VerificationResult" in repr(r)

    def test_frozen(self):
        r = self._make()
        with pytest.raises((AttributeError, TypeError)):
            r.verified = False  # type: ignore[misc]

    def test_checked_at_is_utc(self):
        r = self._make()
        assert r.checked_at.tzinfo is not None


# ─────────────────────────────────────────────────────────────────────────────
# BillVerifier — happy path
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyBillHappyPath:
    def test_authentic_bill_returns_verified_true(self, setup_with_bill):
        _, _, verifier = setup_with_bill
        result = verifier.verify_bill(SAMPLE_BILL)
        assert result.verified is True
        assert result.tampered is False

    def test_authentic_message(self, setup_with_bill):
        _, _, verifier = setup_with_bill
        result = verifier.verify_bill(SAMPLE_BILL)
        assert result.message == BillVerifier.MSG_AUTHENTIC

    def test_block_index_populated(self, setup_with_bill):
        _, _, verifier = setup_with_bill
        result = verifier.verify_bill(SAMPLE_BILL)
        assert result.block_index == 0

    def test_to_dict_shape(self, setup_with_bill):
        _, _, verifier = setup_with_bill
        d = verifier.verify_bill(SAMPLE_BILL).to_dict()
        assert d == {
            "verified":    True,
            "tampered":    False,
            "message":     "Bill is authentic",
            "block_index": 0,
            "checked_at":  d["checked_at"],   # dynamic — just check key exists
        }

    def test_key_order_irrelevant(self, setup_with_bill):
        """Reversed-key version of the same bill must still verify."""
        _, _, verifier = setup_with_bill
        reversed_bill = dict(reversed(list(SAMPLE_BILL.items())))
        result = verifier.verify_bill(reversed_bill)
        assert result.verified is True

    def test_multi_block_chain_authentic(self, setup):
        db, ledger, verifier = setup
        for i in range(5):
            ledger.add_record({**SAMPLE_BILL, "bill_amount": float(i * 100)})
        # Verify the third bill specifically
        target = {**SAMPLE_BILL, "bill_amount": 200.0}
        result = verifier.verify_bill(target)
        assert result.verified is True
        assert result.block_index == 2


# ─────────────────────────────────────────────────────────────────────────────
# BillVerifier — bill not found
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyBillNotFound:
    def test_unknown_bill_returns_not_verified(self, setup_with_bill):
        _, _, verifier = setup_with_bill
        result = verifier.verify_bill({"patient_id": "GHOST", "amount": 0})
        assert result.verified is False
        assert result.tampered is False

    def test_not_found_message(self, setup_with_bill):
        _, _, verifier = setup_with_bill
        result = verifier.verify_bill({"x": 1})
        assert result.message == BillVerifier.MSG_NOT_FOUND

    def test_empty_chain_not_found(self, setup):
        _, _, verifier = setup
        result = verifier.verify_bill(SAMPLE_BILL)
        assert result.verified is False
        assert "not found" in result.message.lower()

    def test_block_index_is_none_when_not_found(self, setup):
        _, _, verifier = setup
        result = verifier.verify_bill(SAMPLE_BILL)
        assert result.block_index is None


# ─────────────────────────────────────────────────────────────────────────────
# BillVerifier — invalid input
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyBillInvalidInput:
    def test_string_input_not_verified(self, setup):
        _, _, verifier = setup
        result = verifier.verify_bill("not a dict")  # type: ignore[arg-type]
        assert result.verified is False
        assert "Invalid" in result.message

    def test_none_input(self, setup):
        _, _, verifier = setup
        result = verifier.verify_bill(None)  # type: ignore[arg-type]
        assert result.verified is False

    def test_empty_dict_input(self, setup):
        _, _, verifier = setup
        result = verifier.verify_bill({})
        assert result.verified is False


# ─────────────────────────────────────────────────────────────────────────────
# BillVerifier — tampering detection
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyBillTampering:
    def test_tampered_bill_hash_detected(self, setup_with_bill):
        db, ledger, verifier = setup_with_bill
        original = db.fetch_block_by_bill_hash(BillHasher.quick_hash(SAMPLE_BILL))

        # Tamper: replace bill_hash with junk (but keep current_hash unchanged)
        bad_hash = "deadbeef" * 8
        tampered = LedgerRecord(
            index=original.index,
            timestamp=original.timestamp,
            bill_hash=bad_hash,
            previous_hash=original.previous_hash,
            current_hash=original.current_hash,   # stored hash NOT updated
        )
        db._tamper_block(0, tampered)

        # Now verify using the bad_hash (simulate verifier receiving tampered bill)
        result = verifier.verify_by_hash(bad_hash)
        assert result.verified is False
        assert result.tampered is True
        assert "tampered" in result.message.lower()

    def test_tampered_previous_hash_flags_chain(self, setup):
        db, ledger, verifier = setup
        ledger.add_record(SAMPLE_BILL)
        ledger.add_record(OTHER_BILL)

        # Tamper block 1's previous_hash to break the chain linkage
        b1 = db._blocks[1]
        tampered = LedgerRecord(
            index=b1.index,
            timestamp=b1.timestamp,
            bill_hash=b1.bill_hash,
            previous_hash="0" * 64,          # wrong previous_hash
            current_hash=b1.current_hash,
        )
        db._tamper_block(1, tampered)

        result = verifier.verify_bill(SAMPLE_BILL)
        # SAMPLE_BILL's own block (0) is fine, but chain is broken at block 1
        assert result.tampered is True

    def test_tampered_message_content(self, setup_with_bill):
        db, ledger, verifier = setup_with_bill
        bill_hash = BillHasher.quick_hash(SAMPLE_BILL)
        original  = db.fetch_block_by_bill_hash(bill_hash)

        # Break the block's own current_hash
        tampered = LedgerRecord(
            index=original.index,
            timestamp=original.timestamp,
            bill_hash=original.bill_hash,
            previous_hash=original.previous_hash,
            current_hash="ff" * 32,           # wrong current_hash
        )
        db._tamper_block(0, tampered)

        result = verifier.verify_bill(SAMPLE_BILL)
        assert result.tampered is True
        assert "tampered" in result.message.lower() or "⚠️" in result.message

    def test_chain_errors_populated_on_tamper(self, setup_with_bill):
        db, ledger, verifier = setup_with_bill
        bill_hash = BillHasher.quick_hash(SAMPLE_BILL)
        original  = db.fetch_block_by_bill_hash(bill_hash)

        tampered = LedgerRecord(
            index=original.index,
            timestamp=original.timestamp,
            bill_hash=original.bill_hash,
            previous_hash=original.previous_hash,
            current_hash="aa" * 32,
        )
        db._tamper_block(0, tampered)

        result = verifier.verify_bill(SAMPLE_BILL)
        assert len(result.chain_errors) >= 1
        assert "chain_errors" in result.to_dict()


# ─────────────────────────────────────────────────────────────────────────────
# BillVerifier — verify_by_hash
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyByHash:
    def test_valid_hash_authentic(self, setup_with_bill):
        _, _, verifier = setup_with_bill
        h = BillHasher.quick_hash(SAMPLE_BILL)
        result = verifier.verify_by_hash(h)
        assert result.verified is True
        assert result.tampered is False

    def test_unknown_hash_not_found(self, setup):
        _, _, verifier = setup
        result = verifier.verify_by_hash("a" * 64)
        assert result.verified is False
        assert result.message == BillVerifier.MSG_NOT_FOUND

    def test_invalid_hash_format_rejected(self, setup):
        _, _, verifier = setup
        result = verifier.verify_by_hash("short")
        assert result.verified is False
        assert "Invalid hash format" in result.message

    def test_non_hex_hash_rejected(self, setup):
        _, _, verifier = setup
        result = verifier.verify_by_hash("z" * 64)
        assert result.verified is False


# ─────────────────────────────────────────────────────────────────────────────
# Internal utility
# ─────────────────────────────────────────────────────────────────────────────

class TestIsValidSha256Hex:
    def test_valid_64_char_hex(self):
        assert _is_valid_sha256_hex("a" * 64) is True

    def test_valid_mixed_hex(self):
        assert _is_valid_sha256_hex("0123456789abcdef" * 4) is True

    def test_too_short(self):
        assert _is_valid_sha256_hex("abc") is False

    def test_too_long(self):
        assert _is_valid_sha256_hex("a" * 65) is False

    def test_uppercase_rejected(self):
        assert _is_valid_sha256_hex("A" * 64) is False

    def test_non_hex_chars(self):
        assert _is_valid_sha256_hex("g" * 64) is False

    def test_non_string(self):
        assert _is_valid_sha256_hex(12345) is False  # type: ignore[arg-type]
