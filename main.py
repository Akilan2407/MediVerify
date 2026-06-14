#!/usr/bin/env python3
"""
main.py — CLI demo / integration smoke-test for the blockchain ledger.

Run:
    python main.py

Environment:
    Copy .env.example → .env and set LEDGER_DATABASE_URL or LEDGER_DB_* vars.
"""
from __future__ import annotations

import json
import os
import sys

# Load .env if python-dotenv is available (optional convenience)
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from ledger.blockchain import BlockchainLedger
from ledger.config import configure_logging, get_dsn
from ledger.db import Database


def banner(title: str) -> None:
    print(f"\n{'═' * 60}")
    print(f"  {title}")
    print(f"{'═' * 60}")


def main() -> None:
    configure_logging("INFO")

    dsn = get_dsn()
    print(f"📡 Connecting to: {dsn.split('@')[-1]}")  # mask credentials

    with Database(dsn) as db:
        ledger = BlockchainLedger(db)

        # ── 1. Show current chain length ────────────────────────────
        banner("Chain Status")
        length = ledger.chain_length()
        print(f"Current chain length: {length} block(s)")

        # ── 2. Add sample records ────────────────────────────────────
        banner("Adding Records")
        sample_records = [
            {"patient_id": "P001", "bill_amount": 1500.00, "service": "MRI Scan"},
            {"patient_id": "P002", "bill_amount": 250.75,  "service": "Blood Test"},
            {"patient_id": "P003", "bill_amount": 8000.00, "service": "Surgery"},
        ]

        added = []
        for payload in sample_records:
            rec = ledger.add_record(payload)
            print(f"  ✔ Block #{rec.index:3d} | bill_hash={rec.bill_hash[:20]}… | current_hash={rec.current_hash[:20]}…")
            added.append(rec)

        # ── 3. Verify integrity ──────────────────────────────────────
        banner("Chain Integrity Check")
        result = ledger.verify_chain_integrity()
        print(result)

        # ── 4. Tampering detection ───────────────────────────────────
        banner("Tamper Detection")
        report = ledger.detect_tampering()
        print(report)

        # ── 5. Fetch a specific block ────────────────────────────────
        banner("Fetch Block #0")
        block = ledger.get_block(0)
        if block:
            print(json.dumps(block.to_dict(), indent=2))

        # ── 6. Latest block ──────────────────────────────────────────
        banner("Latest Block")
        tip = ledger.get_latest_block()
        if tip:
            print(json.dumps(tip.to_dict(), indent=2))

        print(f"\n✅ Demo complete. Total blocks in ledger: {ledger.chain_length()}\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        import psycopg2
        if isinstance(exc, psycopg2.OperationalError):
            print(
                f"\n❌ Database connection failed: {exc}\n\n"
                "Troubleshooting steps:\n"
                "  1. Check that LEDGER_DATABASE_URL in .env points to a running PostgreSQL instance.\n"
                "  2. If using Supabase, ensure the project is not paused and the hostname is correct.\n"
                "  3. Verify network connectivity to the database host.\n"
                "  4. For local testing, start PostgreSQL and update .env with localhost credentials.\n",
                file=sys.stderr,
            )
        else:
            print(f"\n❌ Unexpected error: {exc}", file=sys.stderr)
            raise
        sys.exit(1)
