# AGENTS.md

Это единая точка входа для AI-агентов и vibe-coding в репозитории QA Retro Board. Документ объясняет, что это за проект, где что лежит, как менять код маленькими вертикальными итерациями, какие проверки запускать и — главное — как поступать, если тесты падают. Подробности по архитектуре, модулям и dev-циклу живут в `docs/`, AGENTS.md только индексирует их и фиксирует обязательные правила.

## 1. Миссия и анти-цели

QA Retro Board — небольшое SaaS-like веб-приложение для редких ретроспектив функциональной QA-команды. Фасилитатор создаёт доску, делится ссылкой участника, собирает карточки в трёх QA-колонках, запускает таймер мозгового штурма, опционально включает mp3-тему, собирает анонимный структурированный feedback, экспортирует PDF/PNG отчёт и завершает ретро.

Это **не** Jira, **не** generic Scrum board и **не** enterprise workspace. MVP оптимизирован под 5–10 участников и редкие ретро. Держите код простым и быстрым для понимания.

Без явного запроса пользователя не добавляйте: auth для обычных пользователей, team workspaces, production-базу, realtime sync, voting, реакции, шаблоны, Jira/Confluence экспорт, маркетинговые страницы.

## 2. Документация и куда смотреть для глубины

Перед крупным изменением читайте профильный doc, а не весь репозиторий целиком:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — слои, поток данных, E2EE, storage, analytics, export.
- [docs/MODULES.md](docs/MODULES.md) — полная карта файлов по feature-модулям.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — локальный запуск, LAN/HTTPS, privacy-search, что не делать.
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — только при задачах деплоя.
- [README.md](README.md) — обзор стека и быстрый старт.

Для поиска по коду используйте `rg` — он быстрее и не падает на `node_modules`.

## 3. Карта репозитория (как ориентироваться)

Архитектура feature-based: каждый сценарий лежит рядом со своей моделью, UI, hooks и серверной логикой.

```
src/
  app/                  Next.js App Router: страницы и тонкие API route handlers
  components/
    ui/                 shadcn/ui-style Radix-примитивы
    layout/             ThemeProvider, ThemeToggle и shell
  shared/lib/           Технические helpers без знания домена
  features/
    analytics/          Privacy-safe analytics (safeCapture, sanitizer, events, types)
    admin/              Telegram OIDC и admin-сессия (только server)
    board/              Центральная feature: API client, hooks, model, schemas, UI, E2EE
    cards/              UI карточек: composer, item, actions, dialogs, empty state
    timer/              Pure timer model + hook + UI + server command
    feedback/           Анонимная feedback-форма: draft, hook, page UI
    music/              mp3-темы: admin-загрузка, board playback, hidden audio player
    export/             PDF/PNG report layouts и export service
    storage/            RetroRepository, SQLite connection, repository, mappers
tests/                  node:test unit/repository + Playwright E2E + helpers
docs/                   Расширенные документы
scripts/                Локальные node-скрипты (typecheck, prepare-e2e, verification, allure)
```

### Слои и поток данных

