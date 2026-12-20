"""Browser write protection and shared pre-LDAP admission limits."""
import hashlib
from urllib.parse import urlsplit

from fastapi import HTTPException
from starlette.datastructures import Headers
from starlette.responses import JSONResponse

from ..core.config import settings


class BrowserWriteGuard:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] in {"GET", "HEAD", "OPTIONS"}:
            return await self.app(scope, receive, send)
        headers = Headers(scope=scope)
        origin = headers.get("origin")
        if origin is None and headers.get("referer"):
            try:
                ref = urlsplit(headers["referer"])
                origin = f"{ref.scheme}://{ref.netloc}"
            except ValueError:
                origin = "null"
        expected = f'{scope["scheme"]}://{headers.get("host", "")}'
        allowed = {expected}
        if not settings.is_prod:
            allowed.update(settings.CORS_ORIGINS)
        # Non-browser clients without cookies may call the API without Origin.
        if origin is not None:
            valid = origin in allowed and origin != "null"
        else:
            site = headers.get("sec-fetch-site")
            valid = site == "same-origin" or (site is None and "cookie" not in headers)
        if not valid:
            return await JSONResponse({"detail": "Недопустимый источник запроса"}, 403)(scope, receive, send)
        return await self.app(scope, receive, send)


async def limit_login(conn, address, username):
    """Atomic fixed windows, shared between workers. Charge the IP before creating a user key."""
    for kind, value, limit in (("ip", address or "unknown", 120), ("user", username, 8)):
        key = "login:" + kind + ":" + hashlib.sha256(value.encode()).hexdigest()
        count = await conn.fetchval("""
            INSERT INTO public.argus_approval_attempts AS a (initiator, window_start, attempts)
            VALUES ($1, NOW(), 1)
            ON CONFLICT (initiator) DO UPDATE SET
                attempts = CASE WHEN a.window_start <= NOW() - INTERVAL '1 minute'
                                THEN 1 ELSE least(a.attempts + 1, 121) END,
                window_start = CASE WHEN a.window_start <= NOW() - INTERVAL '1 minute'
                                    THEN NOW() ELSE a.window_start END
            RETURNING attempts
        """, key)
        if count > limit:
            raise HTTPException(429, "Слишком много попыток входа. Повторите через минуту.",
                                headers={"Retry-After": "60"})
