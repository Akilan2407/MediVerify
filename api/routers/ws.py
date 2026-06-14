"""
api/routers/ws.py — WebSocket endpoint for real-time claim status updates.

Endpoint
--------
WS /ws/claims?token=<jwt>

Authentication
--------------
The JWT is passed as a query-string parameter (Bearer headers are not
available in browser WebSocket APIs). The token is decoded using the same
decode_jwt() function as the HTTP endpoints — no separate auth flow.

Message protocol
----------------
Server → Client (push events):
  {
    "type": "claim_update",
    "claim_id": "CLAIM-abc12345",
    "claim_number": "CLM-AB1234",
    "new_status": "approved" | "rejected" | "fraud_detected",
    "actor_id": "INSURER-01",
    "message": "Claim approved and locked on blockchain."
  }

Server → Client (system broadcast):
  {
    "type": "audit_complete",
    "integrity": "SAFE" | "WARNING" | "COMPROMISED",
    "total_blocks": 42
  }

Client → Server (keep-alive):
  "ping"  →  server responds with {"type": "pong"}

Close codes
-----------
  1008 Policy Violation — invalid or expired JWT
"""
from __future__ import annotations

import logging

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from api.services.users_service import decode_jwt
from api.ws import ConnectionManager

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Real-Time (WebSocket)"])


@router.websocket("/ws/claims")
async def ws_claims(
    websocket: WebSocket,
    token: str = Query(..., description="JWT access token (same as the HTTP Bearer token)"),
) -> None:
    """WebSocket endpoint for real-time claim status push notifications.

    Connect with:
        ws://localhost:8000/ws/claims?token=<your_jwt>

    The server will push a JSON message whenever a claim you are involved in
    changes status (approved / rejected / fraud_detected).
    """
    # ── Auth ──────────────────────────────────────────────────────────────────
    payload = decode_jwt(token)
    if not payload or "user_id" not in payload:
        logger.warning("WS rejected: invalid/expired token (path=%s)", websocket.url.path)
        await websocket.close(code=1008, reason="Invalid or expired authentication token")
        return

    user_id: str = payload["user_id"]

    # ── Register connection ───────────────────────────────────────────────────
    mgr: ConnectionManager = websocket.app.state.connection_manager
    await mgr.connect(websocket, user_id)

    # ── Message loop ──────────────────────────────────────────────────────────
    try:
        while True:
            raw = await websocket.receive_text()
            if raw.strip().lower() == "ping":
                await websocket.send_json({"type": "pong"})
            else:
                # Ignore unrecognised client messages
                logger.debug("WS unrecognised message from %s: %r", user_id, raw[:80])
    except WebSocketDisconnect as exc:
        logger.info("WS client disconnected  user_id=%s  code=%s", user_id, exc.code)
    finally:
        await mgr.disconnect(websocket, user_id)
