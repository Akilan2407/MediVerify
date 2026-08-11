"""
api/ws.py — WebSocket ConnectionManager.

Provides a thread-safe registry of active WebSocket connections keyed by
user_id. Other parts of the application (e.g. the claims router) use this
manager to push real-time status updates to connected clients.

Architecture
------------
                    ┌──────────────────────────────┐
                    │     ConnectionManager         │
                    │  (attached to app.state)      │
                    │                               │
  /ws/claims ──────►  connect(ws, user_id)         │
                    │  disconnect(ws, user_id)      │
                    │                               │
  POST /claims/     │  broadcast_to_user(user_id,   │──► WebSocket clients
    approve         │    {type, claim_id, status})  │
  POST /claims/     │                               │
    reject          │  broadcast_to_all(data)       │──► all clients
                    └──────────────────────────────┘

The ConnectionManager holds no persistent state — all connections are
in-memory and lost on process restart, which is correct for WebSockets.
"""
from __future__ import annotations

import asyncio
import logging
from typing import Dict, List

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Registry of live WebSocket connections, keyed by user_id.

    Thread-safe (uses asyncio.Lock — safe inside a single event loop).
    Multiple connections per user are supported (e.g. two browser tabs).
    """

    def __init__(self) -> None:
        # user_id → list of active WebSocket connections
        self._connections: Dict[str, List[WebSocket]] = {}
        self._lock = asyncio.Lock()

    # ── Lifecycle ─────────────────────────────────────────────────────────────

    async def connect(self, websocket: WebSocket, user_id: str) -> None:
        """Accept *websocket* and register it under *user_id*."""
        await websocket.accept()
        async with self._lock:
            self._connections.setdefault(user_id, []).append(websocket)
        logger.info("WS connected  user_id=%s  total=%d", user_id, self.total_connections)

    async def disconnect(self, websocket: WebSocket, user_id: str) -> None:
        """Remove *websocket* from the registry."""
        async with self._lock:
            conns = self._connections.get(user_id, [])
            if websocket in conns:
                conns.remove(websocket)
            if not conns:
                self._connections.pop(user_id, None)
        logger.info("WS disconnected  user_id=%s  total=%d", user_id, self.total_connections)

    # ── Broadcast ─────────────────────────────────────────────────────────────

    async def broadcast_to_user(self, user_id: str, data: dict) -> None:
        """Send *data* as JSON to **all** open sockets for *user_id*.

        Dead sockets are silently removed.
        """
        async with self._lock:
            conns = list(self._connections.get(user_id, []))

        dead: List[WebSocket] = []
        for ws in conns:
            try:
                await ws.send_json(data)
            except Exception as exc:
                logger.debug("WS send failed (user=%s): %s — removing", user_id, exc)
                dead.append(ws)

        for ws in dead:
            await self.disconnect(ws, user_id)

    async def broadcast_to_all(self, data: dict) -> None:
        """Broadcast *data* to **every** connected user.

        Useful for system-wide announcements (e.g. chain audit results).
        """
        async with self._lock:
            user_ids = list(self._connections.keys())

        for uid in user_ids:
            await self.broadcast_to_user(uid, data)

    # ── Introspection ─────────────────────────────────────────────────────────

    @property
    def total_connections(self) -> int:
        """Return the total number of open WebSocket connections across all users."""
        return sum(len(v) for v in self._connections.values())

    @property
    def connected_users(self) -> List[str]:
        """Return a list of user_ids currently connected."""
        return list(self._connections.keys())

    async def disconnect_all(self) -> None:
        """Gracefully close all WebSocket connections."""
        async with self._lock:
            all_conns = []
            for conns in self._connections.values():
                all_conns.extend(conns)
            self._connections.clear()

        for ws in all_conns:
            try:
                await ws.close(code=1000, reason="Server shutting down")
            except Exception as exc:
                logger.warning("Error closing WebSocket on shutdown: %s", exc)

        logger.info("All %d WebSocket connections closed", len(all_conns))
