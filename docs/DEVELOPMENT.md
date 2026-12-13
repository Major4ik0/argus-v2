# Локальная разработка АРГУСа

Нужны Python 3.11, Node.js 20.19+ в ветке 20.x или 22.12+ и PostgreSQL с подготовленной схемой. Команды установки зависимостей рассчитаны на машину с интернетом или с настроенными зеркалами пакетов.

В первом терминале, из корня проекта:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r ../kafedra/backend/requirements.txt
uvicorn app.main:app --env-file .env --reload --host 127.0.0.1 --port 8000
```

Перед запуском скопируйте `backend/.env.example` в `backend/.env` и заполните его для своего стенда. Во втором терминале, из корня проекта:

```bash
cd frontend
npm ci
npm run dev
```

Vite откроет `http://127.0.0.1:5173` и проксирует запросы к бэкенду. Чтобы собрать основной интерфейс для проверки, выполните `npm run build` в `frontend/`.

| Каталог | Содержимое |
|---|---|
| `backend/app/` | FastAPI, PostgreSQL, распознавание и электронный журнал |
| `backend/models/` | Инструкция по размещению моделей |
| `frontend/` | Расписание, табло и админ-панель на React |
| `kafedra/` | Интерфейс и сервер модуля «Личный состав» |
| `.github/workflows/` | Сборка и публикация Docker-образов |

[Правила разработки и проверок](../AGENTS.md) · [Процедура развёртывания](deploy/docker-run.md)
