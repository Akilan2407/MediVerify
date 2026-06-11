"""
tests/test_hashing.py — Unit tests for hashing utilities (no DB required).
"""
import pytest
from datetime import datetime, timezone

from ledger.hashing import (
    GENESIS_HASH,
    hash_payload,
    compute_block_hash,
)


class TestHashPayload:
    def test_dict_is_deterministic(self):
        d = {"a": 1, "b": 2}
        assert hash_payload(d) == hash_payload(d)

    def test_dict_key_order_independent(self):
        d1 = {"a": 1, "b": 2}
        d2 = {"b": 2, "a": 1}
        assert hash_payload(d1) == hash_payload(d2)

    def test_string_input(self):
        h = hash_payload("hello")
        assert len(h) == 64
        assert h == hash_payload("hello")

    def test_bytes_input(self):
        h = hash_payload(b"hello")
        assert len(h) == 64

    def test_different_payloads_differ(self):
        assert hash_payload("foo") != hash_payload("bar")

    def test_unsupported_type_raises(self):
        with pytest.raises(TypeError):
            hash_payload(12345)


class TestComputeBlockHash:
    _TS = datetime(2024, 1, 1, tzinfo=timezone.utc)

    def test_returns_64_char_hex(self):
        h = compute_block_hash(0, self._TS, "a" * 64, GENESIS_HASH)
        assert len(h) == 64
        assert all(c in "0123456789abcdef" for c in h)

    def test_deterministic(self):
        h1 = compute_block_hash(0, self._TS, "a" * 64, GENESIS_HASH)
        h2 = compute_block_hash(0, self._TS, "a" * 64, GENESIS_HASH)
        assert h1 == h2

    def test_different_index_differs(self):
        h1 = compute_block_hash(0, self._TS, "a" * 64, GENESIS_HASH)
        h2 = compute_block_hash(1, self._TS, "a" * 64, GENESIS_HASH)
        assert h1 != h2

    def test_different_payload_differs(self):
        h1 = compute_block_hash(0, self._TS, "a" * 64, GENESIS_HASH)
        h2 = compute_block_hash(0, self._TS, "b" * 64, GENESIS_HASH)
        assert h1 != h2

    def test_genesis_hash_is_64_zeros(self):
        assert GENESIS_HASH == "0" * 64
