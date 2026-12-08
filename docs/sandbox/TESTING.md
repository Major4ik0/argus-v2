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
| `npm run sandbox:unit` | Наземный и морской поиск, отмена и возобновление рейсов, часы, контроллер записи, реестры, команды, события, пространственный индекс, 5000 жителей и контракт Worker |
| `npm run sandbox:headless` | Повторяемость seed, промышленный сценарий, экология, семья, дипломатия, 35 игровых лет и инварианты |
| `npm run sandbox:navigation` | 50/55, обход стены, изоляция, бюджет, 182 клетки по морю, движение при правке карты |
| `npm run sandbox:saves` | v1–v10, последовательность ревизий, конфликт и отказ записи |
| `npm run sandbox:browser` | Production build и Playwright Chromium, навигация, менеджер, настоящая IndexedDB, конфликт, авария транзакции, резервная копия, пауза, мышь, клавиатура, Worker, пагинация истории, проверка резервной копии и offline |
| `npm run sandbox:integration` | Та же интеграционная проверка реального браузера и IndexedDB |
| `npm run sandbox:test` | Полный последовательный прогон без benchmark |
| `./node_modules/.bin/oxlint src/sandbox src/AppEntry.tsx src/main.tsx` | Целевой lint |

Во время симуляции и операций хранения браузерный тест включает offline и проверяет отсутствие HTTP-запросов и WebSocket. Отдельно проверяется, что обычные страницы Argus не скачивают ленивый пакет Sandbox. Ошибка квоты воспроизводится контролируемым сбоем между записями объектов IndexedDB. Это проверяет откат, а не объём квоты конкретного устройства.

[Workflow Sandbox Checks](../../.github/workflows/sandbox-checks.yml) запускается для затронутых PR или вручную, с разрешением только на чтение кода. Он не запускает деплой и не требует секретов.

Linux CI подменяет только сигналы платформы, сохраняя проверку отказа для обычного Linux UA. Для Firefox ESR доступна команда `GECKODRIVER_PATH=/path/to/geckodriver FIREFOX_PATH=/path/to/firefox npm run sandbox:firefox-esr` после production build. При установке старого Chromium или Edge укажите их бинарник через `CHROMIUM_PATH`. Указывайте фактическую ОС отдельно, при параллельных запусках выделяйте разные `SANDBOX_PORT`.

## Измерения

```sh
npm run build
npm run sandbox:performance
```

Для сравнения извлеките `frontend` из Git-коммита `de4f6be4ad8c0700d05c1224ddc91d01fb204b4c` во временный каталог, установите зависимости и выполните `npm run build` там. Из актуального frontend вызовите `SANDBOX_BENCH_ROOT=/absolute/baseline/frontend npm run sandbox:performance`. Запускайте варианты последовательно, на одной конфигурации. `SANDBOX_BENCH_NO_BROWSER=1` оставляет только модельный замер. `SANDBOX_LONG=1` запускает 7200 шагов при 5000 жителях. `SANDBOX_ONLY=5000` выбирает отдельный сценарий. `SANDBOX_VIEWPORT=1024x768` и `SANDBOX_PROFILE=low` задают браузерную конфигурацию. Отчёт и ограничения — [PERFORMANCE.md](PERFORMANCE.md).

## Генерация и нагрузка SANDBOX-004

```sh
node --test --test-reporter=tap tests/sandbox/world.test.mjs
npm run build
npm run sandbox:world-performance
```

Команда измеряет матрицу целевых размеров и численностей в Node и использует production Chromium для отрисовки и записи мира. `SANDBOX_BENCH_NO_BROWSER=1` оставляет только измерения Node. [Методика](PERFORMANCE.md)
