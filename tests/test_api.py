"""
tests/test_api.py — FastAPI endpoint tests using TestClient.

No real database — uses the same FakeDB from test_verifier.py pattern,
overriding app.state via dependency_overrides.
"""
from __future__ import annotations

import pytest
from datetime import datetime, timezone
from typing import Dict, List, Optional
from unittest.mock import patch

from fastapi.testclient import TestClient

from api.main import create_app
from ledger.bill_hasher import BillHasher
from ledger.blockchain import BlockchainLedger, IntegrityResult, TamperReport
from ledger.models import LedgerRecord
from ledger.verifier import BillVerifier, VerificationResult


# ─────────────────────────────────────────────────────────────────────────────
# In-memory fakes (same pattern as test_verifier.py)
# ─────────────────────────────────────────────────────────────────────────────

class FakeDB:
    def __init__(self):
        self._blocks: List[LedgerRecord] = []
        self._bill_index: Dict[str, LedgerRecord] = {}

    def bill_hash_exists(self, bill_hash: str) -> bool:
        return bill_hash in self._bill_index

    def fetch_block_by_bill_hash(self, bill_hash: str) -> Optional[LedgerRecord]:
        return self._bill_index.get(bill_hash)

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


# ─────────────────────────────────────────────────────────────────────────────
# Fixture: TestClient with in-memory DB
# ─────────────────────────────────────────────────────────────────────────────

@pytest.fixture
def client():
    """Create a TestClient with a fresh in-memory DB (no real PostgreSQL).

    Strategy: patch Database.connect / Database.close / chain_length so the
    lifespan runs cleanly without a real Postgres server, then overwrite
    app.state with our FakeDB-backed objects.
    """
    from unittest.mock import patch as _patch
    from ledger.db import Database as _Database
    from ledger.blockchain import BlockchainLedger as _Ledger

    fake_db       = FakeDB()
    fake_ledger   = BlockchainLedger(fake_db)
    fake_verifier = BillVerifier(fake_db, fake_ledger)

    app = create_app()

    def _fake_connect(self):          # bypass real TCP connect
        pass

    def _fake_close(self):            # bypass real close
        pass

    def _fake_chain_length(self):     # return 0 instead of querying DB
        return 0

    with (
        _patch.object(_Database, "connect",      _fake_connect),
        _patch.object(_Database, "close",        _fake_close),
        _patch.object(_Ledger,   "chain_length", _fake_chain_length),
    ):
        with TestClient(app, raise_server_exceptions=True) as c:
            # Overwrite what lifespan put in app.state with our fakes
            c.app.state.db       = fake_db
            c.app.state.ledger   = fake_ledger
            c.app.state.verifier = fake_verifier
            yield c



SAMPLE_BILL = {
    "patient_id": "P001",
    "bill_amount": 1500.00,
    "service": "MRI Scan",
    "date": "2024-01-15",
}


# ─────────────────────────────────────────────────────────────────────────────
# POST /ledger/add
# ─────────────────────────────────────────────────────────────────────────────

class TestAddBill:
    def test_add_returns_201(self, client):
        res = client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        assert res.status_code == 201

    def test_add_response_shape(self, client):
        res = client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        body = res.json()
        assert "success"      in body
        assert "hash"         in body
        assert "timestamp"    in body
        assert "block_index"  in body
        assert "message"      in body

    def test_add_success_flag(self, client):
        res = client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        assert res.json()["success"] is True

    def test_add_hash_is_64_hex(self, client):
        res = client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        h = res.json()["hash"]
        assert len(h) == 64
        assert all(c in "0123456789abcdef" for c in h)

    def test_add_block_index_zero_first_bill(self, client):
        res = client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        assert res.json()["block_index"] == 0

    def test_add_second_bill_index_one(self, client):
        client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        res = client.post("/ledger/add", json={"bill": {"x": 2}})
        assert res.json()["block_index"] == 1

    def test_add_duplicate_returns_409(self, client):
        client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        res = client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        assert res.status_code == 409

    def test_add_empty_bill_returns_422(self, client):
        res = client.post("/ledger/add", json={"bill": {}})
        assert res.status_code == 422

    def test_add_missing_bill_field_returns_422(self, client):
        res = client.post("/ledger/add", json={})
        assert res.status_code == 422

    def test_add_non_dict_bill_returns_422(self, client):
        res = client.post("/ledger/add", json={"bill": "not a dict"})
        assert res.status_code == 422


