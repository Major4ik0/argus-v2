# backend/app/services/ad_auth.py
# -*- coding: utf-8 -*-
import asyncio
import logging
import ssl
from typing import Optional, Tuple

from ldap3 import Connection, NONE, SIMPLE, SUBTREE, Server, Tls
from ldap3.utils.conv import escape_filter_chars

from ..core.config import settings

logger = logging.getLogger("argus.ldap")

_LDAP_TIMEOUT = 4
_COMMON_OPENLDAP_OUS = ("users", "people", "accounts", "staff", "employees", "members")


def _extract_short_username(login: str) -> str:
    clean = (login or "").strip()
    if "\\" in clean:
        clean = clean.rsplit("\\", 1)[1].strip()
    if "@" in clean:
        clean = clean.split("@", 1)[0].strip()
    return clean


def _extract_display_name(conn: Connection, base_dn: str, short_user: str) -> Optional[str]:
    """Считывает displayName/cn/sn авторизованного пользователя без chasing referrals."""
    try:
        escaped = escape_filter_chars(short_user)
        search_filter = f"(|(sAMAccountName={escaped})(uid={escaped})(cn={escaped}))"
        ok = conn.search(
            search_base=base_dn,
            search_filter=search_filter,
            search_scope=SUBTREE,
            attributes=["displayName", "cn", "gecos"],
            size_limit=1,
        )
        if ok and conn.entries:
            entry = conn.entries[0]
            for attr in ("displayName", "cn", "gecos"):
                val = getattr(entry, attr, None)
                if val is not None and getattr(val, "value", None):
                    text = str(val.value).strip()
                    if text and text.lower() != short_user.lower():
                        return text
    except Exception as exc:
        logger.debug("[AUTH LDAP] Не удалось прочитать профиль пользователя %s (%s)", short_user, type(exc).__name__)
    return None


def _try_bind(server: Server, principal: str, password: str) -> Tuple[Optional[Connection], int, str]:
    """
    Выполняет одиночную попытку SIMPLE bind к LDAP/AD без auto_referrals.
    Возвращает (Connection|None, ldap_result_code, message).
    """
    conn = None
    try:
        conn = Connection(
            server,
            user=principal,
            password=password,
            authentication=SIMPLE,
            auto_bind=False,
            auto_referrals=False,
            receive_timeout=_LDAP_TIMEOUT,
        )
        if conn.bind():
            return conn, 0, ""
        res = conn.result or {}
        code = int(res.get("result", -1) or -1)
        msg = str(res.get("message", "") or res.get("description", "") or "")
        conn.unbind()
        return None, code, msg
    except Exception as exc:
        if conn is not None:
            try:
                conn.unbind()
            except Exception:
                pass
        return None, -1, str(exc)


def _is_ad_hard_rejection(code: int, message: str) -> bool:
    """
    Определяет жесткий отказ Active Directory по неверному паролю/блокировке,
    чтобы не плодить лишние bind-попытки и не блокировать учетную запись в домене.
    """
    if code != 49:
        return False
    msg_lower = (message or "").lower()
    # Windows AD возвращает коды: 52e (неверный пароль), 775 (блокировка), 532/533/701 (истек/отключен)
    return any(marker in msg_lower for marker in ("data 775", "data 533", "data 532", "data 701", "data 52e"))


