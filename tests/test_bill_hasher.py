"""
tests/test_bill_hasher.py — Full test coverage for BillHasher.

All tests are offline (no database required).
The FakeDB stub is used to verify duplicate-detection behaviour.
"""
from __future__ import annotations

import pytest
from datetime import datetime, timezone
from unittest.mock import MagicMock

from ledger.bill_hasher import (
    BillHasher,
    DuplicateBillError,
    HashResult,
    InvalidBillError,
)


# ─────────────────────────────────────────────────────────────────────────────
# Helpers / stubs
# ─────────────────────────────────────────────────────────────────────────────

class FakeDB:
    """In-memory set of known bill_hashes — simulates Database.bill_hash_exists()."""

    def __init__(self, existing: set[str] | None = None):
        self._hashes: set[str] = existing or set()

    def bill_hash_exists(self, bill_hash: str) -> bool:
        return bill_hash in self._hashes

    def add(self, bill_hash: str) -> None:
        self._hashes.add(bill_hash)


SAMPLE_BILL = {
    "patient_id": "P001",
    "bill_amount": 1500.00,
    "service": "MRI Scan",
    "date": "2024-01-15",
}


# ─────────────────────────────────────────────────────────────────────────────
# HashResult
# ─────────────────────────────────────────────────────────────────────────────

class TestHashResult:
    def _make(self) -> HashResult:
        return HashResult(
            hash="a" * 64,
            timestamp=datetime(2024, 1, 1, tzinfo=timezone.utc),
            canonical='{"key":"value"}',
        )

    def test_to_dict_has_hash_and_timestamp(self):
        r = self._make()
        d = r.to_dict()
        assert set(d.keys()) == {"hash", "timestamp"}

    def test_to_dict_timestamp_is_iso_string(self):
        r = self._make()
        d = r.to_dict()
        # Must parse back without error
        dt = datetime.fromisoformat(d["timestamp"])
        assert dt.tzinfo is not None

    def test_to_full_dict_includes_canonical(self):
        r = self._make()
        d = r.to_full_dict()
        assert "canonical" in d
        assert d["canonical"] == '{"key":"value"}'

    def test_repr_truncates_hash(self):
        r = self._make()
        assert "HashResult" in repr(r)
        assert "…" in repr(r)

    def test_frozen_cannot_be_mutated(self):
        r = self._make()
        with pytest.raises((AttributeError, TypeError)):
            r.hash = "new"  # type: ignore[misc]


# ─────────────────────────────────────────────────────────────────────────────
# BillHasher — validation
# ─────────────────────────────────────────────────────────────────────────────

class TestBillHasherValidation:
    def test_non_dict_raises_invalid(self):
        hasher = BillHasher()
        with pytest.raises(InvalidBillError):
            hasher.hash_bill(["not", "a", "dict"])  # type: ignore[arg-type]

    def test_string_raises_invalid(self):
        hasher = BillHasher()
        with pytest.raises(InvalidBillError):
            hasher.hash_bill("hello")  # type: ignore[arg-type]

    def test_none_raises_invalid(self):
        hasher = BillHasher()
        with pytest.raises(InvalidBillError):
            hasher.hash_bill(None)  # type: ignore[arg-type]

    def test_empty_dict_raises_invalid(self):
        hasher = BillHasher()
        with pytest.raises(InvalidBillError):
            hasher.hash_bill({})

    def test_valid_dict_does_not_raise(self):
        hasher = BillHasher()
        result = hasher.hash_bill(SAMPLE_BILL)
        assert result is not None


# ─────────────────────────────────────────────────────────────────────────────
# BillHasher — determinism
# ─────────────────────────────────────────────────────────────────────────────

class TestBillHasherDeterminism:
    def test_same_dict_same_hash(self):
        hasher = BillHasher()
        h1 = hasher.hash_bill(SAMPLE_BILL).hash
        h2 = hasher.hash_bill(SAMPLE_BILL).hash
        assert h1 == h2

    def test_key_order_independent(self):
        """Two dicts with identical content but different insertion order must hash identically."""
        bill_a = {"b": 2, "a": 1, "c": 3}
        bill_b = {"a": 1, "c": 3, "b": 2}
        hasher = BillHasher()
        assert hasher.hash_bill(bill_a).hash == hasher.hash_bill(bill_b).hash

    def test_different_values_different_hash(self):
        hasher = BillHasher()
        h1 = hasher.hash_bill({"amount": 100}).hash
        h2 = hasher.hash_bill({"amount": 200}).hash
        assert h1 != h2

    def test_nested_dict_key_order_independent(self):
        bill_a = {"patient": {"id": "P1", "name": "Alice"}}
        bill_b = {"patient": {"name": "Alice", "id": "P1"}}
        hasher = BillHasher()
        assert hasher.hash_bill(bill_a).hash == hasher.hash_bill(bill_b).hash

    def test_extra_whitespace_in_values_matters(self):
        """Whitespace inside string values IS significant."""
        h1 = BillHasher().hash_bill({"name": "Alice"}).hash
        h2 = BillHasher().hash_bill({"name": " Alice"}).hash
        assert h1 != h2

    def test_hash_is_64_hex_chars(self):
        result = BillHasher().hash_bill(SAMPLE_BILL)
        assert len(result.hash) == 64
        assert all(c in "0123456789abcdef" for c in result.hash)

    def test_timestamp_is_utc_aware(self):
        result = BillHasher().hash_bill(SAMPLE_BILL)
        assert result.timestamp.tzinfo is not None
        assert result.timestamp.utcoffset().total_seconds() == 0  # type: ignore[union-attr]

    def test_canonical_is_compact_json(self):
        result = BillHasher().hash_bill({"z": 1, "a": 2})
        # Keys must be sorted, no spaces
        assert result.canonical == '{"a":2,"z":1}'


