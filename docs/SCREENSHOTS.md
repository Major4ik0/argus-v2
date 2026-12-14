# Снимки интерфейса АРГУСа

Сборка v2.2.6.9, Chromium Playwright, 1440×900. Снимки показывают рабочий React-интерфейс. API стенда подставляет синтетические занятия, пользователей, подключения, сетевые правила и показатели мониторинга. Данные рабочей инфраструктуры не использовались.

| Экран | Светлая тема | Тёмная тема |
| --- | --- | --- |
| Расписание | [PNG](assets/screenshots/schedule-light.png) | [PNG](assets/screenshots/schedule-dark.png) |
| Главная Admin 2.0 | [PNG](assets/screenshots/overview-light.png) | [PNG](assets/screenshots/overview-dark.png) |
| Пользователи | [PNG](assets/screenshots/users-light.png) | [PNG](assets/screenshots/users-dark.png) |
| Роли и разрешения | [PNG](assets/screenshots/access-light.png) | [PNG](assets/screenshots/access-dark.png) |
| Сессии | [PNG](assets/screenshots/sessions-light.png) | [PNG](assets/screenshots/sessions-dark.png) |
| Мониторинг | [PNG](assets/screenshots/monitoring-light.png) | [PNG](assets/screenshots/monitoring-dark.png) |
| Управление сетью | [PNG](assets/screenshots/network-light.png) | [PNG](assets/screenshots/network-dark.png) |

Для повторения запустите из `frontend/`:

```bash
npm ci
npm run build
npx playwright install chromium
node tests/docs/capture-readme.mjs
```

[Снимки этапов Admin 2.0](admin-2.0/screenshots/README.md) · [Архивный видеообзор](SHOWCASE-ARCHIVE.md)
