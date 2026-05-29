# Архитектура QA Retro Board

QA Retro Board — небольшой Next.js App Router проект для редких QA-ретро на 5-10 участников. Архитектура намеренно feature-based: каждый пользовательский сценарий лежит рядом со своей моделью, UI, hooks и серверной логикой, а общие вещи вынесены в `src/shared`.

## Цели архитектуры

- Быстро добавлять MVP-фичи маленькими вертикальными изменениями.
- Не смешивать UI, API-клиенты, SQLite, аналитику и экспорт.
- Оставить заменяемым storage layer: SQLite сейчас, Postgres или внешний API потом.
- Защитить приватность ретро: тексты карточек, ответы, имена и email не уходят в аналитику.
- Держать код понятным для vibe-coding: маленькие файлы, явные входные точки, минимум скрытой магии.

## Слои

```mermaid
flowchart TD
  UI["Client UI components"]
  Hooks["Feature hooks"]
  ApiClient["Feature API clients"]
  Routes["Next.js route handlers"]
  Domain["Pure model helpers"]
  Repo["RetroRepository interface"]
  SQLite["SQLite implementation"]
  Analytics["safeCapture + typed events"]
  Export["PDF/PNG export services"]

  UI --> Hooks
  Hooks --> ApiClient
  Hooks --> Analytics
  ApiClient --> Routes
  Routes --> Domain
  Routes --> Repo
  Repo --> SQLite
  Export --> ApiClient
  Export --> Analytics
```

## Client Flow

Главная страница использует `useCreateBoard`, создает доску через API и переходит на роль фасилитатора.

Новые доски используют сквозное шифрование пользовательского контента. Ключ создается в браузере, остается только в URL-фрагменте `#key=...` и не отправляется на сервер. `board-api.ts` шифрует название доски, тексты карточек, авторов и feedback перед API-запросами, а ответы API расшифровывает до передачи данных в UI.

Страница доски состоит из:

- `useBoardQuery`: загрузка доски, polling, событие открытия.
- `useBoardMutations`: карточки, таймер, музыка, feedback form, завершение ретро.
- `useTimerCompletionEvent`: безопасная фиксация завершенного таймера в аналитике.
- UI-компоненты: `BoardTopBar`, `TimerPanel`, `MusicPanel`, `RetroColumn`, `RetroCardItem`, export report layout.

Музыкальные темы глобальны для продукта: админ загружает mp3 и задает название, фасилитатор выбирает тему на доске, а участники получают скрытый audio player с unlock-кнопкой, mute и громкостью. Смена трека синхронизируется через существующий polling `BoardAggregate`.

Feedback-страница использует `useFeedbackForm`, который загружает/создает форму, хранит draft, отправляет ответ и считает только безопасную агрегированную аналитику.

## Server Flow

Route handlers в `src/app/api` тонкие:

- парсят вход через Zod schemas из `src/features/board/model/schemas.ts`;
- достают `boardId` через `src/shared/lib/route-context.ts`;
- вызывают `RetroRepository`;
- возвращают `ok` или `fail` из `src/shared/lib/api-response.ts`.

Серверная логика, которая не должна жить прямо в route handler, вынесена в feature modules. Например:

- participant cookie: `src/features/board/server/participant-cookie.ts`;
- timer command handling: pure helpers in `src/features/timer/model/timer.ts`; the timer API route delegates atomic updates to `RetroRepository`.
- music file handling: `src/features/music/server/file-storage.ts`; mp3 metadata and board playback state stay behind `RetroRepository`.

## Storage

`RetroRepository` в `src/features/storage/types.ts` — контракт приложения. UI и client hooks не импортируют storage.

SQLite хранит sensitive-поля как serialized encrypted envelope, а не как plaintext. Это защищает от чтения базы, серверных payload и storage/runtime-данных при неизмененном серверном коде. Если владелец сервера может подменить клиентский JavaScript, он может попытаться украсть `#key`; для такой модели нужен доверенный клиент или проверка подписанной сборки.

SQLite-реализация:

- `db/connection.ts` открывает базу, создает таблицы и индексы;
- `sqlite-repository.ts` реализует repository contract;
- `sqlite-mappers.ts` содержит row-типы и преобразование SQLite rows в domain types.

Repository нормализует ошибки через `AppError`, не раскрывает чувствительные данные и возвращает `BoardAggregate` как основной read model. Mp3-файлы хранятся в `data/music`, а SQLite хранит только безопасную metadata и текущий `music_json` для доски.

## Analytics

Аналитика живет только в `src/features/analytics`.

- `events.ts`: имена событий.
- `types.ts`: типы payload.
- `safe-capture.ts`: единственная публичная отправка.
- `sanitizer.ts`: защита от sensitive keys и секретов.
- `posthog-client.ts`: lazy PostHog client.

Нельзя отправлять тексты карточек, ответы feedback, имена, email, content-like поля. Разрешены counts, ids, durations, booleans, columns, formats, roles и безопасная metadata ошибок.

## Export

PDF и PNG экспорт отделены от рабочей доски.

- `components/pdf-report.tsx`: PDF через `@react-pdf/renderer`.
- `components/export-report.tsx`: скрытый light layout для PNG через `html-to-image`.
- `services/export-service.tsx`: запуск экспорта, download, analytics, запись результата в API.

## Validation

Базовая проверка после изменений:

```bash
rm -rf .next/types .next/dev/types
./node_modules/.bin/next typegen
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint .
node --experimental-strip-types --loader ./scripts/ts-alias-loader.mjs --test tests/*.test.ts
```

Если pnpm доступен:

```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
pnpm run test:e2e
```

Перед релизом нужен полный сценарный прогон: создание доски, CRUD/move карточек, timer, feedback, PDF/PNG export, completed state и финальный privacy-search.
