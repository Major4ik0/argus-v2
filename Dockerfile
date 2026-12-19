# -------------------------------------------------------------
# Этап 1: Сборка фронтенда (React + Vite)
# -------------------------------------------------------------
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build && npm run tavern:build

# -------------------------------------------------------------
# Этап 1б: Интерфейс приложения 12 кафедры (папка kafedra/), адрес /kafedra/
# -------------------------------------------------------------
FROM node:22-alpine AS kafedra-frontend
WORKDIR /kafedra/frontend
COPY kafedra/frontend/package*.json ./
RUN npm ci
COPY kafedra/frontend/ ./
ENV KAFEDRA_BASE=/kafedra/
RUN npm run build

# -------------------------------------------------------------
# Этап 2: Финальный образ бэкенда (Python + OpenCV + ONNX)
# -------------------------------------------------------------
FROM node:22-bookworm-slim AS tavern-runtime

FROM tavern-runtime AS cs-runtime
RUN case "$(uname -m)" in x86_64) arch=x64-baseline ;; aarch64) arch=aarch64 ;; *) exit 1 ;; esac \
    && npm install --prefix /tmp/runtime --no-audit --no-fund "@oven/bun-linux-$arch@1.2.22" \
    && cp /tmp/runtime/node_modules/@oven/bun-linux-*/bin/bun /usr/local/bin/bun \
    && chmod +x /usr/local/bin/bun
WORKDIR /app/cs
COPY cs/package.json cs/bun.lock ./
RUN bun install --production --frozen-lockfile
COPY game-runtime/outbox.cjs /app/game-runtime/
COPY cs/ ./
RUN bun test && rm -f ./*.test.ts

FROM rust:1-bookworm AS arena-build
WORKDIR /src
COPY cell-arena/ ./
RUN cargo test --locked && cargo build --locked --release

FROM python:3.11-slim-bookworm
ENV OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
WORKDIR /app

# Системные библиотеки для OpenCV
RUN apt-get update && apt-get install -y --no-install-recommends \
    libseccomp2 \
    libgl1 \
    libglib2.0-0 \
    tini \
    libgomp1 \
    tzdata \
    && rm -rf /var/lib/apt/lists/*

# Создание пустой целевой директории под монтирование
RUN mkdir -p /app/models/insightface/models/buffalo_l /app/backend/models /app/backend/uploads/teachers /app/backend/uploads/photos /app/backend/data/journal/uploads

# Зависимости Python
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Зависимости приложения 12 кафедры
COPY kafedra/backend/requirements.txt ./kafedra-requirements.txt
RUN pip install --no-cache-dir -r kafedra-requirements.txt

# Копирование бэкенда
COPY VERSION /app/VERSION
COPY backend/ /app/backend/
COPY --from=arena-build /src/target/release/argus-cell-arena /usr/local/bin/argus-cell-arena
COPY --from=tavern-runtime /usr/local/bin/node /usr/local/bin/node
COPY game-runtime/outbox.cjs /app/game-runtime/
COPY tavern/ /app/tavern/
COPY --from=frontend-builder /app/tavern/public/react-client.js /app/tavern/public/react-client.js
COPY --from=cs-runtime /usr/local/bin/bun /usr/local/bin/bun
COPY --from=cs-runtime /app/cs/ /app/cs/
RUN ln -s /cs-assets/vendor /app/cs/vendor && for asset in maps files.json dust.bmp game.dat; do ln -s /cs-assets/public/$asset /app/cs/public/$asset; done

# Копирование собранного фронтенда в статику бэкенда
COPY --from=frontend-builder /app/frontend/dist /app/backend/static_dist

# Приложение 12 кафедры: backend и собранный интерфейс
COPY kafedra/backend/ /app/kafedra_backend/
COPY --from=kafedra-frontend /kafedra/frontend/dist /app/kafedra_backend/static_dist
ENV KAFEDRA_FRONTEND_DIR=/app/kafedra_backend/static_dist

ENV ARGUS_TIMEZONE=Europe/Moscow TZ=Europe/Moscow
ENV PYTHONPATH=/app/backend:/app:/app/kafedra_backend
EXPOSE 8000

ENV FORWARDED_ALLOW_IPS=""
ENTRYPOINT ["/usr/bin/tini","--"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
