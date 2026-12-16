Для v2.2.6.9.6 используйте [обновление через docker load и docker run](installer.md). Ниже описана предыдущая поставка.

# Обновление АРГУС v2.2.6.3 через docker run

Для обновления до v2.2.6.9.1 и диагностики схемы используйте [инструкцию совместимости PostgreSQL](postgresql-compatibility.md). В командах ниже указан исторический тег v2.2.6.3.

Рабочая конфигурация академии использует внешнюю PostgreSQL, внутренний GitLab Container Registry и сетевую RTSP-камеру. АРГУС работает одним контейнером в режиме `embedded`. Используйте действующие пути bind mounts, параметры сети и файл окружения установки.

## Передача образа во внутренний GitLab

На машине, допущенной к GitLab Registry академии, получите опубликованные в GitHub Releases архив и файл суммы. Если машина закрыта от GitHub, передайте оба файла по принятому в академии каналу. Workflow создаёт архив после проверки запуска того же образа.

```bash
sha256sum -c argus_v2.2.6.3.tar.gz.sha256
docker load -i argus_v2.2.6.3.tar.gz
REGISTRY='registry.academy.example'
REPOSITORY="$REGISTRY/project/argus"
docker login "$REGISTRY"
docker tag argus-v2:v2.2.6.3 "$REPOSITORY:v2.2.6.3"
docker push "$REPOSITORY:v2.2.6.3"
```

На рабочем сервере подставьте тот же `REPOSITORY`, загрузите образ из внутреннего GitLab и запишите digest из вывода. При прямом переносе архива можно выполнить `docker load` и использовать локальный тег.

```bash
docker pull "$REPOSITORY:v2.2.6.3"
docker image inspect "$REPOSITORY:v2.2.6.3" --format '{{join .RepoDigests "\n"}}'
```

## Зафиксировать конфигурацию и подготовить откат

Подставьте фактическое имя текущего контейнера и сохраните действующую команду запуска. Команды рассчитаны на Bash.

```bash
LIVE=argus-app
docker inspect "$LIVE" --format '{{range .Mounts}}{{println .Type .Source .Destination .RW}}{{end}}'
docker inspect "$LIVE" --format '{{json .HostConfig.PortBindings}}'
docker inspect "$LIVE" --format '{{.HostConfig.NetworkMode}}'
docker inspect "$LIVE" --format '{{json .HostConfig.RestartPolicy}}'
docker inspect "$LIVE" --format '{{json .Config.Cmd}}'
```

Создайте согласованный снимок внешней PostgreSQL и резервные копии каталогов данных и загрузок. Храните действующий файл окружения с режимом `0600`. Используйте прежние `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, параметры LDAP и секрет сессий журнала. Адрес камеры берётся из `public.kiosk_settings` внешней PostgreSQL. Сохраните параметры DNS, прокси и любые дополнительные mounts. В embedded используйте один процесс Uvicorn, чтобы не открывать RTSP несколькими процессами.

Сохраните старый образ вне Docker-хранилища. Остановленный старый контейнер дополнительно удержит ссылку на образ.

```bash
umask 077
OLD_IMAGE_ID=$(docker inspect "$LIVE" --format '{{.Image}}')
OLD_RESTART=$(docker inspect "$LIVE" --format '{{.HostConfig.RestartPolicy.Name}}')
OLD_RETRIES=$(docker inspect "$LIVE" --format '{{.HostConfig.RestartPolicy.MaximumRetryCount}}')
case "$OLD_RESTART" in
  on-failure) if [ "$OLD_RETRIES" -gt 0 ]; then OLD_RESTART="$OLD_RESTART:$OLD_RETRIES"; fi ;;
  '') OLD_RESTART=no ;;
