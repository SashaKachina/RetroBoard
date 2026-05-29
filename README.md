# QA Retro Board

QA Retro Board — компактная SaaS-like доска для ретроспектив функциональной QA-команды. MVP помогает фасилитатору создать доску, поделиться ссылкой, собрать карточки в трех QA-колонках, запустить brainstorming timer, принять анонимный feedback, экспортировать отчет в PDF/PNG и завершить ретро.

Проект не пытается быть Jira, Scrum board или enterprise workspace. Он оптимизирован под редкие ретро на 5-10 участников и понятный интерфейс без обучения.

## Документация

- [Архитектура](docs/ARCHITECTURE.md)
- [Карта модулей](docs/MODULES.md)
- [Разработка и vibe-coding loop](docs/DEVELOPMENT.md)
- [Деплой на прод](docs/DEPLOYMENT.md)
- [Инструкции для AI-агентов и vibe-coding](AGENTS.md) — карта репозитория, дизайн-система, обязательные tier’ы тестов и протокол triage при падениях

## Стек

- Next.js App Router, React, TypeScript.
- Tailwind CSS, shadcn/ui-style Radix components, lucide-react.
- SQLite через `RetroRepository`.
- PostHog JS SDK только через privacy-safe analytics layer.
- `@react-pdf/renderer` для PDF.
- `html-to-image` для PNG.
- `node:test`, Playwright и Allure для проверок.

Node 22.15+ обязателен из-за встроенного `node:sqlite`. Node 24 рекомендуется. Источник истины для зависимостей — `pnpm-lock.yaml` и pnpm 9.15.9. Скрипты `dev` и `build` используют Webpack и SWC WASM fallback для стабильной сборки в ограниченной macOS/Codex-среде.

## Быстрый старт

```bash
pnpm install
pnpm run dev
```

Откройте `http://localhost:3000`.

Если pnpm недоступен, но `node_modules` уже есть, npm можно использовать только для запуска готовых scripts, не для установки или обновления зависимостей:

```bash
npm run dev
```

## Локальные джобы

| Джоба                | Через package script | Прямая команда при готовом `node_modules`                                                                                                                        | Что проверять                                                                           |
| -------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Поднять сайт         | `pnpm run dev`       | `NEXT_TEST_WASM=1 NEXT_TEST_WASM_DIR=node_modules/@next/swc-wasm-nodejs ./node_modules/.bin/next dev --webpack`                                                  | Сайт отвечает на `http://localhost:3000`.                                               |
| Проверить типы       | `pnpm run typecheck` | `rm -rf .next/types .next/dev/types && ./node_modules/.bin/next typegen && ./node_modules/.bin/tsc --noEmit`                                                     | Route-типы Next сгенерированы, TypeScript проходит без ошибок.                          |
| Запустить unit tests | `pnpm run test`      | `node --experimental-strip-types --loader ./scripts/ts-alias-loader.mjs --test tests/*.test.ts`                                                                  | Все `node:test` проверки проходят без падений.                                          |
| Запустить E2E tests  | `pnpm run test:e2e`  | `PATH="$PWD/node_modules/.bin:$PATH" node scripts/prepare-e2e.mjs && PATH="$PWD/node_modules/.bin:$PATH" ./node_modules/.bin/playwright test --project=chromium` | Playwright сам поднимает сайт на `http://127.0.0.1:3100` и прогоняет Chromium-сценарии. |

## Environment

Создайте `.env.local`:

```bash
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
NEXT_PUBLIC_ANALYTICS_ENABLED=false
NEXT_PUBLIC_APP_ENV=local

TELEGRAM_CLIENT_ID=
TELEGRAM_CLIENT_SECRET=
TELEGRAM_REDIRECT_URI=http://localhost:3000/auth/telegram/callback
TELEGRAM_ADMIN_IDS=
ADMIN_SESSION_SECRET=
```

PostHog выключен по умолчанию. Для включения задайте `NEXT_PUBLIC_POSTHOG_KEY` и `NEXT_PUBLIC_ANALYTICS_ENABLED=true`.

