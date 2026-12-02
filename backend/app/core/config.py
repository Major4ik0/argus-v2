import json
import logging
import os
from pathlib import Path
from typing import List, Dict, Any, Optional
from pydantic import PrivateAttr
from pydantic_settings import BaseSettings, SettingsConfigDict

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
DB_CONFIG_PATH = DATA_DIR / "db_config.json"
SECURITY_CONFIG_PATH = DATA_DIR / "security_config.json"
SOURCE_DB_CONFIG_PATH = DATA_DIR / "source_db_config.json"

DEFAULT_DB_HOST = "217.60.98.50"
DEFAULT_DB_PASSWORD = "12345678"
DEFAULT_DEV_PASSWORD = "12345678"


def _read_json_file(path: Path, label: str) -> Dict[str, Any]:
    if path.exists():
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
                return data if isinstance(data, dict) else {}
        except Exception as e:
            print(f"Ошибка чтения конфигурации {label} ({path}): {e}")
    return {}


def _write_json_file(path: Path, data: Dict[str, Any]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def read_source_db_config_file() -> Dict[str, Any]:
    """Чтение пользовательской конфигурации источника БД из JSON-файла при наличии."""
    return _read_json_file(SOURCE_DB_CONFIG_PATH, "источника БД")


def write_source_db_config_file(data: Dict[str, Any]) -> None:
    """Запись пользовательской конфигурации источника БД в JSON-файл."""
    _write_json_file(SOURCE_DB_CONFIG_PATH, data)


def read_security_config_file() -> Dict[str, Any]:
    """Чтение пользовательской конфигурации безопасности/AD из JSON-файла при наличии."""
    return _read_json_file(SECURITY_CONFIG_PATH, "безопасности")


def write_security_config_file(data: Dict[str, Any]) -> None:
    """Запись пользовательской конфигурации безопасности/AD в JSON-файл."""
    _write_json_file(SECURITY_CONFIG_PATH, data)


def read_db_config_file() -> Dict[str, Any]:
    """Чтение пользовательской конфигурации БД из JSON-файла, если он существует."""
    return _read_json_file(DB_CONFIG_PATH, "БД")


def write_db_config_file(data: Dict[str, Any]) -> None:
    """Запись пользовательской конфигурации БД в JSON-файл."""
    _write_json_file(DB_CONFIG_PATH, data)


class Settings(BaseSettings):
    PROJECT_NAME: str = "АРГУС API"
    API_V1_STR: str = "/api/v1"
    APP_ENV: str = "dev"

    # Параметры БД
    DB_HOST: str = DEFAULT_DB_HOST
    DB_PORT: int = 5432
    DB_USER: str = "postgres"
    DB_PASSWORD: str = DEFAULT_DB_PASSWORD
    DB_NAME: str = "organaizer12"

    # Вторичная база данных (Источник для импорта)
    SOURCE_DB_ENABLED: bool = False
    SOURCE_DB_HOST: str = "10.55.12.59"
    SOURCE_DB_PORT: int = 5432
    SOURCE_DB_USER: str = "postgres"
    SOURCE_DB_PASSWORD: str = ""
    SOURCE_DB_NAME: str = "organaizer_source"

    # Active Directory / LDAP и безопасность
    dev_mode: bool = True
    dev_password: str = DEFAULT_DEV_PASSWORD
    initial_admin: str = "admin"
    ADMIN_INITIAL_PASSWORD: str = ""
    ad_server: str = "127.0.0.1"
    ad_domain: str = "academy.org"

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    _config_sources: Dict[str, str] = PrivateAttr(default_factory=dict)

    @property
    def env_mode(self) -> str:
        raw = (self.APP_ENV or "dev").strip().lower()
        return "prod" if raw in ("prod", "production") else "dev"

    @property
    def is_prod(self) -> bool:
        return self.env_mode == "prod"

    @staticmethod
    def _env_has(*names: str) -> bool:
        return any(name in os.environ and str(os.environ.get(name, "")).strip() != "" for name in names)

    def __init__(self, **values):
        super().__init__(**values)
        self.APP_ENV = self.env_mode
        # Приоритет: OS ENV > .env > backend/data/*.json > defaults
        self.apply_custom_db_config(respect_env=True)
        self.apply_custom_security_config(respect_env=True)
        self.apply_custom_source_db_config(respect_env=True)
        self.enforce_environment_policy(raise_on_error=False)

    def _apply_mapped(
        self,
        custom: Dict[str, Any],
        mapping: Dict[str, tuple],
        source_group: str,
        respect_env: bool,
    ) -> bool:
        if not custom:
            self._config_sources[source_group] = "ENV/.env" if any(
                self._env_has(*env_names) for _, (_, env_names) in mapping.items()
            ) else "default"
            return False

        applied_json = False
        for json_key, (attr_name, env_names) in mapping.items():
            if json_key not in custom:
                continue
            val = custom[json_key]
            if val is None or (isinstance(val, str) and not val.strip() and attr_name not in ("DB_PASSWORD", "SOURCE_DB_PASSWORD", "dev_password")):
                continue
            if respect_env and self._env_has(*env_names):
                continue
            if attr_name in ("DB_PORT", "SOURCE_DB_PORT"):
                try:
                    setattr(self, attr_name, int(val))
                    applied_json = True
                except (ValueError, TypeError):
                    pass
            elif attr_name in ("SOURCE_DB_ENABLED", "dev_mode"):
                setattr(self, attr_name, bool(val))
                applied_json = True
            else:
                setattr(self, attr_name, str(val))
                applied_json = True

        if respect_env and any(self._env_has(*env_names) for _, (_, env_names) in mapping.items()):
            self._config_sources[source_group] = "ENV + JSON" if applied_json else "ENV"
        elif applied_json:
            self._config_sources[source_group] = "JSON"
        else:
            self._config_sources[source_group] = ".env/default"
        return applied_json

    def apply_custom_source_db_config(self, respect_env: bool = True) -> bool:
        """Применяет параметры подключения к источнику из data/source_db_config.json."""
        custom = read_source_db_config_file()
        return self._apply_mapped(
            custom,
            {
                "host": ("SOURCE_DB_HOST", ("SOURCE_DB_HOST",)),
                "port": ("SOURCE_DB_PORT", ("SOURCE_DB_PORT",)),
                "user": ("SOURCE_DB_USER", ("SOURCE_DB_USER",)),
                "password": ("SOURCE_DB_PASSWORD", ("SOURCE_DB_PASSWORD",)),
                "db_name": ("SOURCE_DB_NAME", ("SOURCE_DB_NAME",)),
                "enabled": ("SOURCE_DB_ENABLED", ("SOURCE_DB_ENABLED",)),
            },
            "source_db",
            respect_env=respect_env,
        )

    def apply_custom_security_config(self, respect_env: bool = True) -> bool:
        """Применяет параметры безопасности из data/security_config.json."""
        custom = read_security_config_file()
        applied = self._apply_mapped(
            custom,
            {
                "ad_server": ("ad_server", ("AD_SERVER", "ad_server")),
                "ad_domain": ("ad_domain", ("AD_DOMAIN", "ad_domain")),
                "initial_admin": ("initial_admin", ("INITIAL_ADMIN", "initial_admin")),
                "dev_mode": ("dev_mode", ("DEV_MODE", "dev_mode")),
                "dev_password": ("dev_password", ("DEV_PASSWORD", "dev_password")),
            },
            "security",
            respect_env=respect_env,
        )
        if self.is_prod:
            self.dev_mode = False
            self.dev_password = ""
        return applied

    def apply_custom_db_config(self, respect_env: bool = True) -> bool:
        """Применяет параметры подключения из файла data/db_config.json при его наличии."""
        custom = read_db_config_file()
        return self._apply_mapped(
            custom,
            {
                "host": ("DB_HOST", ("DB_HOST",)),
                "port": ("DB_PORT", ("DB_PORT",)),
                "user": ("DB_USER", ("DB_USER",)),
                "password": ("DB_PASSWORD", ("DB_PASSWORD",)),
                "db_name": ("DB_NAME", ("DB_NAME",)),
            },
            "database",
            respect_env=respect_env,
        )

    def enforce_environment_policy(self, raise_on_error: bool = True) -> None:
        """
        Строгая проверка конфигурации для режима APP_ENV=prod:
        - принудительно отключает dev_mode и дефолтный dev_password;
        - запрещает запуск с зашитыми в коде дефолтными реквизитами БД.
        """
        if not self.is_prod:
            return

        env_dev_mode = os.environ.get("DEV_MODE", "").strip().lower()
        if raise_on_error and env_dev_mode in ("1", "true", "yes", "on"):
            raise RuntimeError(
                "[SECURITY] В режиме APP_ENV=prod запрещено включать DEV_MODE=true."
            )

        self.dev_mode = False
        self.dev_password = ""

        if raise_on_error:
            if not self.DB_PASSWORD or self.DB_PASSWORD == DEFAULT_DB_PASSWORD:
                raise RuntimeError(
                    "[SECURITY] В режиме APP_ENV=prod запрещено использовать дефолтный или пустой DB_PASSWORD. "
                    "Задайте безопасный DB_PASSWORD через переменные окружения."
                )
            if not self._env_has("DB_HOST") and not DB_CONFIG_PATH.exists() and self.DB_HOST == DEFAULT_DB_HOST:
                raise RuntimeError(
                    "[SECURITY] В режиме APP_ENV=prod запрещено запускаться с зашитым в коде DB_HOST. "
                    "Явно задайте DB_HOST, DB_USER, DB_NAME и DB_PASSWORD в окружении."
                )

    def log_startup_summary(self, log: Optional[logging.Logger] = None) -> None:
        target = log or logging.getLogger("argus.config")
        target.info(
            "Конфигурация [APP_ENV=%s]: db=%s:%s/%s (%s), ad=%s@%s (%s), dev_mode=%s, source_db=%s (%s)",
            self.env_mode,
            self.DB_HOST,
            self.DB_PORT,
            self.DB_NAME,
            self._config_sources.get("database", "default"),
            self.ad_domain,
            self.ad_server,
            self._config_sources.get("security", "default"),
            self.dev_mode,
            self.SOURCE_DB_ENABLED,
            self._config_sources.get("source_db", "default"),
        )


settings = Settings()