esac
docker image tag "$OLD_IMAGE_ID" argus-local:pre-v2.2.6.3
docker image save -o argus-pre-v2.2.6.3.tar argus-local:pre-v2.2.6.3
sha256sum argus-pre-v2.2.6.3.tar > argus-pre-v2.2.6.3.tar.sha256
printf '%s\n' "$OLD_RESTART" > argus-pre-v2.2.6.3.restart
```

## Заменить контейнер

Подставьте прежние пути `Source` для `/app/backend/data`, `/app/backend/uploads` и `/app/models`. Сохраните исходные режимы доступа. В примере модели примонтированы для чтения. Подставьте прежнюю публикацию порта и сеть. При `--network host` исключите параметр `-p`.

```bash
ENV_FILE=/secure/path/to/argus.env
ARGUS_DATA=/existing/argus/data
ARGUS_UPLOADS=/existing/argus/uploads
ARGUS_MODELS=/existing/argus/models
ARGUS_NETWORK=bridge
PORT_BINDING=8000:8000
IMAGE="$REPOSITORY@sha256:REPLACE_WITH_APPROVED_DIGEST"
PREVIOUS="$LIVE-pre-v2.2.6.3"

test -r "$ENV_FILE" && test -d "$ARGUS_DATA" && test -d "$ARGUS_UPLOADS" && test -d "$ARGUS_MODELS" || exit 1
docker image inspect "$IMAGE" >/dev/null || exit 1
# Если имя отката занято, выберите другое до остановки.
if docker container inspect "$PREVIOUS" >/dev/null 2>&1; then exit 1; fi
docker stop "$LIVE" || exit 1
docker rename "$LIVE" "$PREVIOUS" || exit 1
docker update --restart no "$PREVIOUS" || exit 1

docker run -d --name "$LIVE" --pull never --restart unless-stopped \
  --network "$ARGUS_NETWORK" -p "$PORT_BINDING" \
  --log-driver json-file --log-opt max-size=20m --log-opt max-file=3 \
  --env-file "$ENV_FILE" -e VISION_MODE=embedded \
  -e ARGUS_TIMEZONE=Europe/Moscow -e TZ=Europe/Moscow \
  --mount "type=bind,src=$ARGUS_DATA,dst=/app/backend/data" \
  --mount "type=bind,src=$ARGUS_UPLOADS,dst=/app/backend/uploads" \
  --mount "type=bind,src=$ARGUS_MODELS,dst=/app/models,readonly" \
  "$IMAGE"
```

Для RTSP нужен маршрут от контейнера до камеры. Команда не использует `/dev/video0`. Проверьте `GET /api/v1/health` и `GET /api/v1/time`. Ожидаются `database: connected`, `timezone: Europe/Moscow` и смещение `+03:00`. Во вкладке мониторинга сверьте режим `embedded` и подключение к RTSP. Проверьте существующую загрузку, вход и список пользователей. Наличие кадров подтверждает сетевое подключение. Распознавание проверьте с действующими локальными весами и эталонами.

## Откат и очистка образов

При отказе остановите новый контейнер и верните прежний. Постоянные каталоги и внешняя БД остаются на месте. Если при запуске применились ранее отсутствовавшие миграции, сначала оцените совместимость прежней версии на копии БД. Восстановление дампа согласовывается отдельно, поскольку оно может потерять записи, сделанные после резервирования.

```bash
# Если docker run не создал новый контейнер, первые три команды пропустите.
docker stop "$LIVE"
docker rename "$LIVE" "$LIVE-failed-v2.2.6.3"
docker update --restart no "$LIVE-failed-v2.2.6.3"
docker rename "$PREVIOUS" "$LIVE"
docker update --restart "$(cat argus-pre-v2.2.6.3.restart)" "$LIVE"
docker start "$LIVE"
```

Если прежний контейнер уже удалён, проверьте сумму архива, восстановите образ через `docker image load -i argus-pre-v2.2.6.3.tar` и запустите `argus-local:pre-v2.2.6.3` прежней командой с сохранёнными mounts и настройками.

`docker image prune -af` удаляет образы без ссылок от контейнеров, даже если у них есть локальный тег. До конца окна отката сохраните остановленный прежний контейнер и архив образа. После подтверждения обновления можно удалить прежний контейнер и выполнить штатную очистку; архив отката храните отдельно.
