# 404 CyberLab

Русскоязычная учебная лаборатория по цифровой безопасности для хакатона СКФ МТУСИ 2026. Четыре модуля ведут от теории к 24 мини-играм с Лирой, Пико и Шумом, 12 ситуационным миссиям и четырём тестам на 20 вопросов. После решения участник получает разбор, XP и обновление карты компетенций.

## Запуск

Нужны Docker Engine и Docker Compose v2. Создайте локальный файл окружения с отдельными секретами.

```sh
umask 077
cp .env.example .env
```

Дважды выполните `openssl rand -hex 32` и внесите разные значения в `POSTGRES_PASSWORD` и `JWT_SECRET`. Затем выполните:

```sh
docker compose up -d --build
docker compose ps
```

Откройте [http://localhost](http://localhost). Обучение доступно после регистрации: гости перенаправляются на экран входа, прогресс сохраняется в аккаунте. При `DEMO_ENABLED=true` кнопка «Демо-аккаунт» создаёт отдельную демонстрационную сессию (по умолчанию выключено). Демонстрационные данные вымышлены.

Для разработки с автообновлением запустите `docker compose -f docker-compose.dev.yml up --build` и откройте [http://localhost:5173](http://localhost:5173). В данном режиме используется отдельный том PostgreSQL. Вариант без Docker приведён в [инструкции развёртывания](docs/DEPLOYMENT.md).

## Стек и структура

| Каталог | Назначение |
| --- | --- |
| [frontend](frontend) | React, TypeScript, Vite, Tailwind, кнопка shadcn/ui, React Router, TanStack Query, Lucide, Motion и Recharts |
| [backend](backend) | FastAPI, Pydantic, SQLAlchemy 2, PostgreSQL, Alembic, Argon2id и JWT |
| [infrastructure](infrastructure) | Caddy, раздача SPA и reverse proxy |
| [docs](docs) | Архитектура, API, развёртывание, контент и сценарий защиты |

API проверяет ответы и начисляет XP владельцу сессии. Упражнение с паролем проверяет учебную комбинацию в браузере.

## Переменные окружения

| Переменная | Назначение |
| --- | --- |
| `POSTGRES_PASSWORD` | Случайная строка в hex для PostgreSQL в Compose |
| `JWT_SECRET` | Независимый секрет JWT длиной от 32 байт |
| `SITE_ADDRESS` | Адрес Caddy, включая `http://` для режима HTTP |
| `PUBLIC_ORIGIN` | Точный origin браузера с протоколом и нестандартным портом, если он задан |
| `SECURE_COOKIES` | `true` при HTTPS и `false` при локальной проверке по HTTP |
| `BIND_ADDRESS` | Интерфейс для портов Caddy, в примере указан loopback |
| `HTTP_PORT`, `HTTPS_PORT` | Опубликованные порты Caddy, по умолчанию 80 и 443 |
| `DEMO_ENABLED` | Доступность изолированных демо-сессий |
| `DATABASE_URL`, `PRODUCTION` | Настройки прямого запуска API вне Compose |

## Команды разработки

- `cd frontend && npm ci && npm run lint && npm run build`
- `cd backend && .venv/bin/ruff check . && .venv/bin/pytest -q`
- `cd frontend && npx playwright install chromium && E2E_BASE_URL=http://localhost npm run test:e2e`
- `docker compose exec api alembic current`
- `docker compose exec api python -m app.seed`

Ветка задачи и небольшой PR позволяют независимо работать над контентом, UI и backend. Изменения модели данных сопровождайте миграцией, изменения контента проверяйте повторным seed. Технические идентификаторы и комментарии пишите на английском, пользовательские тексты на русском.

Начните с [сценария защиты](docs/DEMO.md), [справочника интерактивных игр](docs/GAMES.md) или [инструкции Ubuntu и HTTPS](docs/DEPLOYMENT.md).
