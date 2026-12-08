# Проверки Sandbox

Требуется Node.js 24 LTS. Все команды ниже запускаются из `frontend/`.

```sh
npm ci
npx playwright install chromium
npm run sandbox:test
```

С установленным Chromium можно задать `CHROMIUM_PATH=/path/to/chromium`. В Linux CI используйте `npx playwright install --with-deps chromium`. Browser suite поднимает локальный Vite Preview из production `dist` на `127.0.0.1:4174`; настройка `SANDBOX_PORT` меняет порт. Бэкенд Argus не требуется.

| Команда | Покрытие |
|---|---|
| `npm run sandbox:unit` | Наземный и морской поиск, отмена и возобновление рейсов, часы, контроллер записи |
| `npm run sandbox:headless` | Повторяемость seed, промышленный сценарий, экология, семья, дипломатия, 35 игровых лет и инварианты |
| `npm run sandbox:navigation` | 50/55, обход стены, изоляция, бюджет, 182 клетки по морю, движение при правке карты |
| `npm run sandbox:saves` | v1–v7, последовательность ревизий, конфликт и отказ записи |
| `npm run sandbox:browser` | Production build и Playwright Chromium, навигация, менеджер, настоящая IndexedDB, конфликт, авария транзакции, резервная копия, пауза, касание и offline |
| `npm run sandbox:integration` | Та же интеграционная проверка реального браузера и IndexedDB |
| `npm run sandbox:test` | Полный последовательный прогон без benchmark |
| `./node_modules/.bin/oxlint src/sandbox src/AppEntry.tsx src/main.tsx` | Целевой lint |

Во время симуляции и операций хранения браузерный тест включает offline и проверяет отсутствие HTTP-запросов и WebSocket. Отдельно проверяется, что обычные страницы Argus не скачивают ленивый пакет Sandbox. Ошибка квоты воспроизводится контролируемым сбоем между записями объектов IndexedDB. Это проверяет откат, а не объём квоты конкретного устройства.

[Workflow Sandbox Checks](../../.github/workflows/sandbox-checks.yml) запускается для затронутых PR или вручную, с разрешением только на чтение кода. Он не запускает деплой и не требует секретов.

## Измерения

```sh
npm run build
npm run sandbox:performance
```

Для сравнения извлеките `frontend` из Git-коммита `a60b218` во временный каталог, установите зависимости и выполните `npm run build` там. Из актуального frontend вызовите `SANDBOX_BENCH_ROOT=/absolute/baseline/frontend npm run sandbox:performance`. Запускайте варианты последовательно, на одной конфигурации. `SANDBOX_BENCH_NO_BROWSER=1` оставляет только модельный замер. Отчёт и ограничения — [PERFORMANCE.md](PERFORMANCE.md).
