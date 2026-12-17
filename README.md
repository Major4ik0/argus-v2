<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/argus-dark.svg">
  <img src="docs/assets/brand/argus-light.svg" alt="АРГУС — программный комплекс кафедры" width="960">
</picture>

# АРГУС

АРГУС объединяет планирование занятий, учёт посещаемости и кадровую работу кафедры. Преподаватели получают актуальное расписание, информационные табло показывают занятия, а администраторы управляют доступом и состоянием комплекса через Admin 2.0.

[Game Manager 1.0 · v2.2.6.9.6](docs/admin-2.0/GAME-MANAGER.md) · [Ограничения производительности при испытаниях](docs/admin-2.0/GAME-MANAGER-REPORT.md)

[Автономная установка через docker run](docs/deploy/installer.md)

[Подключение Counter-Strike в Docker и перенос на автономный сервер](docs/deploy/cs.md)

<!-- release-version:start -->

**Опубликован [`v2.2.6.9.6`](https://github.com/Major4ik0/argus-v2/releases/tag/v2.2.6.9.6)**

<!-- release-version:end -->

[![Сборка Docker и smoke](https://github.com/Major4ik0/argus-v2/actions/workflows/docker-build.yml/badge.svg?branch=main)](https://github.com/Major4ik0/argus-v2/actions/workflows/docker-build.yml)
[![Браузерные проверки PR](https://github.com/Major4ik0/argus-v2/actions/workflows/sandbox-checks.yml/badge.svg?event=pull_request)](https://github.com/Major4ik0/argus-v2/actions/workflows/sandbox-checks.yml)

[Возможности](#возможности) · [Интерфейс](#интерфейс) · [Admin 2.0](#admin-20) · [Архитектура](#архитектура) · [Развёртывание](#автономное-развёртывание)

## Возможности

| Модуль | Назначение |
| --- | --- |
| Расписание | Просмотр по датам и преподавателям, создание и перенос занятий, оперативные замены, проверка конфликтов и учёт нагрузки |
| Электронный журнал | Учёт посещаемости, профили для распознавания и выгрузка отчётов в Excel |
| Личный состав | Сотрудники, штат, дежурства, отпуска и отчёты кафедры |
| Информационные табло | Общее расписание и персональный режим с ручным выбором или распознаванием преподавателя |
| Компьютерное зрение | Локальная обработка кадров USB- или IP-камеры через OpenCV, InsightFace и ONNX Runtime |
| Импорт и синхронизация | Предпросмотр Excel, история пакетов, экспорт расписания и синхронизация с отдельным источником PostgreSQL |
| Admin 2.0 | Управление учётными записями, доступом, сессиями и состоянием комплекса |

## Интерфейс

Реальные снимки интерфейса в Playwright с синтетическими данными. Обзор и таблицы показаны в цветовом режиме GitHub.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/schedule-dark.png">
  <img src="docs/assets/screenshots/schedule-light.png" alt="Расписание преподавателей с занятиями, группами и аудиториями" width="960">
</picture>

<table>
  <tr>
    <td>
      <strong>Главная Admin 2.0</strong><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/overview-dark.png">
        <img src="docs/assets/screenshots/overview-light.png" alt="Главная Admin 2.0" width="460">
      </picture>
    </td>
    <td>
      <strong>Пользователи</strong><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/users-dark.png">
        <img src="docs/assets/screenshots/users-light.png" alt="Пользователи" width="460">
      </picture>
    </td>
  </tr>
  <tr>
    <td>
      <strong>Роли и разрешения</strong><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/access-dark.png">
        <img src="docs/assets/screenshots/access-light.png" alt="Роли и разрешения" width="460">
      </picture>
    </td>
    <td>
      <strong>Сессии</strong><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/sessions-dark.png">
        <img src="docs/assets/screenshots/sessions-light.png" alt="Сессии" width="460">
      </picture>
    </td>
  </tr>
  <tr>
    <td>
      <strong>Мониторинг</strong><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/monitoring-dark.png">
        <img src="docs/assets/screenshots/monitoring-light.png" alt="Мониторинг" width="460">
      </picture>
    </td>
    <td>
      <strong>Управление сетью</strong><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/network-dark.png">
        <img src="docs/assets/screenshots/network-light.png" alt="Управление сетью" width="460">
      </picture>
    </td>
  </tr>
</table>

[Снимки в полном размере](docs/SCREENSHOTS.md) · [Архивный видеообзор](docs/SHOWCASE-ARCHIVE.md)

## Admin 2.0

| Функция | Появилась в версии | Возможности |
| --- | --- | --- |
| Monitoring | v2.2.6.5 | Статус служб, CPU, RAM, диски и ограничения контейнера |
| User Manager | v2.2.6.6 | Поиск, фильтрация, карточки пользователей и история |
| Access Control | v2.2.6.7 | Роли, матрица разрешений, шаблоны и делегирование |
| Secure Approval | v2.2.6.7 | Одноразовое подтверждение критических действий из серверной консоли |
| Live Access Control | v2.2.6.7 | Оперативное применение изменений прав через WebSocket |
| Session Manager | v2.2.6.8 | Присутствие вкладок, история подключений и адресное завершение сессий |
| Network Manager | v2.2.6.9 | Реестр подсетей, калькулятор IPv4/IPv6, сетевые ограничения, предпросмотр и аудит |

<!-- release-availability:start -->

В таблице перечислены функции, доступные в опубликованном v2.2.6.9.6.

<!-- release-availability:end -->

## Архитектура

```mermaid
flowchart LR
    Client["Браузер и информационное табло"]
    subgraph Container["Контейнер АРГУСа"]
        Web["React · интерфейсы"]
        API["FastAPI · HTTP и WebSocket"]
        Modules["Расписание · журнал · личный состав · Admin 2.0"]
        Vision["Локальное распознавание"]
        Web --- API
        API --- Modules
        Vision --> API
    end
    Client <-->|HTTP и WebSocket| Web
    API --> DB[("Внешняя PostgreSQL")]
    API --> Directory["LDAP / Active Directory"]
    Camera["USB / RTSP"] --> Vision
    Modules --> Data[("Данные и загрузки")]
```

**Стек.** React, TypeScript, Vite, Tailwind CSS и Lucide React для интерфейса. Python, FastAPI и Uvicorn для HTTP и WebSocket. PostgreSQL для рабочих и служебных данных, SQLite для локальных данных журнала. OpenCV, InsightFace и ONNX Runtime для компьютерного зрения. Docker, Playwright и GitHub Actions для поставки и проверок.

## Производительность и размер образа

<!-- release-metrics:start -->

Измерения опубликованного [`v2.2.6.9.6`](https://github.com/Major4ik0/argus-v2/releases/tag/v2.2.6.9.6). Лабораторный Docker smoke с синтетическими данными.

| Показатель | Значение |
| --- | ---: |
| Сжатый архив `tar.gz` | 524 267 201 байт |
| Распакованный образ (`docker image inspect`) | 1 205 012 780 байт |
| Артефакт GitHub Actions | 524 267 603 байт |
| Запуск до готовности | 2,761 с |
| Средняя RAM в простое / под нагрузкой | 155,5 / 155,4 МиБ |
| CPU под нагрузкой, среднее / пик | 5,51 / 6,82% одного ядра |

<!-- release-metrics:end -->

Измерения относятся к контейнеру АРГУСа в стандартизированном CI-стенде. Внешние веса распознавания, данные пользователей и PostgreSQL учитываются отдельно. [История измерений и методика](docs/RELEASE-METRICS.md)

## Автономное развёртывание

1. Скачайте архив образа и сохраните SHA‑256 из описания релиза на подключённой машине. Перенесите их вместе с локальными моделями ONNX в закрытую сеть.
2. Подготовьте существующую схему расписания во внешней PostgreSQL и доступ контейнера к LDAP/AD и источнику видео.
3. Проверьте сумму, загрузите образ через `docker load` и запустите один контейнер через `docker run` с `VISION_MODE=embedded`, файлом окружения и сохранёнными каталогами данных.

[Пошаговая установка](docs/deploy/INSTALL.md) · [Обновление и откат](docs/deploy/docker-run.md)

## Документация

- [Настройка окружения, PostgreSQL, LDAP/AD и резервное копирование](docs/deploy/INSTALL.md)
- [Модели ONNX и расположение весов](backend/models/insightface/models/buffalo_l/README.md)
- [API и OpenAPI](docs/API.md) · [Локальная разработка](docs/DEVELOPMENT.md)
- [Архитектура Admin 2.0](docs/admin-2.0/ARCHITECTURE.md) · [Access Control](docs/admin-2.0/ACCESS-CONTROL.md) · [Secure Approval](docs/admin-2.0/SECURE-APPROVAL.md)
- [Session Manager](docs/admin-2.0/SESSION-MANAGER.md) · [Network Manager](docs/admin-2.0/NETWORK-MANAGER.md)

## Дорожная карта

Admin 2.0 развивается отдельными этапами. Дорожная карта отслеживает готовые функции и материалы проверок. [Этапы Admin 2.0](docs/admin-2.0/ROADMAP.md)

## История релизов

[GitHub Releases](https://github.com/Major4ik0/argus-v2/releases) · [Журнал изменений](CHANGELOG.md) · [Метрики релизов](docs/RELEASE-METRICS.md)