```mermaid
flowchart TD
  UI["Client UI"]
  Hooks["Feature hooks"]
  ApiClient["Feature API clients"]
  Routes["Next.js route handlers"]
  Domain["Pure model helpers"]
  Repo["RetroRepository"]
  SQLite["SQLite implementation"]
  Analytics["safeCapture"]
  Export["Export services"]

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

UI никогда не идёт в SQLite, `localStorage`, `sessionStorage` или `posthog.capture` напрямую. Это enforced [tests/architecture-guards.test.ts](tests/architecture-guards.test.ts).

### Индекс «задача → куда»

Используйте эту таблицу как первый ориентир. Полный список файлов — в [docs/MODULES.md](docs/MODULES.md).

| Задача | Feature | Ключевые пути | Unit-тесты | E2E |
|--------|---------|---------------|------------|-----|
| Создание/страница доски | board | `features/board/hooks/use-create-board.ts`, `components/board-page.tsx`, `components/landing-page.tsx`, `actions/board-api.ts` | `board-query`, `board-selectors`, `board-schemas`, `board-reload-policy`, `e2ee`, `secure-context`, `network-error` | `landing`, `private-links` |
| Карточки | cards (+ board mutations) | `features/cards/components/*`, `features/board/hooks/use-board-mutations.ts` | покрыто через board | `cards` |
| Таймер | timer | `features/timer/model/timer.ts`, `hooks/use-visible-timer.ts`, `components/timer-panel.tsx` | `timer`, `timer-visible-hook` | `timer` |
| Feedback | feedback | `features/feedback/hooks/use-feedback-form.ts`, `components/feedback-page.tsx` | — | покрыто общими spec |
| Музыка | music | `features/music/components/music-panel.tsx`, `hooks/use-music-player.ts`, `server/file-storage.ts` | `music-player` | `music` |
| Admin (Telegram OIDC) | admin | `features/admin/server/*`, API auth route handlers | `admin-auth` | — |
| Экспорт | export | `features/export/services/export-service.tsx`, `components/pdf-report.tsx`, `components/export-report.tsx` | — | `export` |
| Storage/API | storage | `features/storage/types.ts`, `sqlite-repository.ts`, `sqlite-mappers.ts`, `db/connection.ts`, `src/app/api/**` | `repository` | `api-and-errors` |
| Аналитика | analytics | `features/analytics/safe-capture.ts`, `events.ts`, `types.ts`, `sanitizer.ts` | `analytics-sanitizer` | — |
| Границы импортов | — | весь `src/` | `architecture-guards` | — |

Правило поиска: сначала индекс выше → `rg` по ключевым словам → [docs/MODULES.md](docs/MODULES.md) для полного контекста.

## 4. Vibe-coding workflow

Цикл одного маленького изменения:

1. Найдите owning feature в индексе §3 или в [docs/MODULES.md](docs/MODULES.md).
2. Меняйте самый близкий слой: model → hook → component → server helper → repository. Не тащите бизнес-логику в route handler или UI.
3. Если меняется API-вход — обновите Zod schema в `features/board/model/schemas.ts` (или feature-schema) **и** repository-метод.
4. Если меняется событие аналитики — обновите `events.ts`, `types.ts` и при необходимости sanitizer-тест.
5. Запустите проверки соответствующего tier (§5).
6. Перед финалом — privacy-search (§7).

Окружение и E2EE:

- Node 22.15+ обязателен из-за встроенного `node:sqlite`. Рекомендуется Node 24.
- Доска использует Web Crypto для E2EE: ключ живёт только в URL-фрагменте `#key=...` и **не** уходит на сервер. Шифрование/расшифровка — в `features/board/actions/board-api.ts` и `features/board/lib/e2ee.ts`.
- `window.crypto.subtle` доступен только в secure context: localhost или HTTPS. По plain HTTP с LAN/Tailscale доска работать не будет — это by design. См. [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) раздел про LAN.

## 5. Когда и что запускать (автотесты — обязательная часть цикла)

Агент **не** считает задачу выполненной, если Tier A не зелёный. При UI-изменениях добавляется Tier B на релевантный spec. Перед сдачей — Tier C.

### Tier A — после каждого логического изменения

```bash
pnpm run typecheck
pnpm run test
```

Если pnpm недоступен, но `node_modules` уже есть, прямые команды:

```bash
rm -rf .next/types .next/dev/types
./node_modules/.bin/next typegen
./node_modules/.bin/tsc --noEmit
node --experimental-strip-types --loader ./scripts/ts-alias-loader.mjs --test tests/*.test.ts
```

`pnpm run test` запускает все `tests/*.test.ts`, включая `architecture-guards.test.ts` и `analytics-sanitizer.test.ts` — они часть контракта, а не препятствие.

### Tier B — затронут UI / E2E-селекторы / copy / поведение страниц

Запускайте только релевантные spec, не весь `:all`:

```bash
pnpm run test:e2e -- tests/e2e/cards.spec.ts
pnpm run test:e2e -- tests/e2e/timer.spec.ts
# и т.д. по индексу §3
```

`prepare-e2e.mjs` сам поднимает приложение на `127.0.0.1:3100` с отдельной БД в `data/e2e/`. Не нужен ручной `dev` на 3000.

E2E-селекторы стабилизированы через `data-testid` (`new-card-text-${column}`, `add-card-${column}`, `timer-display`, `music-panel`, `music-track-select`, `retro-card-${id}`, `retro-column-${column}` и т.п.). При смене UI сохраняйте testid или обновляйте осознанно.

### Tier C — перед сдачей задачи

```bash
pnpm run lint
pnpm run build
```

### Tier D — по запросу пользователя или перед релизом

- `pnpm run verify:feature` — format, lint, typecheck, unit, build, deadcode, audit, Chromium E2E, Allure report.
- `pnpm run verify:release` — то же + Firefox/WebKit.

`pnpm-lock.yaml` — source of truth. Если pnpm в окружении нет, а зависимости уже установлены, npm можно использовать только для запуска готовых scripts, не для install/update.

## 6. Протокол при падении тестов (ключевой раздел)

Цель — не «зелёный CI любой ценой», а сохранение контракта между тестами и продуктовой логикой. Тесты — это спецификация поведения. Если они падают, что-то одно из двух: либо изменение сломало корректное поведение, либо изменилось намеренное поведение и тест устарел. Различение этих случаев — обязательный шаг.

### Запрещено без явного согласования с пользователем

- Ослаблять assertions, расширять допустимые значения, удалять кейсы.
- Увеличивать timeouts «чтобы прошло».
- Использовать `test.skip`, `test.fixme`, комментировать тесты.
- Менять или обходить `architecture-guards.test.ts` и `analytics-sanitizer.test.ts` — они защищают границы и приватность.
- Подгонять ожидаемое поведение E2E под явно неверный UX (например, что кнопка «не должна» работать после изменения).
- Делать «обновление снапшотов» по умолчанию, если есть подозрение, что diff отражает баг.

### Алгоритм triage

1. **Прочитать полный вывод**: stack trace, expected vs actual, для Playwright — артефакты `trace`, `screenshot`, `video` (включены в [playwright.config.ts](playwright.config.ts) на failure).
2. **Сопоставить с diff**: какой именно прод-код менялся? Описывает ли упавший тест ровно тот контракт, который был затронут?
3. **Классифицировать падение:**
   - **Регрессия от изменения.** Тест описывает корректный контракт, изменение его сломало → чинить прод-код или откатить ошибочную часть diff. Не трогать тест.
   - **Намеренное изменение спецификации.** Пользователь явно просил новое поведение, copy, label, переименование `data-testid`, формат → обновить тест точечно. В ответе пользователю явно зафиксировать: «spec изменился, тест X обновлён под новое поведение».
   - **Нарушение архитектурных границ.** Падает `architecture-guards.test.ts` или `analytics-sanitizer.test.ts` → исправлять нарушение (вынести `posthog.capture` в analytics, убрать прямой `fetch` из UI, убрать импорт storage из client, выкинуть sensitive key из safeCapture). Не трогать guard.
   - **Подозрение на баг.** Тест и продуктовая логика согласованы, падение похоже на дефект; или непонятно, баг это или устаревший тест — **остановиться**, описать гипотезу пользователю и спросить, прежде чем менять что-либо. Не править тест «наугад».
4. **Минимальный scope фикса.** Один упавший тест → минимальное изменение в owning feature. Не рефакторить соседние модули, не «заодно» переименовывать.
5. **Повторный прогон.** Сначала точечно тот же файл/spec, затем Tier A целиком.

### Эвристики «это баг, чинить прод-код»

- Падает сценарий, который пользователь не просил менять.
- Нарушен инвариант из pure-model (`features/timer/model/timer.ts`, `features/board/model/selectors.ts`, E2EE roundtrip в `features/board/lib/e2ee.ts`).
- E2E: действие в UI выполняется, но эффект не виден после перезагрузки (нарушен persistence).
- Два теста описывают противоречащие ожидания — это всегда повод спросить, а не выбирать «удобный».
- Падает `architecture-guards` или `analytics-sanitizer` — это всегда регрессия в прод-коде.

### Эвристики «можно обновить тест»

- Пользователь явно изменил copy, label, заголовок страницы, формат даты, переименовал `data-testid`.
- Чистый рефакторинг без смены поведения (переименование, перенос файла, перестройка модуля) — обновление импортов в тесте без изменения assertions.
- Изменилась внешняя форма ответа API, и пользователь это утвердил — обновляются и schema, и тесты вместе.

### Если непонятно — спросить

Спрашивать пользователя дешевле, чем замаскировать баг подгонкой теста. Минимум, что нужно сообщить, прежде чем принять решение:

- Какой тест упал и что он проверяет.
- Что изменилось в diff, что может это объяснять.
- Гипотезы «это регрессия» / «это намеренное изменение» — какая выглядит вероятнее и почему.
- Какой минимальный фикс предлагается в каждом случае.

## 7. Privacy, analytics, storage (жёсткие правила)

Эти правила частично enforced `architecture-guards.test.ts` и `analytics-sanitizer.test.ts`. Нарушение — это всегда регрессия.

### Аналитика

- Имена событий — только в `src/features/analytics/events.ts`.
- Payload-контракты — только в `src/features/analytics/types.ts`.
- Отправлять события можно только через `safeCapture`. `posthog.capture` вне `src/features/analytics` — нарушение.
- Sanitizer удаляет ключи с частями `text`, `answer`, `email`, `name`, `author`, `content`, `message`. Не добавляйте такие поля в payload.
- Разрешены: counts, ids, durations, booleans, columns, formats, roles, безопасная metadata ошибок.
- Никогда не отправляйте: тексты карточек, ответы feedback, имена и email участников, контент полей.
- Сбой аналитики не должен ломать пользовательский поток или показывать toast.

### Storage

- Доступ к данным — только через `RetroRepository` или feature API clients. UI не импортирует `features/storage/*`, не использует `node:sqlite`, `DatabaseSync`, `getDatabase`.
- Repository нормализует ошибки через `AppError` и не раскрывает sensitive payload.
- Sensitive поля доски (название, тексты карточек, авторы, feedback) хранятся в SQLite как зашифрованный envelope, расшифровка — на клиенте по ключу `#key`.
- Mp3-файлы лежат в `data/music/`, доступ только через repository; UI получает metadata и stream URL.

### Admin

- Telegram OIDC, PKCE и HMAC-подписанные cookie живут только в `features/admin/server/*` и admin API route handlers.
- UI не доверяет Telegram user id без серверной проверки.

### E2EE

- Ключ доски — только в URL-фрагменте `#key=...`, никогда не уходит на сервер и не попадает в логи/аналитику.
- Шифрование/расшифровка пользовательского контента — в `features/board/actions/board-api.ts` через `features/board/lib/e2ee.ts`.

### Privacy-search перед финалом

Запускайте перед сдачей задачи, особенно если меняли board/feedback/cards/analytics:

```bash
rg "posthog\.capture|localStorage|sessionStorage|node:sqlite|getDatabase\(|DatabaseSync" src -g '*.ts' -g '*.tsx'
rg "text:|answer:|email:|name:|author:|content:" src/features/analytics src/features/board src/features/feedback -g '*.ts' -g '*.tsx'
```

Ожидаемо:

- `posthog.capture` встречается только в `src/features/analytics`.
- `node:sqlite`, `DatabaseSync`, `getDatabase` — только в `src/features/storage` и `src/app/api/**`.
- Sensitive-поля не отправляются в `safeCapture`.

## 8. Дизайн-система: shadcn/ui + Tailwind

Используйте существующие примитивы и токены. Не вводите параллельные UI-решения.

### Конфигурация

- [components.json](components.json): style `new-york`, `baseColor: slate`, `cssVariables: true`, `tsx: true`, `rsc: true`.
- CSS variables и темы (`:root`, `.dark`, `.qa-report-theme`) — в [src/app/globals.css](src/app/globals.css).
- Алиасы импорта:
  - `@/components` → общий UI shell.
  - `@/components/ui` → примитивы.
  - `@/shared/lib` → технические helpers.
  - `@/shared/lib/utils` → `cn(...)` для объединения классов.
- Иконки — `lucide-react`.
- Toast — `sonner`; глобальный `<Toaster />` уже подключён в [src/app/layout.tsx](src/app/layout.tsx), используйте `import { toast } from "sonner"`.

### Доступные примитивы в `src/components/ui/`

`alert`, `alert-dialog`, `badge`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `label`, `progress`, `radio-group`, `select`, `separator`, `skeleton`, `slider`, `textarea`, `tooltip`.

Прежде чем писать новый компонент — проверьте, не покрывает ли его существующий примитив или комбинация.

### Правила UI

- Любой новый интерактив — на базе `@/components/ui/*`, не сырой `<button>`/`<input>` с ad-hoc Tailwind.
- Варианты компонентов — через `cva` (`class-variance-authority`), как в [src/components/ui/button.tsx](src/components/ui/button.tsx). Размер/вариант передаются через props, не дублируйте классы в use-site.
- Используйте семантические токены: `bg-background`, `bg-card`, `bg-primary`, `text-foreground`, `text-muted-foreground`, `border-border`, `ring-ring`, `shadow-soft`, `shadow-panel`, `shadow-pop`. Не хардкодьте hex или произвольные `bg-slate-XYZ` в feature-компонентах.
- Иконки внутри кнопок — `lucide-react`; в `button.tsx` уже задан `[&_svg]:size-4`, не переопределяйте размер вручную.
- Контролы должны быть доступны с клавиатуры, иметь чёткие `disabled` и `focus-visible` состояния (уже в примитивах).
- Поддерживайте темы: light, dark и `.qa-report-theme` для PDF/PNG-отчёта. Не разрушайте export layout — он отдельный стабильный отчёт, а не копия live UI.
- Не делайте маркетинговые страницы и enterprise-workspace UI без явного запроса.

### Добавление нового примитива

Если действительно нужен новый shadcn-примитив и CLI доступен:

```bash
pnpm dlx shadcn@latest add <component>
```

CLI прочитает `components.json` и положит файл в `src/components/ui` с правильными алиасами. Если CLI недоступен, скопируйте паттерн соседнего примитива (`button.tsx`, `dialog.tsx`) и используйте `cn`, `cva`, Radix-обёртки и токены тем же образом.

### E2E и тестируемость UI

- Для новых интерактивных элементов добавляйте стабильный `data-testid`. Существующие конвенции:
  - Карточки: `new-card-text-${column}`, `new-card-author-${column}`, `add-card-${column}`, `retro-card-${id}`, `edit-card-text`, `edit-card-author`.
  - Колонки: `retro-column-${column}`.
  - Таймер: `timer-display`.
  - Музыка: `music-panel`, `music-title`, `music-track-select`, `music-play`, `music-stop`, `music-mute`, `music-volume`, `music-enable-sound`.
  - Board: `board-status`.
- Меняете copy/label? Сначала проверьте, не сломаются ли E2E (см. §6 — обновление теста допустимо, если copy менялся намеренно).

## 9. Границы модулей (что enforced и что нет)

Часть правил проверяет [tests/architecture-guards.test.ts](tests/architecture-guards.test.ts):

- `posthog.capture` нигде вне analytics internals.
- `@/features/storage`, `node:sqlite`, `DatabaseSync`, `getDatabase(` — только в `src/features/storage/**` и `src/app/api/**`.
- Прямые `fetch(...)` — только в `src/shared/lib/api.ts`.
- `localStorage`, `sessionStorage` — нигде.
- В UI (`/components/`) нет прямых вызовов `safeCapture` — аналитика идёт через hooks.
- `src/shared/**` и `src/components/**` не импортируют `@/features/**`.
- В payload `safeCapture(...)` нет ключей с частями `text/answer/email/name/author/content/message`, кроме разрешённого whitelist.

Что не enforced, но обязательно:

- API route handlers тонкие: парсинг через Zod → repository/feature server helper → `ok/fail` из `src/shared/lib/api-response.ts`.
- Pure-логика — в `model/`, не в hooks/UI/route handlers.
- Не оставлять dead code, TODO-driven скрытое поведение, fake features.
- Не хардкодить секреты; публичные analytics-переменные — через `.env.local`.

## 10. Стиль кода

- Строгий TypeScript. `any` — только на реальной интеграционной границе с комментарием почему.
- Маленькие компоненты с именами по ответственности.
- Domain-типы — из `src/features/*/model`.
- Минимальный диф под задачу. Не «заодно» рефакторить.
- Использовать существующие конвенции (наблюдайте за соседним кодом до того, как писать новый).
- Комментарии — только про неочевидную бизнес-логику или ограничения, не пересказывайте код.
- Никаких хитрых абстракций до появления реального повторения.

## 11. Команды (шпаргалка)

| Что | Через pnpm | Прямая команда |
|-----|------------|----------------|
| Установка | `pnpm install` | — |
| Dev | `pnpm run dev` | `NEXT_TEST_WASM=1 NEXT_TEST_WASM_DIR=node_modules/@next/swc-wasm-nodejs ./node_modules/.bin/next dev --webpack` |
| Build | `pnpm run build` | `NEXT_TEST_WASM=1 NEXT_TEST_WASM_DIR=node_modules/@next/swc-wasm-nodejs ./node_modules/.bin/next build --webpack` |
| Typecheck | `pnpm run typecheck` | `rm -rf .next/types .next/dev/types && ./node_modules/.bin/next typegen && ./node_modules/.bin/tsc --noEmit` |
| Lint | `pnpm run lint` | `./node_modules/.bin/eslint .` |
| Unit-тесты | `pnpm run test` | `node --experimental-strip-types --loader ./scripts/ts-alias-loader.mjs --test tests/*.test.ts` |
| E2E Chromium | `pnpm run test:e2e` | `node scripts/prepare-e2e.mjs && ./node_modules/.bin/playwright test --project=chromium` |
| E2E все браузеры | `pnpm run test:e2e:all` | `node scripts/prepare-e2e.mjs && ./node_modules/.bin/playwright test` |
| Format check | `pnpm run format` | `./node_modules/.bin/prettier --check .` |
| Dead code | `pnpm run deadcode` | `./node_modules/.bin/knip --reporter compact` |
| Verify feature | `pnpm run verify:feature` | `node scripts/run-verification.mjs feature` |
| Verify release | `pnpm run verify:release` | `node scripts/run-verification.mjs release` |

## 12. Future roadmap constraints

Сохраняйте путь открытым для будущих фич: user auth, team workspaces, production DB, realtime sync, voting, реакции, шаблоны, Jira/Confluence экспорт, интеграции. Не реализуйте их без явного запроса. Когда они появятся, сохраняйте текущие границы: privacy аналитики, репозиторий как контракт, E2EE как опция доски, admin server-only.