def _sync_authenticate_ad_with_profile(username: str, password: str, config: dict | None = None) -> Tuple[bool, Optional[str]]:
    clean_user = (username or "").strip()
    if not clean_user or password is None or password == "":
        return False, None

    server_ip = (config["ad_server"] if config else settings.ad_server).strip()
    domain = (config["ad_domain"] if config else settings.ad_domain).strip()
    if not server_ip or not domain:
        logger.error("[AUTH LDAP] Не заданы AD_SERVER (%r) или AD_DOMAIN (%r)", server_ip, domain)
        return False, None

    dc_suffix = ",".join(f"dc={part.strip()}" for part in domain.split(".") if part.strip())
    short_user = _extract_short_username(clean_user)
    escaped_user = escape_filter_chars(short_user)

    try:
        # Обязательно get_info=NONE для стабильной работы с OpenLDAP и Windows AD в закрытом контуре
        if "://" in server_ip or "/" in server_ip or ":" in server_ip:
            raise ValueError("AD_SERVER must be a hostname without scheme or port")
        server = Server(
            server_ip, port=settings.ad_ldaps_port, use_ssl=True,
            tls=Tls(validate=ssl.CERT_REQUIRED, ca_certs_file=settings.ad_ca_file or None),
            get_info=NONE, connect_timeout=_LDAP_TIMEOUT,
        )

        # 1. Если передан явный DN
        lower_user = clean_user.lower()
        if lower_user.startswith(("cn=", "uid=")):
            conn, code, msg = _try_bind(server, clean_user, password)
            if conn is not None:
                display = _extract_display_name(conn, dc_suffix, short_user)
                conn.unbind()
                logger.info("[AUTH LDAP] Успешная авторизация по прямому DN: %s", clean_user)
                return True, display
            logger.warning("[AUTH LDAP] Ошибка входа по прямому DN %s (code=%s)", clean_user, code)
            return False, None

        # 2. Анонимный поиск точного DN (если разрешен сервером, без расхода попыток пароля)
        try:
            anon_conn = Connection(
                server,
                authentication=SIMPLE,
                auto_bind=False,
                auto_referrals=False,
                receive_timeout=_LDAP_TIMEOUT,
            )
            if anon_conn.bind():
                search_filter = f"(|(uid={escaped_user})(cn={escaped_user})(sAMAccountName={escaped_user})(mail={escaped_user}))"
                ok = anon_conn.search(
                    search_base=dc_suffix,
                    search_filter=search_filter,
                    search_scope=SUBTREE,
                    attributes=["cn", "uid", "displayName"],
                    size_limit=1,
                )
                if ok and anon_conn.entries:
                    target_dn = str(anon_conn.entries[0].entry_dn)
                    entry_disp = getattr(anon_conn.entries[0], "displayName", None)
                    entry_cn = getattr(anon_conn.entries[0], "cn", None)
                    anon_display = (
                        str(entry_disp.value).strip()
                        if entry_disp is not None and getattr(entry_disp, "value", None)
                        else (str(entry_cn.value).strip() if entry_cn is not None and getattr(entry_cn, "value", None) else None)
                    )
                    anon_conn.unbind()

                    user_conn, code, _ = _try_bind(server, target_dn, password)
                    if user_conn is not None:
                        display = _extract_display_name(user_conn, dc_suffix, short_user) or anon_display
                        user_conn.unbind()
                        logger.info("[AUTH LDAP] Успешная авторизация через найденный DN: %s", target_dn)
                        return True, display
                    logger.warning("[AUTH LDAP] Неверный пароль для найденного DN %s (code=%s)", target_dn, code)
                    return False, None
                anon_conn.unbind()
        except Exception as exc:
            logger.debug("[AUTH LDAP] Анонимный поиск пропущен (%s, %s)", server_ip, type(exc).__name__)

        # 3. Если пользователь явно указал UPN (user@domain) или Down-level (DOMAIN\user)
        if "@" in clean_user or "\\" in clean_user:
            conn, code, msg = _try_bind(server, clean_user, password)
            if conn is not None:
                display = _extract_display_name(conn, dc_suffix, short_user)
                conn.unbind()
                logger.info("[AUTH LDAP] Успешная авторизация по принципалу: %s", clean_user)
                return True, display
            if _is_ad_hard_rejection(code, msg):
                logger.warning("[AUTH LDAP] Отказ AD для %s (code=%s)", clean_user, code)
                return False, None

        # 4. Windows Active Directory: сначала UPN <login>@<domain>, затем NETBIOS\<login>
        ad_principals = [f"{short_user}@{domain}"]
        netbios_domain = domain.split(".")[0].strip().upper()
        if netbios_domain:
            ad_principals.append(f"{netbios_domain}\\{short_user}")

        for principal in ad_principals:
            conn, code, msg = _try_bind(server, principal, password)
            if conn is not None:
                display = _extract_display_name(conn, dc_suffix, short_user)
                conn.unbind()
                logger.info("[AUTH LDAP] Успешная авторизация AD: %s", principal)
                return True, display
            # Код 34 (invalidDNSyntax) характерен для OpenLDAP при передаче user@domain / DOMAIN\user
            if code == 34:
                break
            if _is_ad_hard_rejection(code, msg):
                logger.warning("[AUTH LDAP] Отказ AD для %s (code=%s)", principal, code)
                return False, None

        # 5. OpenLDAP DNs: прямой корень и стандартные организационные подразделения
        openldap_principals = [
            f"cn={short_user},{dc_suffix}",
            f"uid={short_user},{dc_suffix}",
        ]
        for ou in _COMMON_OPENLDAP_OUS:
            openldap_principals.append(f"uid={short_user},ou={ou},{dc_suffix}")
            openldap_principals.append(f"cn={short_user},ou={ou},{dc_suffix}")

        for principal in openldap_principals:
            conn, code, msg = _try_bind(server, principal, password)
            if conn is not None:
                display = _extract_display_name(conn, dc_suffix, short_user)
                conn.unbind()
                logger.info("[AUTH LDAP] Успешная авторизация OpenLDAP: %s", principal)
                return True, display

        logger.warning("[AUTH LDAP] Авторизация отклонена для %s (сервер=%s, домен=%s)", clean_user, server_ip, domain)
        return False, None
    except Exception as exc:
        logger.error("[AUTH LDAP] Сетевая ошибка соединения с %s (%s)", server_ip, type(exc).__name__)
        return False, None


async def authenticate_ad_with_profile(username: str, password: str, config: dict | None = None) -> Tuple[bool, Optional[str]]:
    """Асинхронная проверка учетных данных через ldap3 с возвратом (success, display_name)."""
    return await asyncio.to_thread(_sync_authenticate_ad_with_profile, username, password, config)


async def authenticate_ad(username: str, password: str) -> bool:
    """Асинхронный вызов проверки учетных данных строго через ldap3."""
    ok, _ = await asyncio.to_thread(_sync_authenticate_ad_with_profile, username, password)
    return ok
