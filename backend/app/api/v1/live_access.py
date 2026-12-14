import asyncio
import json
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse

from ...core.database import db_connection
from ...core.security import ARGUS_SESSION_COOKIE
from ...services.admin_service import AdminService, token_digest
from ...services.live_access import watch
from ...services.network_policy import address_of, policy
from ...services.session_manager import CONTACT_TIMEOUT, Tab, peer_ip, record_contact, tabs

router = APIRouter()
logger = logging.getLogger(__name__)


async def active_account(token):
    if not token:
        return None
    async with db_connection() as conn:
        service = AdminService(conn)
        row = await conn.fetchrow("""
            SELECT username, public_id, expires_at FROM public.argus_sessions
            WHERE token_hash = $1 AND expires_at > now()
        """, token_digest(token))
        account = await service.get_user_by_username(row["username"]) if row else None
        if not account or not account["is_active"]:
            return None
        return {**account, "session_id": row["public_id"], "session_expires_at": row["expires_at"]}


async def unavailable_socket(websocket):
    response = JSONResponse({"detail": "Авторизация WebSocket временно недоступна"}, 503)
    if "websocket.http.response" in websocket.scope.get("extensions", {}):
        await websocket.send_denial_response(response)
    else:
        await websocket.close(code=1013)


@router.websocket("/ws/access")
async def access_socket(websocket: WebSocket):
    if not same_origin(websocket):
        await websocket.close(code=1008)
        return
    token = websocket.cookies.get(ARGUS_SESSION_COOKIE)
    try:
        account = await active_account(token)
    except Exception as exc:
        logger.debug("WebSocket auth backend unavailable: %s", type(exc).__name__)
        await unavailable_socket(websocket)
        return
    if not account:
        await websocket.close(code=1008)
        return

    loop = asyncio.get_running_loop()
    tab = Tab(account["session_id"], peer_ip(websocket), loop.time())
    changed = None
    try:
        with watch(account["username"], tab.session_id) as changed:
            await websocket.accept()
            tabs.add(tab)
            policy.listeners[changed] = address_of(websocket.scope.get("client"))
            changed.set()
            expires_at = account["session_expires_at"]
            while True:
                if changed.is_set():
                    changed.clear()
                    current = await active_account(token)
                    if not current or current["session_id"] != tab.session_id:
                        await websocket.send_json({"type": "access"})
                        await websocket.close(code=1008)
                        return
                    expires_at = current["session_expires_at"]
                    await websocket.send_json({"type": "access"})
                until_expiry = (expires_at - datetime.now(timezone.utc)).total_seconds()
                if until_expiry <= 0:
                    await websocket.send_json({"type": "access"})
                    await websocket.close(code=1008)
                    return
                received = asyncio.create_task(websocket.receive())
                update = asyncio.create_task(changed.wait())
                remaining = max(0, tab.contact + CONTACT_TIMEOUT - loop.time())
                try:
                    done, _ = await asyncio.wait(
                        (received, update), timeout=min(remaining, until_expiry), return_when=asyncio.FIRST_COMPLETED,
                    )
                finally:
                    for task in (received, update):
                        task.cancel()
                    await asyncio.gather(received, update, return_exceptions=True)
                if not done:
                    if until_expiry <= remaining:
                        await websocket.send_json({"type": "access"})
                        await websocket.close(code=1008)
                    else:
                        await websocket.close(code=1001)
                    return
                if received in done:
                    message = received.result()
                    if message["type"] == "websocket.disconnect":
                        return
                    raw = message.get("text") or ""
                    try:
                        payload = json.loads(raw) if len(raw) <= 256 else None
                    except ValueError:
                        payload = None
                    if not record_contact(tab, payload):
                        await websocket.close(code=1008)
                        return
    except (WebSocketDisconnect, RuntimeError):
        return
    except Exception:
        await websocket.close(code=1013)
    finally:
        if changed is not None:
            policy.listeners.pop(changed, None)
        tabs.discard(tab)


def same_origin(websocket):
    scheme = "https" if websocket.url.scheme == "wss" else "http"
    matches = websocket.headers.get("origin") == f"{scheme}://{websocket.url.netloc}"
    if not matches:
        logger.debug("WebSocket denied: Origin does not match the ASGI scheme and host")
    return matches


async def run_protected_socket(websocket, token, permission, handle):
    try:
        account = await active_account(token)
    except Exception as exc:
        logger.debug("WebSocket auth backend unavailable: %s", type(exc).__name__)
        await unavailable_socket(websocket)
        return
    if not account or not account["permissions"].get(permission):
        logger.debug("WebSocket denied: invalid session or missing %s permission", permission)
        await websocket.close(code=1008)
        return

    async def verify(signal):
        while True:
            signal.clear()
            try:
                current = await active_account(token)
            except Exception:
                return 1013
            if not current or current["username"] != account["username"] or not current["permissions"].get(permission):
                return 1008
            try:
                await asyncio.wait_for(signal.wait(), timeout=5)
            except TimeoutError:
                pass

    with watch(account["username"], account["session_id"]) as signal:
        channel = asyncio.create_task(handle(websocket))
        authorizer = asyncio.create_task(verify(signal))
        try:
            done, _ = await asyncio.wait((channel, authorizer), return_when=asyncio.FIRST_COMPLETED)
            if authorizer in done and not channel.done():
                channel.cancel()
                await asyncio.gather(channel, return_exceptions=True)
                await websocket.close(code=authorizer.result())
            elif channel in done:
                await channel
        except (WebSocketDisconnect, RuntimeError):
            pass
        finally:
            for task in (channel, authorizer):
                task.cancel()
            await asyncio.gather(channel, authorizer, return_exceptions=True)


def stream_authorizer(token, username, permission, signal):
    checked_until = 0

    async def authorize():
        nonlocal checked_until
        now = asyncio.get_running_loop().time()
        if now < checked_until and not signal.is_set():
            return True
        signal.clear()
        try:
            account = await active_account(token)
        except Exception:
            return False
        checked_until = now + 5
        return bool(account and account["username"] == username and account["permissions"].get(permission))

    return authorize
