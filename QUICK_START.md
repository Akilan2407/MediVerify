# MediVerify - Quick Start Guide (After Improvements)

## Installation & Setup

### 1. Clone and Install Dependencies
```bash
cd MediVerify
pip install -r requirements.txt
npm install  # in frontend/
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env and set:
# - LEDGER_DATABASE_URL (or individual DB_* variables)
# - JWT_SECRET_KEY (generate: python -c "import secrets; print(secrets.token_urlsafe(32))")
# - FRONTEND_ORIGINS (your frontend URL)
```

### 3. Initialize Database
```bash
python main.py  # or start the API to auto-initialize
```

### 4. Start the Application

**Backend:**
```bash
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

**Frontend:**
```bash
cd frontend
npm run dev
```

---

## What's Fixed & Improved

### Security
✅ JWT secret no longer falls back to insecure default
✅ HTTP security headers prevent common attacks
✅ Strong password requirements (8+ chars, uppercase, digit)
✅ Rate limiting protects against brute force
✅ Input validation prevents injection attacks

### Reliability  
✅ Automatic retry logic for failed requests (up to 3 times)
✅ 30-second request timeout prevents hanging
✅ Graceful shutdown closes all connections cleanly
✅ Database connection pool properly managed
✅ WebSocket connections cleaned up on shutdown

### Observability
✅ Comprehensive error logging with stack traces
✅ Debug logging for API calls (development mode)
✅ Audit trail of all sensitive operations
✅ Structured logging support for log aggregators

### Data Handling
✅ Pagination support for large result sets
✅ Consistent error response format
✅ Input validation at API boundaries
✅ Proper error messages for debugging

### Frontend
✅ New api-improved.ts with error handling
✅ Automatic retry and timeout handling
✅ Session expiration detection and logout
✅ User-friendly error messages

---

## Key Configuration Variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `LEDGER_DATABASE_URL` | None | PostgreSQL connection string |
| `JWT_SECRET_KEY` | (required) | Secret for signing JWTs |
| `FRONTEND_ORIGINS` | "" | CORS whitelist (comma-separated) |
| `LEDGER_LOG_LEVEL` | INFO | DEBUG, INFO, WARNING, ERROR, CRITICAL |
| `LEDGER_LOG_FORMAT` | text | text or json |
| `RATE_LIMIT_PER_MINUTE` | 120 | Global API rate limit |
| `AUTH_RATE_LIMIT_PER_MINUTE` | 30 | Auth endpoint rate limit |
| `DB_POOL_MIN` | 1 | Minimum database connections |
| `DB_POOL_MAX` | 10 | Maximum database connections |

---

## API Endpoints

### Health Checks
- `GET /health` - Server is running
- `GET /health/db` - Database is accessible
- `GET /health/chain` - Blockchain is operational

### Authentication
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/register` - Create new account
- `GET /api/users?skip=0&limit=50` - List users (admin only, paginated)
- `GET /api/hospitals?skip=0&limit=50` - List hospitals (paginated)

### Claims
- `POST /api/claims/submit` - Submit new claim
- `GET /api/claims/user` - Get user's claims
- `GET /api/claims/{id}` - Get claim details
- `POST /api/claims/approve` - Approve claim (insurer only)
- `POST /api/claims/reject` - Reject claim (insurer only)

### Blockchain
- `POST /ledger/add` - Add bill to ledger
- `GET /ledger/verify/{hash}` - Verify bill authenticity
- `GET /ledger/audit` - Full chain integrity audit
- `GET /audit/log` - Paginated audit log

### WebSocket
- `WS /ws/claims?token=<jwt>` - Real-time claim updates

---

## Error Handling in Frontend

The new API client automatically:
1. Retries failed requests (up to 3 times)
2. Returns structured APIError with statusCode and detail
3. Handles 401 by clearing auth and dispatching event
4. Provides user-friendly error messages

Example usage:
```typescript
import { claimsService, getErrorMessage, APIError } from './services/api-improved';

try {
  const claim = await claimsService.submitClaim(data);
} catch (error) {
  const message = getErrorMessage(error);  // User-friendly message
  if (error instanceof APIError) {
    console.error(`API Error ${error.statusCode}: ${error.detail}`);
  }
}
```

---

## Monitoring & Debugging

### Development Mode
- API calls logged with method/path
- Response status and timing logged
- Error stack traces included
- Available at app startup in browser console

### Production Mode
- Set `LEDGER_LOG_FORMAT=json` for centralized logging
- Monitor `/health` endpoint for uptime
- Track error rates from logs
- Monitor database connection pool usage

### Common Issues

**Database Connection Failed**
- Check LEDGER_DATABASE_URL is correct
- Verify PostgreSQL is running
- Check database credentials
- Ensure database exists: `createdb medverify`

**JWT_SECRET_KEY Not Set**
- App will fail at startup
- Generate with: `python -c "import secrets; print(secrets.token_urlsafe(32))"`
- Add to .env file
- Restart application

**CORS Errors**
- Check FRONTEND_ORIGINS in .env
- Must match frontend URL exactly
- Comma-separated for multiple origins
- No trailing slash

**Rate Limited**
- HTTP 429 response with Retry-After header
- Increase RATE_LIMIT_PER_MINUTE if needed
- Check for brute force attempts in logs

---

## Production Deployment

1. **Security**: Set strong JWT_SECRET_KEY
2. **Database**: Use managed PostgreSQL service
3. **HTTPS**: Enable TLS/SSL
4. **Logging**: Set LEDGER_LOG_FORMAT=json
5. **Monitoring**: Set up alerts and dashboards
6. **Backup**: Configure automated backups
7. **Scaling**: Increase DB_POOL_MAX for high load
8. **Rate Limiting**: Adjust based on expected load

See [IMPROVEMENTS.md](./IMPROVEMENTS.md) for detailed production guide.

---

## Support & Documentation

- API Documentation: http://localhost:8000/docs (Swagger)
- Alternative API Docs: http://localhost:8000/redoc
- Full improvements guide: [IMPROVEMENTS.md](./IMPROVEMENTS.md)
- Configuration help: [.env.example](./.env.example)
- Bug tracking: See issues in repository

---

## What NOT to Do

❌ Don't commit .env file to version control
❌ Don't use default JWT_SECRET_KEY in production
❌ Don't disable HTTPS in production
❌ Don't increase rate limits without monitoring
❌ Don't ignore error logs
❌ Don't skip database backups
❌ Don't expose /docs endpoint in production
❌ Don't use same database for dev and prod
