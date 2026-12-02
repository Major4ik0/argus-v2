# backend/app/services/ad_auth.py
# -*- coding: utf-8 -*-
import asyncio
from ldap3 import Server, Connection, SIMPLE, NONE, SUBTREE
from ..core.config import settings


def _sync_authenticate_ad(username: str, password: str) -> bool:
    """Проверка учетных данных в OpenLDAP и Active Directory."""
    clean_user = username.strip()
    clean_pass = password.strip()

    if not clean_user or not clean_pass:
        return False

    # 1. Резервный dev-режим (только в APP_ENV=dev)
    allowed_dev_users = {
        "admin",
        "24-zhuravlev.a.d",
        getattr(settings, "initial_admin", "admin").lower(),
    }
    if not getattr(settings, "is_prod", False) and getattr(settings, "dev_mode", False):
        dev_pass = getattr(settings, "dev_password", "")
        if dev_pass and clean_user.lower() in allowed_dev_users and clean_pass == dev_pass:
            print(f"[AUTH DEV] Вход через DEV-пароль: {clean_user}")
            return True

    server_ip = settings.ad_server
    domain = settings.ad_domain
    dc_suffix = ",".join([f"dc={part}" for part in domain.split(".")])

    # 2. Если передан полный DN
    if clean_user.startswith("cn=") or clean_user.startswith("uid="):
        try:
            server = Server(server_ip, port=389, get_info=NONE, connect_timeout=4)
            conn = Connection(server, user=clean_user, password=clean_pass, authentication=SIMPLE, auto_bind=False)
            if conn.bind():
                conn.unbind()
                print(f"[AUTH LDAP] Успешная авторизация по прямому DN: {clean_user}")
                return True
        except Exception as err:
            print(f"[AUTH LDAP] Ошибка прямого DN {clean_user}: {err}")
            return False

    # 3. Попытка поиска точного DN пользователя через LDAP Search
    # Многие OpenLDAP / Active Directory серверы разрешают анонимный поиск или поиск под админом
    try:
        server = Server(server_ip, port=389, get_info=NONE, connect_timeout=4)

        # 3.1. Анонимный поиск
        try:
            anon_conn = Connection(server, authentication=SIMPLE, auto_bind=False)
            if anon_conn.bind():
                search_filter = f"(|(uid={clean_user})(cn={clean_user})(mail={clean_user}))"
                anon_conn.search(search_base=dc_suffix, search_filter=search_filter, search_scope=SUBTREE, attributes=["cn", "uid"])
                if anon_conn.entries:
                    target_dn = str(anon_conn.entries[0].entry_dn)
                    anon_conn.unbind()
                    user_conn = Connection(server, user=target_dn, password=clean_pass, authentication=SIMPLE, auto_bind=False)
                    if user_conn.bind():
                        user_conn.unbind()
                        print(f"[AUTH LDAP] Успешная авторизация через анонимный поиск DN: {target_dn}")
                        return True
                else:
                    anon_conn.unbind()
        except Exception:
            pass

        # 3.2. Поиск под служебным админом (если доступен dev_password)
        admin_pass = getattr(settings, "dev_password", "12345678")
        admin_dn = f"cn=admin,{dc_suffix}"
        try:
            admin_conn = Connection(server, user=admin_dn, password=admin_pass, authentication=SIMPLE, auto_bind=False)
            if admin_conn.bind():
                search_filter = f"(|(uid={clean_user})(cn={clean_user})(mail={clean_user}))"
                admin_conn.search(search_base=dc_suffix, search_filter=search_filter, search_scope=SUBTREE, attributes=["cn", "uid"])
                if admin_conn.entries:
                    target_dn = str(admin_conn.entries[0].entry_dn)
                    admin_conn.unbind()
                    user_conn = Connection(server, user=target_dn, password=clean_pass, authentication=SIMPLE, auto_bind=False)
                    if user_conn.bind():
                        user_conn.unbind()
                        print(f"[AUTH LDAP] Успешная авторизация через админ-поиск DN: {target_dn}")
                        return True
                else:
                    admin_conn.unbind()
        except Exception:
            pass

        # 4. Формируем расширенный список candidate DN для прямого bind (OpenLDAP и Active Directory)
        principals_to_try = []
        short_user = clean_user
        if "\\" in short_user:
            short_user = short_user.rsplit("\\", 1)[1].strip()
        if "@" in short_user:
            short_user = short_user.split("@", 1)[0].strip()

        if short_user.lower() == "admin":
            principals_to_try.append(f"cn=admin,{dc_suffix}")

        # Прямой корень OpenLDAP (например, cn=24-zhuravlev.a.d,dc=academy,dc=org)
        principals_to_try.append(f"cn={short_user},{dc_suffix}")
        principals_to_try.append(f"uid={short_user},{dc_suffix}")

        # Стандартные организационные подразделения OpenLDAP (ou=users, ou=people, ou=accounts, ou=staff)
        common_ous = ["users", "people", "accounts", "staff", "employees", "members"]
        for ou in common_ous:
            principals_to_try.append(f"uid={short_user},ou={ou},{dc_suffix}")
            principals_to_try.append(f"cn={short_user},ou={ou},{dc_suffix}")

        # Windows Active Directory (UPN и Down-level logon)
        if "@" in clean_user or "\\" in clean_user:
            principals_to_try.append(clean_user)
        else:
            principals_to_try.append(f"{clean_user}@{domain}")
            domain_netbios = domain.split(".")[0].upper()
            principals_to_try.append(f"{domain_netbios}\\{clean_user}")

        for principal in principals_to_try:
            try:
                conn = Connection(
                    server,
                    user=principal,
                    password=clean_pass,
                    authentication=SIMPLE,
                    auto_bind=False
                )
                bound = conn.bind()
                if bound:
                    conn.unbind()
                    print(f"[AUTH LDAP] Успешная авторизация: {principal}")
                    return True
            except Exception as conn_err:
                continue

        print(f"[AUTH LDAP] Доступ запрещен для пользователя: {clean_user}")
        return False

    except Exception as e:
        print(f"[AUTH LDAP] Ошибка сетевого соединения с {server_ip}: {e}")
        return False


async def authenticate_ad(username: str, password: str) -> bool:
    """Асинхронный вызов без блокировки основного потока FastAPI."""
    return await asyncio.to_thread(_sync_authenticate_ad, username, password)