# ─────────────────────────────────────────────────────────────────────────────
# BillHasher — duplicate detection
# ─────────────────────────────────────────────────────────────────────────────

class TestBillHasherDuplicates:
    def test_no_db_never_raises_duplicate(self):
        """Without a DB, same bill can be hashed twice without error."""
        hasher = BillHasher(db=None)
        hasher.hash_bill(SAMPLE_BILL)
        hasher.hash_bill(SAMPLE_BILL)  # should not raise

    def test_duplicate_raises_when_db_knows_hash(self):
        hasher_first = BillHasher()
        known_hash = hasher_first.hash_bill(SAMPLE_BILL).hash

        db = FakeDB(existing={known_hash})
        hasher = BillHasher(db=db)

        with pytest.raises(DuplicateBillError) as exc_info:
            hasher.hash_bill(SAMPLE_BILL)

        assert exc_info.value.bill_hash == known_hash

    def test_duplicate_error_message_contains_hash_prefix(self):
        hasher_first = BillHasher()
        known_hash = hasher_first.hash_bill(SAMPLE_BILL).hash

        db = FakeDB(existing={known_hash})
        hasher = BillHasher(db=db)

        with pytest.raises(DuplicateBillError) as exc_info:
            hasher.hash_bill(SAMPLE_BILL)

        assert known_hash[:16] in str(exc_info.value)

    def test_different_bill_does_not_raise(self):
        hasher_first = BillHasher()
        known_hash = hasher_first.hash_bill(SAMPLE_BILL).hash

        db = FakeDB(existing={known_hash})
        hasher = BillHasher(db=db)

        other_bill = {**SAMPLE_BILL, "bill_amount": 9999.00}
        result = hasher.hash_bill(other_bill)   # must not raise
        assert result.hash != known_hash

    def test_allow_duplicates_flag_bypasses_check(self):
        hasher_first = BillHasher()
        known_hash = hasher_first.hash_bill(SAMPLE_BILL).hash

        db = FakeDB(existing={known_hash})
        hasher = BillHasher(db=db)

        # Should succeed despite hash being known
        result = hasher.hash_bill(SAMPLE_BILL, allow_duplicates=True)
        assert result.hash == known_hash

    def test_db_checked_once_per_call(self):
        """Verify the DB is called exactly once per hash_bill() invocation."""
        mock_db = MagicMock()
        mock_db.bill_hash_exists.return_value = False

        hasher = BillHasher(db=mock_db)
        hasher.hash_bill(SAMPLE_BILL)

        mock_db.bill_hash_exists.assert_called_once()


# ─────────────────────────────────────────────────────────────────────────────
# Static helpers
# ─────────────────────────────────────────────────────────────────────────────

class TestStaticHelpers:
    def test_canonicalise_returns_sorted_compact_json(self):
        canonical = BillHasher.canonicalise({"z": 3, "a": 1, "m": 2})
        assert canonical == '{"a":1,"m":2,"z":3}'

    def test_canonicalise_rejects_empty_dict(self):
        with pytest.raises(InvalidBillError):
            BillHasher.canonicalise({})

    def test_quick_hash_matches_hash_bill(self):
        quick = BillHasher.quick_hash(SAMPLE_BILL)
        full = BillHasher().hash_bill(SAMPLE_BILL).hash
        assert quick == full

    def test_quick_hash_is_string(self):
        result = BillHasher.quick_hash({"x": 1})
        assert isinstance(result, str)
        assert len(result) == 64


# ─────────────────────────────────────────────────────────────────────────────
# Edge cases
# ─────────────────────────────────────────────────────────────────────────────

class TestEdgeCases:
    def test_nested_lists_preserved_in_order(self):
        """List order must be preserved (lists are ordered by definition)."""
        bill_a = {"codes": [1, 2, 3]}
        bill_b = {"codes": [3, 2, 1]}
        h_a = BillHasher.quick_hash(bill_a)
        h_b = BillHasher.quick_hash(bill_b)
        assert h_a != h_b          # different order = different hash

    def test_nested_dict_in_list(self):
        b1 = {"items": [{"b": 2, "a": 1}]}
        b2 = {"items": [{"a": 1, "b": 2}]}
        assert BillHasher.quick_hash(b1) == BillHasher.quick_hash(b2)

    def test_unicode_values(self):
        result = BillHasher().hash_bill({"name": "こんにちは"})
        assert len(result.hash) == 64

    def test_boolean_values(self):
        result = BillHasher().hash_bill({"active": True, "verified": False})
        assert len(result.hash) == 64

    def test_null_value(self):
        result = BillHasher().hash_bill({"note": None})
        assert len(result.hash) == 64

    def test_large_bill(self):
        big = {f"field_{i}": f"value_{i}" for i in range(200)}
        result = BillHasher().hash_bill(big)
        assert len(result.hash) == 64
