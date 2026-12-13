import asyncio

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from ...core.database import db_connection
from ...core.security import ARGUS_SESSION_COOKIE
from ...services.admin_service import AdminService
from ...services.live_access import watch

router = APIRouter()


async def active_account(token):
    async with db_connection() as conn:
        service = AdminService(conn)
        username = await service.resolve_session(token)
        account = await service.get_user_by_username(username) if username else None
        return account if account and account["is_active"] else None


@router.websocket("/ws/access")
async def access_socket(websocket: WebSocket):
    if not same_origin(websocket):
        await websocket.close(code=1008)
        return
    token = websocket.cookies.get(ARGUS_SESSION_COOKIE)
    try:
        account = await active_account(token) if token else None
    except Exception:
        await websocket.close(code=1013)
        return
    if not account:
        await websocket.close(code=1008)
        return
    try:
        with watch(account["username"]) as changed:
            await websocket.accept()
            received = asyncio.create_task(websocket.receive())
            try:
                while True:
                    changed.clear()
                    current = await active_account(token)
                    if not current or current["username"] != account["username"]:
                        await websocket.send_json({"type": "access"})
                        await websocket.close(code=1008)
                        return
                    await websocket.send_json({"type": "access"})
                    update = asyncio.create_task(changed.wait())
                    try:
                        done, _ = await asyncio.wait(
                            (received, update), timeout=30, return_when=asyncio.FIRST_COMPLETED,
                        )
                    finally:
                        update.cancel()
                        await asyncio.gather(update, return_exceptions=True)
                    if received in done:
                        if received.result()["type"] != "websocket.disconnect":
                            await websocket.close(code=1008)
                        return
            finally:
                received.cancel()
                await asyncio.gather(received, return_exceptions=True)
    except (WebSocketDisconnect, RuntimeError):
        return
    except Exception:
        await websocket.close(code=1013)


def same_origin(websocket):
    scheme = "https" if websocket.url.scheme == "wss" else "http"
    return websocket.headers.get("origin") == f"{scheme}://{websocket.url.netloc}"


async def run_protected_socket(websocket, token, permission, handle):
    try:
        account = await active_account(token)
    except Exception:
        await websocket.close(code=1013)
        return
    if not account or not account["permissions"].get(permission):
        await websocket.close(code=1008)
        return

    async def verify(signal):
        while True:
            signal.clear()
            current = await active_account(token)
            if not current or current["username"] != account["username"] or not current["permissions"].get(permission):
                return
            try:
                await asyncio.wait_for(signal.wait(), timeout=5)
            except TimeoutError:
                pass

    with watch(account["username"]) as signal:
        channel = asyncio.create_task(handle(websocket))
        authorizer = asyncio.create_task(verify(signal))
        try:
            done, _ = await asyncio.wait((channel, authorizer), return_when=asyncio.FIRST_COMPLETED)
            if authorizer in done and not channel.done():
                channel.cancel()
                await asyncio.gather(channel, return_exceptions=True)
                await websocket.close(code=1008)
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
