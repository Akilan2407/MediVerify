# MediVerify — Medical Claim Blockchain Ledger

> **A full-stack medical insurance claim verification platform** — combining an append-only, SHA-256 hash-linked blockchain ledger, AI-assisted fraud detection, real-time WebSocket push notifications, and a multi-role React dashboard into a single deployable system.

---

## ✨ Feature Overview

| Layer | Highlights |
|-------|-----------|
| **Blockchain Ledger** | Append-only, SHA-256 hash-linked blocks · tamper-evident audit trail · O(1) incremental verification |
| **Fraud Detection** | Per-claim fraud scoring with configurable rules · price deviation analysis · risk tiering (low / medium / high / critical) |
| **Role-Based Access** | Patient · Hospital · Insurer · Admin — each with scoped dashboards and permissions |
| **Real-Time Updates** | Native WebSocket push (`/ws/claims`) — patients receive instant status changes when claims are approved or rejected |
| **REST API** | FastAPI with auto-generated OpenAPI docs · Pydantic-validated request/response schemas |
| **Rate Limiting** | Token-bucket per-IP rate limiter built in · stricter sub-limit on auth endpoints (brute-force protection) |
| **Health Probes** | `/health`, `/health/db`, `/health/chain` — ready for Docker / Kubernetes / load balancers |
| **Structured Logging** | Human-readable text or JSON-lines mode for log aggregators (Loki / Datadog / CloudWatch) |
| **Background Audits** | Chain integrity scans can run in a background thread without blocking HTTP responses |
| **Typed Config** | Pydantic `Settings` validates all environment variables at startup — fails fast with descriptive errors |

---

## 🗂️ Project Layout

```text
MediVerify/
├── ledger/                     # Core blockchain engine (pure Python)
│   ├── models.py               # LedgerRecord (immutable frozen dataclass)
│   ├── hashing.py              # SHA-256 helpers (hash_payload, compute_block_hash)
│   ├── db.py                   # PostgreSQL persistence & ThreadedConnectionPool
│   ├── blockchain.py           # BlockchainLedger — incremental validation & caching
│   ├── bill_hasher.py          # Canonical JSON, deep-sort, duplicate detection
│   ├── verifier.py             # BillVerifier — 3-stage validation pipeline
│   ├── cache.py                # Thread-safe LRU hash cache with hit stats
│   ├── audit.py                # Immutable audit trail + deep-scan AuditAnalyzer
│   ├── config.py               # DSN builder + text/JSON logging configurator
│   └── settings.py             # Pydantic BaseSettings — typed, validated env config
├── api/
│   ├── routers/
│   │   ├── ledger.py           # POST /ledger/add, GET /ledger/verify, GET /ledger/audit
│   │   ├── audit.py            # GET /audit/report, POST /audit/report/trigger, GET /audit/report/cached, GET /audit/log
│   │   ├── users.py            # POST /api/auth/register, /auth/login, GET /api/users, /api/hospitals
│   │   ├── claims.py           # POST /api/claims/submit, /approve, /reject · GET /api/claims/user
│   │   ├── health.py           # GET /health, /health/db, /health/chain
│   │   └── ws.py               # WS /ws/claims — real-time claim status push
│   ├── services/
│   │   ├── ledger_service.py   # Business logic for bill add/verify
│   │   ├── audit_service.py    # Sync + async background audit scanning
│   │   ├── claims_service.py   # Claim lifecycle: submit → fraud score → approve/reject
│   │   └── users_service.py    # PBKDF2 password hashing, HMAC-SHA256 JWT auth
│   ├── schemas/                # Pydantic request/response models
│   ├── middleware.py           # RequestLoggingMiddleware + RateLimitMiddleware
│   ├── ws.py                   # ConnectionManager — multi-user WebSocket registry
│   ├── dependencies.py         # FastAPI dependency injection helpers
│   └── main.py                 # FastAPI ASGI factory with lifespan management
├── frontend/                   # React + Vite + TypeScript dashboard
│   └── src/
│       ├── pages/              # PatientDashboard, InsurerDashboard, AdminDashboard
│       ├── components/         # Shared UI components + role-specific panels
│       ├── hooks/              # React Query hooks (useClaims, useUsers, …)
│       └── types/              # TypeScript type definitions
├── tests/
│   ├── test_hashing.py         # SHA-256 hashing unit tests
│   ├── test_blockchain.py      # Ledger integrity integration tests
│   ├── test_bill_hasher.py     # Canonical JSON serialization tests
│   ├── test_verifier.py        # Validation happy-path & tamper detection tests
│   ├── test_api.py             # FastAPI endpoint tests (HTTP clients)
│   └── test_audit.py           # Audit log & deep-scan tests
├── main.py                     # CLI demo / smoke test
├── requirements.txt            # Python dependencies
├── pyproject.toml              # Pytest configuration
├── .env.example                # Environment variables template
└── .gitignore
```

