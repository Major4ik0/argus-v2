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

FROM python:3.11-slim-bookworm AS game-base
COPY game-runtime/isolated.py /opt/isolated.py
COPY game-runtime/outbox.cjs /app/game-runtime/
ENV PYTHONDONTWRITEBYTECODE=1
ENTRYPOINT ["python", "-I", "/opt/isolated.py"]

FROM game-base AS isolated-tavern
COPY --from=tavern-runtime /usr/local/bin/node /usr/local/bin/node
COPY tavern/ /app/tavern/
COPY --from=frontend-builder /app/tavern/public/react-client.js /app/tavern/public/react-client.js
WORKDIR /app/tavern
RUN install -d -o 21001 -g 21001 -m 700 /data && install -d -o 21001 -g 21001 -m 750 /ipc
USER 21001:21001
CMD ["tavern"]

FROM game-base AS isolated-cs
COPY --from=cs-runtime /usr/local/bin/bun /usr/local/bin/bun
COPY --from=cs-runtime /app/cs/ /app/cs/
WORKDIR /app/cs
RUN ln -s /cs-assets/vendor vendor && for asset in maps files.json dust.bmp game.dat zombi.json zombi.dat; do ln -s /cs-assets/public/$asset public/$asset; done
RUN install -d -o 21002 -g 21002 -m 700 /data && install -d -o 21002 -g 21002 -m 750 /ipc
USER 21002:21002
CMD ["cs"]

FROM python:3.11-slim-bookworm AS portal
ENV OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
WORKDIR /app

# Системные библиотеки для OpenCV
RUN apt-get update && apt-get install -y --no-install-recommends \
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

COPY tavern/package.json /app/tavern/package.json
ENV ARGUS_GAME_MODE=isolated

# Compatibility build for single-container deployments
FROM portal AS embedded
# Same release image, separate unprivileged process for the optional SNoKi service.
RUN if [ "$(dpkg --print-architecture)" = amd64 ]; then \
      dpkg --add-architecture i386 && apt-get update && \
      DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        wine32:i386 wine xvfb xauth fonts-liberation && \
      rm -rf /var/lib/apt/lists/* && useradd --uid 21003 --create-home game; \
    fi
COPY docker/snoki/start.sh docker/snoki/health.py /opt/snoki/
RUN sed -i 's/\r$//' /opt/snoki/start.sh
ENV ARGUS_GAME_MODE=embedded
COPY --from=tavern-runtime /usr/local/bin/node /usr/local/bin/node
COPY game-runtime/outbox.cjs /app/game-runtime/
COPY tavern/ /app/tavern/
COPY --from=frontend-builder /app/tavern/public/react-client.js /app/tavern/public/react-client.js
COPY --from=cs-runtime /usr/local/bin/bun /usr/local/bin/bun
COPY --from=cs-runtime /app/cs/ /app/cs/
RUN ln -s /cs-assets/vendor /app/cs/vendor && for asset in maps files.json dust.bmp game.dat zombi.json zombi.dat; do ln -s /cs-assets/public/$asset /app/cs/public/$asset; done