# ─────────────────────────────────────────────────────────────────────────────
# GET /ledger/verify/{hash}
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyBill:
    def _add_and_get_hash(self, client) -> str:
        res = client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        return res.json()["hash"]

    def test_verify_authentic_returns_200(self, client):
        h = self._add_and_get_hash(client)
        res = client.get(f"/ledger/verify/{h}")
        assert res.status_code == 200

    def test_verify_authentic_body(self, client):
        h = self._add_and_get_hash(client)
        body = client.get(f"/ledger/verify/{h}").json()
        assert body["verified"]  is True
        assert body["tampered"]  is False
        assert body["message"]   == "Bill is authentic"

    def test_verify_unknown_hash_not_found(self, client):
        body = client.get(f"/ledger/verify/{'a' * 64}").json()
        assert body["verified"] is False
        assert "not found" in body["message"].lower()

    def test_verify_response_has_checked_at(self, client):
        h = self._add_and_get_hash(client)
        body = client.get(f"/ledger/verify/{h}").json()
        assert "checked_at" in body

    def test_verify_block_index_populated(self, client):
        h = self._add_and_get_hash(client)
        body = client.get(f"/ledger/verify/{h}").json()
        assert body["block_index"] == 0

    def test_verify_short_hash_rejected_422(self, client):
        # Path param has pattern validation — FastAPI returns 422
        res = client.get("/ledger/verify/short")
        assert res.status_code == 422

    def test_verify_uppercase_hash_rejected_422(self, client):
        res = client.get(f"/ledger/verify/{'A' * 64}")
        assert res.status_code == 422


# ─────────────────────────────────────────────────────────────────────────────
# GET /ledger/audit
# ─────────────────────────────────────────────────────────────────────────────

class TestAuditChain:
    def test_audit_empty_chain_valid(self, client):
        res = client.get("/ledger/audit")
        assert res.status_code == 200
        body = res.json()
        assert body["is_valid"]      is True
        assert body["total_blocks"]  == 0
        assert body["tampered"]      is False

    def test_audit_response_shape(self, client):
        res = client.get("/ledger/audit")
        body = res.json()
        assert "is_valid"      in body
        assert "total_blocks"  in body
        assert "tampered"      in body
        assert "broken_links"  in body
        assert "summary"       in body

    def test_audit_after_add_shows_block(self, client):
        client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        body = client.get("/ledger/audit").json()
        assert body["total_blocks"] == 1
        assert body["is_valid"]     is True

    def test_audit_summary_contains_valid(self, client):
        client.post("/ledger/add", json={"bill": SAMPLE_BILL})
        body = client.get("/ledger/audit").json()
        assert "VALID" in body["summary"]

    def test_audit_multi_block_chain(self, client):
        for i in range(3):
            client.post("/ledger/add", json={"bill": {"idx": i}})
        body = client.get("/ledger/audit").json()
        assert body["total_blocks"] == 3
        assert body["is_valid"]     is True
        assert body["broken_links"] == []


# ─────────────────────────────────────────────────────────────────────────────
# Health / docs sanity
# ─────────────────────────────────────────────────────────────────────────────

class TestOpenAPI:
    def test_openapi_schema_reachable(self, client):
        res = client.get("/openapi.json")
        assert res.status_code == 200

    def test_docs_reachable(self, client):
        res = client.get("/docs")
        assert res.status_code == 200

    def test_redoc_reachable(self, client):
        res = client.get("/redoc")
        assert res.status_code == 200