---

## 🚀 Quick Start

### Prerequisites
- Python **3.11+**
- Node.js **18+**
- PostgreSQL database (local or [Supabase](https://supabase.com))

---

### 1. Clone & Install Python dependencies

```bash
git clone https://github.com/AkilanSPcoder/MediVerify.git
cd MediVerify

python -m venv venv

# Windows
.\venv\Scripts\Activate.ps1

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure environment

```bash
cp .env.example .env
# Open .env and set your database URL and JWT secret
```

Key variables in `.env`:

| Variable | Required | Description |
|----------|----------|-------------|
| `LEDGER_DATABASE_URL` | ✅ | Full PostgreSQL DSN |
| `JWT_SECRET_KEY` | ✅ | Random 32-byte hex string (`python -c "import secrets; print(secrets.token_hex(32))"`) |
| `FRONTEND_ORIGINS` | | Comma-separated CORS origins (default: localhost) |
| `LEDGER_LOG_FORMAT` | | `text` (default) or `json` |
| `RATE_LIMIT_PER_MINUTE` | | Global per-IP limit (default: `120`) |
| `AUTH_RATE_LIMIT_PER_MINUTE` | | Auth endpoint limit (default: `30`) |

### 3. Run the Backend API

```powershell
# With venv activated
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

| URL | Description |
|-----|-------------|
| `http://localhost:8000/docs` | Interactive Swagger UI |
| `http://localhost:8000/health` | Liveness probe |
| `http://localhost:8000/health/db` | Database readiness probe |

### 4. Run the Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend available at **`http://localhost:5173`**

> **PowerShell tip:** If script execution is blocked, run: `powershell -ExecutionPolicy Bypass -Command "npm run dev"`

### 5. Run Tests

```bash
pytest tests/ -v
```

All **170 tests** run offline — no PostgreSQL required.

---

## 🔑 Default Login Accounts

Seeded automatically on first database connection:

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@healthclaim.com` | `password` |
| Insurer | `insurer@healthclaim.com` | `password` |
| Hospital | `hospital@healthclaim.com` | `password` |
| Patient | `patient@healthclaim.com` | `password` |

---

## 📡 API Reference

### Authentication & Users

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | None | Register a new user account |
| `POST` | `/api/auth/login` | None | Login and receive JWT token |
| `GET` | `/api/users` | Admin | List all users |
| `GET` | `/api/hospitals` | Any | List hospital providers |
| `POST` | `/api/hospitals/verify` | Admin | Verify / unverify a hospital |
| `POST` | `/api/users/role` | Admin | Update a user's role |

### Claims Management

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/claims/submit` | Hospital / Patient | Submit a new medical claim |
| `GET` | `/api/claims/user` | Any | Get claims for the logged-in user |
| `GET` | `/api/claims/{id}` | Any | Get a single claim with bill items |
| `POST` | `/api/claims/approve` | Insurer | Approve claim & write to blockchain |
| `POST` | `/api/claims/reject` | Insurer | Reject claim with reason |
| `GET` | `/api/claims/pricing` | Any | Get standard pricing reference list |
| `POST` | `/api/claims/pricing/update` | Admin | Update a standard price entry |
| `GET` | `/api/claims/analytics/hospital-performance` | Insurer / Admin | Hospital fraud & approval metrics |

### Blockchain Ledger

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/ledger/add` | Any | Hash and append a bill to the chain |
| `GET` | `/ledger/verify/{hash}` | Any | Verify bill authenticity (O(1)) |
| `GET` | `/ledger/audit` | Any | Full chain integrity audit |
| `GET` | `/ledger/blocks` | Any | Paginated block list |
| `GET` | `/ledger/block/{index}` | Any | Fetch a single block by index |

### Audit Log

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/audit/report` | Any | Run synchronous deep-scan integrity report |
| `POST` | `/audit/report/trigger` | Any | Trigger background scan (non-blocking, returns `202`) |
| `GET` | `/audit/report/cached` | Any | Return last cached audit result instantly |
| `GET` | `/audit/log` | Any | Paginated audit event log with optional action filter |

### Health Probes

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/health` | None | Liveness probe — always `200 OK` |
| `GET` | `/health/db` | None | Readiness probe — checks DB pool |
| `GET` | `/health/chain` | None | Chain length and tip block preview |

### Real-Time WebSocket

| Endpoint | Auth | Description |
|----------|------|-------------|
| `WS /ws/claims?token=<jwt>` | JWT (query param) | Subscribe to real-time claim status updates |

**Push event format (server → client):**
```json
{
  "type": "claim_update",
  "claim_id": "CLAIM-abc12345",
  "claim_number": "CLM-AB1234",
  "new_status": "approved",
  "actor_id": "INSURER-01",
  "message": "Claim approved and locked on blockchain."
}
```

---

## 🔐 Security Architecture

| Component | Implementation |
|-----------|----------------|
| **Password hashing** | PBKDF2-HMAC-SHA256, 260,000 iterations, per-user random salt |
| **JWT tokens** | HMAC-SHA256 signed, configurable expiry via `JWT_SECRET_KEY` |
| **Rate limiting** | Token-bucket per IP — 120 req/min global, 30 req/min on `/api/auth/*` |
| **CORS** | Explicit allow-list via `FRONTEND_ORIGINS` (wildcard + credentials disallowed) |
| **Input validation** | Pydantic v2 schemas on all request bodies with field-level constraints |
| **SQL injection** | Parameterised queries throughout (`psycopg2` `%s` / `%(name)s`) |
| **Blockchain tamper evidence** | Cryptographic hash chain — any modification breaks all subsequent `current_hash` values |

---

## ⚡ Performance Design

| Mechanism | Benefit |
|-----------|---------|
| **Incremental chain verification** | O(1) check on tip hash — no full re-scan needed for every request |
| **LRU hash cache** (`HashCache`) | In-memory hit avoids DB round-trip; >400× speedup (~0.005 ms) for repeat lookups |
| **ThreadedConnectionPool** | Up to 10 concurrent DB connections shared across request threads |
| **Background audit scan** | `POST /audit/report/trigger` runs O(N) scan in thread pool — zero HTTP blocking |
| **DB indices** | `bill_hash` (unique), `index DESC` (tip lookup), `claim_status`, `patient_id`, `hospital_id` |
| **Thread-safe write lock** | `BlockchainLedger._write_lock` prevents TOCTOU race conditions on concurrent inserts |

---

## 🗄️ Database Schema

All tables are auto-created on first connection:

```sql
-- Blockchain blocks
CREATE TABLE ledger_blocks (
    index         BIGINT PRIMARY KEY,
    timestamp     TIMESTAMPTZ NOT NULL,
    bill_hash     CHAR(64)    NOT NULL UNIQUE,
    previous_hash CHAR(64)    NOT NULL,
    current_hash  CHAR(64)    NOT NULL UNIQUE
);

-- User accounts (patients, hospitals, insurers, admins)
CREATE TABLE users (
    user_id       VARCHAR(64)  PRIMARY KEY,
    email         VARCHAR(256) NOT NULL UNIQUE,
    password_hash TEXT         NOT NULL,
    user_type     VARCHAR(16)  NOT NULL,   -- patient|hospital|insurer|admin
    full_name     VARCHAR(256) NOT NULL,
    is_verified   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Medical claims
CREATE TABLE claims (
    claim_id              VARCHAR(64)   PRIMARY KEY,
    claim_number          VARCHAR(32)   NOT NULL UNIQUE,
    patient_id            VARCHAR(64)   NOT NULL REFERENCES users(user_id),
    hospital_id           VARCHAR(64)   NOT NULL REFERENCES users(user_id),
    total_amount          NUMERIC       NOT NULL,
    claim_status          VARCHAR(32)   NOT NULL DEFAULT 'pending',
    fraud_score           NUMERIC       NOT NULL DEFAULT 0.0,
    fraud_risk_level      VARCHAR(16)   NOT NULL DEFAULT 'low',
    ai_verification_result TEXT,
    blockchain_tx_hash    VARCHAR(64),
    blockchain_verified   BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Itemised bill lines
CREATE TABLE bill_items (
    id               BIGSERIAL    PRIMARY KEY,
    claim_id         VARCHAR(64)  NOT NULL REFERENCES claims(claim_id) ON DELETE CASCADE,
    bill_category    VARCHAR(128) NOT NULL,
    bill_item_name   VARCHAR(256) NOT NULL,
    quantity         INTEGER      NOT NULL DEFAULT 1,
    unit_price       NUMERIC      NOT NULL,
    total_price      NUMERIC      NOT NULL,
    price_deviation  NUMERIC      NOT NULL DEFAULT 0.0,
    is_validated     BOOLEAN      NOT NULL DEFAULT TRUE
);

-- Standard pricing reference
CREATE TABLE standard_pricing (
    id               SERIAL       PRIMARY KEY,
    bill_category    VARCHAR(128) NOT NULL,
    bill_item_name   VARCHAR(256) NOT NULL UNIQUE,
    standard_price   NUMERIC      NOT NULL
);

-- Immutable audit trail
CREATE TABLE audit_log (
    id          BIGSERIAL    PRIMARY KEY,
    action      VARCHAR(32)  NOT NULL,
    status      VARCHAR(16)  NOT NULL,
    bill_hash   CHAR(64),
    block_index BIGINT,
    actor       VARCHAR(256),
    detail      TEXT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
```

---

## 🧪 Test Suite

```bash
pytest tests/ -v --tb=short
```

| File | Coverage |
|------|---------|
| `test_hashing.py` | SHA-256 payload hashing, block hash determinism |
| `test_blockchain.py` | Chain integrity, incremental vs full scan, tamper detection |
| `test_bill_hasher.py` | Canonical JSON, float normalisation, duplicate detection |
| `test_verifier.py` | 3-stage bill verification pipeline, cache hits, tamper responses |
| `test_api.py` | HTTP endpoint contracts (add/verify/audit) |
| `test_audit.py` | Audit log ingestion, deep-scan report, paginated event queries |

**Result: 170 tests · 0 failures**

---

## 🛠️ Configuration Reference

All variables can be set in `.env` (copy from `.env.example`):

```env
# Database
LEDGER_DATABASE_URL=postgresql://user:pass@host:5432/medverify

# Security (REQUIRED — generate with: python -c "import secrets; print(secrets.token_hex(32))")
JWT_SECRET_KEY=your_secret_here

# CORS (comma-separated, no trailing slash)
FRONTEND_ORIGINS=http://localhost:5173,http://localhost:3000

# Logging: "text" (default) or "json" (for log aggregators)
LEDGER_LOG_LEVEL=INFO
LEDGER_LOG_FORMAT=text

# Rate limiting
RATE_LIMIT_PER_MINUTE=120
AUTH_RATE_LIMIT_PER_MINUTE=30

# DB connection pool
DB_POOL_MIN=1
DB_POOL_MAX=10

# Background audit cache TTL (seconds)
AUDIT_CACHE_TTL_SECONDS=300
```