`ADMIN_SESSION_SECRET` должен быть случайной строкой минимум 32 символа. `TELEGRAM_ADMIN_IDS` — comma-separated whitelist числовых Telegram user id, например `123456789,987654321`.

## Как настроить Telegram Login

Admin-раздел использует Telegram OpenID Connect flow, а не legacy iframe widget. Секреты Telegram используются только server-side.

1. Откройте Telegram и найдите официального бота `@BotFather`.
2. Создайте бота через `/newbot`, если его ещё нет.
3. В BotFather откройте настройки бота.
4. Перейдите в `Bot Settings` → `Web Login`.
5. Добавьте allowed URLs:
   - production domain;
   - staging domain, если есть;
   - локальный callback `http://localhost:3000/auth/telegram/callback`, если Telegram разрешает его для текущего flow.
6. Сохраните `Client ID` и `Client Secret`.
7. Добавьте в `.env.local`:
   - `TELEGRAM_CLIENT_ID`;
   - `TELEGRAM_CLIENT_SECRET`;
   - `TELEGRAM_REDIRECT_URI`;
   - `TELEGRAM_ADMIN_IDS`;
   - `ADMIN_SESSION_SECRET`.
8. Добавьте свой numeric Telegram user id в `TELEGRAM_ADMIN_IDS`.

Whitelist должен содержать именно числовой Telegram user id, а не username. Username можно менять, numeric id используется как стабильный идентификатор. Если ваш id ещё неизвестен, выполните вход один раз: при отказе страница покажет `Ваш Telegram ID: <id>`, после чего этот id можно добавить в whitelist.

## Основные сценарии

- Создать доску с главной страницы.
- Открыть доску по facilitator или participant link.
- Добавить, отредактировать, удалить и переместить карточки.
- Настроить, запустить, поставить на паузу, возобновить и сбросить таймер.
- Загрузить mp3-темы в admin-настройках и включить музыкальное сопровождение на доске.
- Открыть anonymous feedback form и отправить ответ.
- Экспортировать отчет в PDF или PNG.
- Завершить ретро и оставить доску доступной для чтения.

## Архитектура в двух словах

- `src/app`: pages и API route handlers.
- `src/components`: общие layout и shadcn/ui primitives.
- `src/shared`: технические helpers без доменного знания.
- `src/features/board`: доска, API client, hooks, selectors, schemas, board UI.
- `src/features/cards`: UI карточек.
- `src/features/timer`: timer model, hook, UI и server command handler.
- `src/features/feedback`: feedback draft, hook и page UI.
- `src/features/music`: mp3-библиотека, board music panel и hidden audio player.
- `src/features/export`: PDF/PNG report layouts и export service.
- `src/features/storage`: repository contract и SQLite implementation.
- `src/features/analytics`: typed privacy-safe analytics.

Подробная карта: [docs/MODULES.md](docs/MODULES.md).

## Проверки

Быстрый локальный набор:

```bash
rm -rf .next/types .next/dev/types
./node_modules/.bin/next typegen
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint .
node --experimental-strip-types --loader ./scripts/ts-alias-loader.mjs --test tests/*.test.ts
```

Через package scripts:

```bash
pnpm run format
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
pnpm run deadcode
pnpm audit
pnpm run test:e2e
```

Playwright browsers:

```bash
pnpm run test:e2e:install
```

E2E использует отдельную SQLite-базу в `data/e2e`, поэтому не трогает рабочую `data/retro-board.sqlite`.

## Privacy Rules

Нельзя отправлять в аналитику:

- текст карточек;
- ответы feedback form;
- имена, email, authors;
- произвольный content.

Разрешены только безопасные агрегаты: counts, ids, durations, booleans, columns, formats, roles и sanitized error metadata. Используйте только `safeCapture`.

## MVP Limits

- Нет auth, team workspaces и ролей доступа.
- Нет realtime sync; доска использует polling.
- Нет voting, reactions, comments, AI-фич и Jira/Confluence integrations.
- SQLite — текущая MVP-реализация, а не доменная зависимость.
