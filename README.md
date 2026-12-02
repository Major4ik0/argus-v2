<div align="center">

# 👁️ АРГУС

**Расписание кафедры и умное табло, которое узнаёт преподавателей по лицу**

<img src="demo.svg" alt="Как работает табло АРГУС" width="860">

<sub>Схематичная анимация: камера замечает преподавателя, система его распознаёт, табло показывает персональное расписание</sub>

<br>

![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

[Возможности](#-возможности) · [Как это работает](#-как-это-работает) · [Быстрый старт](#-быстрый-старт) · [Настройки](#-настройки) · [API](#-api)

</div>

---

## ✨ Возможности

| | |
|---|---|
| **📅 Расписание**<br>Сетка занятий, добавление, редактирование и обмен пар, цветовая схема факультетов. | **🔁 Замены и рекомендации**<br>Поиск замен для пары, подбор по опыту ведения курса, «умный» подбор (Weighted Jaccard и CSP), поиск свободных окон. |
| **📊 Нагрузка**<br>Учёт учебной нагрузки преподавателей. | **📥 Excel**<br>Импорт расписания из `.xlsx` / `.xls` с предпросмотром (`dry_run`) и экспорт в `.xlsx` для группы или преподавателя. |
| **👁️ Табло с распознаванием лиц**<br>Видеопоток, ArcFace, персональное расписание при подходе, карусель в режиме ожидания, журнал и статистика. | **🔐 Доступ**<br>Вход через Active Directory / OpenLDAP и управление администраторами. |

## 🧠 Как это работает

```mermaid
flowchart LR
    A["📷 Камера"] --> B["Детекция лица"]
    B --> C["ArcFace · 512-d<br/>ONNX Runtime"]
    C --> D{"Совпадение<br/>с базой?"}
    E[("PostgreSQL<br/>эмбеддинги")] --> D
    D -->|да| F["WebSocket<br/>TEACHER_DETECTED"]
    F --> G["🖥 Табло:<br/>персональное расписание"]
    D -->|нет| H["Карусель расписания"]
```

1. Камера отдаёт кадры, модель находит лицо и считает 512-мерный вектор (ArcFace, ONNX Runtime).
2. Вектор сравнивается с биометрией преподавателей из PostgreSQL. Порог распознавания настраивается (по умолчанию `0.48`).
3. При совпадении сервер по WebSocket отправляет событие `TEACHER_DETECTED`, и табло показывает расписание этого преподавателя.
4. Когда лицо пропадает, по истечении таймаута (по умолчанию 20 секунд) приходит `TIMEOUT_EXPIRED`, и табло возвращается к карусели расписания кафедры.

Биометрию можно привязать к преподавателю загрузкой фото или снимком прямо с камеры терминала.

### Архитектура

```mermaid
flowchart TB
    UI["React · Vite · Tailwind"]
    subgraph srv["FastAPI"]
        API["REST /api/v1"]
        WS["WebSocket /kiosk/ws"]
        CAM["Камера и распознавание"]
    end
    DB[("PostgreSQL")]
    AD["Active Directory / OpenLDAP"]

    UI <--> API
    UI <--> WS
    API --> DB
    CAM --> DB
    CAM --> WS
    API -. вход .-> AD
```

## 🧩 Технологии

| Слой | Стек |
|------|------|
| Backend | Python 3.11, FastAPI, Uvicorn, asyncpg, Pydantic v2 |
| Распознавание лиц | OpenCV, ONNX Runtime, модели InsightFace |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, axios |
| База данных | PostgreSQL |
| Деплой | Docker (многоэтапная сборка), GitHub Actions |

## 🚀 Быстрый старт

Понадобятся Docker, Git LFS и доступная база PostgreSQL. Веса моделей хранятся в Git LFS, поэтому после клонирования нужен `git lfs pull`.

```bash
git clone https://github.com/Major4ik0/argus-v2.git
cd argus-v2
git lfs pull

docker build -t argus-v2 .
docker run -d -p 8000:8000 --name argus-app --restart always \
  --env-file .env \
  argus-v2
```

Файл `.env` создайте по таблице в разделе [Настройки](#-настройки). Фронтенд собирается в образ автоматически и отдаётся самим бэкендом.

| Что | Адрес |
|-----|-------|
| Приложение | http://localhost:8000 |
| Swagger | http://localhost:8000/docs |
| Проверка работоспособности | http://localhost:8000/api/v1/health |

> 💡 **Камера в Docker (Linux):** добавьте к `docker run` параметр `--device /dev/video0`.
> **Данные:** список администраторов и загруженные файлы лежат в `/app/backend/data` и `/app/backend/uploads`. Подключите к ним тома (`-v`), иначе они пропадут вместе с контейнером.

<details>
<summary><b>📦 Готовые образы из Releases</b></summary>

<br>

При каждом пуше в `main` / `master` GitHub Actions собирает образ и публикует его в разделе Releases как архив `argus_<версия>.tar.gz`. Версия берётся из первой строки сообщения коммита (например, `v3.1`).

```bash
gunzip -c argus_v3.tar.gz | docker load
docker run -d -p 8000:8000 --name argus-app --restart always --env-file .env argus-v2:v3
```

</details>

<details>
<summary><b>🛠 Запуск для разработки</b></summary>

<br>

Нужны Python 3.11+, Node.js 20+ и доступная база PostgreSQL.

**Backend** (запускайте из папки `backend`, чтобы подхватился `.env`):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Интерфейс откроется на http://127.0.0.1:5173, запросы к `/api` проксируются на бэкенд (`127.0.0.1:8000`). Проверка кода: `npm run lint`.

</details>

## 🔧 Настройки

Настройки читаются из переменных окружения или файла `.env` рядом с запуском бэкенда. Авторизация работает **строго через Active Directory / OpenLDAP (`ldap3`)** без локальных паролей и `dev_mode`.

| Переменная | Назначение |
|------------|-----------|
| `APP_ENV` | Профиль окружения: `dev` или `prod` (в `prod` блокируется запуск с дефолтным паролем БД) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Подключение к PostgreSQL |
| `CORS_ORIGINS` | Разрешённые источники, JSON-список, например `["http://localhost:5173"]` |
| `AD_SERVER`, `AD_DOMAIN` | Сервер Active Directory / OpenLDAP и домен (например `academy.org`) |
| `VISION_MODE` | `embedded` (камера в процессе FastAPI) или `worker` (отдельный контейнер `vision-worker`) |
| `PROJECT_NAME`, `API_V1_STR` | Название API и префикс маршрутов (по умолчанию `/api/v1`) |

```env
APP_ENV=prod
DB_HOST=db
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=change-me-strong-password
DB_NAME=organaizer12
AD_SERVER=192.168.250.250
AD_DOMAIN=academy.org
VISION_MODE=worker
```

> ⚠️ Не храните реальные пароли и адреса серверов в репозитории: добавьте `.env` в `.gitignore`.

### Роли и выдача прав `root`

- `root` — главный администратор (по умолчанию `24-zhuravlev.a.d`), полный доступ ко всем разделам и системным настройкам.
- `admin` — управление расписанием, табло и пользователями без привилегий `root`.
- `laborant` — редактирование расписания и импорт Excel.
- `user` — базовый доступ только на просмотр (назначается по умолчанию всем новым доменным пользователям).

Назначение роли `root` другому пользователю через интерфейс возможно **только по одноразовому CLI-коду** (время жизни 10 минут), который генерируется на сервере:

```bash
python -m app.cli get-root-code
```

---

## 🖥 Полная инструкция по запуску на сервере (данные на хост-машине, не внутри Docker)

Чтобы при обновлении или пересборке Docker-образа не терялись база данных, загруженные фото преподавателей, настройки, кэш лиц, данные журнала и модели нейросети, **пробросьте папки с хост-машины в контейнеры через bind-mount** вместо внутренних Docker volumes.

### 1. Что нужно хранить на сервере и куда прокидывать

| Папка / устройство на сервере | Путь внутри контейнера | Что там хранится |
|---|---|---|
| `/opt/argus/postgres_data` | `/var/lib/postgresql/data` | База PostgreSQL: расписание, пользователи `argus_users`, аудит, уведомления, фото преподавателей (`photo_data` в БД) |
| `/opt/argus/uploads` | `/app/backend/uploads` | Файлы фото преподавателей (`teachers/`, `photos/`), кэш `face_cache_insightface.pkl`, live-кадры воркера |
| `/opt/argus/data` | `/app/backend/data` | JSON-конфиги (`db_config.json`, `security_config.json`, `site_settings.json`), данные `/journal` и `/tavern` |
| `/opt/argus/models` | `/app/models` | Веса моделей InsightFace `buffalo_l` (`det_10g.onnx`, `w600k_r50.onnx`) |
| `/opt/argus/.env` | передаётся через `env_file` | Секреты и параметры (`APP_ENV=prod`, `DB_*`, `AD_SERVER`, `AD_DOMAIN`) |
| `/dev/video0` *(если USB-камера)* | `/dev/video0` | Проброс локальной USB-камеры в контейнер `vision-worker` (для IP/RTSP-камеры не нужен) |

> 💡 Также при отсутствии файла на диске фото преподавателей автоматически восстанавливаются из `photo_data` в PostgreSQL при старте сервера и при первом запросе.

### 2. Подготовка папок и файлов на сервере (Linux)

```bash
sudo mkdir -p /opt/argus/{postgres_data,uploads/teachers,uploads/photos,data/journal/uploads,data/tavern,models/insightface/models/buffalo_l}
sudo chown -R $USER:$USER /opt/argus
```

1. Скопируйте на сервер в `/opt/argus/models/insightface/models/buffalo_l/` ONNX-файлы моделей (`det_10g.onnx`, `w600k_r50.onnx`, `1k3d68.onnx`, `2d106det.onnx`, `genderage.onnx`).
2. Если переносится уже существующая папка `uploads/` или `data/`, скопируйте их в `/opt/argus/uploads/` и `/opt/argus/data/`.
3. Создайте `/opt/argus/.env`:

```env
APP_ENV=prod
DB_HOST=db
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=ЗАДАЙТЕ_НАДЕЖНЫЙ_ПАРОЛЬ
DB_NAME=organaizer12
AD_SERVER=192.168.250.250
AD_DOMAIN=academy.org
UVICORN_WORKERS=2
APP_PORT=8000
```

### 3. Загрузка образа (для закрытого контура / офлайн-сервера)

Скачайте архив образа из Releases (`argus_v2.2.5.tar.gz`) и загрузите на сервер:

```bash
gunzip -c argus_v2.2.5.tar.gz | docker load
```

*(Замените имя образа `argus-v2:v2.2.5` ниже на то, что выведет `docker load` / `docker images`.)*

### 4. Файл `/opt/argus/docker-compose.yml` с хранением всего на хосте

```yaml
services:
  db:
    image: postgres:16-alpine
    container_name: argus-postgres
    restart: unless-stopped
    env_file:
      - /opt/argus/.env
    environment:
      POSTGRES_DB: ${DB_NAME:-organaizer12}
      POSTGRES_USER: ${DB_USER:-postgres}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    ports:
      - "5432:5432"
    volumes:
      - /opt/argus/postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER:-postgres} -d ${DB_NAME:-organaizer12}"]
      interval: 5s
      timeout: 5s
      retries: 10
      start_period: 10s

  app:
    image: argus-v2:v2.2.5
    container_name: argus-app
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "${APP_PORT:-8000}:8000"
    env_file:
      - /opt/argus/.env
    environment:
      VISION_MODE: worker
    command: ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "${UVICORN_WORKERS:-2}"]
    volumes:
      - /opt/argus/data:/app/backend/data
      - /opt/argus/uploads:/app/backend/uploads
      - /opt/argus/models:/app/models

  vision-worker:
    image: argus-v2:v2.2.5
    container_name: argus-vision-worker
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    env_file:
      - /opt/argus/.env
    environment:
      VISION_JOURNAL_ENABLED: "true"
    command: ["python", "-m", "app.workers.vision_worker"]
    # Раскомментируйте для локальной USB-камеры (для RTSP/IP-камеры не нужно):
    # devices:
    #   - /dev/video0:/dev/video0
    # group_add:
    #   - video
    volumes:
      - /opt/argus/data:/app/backend/data
      - /opt/argus/uploads:/app/backend/uploads
      - /opt/argus/models:/app/models
```

> **Вариант без PostgreSQL в Docker (если база уже стоит прямо на хост-машине или на другом сервере):**
> В `/opt/argus/.env` укажите `DB_HOST=<IP_сервера_БД>` (или `host.docker.internal` + `extra_hosts: ["host.docker.internal:host-gateway"]`), уберите секцию `db` и `depends_on` из `docker-compose.yml`, либо запустите одним контейнером с `VISION_MODE=embedded`:
> ```bash
> docker run -d --name argus-app --restart unless-stopped \
>   -p 8000:8000 \
>   --env-file /opt/argus/.env \
>   -e VISION_MODE=embedded \
>   --device /dev/video0:/dev/video0 \
>   -v /opt/argus/data:/app/backend/data \
>   -v /opt/argus/uploads:/app/backend/uploads \
>   -v /opt/argus/models:/app/models \
>   argus-v2:v2.2.5
> ```

### 5. Запуск, проверка и обновление версии без потери данных

```bash
cd /opt/argus
docker compose up -d

# Проверка состояния:
docker compose ps
curl http://127.0.0.1:8000/api/v1/health

# Генерация одноразового кода для назначения нового root в админ-панели:
docker exec -it argus-app python -m app.cli get-root-code
```

При выходе новой версии просто загрузите новый `.tar.gz` образ (`docker load`), обновите тег в `docker-compose.yml` и выполните `docker compose up -d` — вся база, фото преподавателей, настройки и журналы останутся в `/opt/argus/`.

| Что | Адрес |
|---|---|
| Основное расписание | `http://<IP-сервера>:8000/` |
| Информационное табло | `http://<IP-сервера>:8000/display` |
| Админ-панель | `http://<IP-сервера>:8000/admin` |
| Swagger API | `http://<IP-сервера>:8000/docs` |

## 🔌 API

Все маршруты находятся под префиксом `/api/v1`, полное описание есть в Swagger (`/docs`) и ReDoc (`/redoc`).

| Префикс | Раздел |
|---------|--------|
| `/references` | Справочники |
| `/schedule` | Расписание |
| `/workload` | Нагрузка |
| `/recommendations` | Замены и рекомендации |
| `/excel` | Импорт и экспорт Excel |
| `/colors` | Цветовая схема |
| `/admin` | Вход и управление администраторами |
| `/kiosk` | Табло, камера, биометрия, статистика |

**WebSocket табло** — `/api/v1/kiosk/ws`:

| Событие | Когда приходит |
|---------|----------------|
| `CONNECTED` | Соединение установлено, камера и видеоаналитика активны |
| `TEACHER_DETECTED` | Преподаватель распознан (`teacher_id`, `teacher_name`) |
| `TIMEOUT_EXPIRED` | Лицо потеряно, табло возвращается в режим ожидания |

Видеопоток с рамками детекции доступен как MJPEG: `/api/v1/kiosk/video_feed`.

## 📁 Структура проекта

<details>
<summary><b>Показать дерево</b></summary>

```
argus-v2/
├── backend/            # FastAPI-приложение
│   ├── app/
│   │   ├── api/v1/     # маршруты: расписание, нагрузка, замены, Excel, киоск, admin
│   │   ├── core/       # настройки, подключение к БД, календарные утилиты
│   │   ├── repositories/  # доступ к данным
│   │   ├── schemas/    # Pydantic-схемы
│   │   └── services/   # камера и распознавание лиц, Excel, AD-авторизация
│   ├── models/insightface/  # веса моделей (Git LFS)
│   └── requirements.txt
├── frontend/           # React + Vite
├── legacy_qt/          # прежняя версия на Qt (.ui-формы и camera.py)
├── docs/               # материалы для README
├── Dockerfile          # сборка фронтенда и бэкенда в один образ
└── .github/workflows/  # сборка образа и публикация релиза
```

В `legacy_qt` лежат формы и скрипт камеры от прежней версии на Qt. Они копируются в Docker-образ, но в работе нового приложения не участвуют.

</details>
