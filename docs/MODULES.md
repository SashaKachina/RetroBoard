# Модули проекта

Этот файл — карта входных точек. Если нужно быстро изменить поведение, сначала найдите нужный feature-модуль здесь, затем меняйте код внутри него.

## `src/app`

Next.js App Router.

- `page.tsx`: главная страница, рендерит `LandingPage`.
- `layout.tsx`: общий shell, тема, глобальные провайдеры.
- `board/[boardId]/page.tsx`: страница доски.
- `board/[boardId]/feedback/page.tsx`: feedback form.
- `api/boards/**/route.ts`: тонкие route handlers над repository.

Правило: route handlers не должны разрастаться бизнес-логикой. Если появляется логика сценария, выносите ее в `src/features/<feature>/server`.

## `src/components`

Общие UI primitives и layout.

- `components/ui`: shadcn/ui-style Radix primitives.
- `components/layout/theme-provider.tsx`: тема.
- `components/layout/theme-toggle.tsx`: переключатель темы.

Правило: сначала используйте существующий UI primitive. Новый primitive добавляйте только если он действительно общий.

## `src/shared/lib`

Общие технические helpers без знания домена.

- `api.ts`: client `apiRequest`.
- `api-response.ts`: server `ok` / `fail`.
- `download.ts`: browser file download helpers.
- `errors.ts`: `AppError`, safe error normalization.
- `route-context.ts`: typed helpers для dynamic API routes.
- `utils.ts`: `cn`, форматирование дат/длительности, slug, id.

Правило: `shared` не импортирует features.

## `src/features/analytics`

Privacy-safe analytics layer.

- `events.ts`: enum событий.
- `types.ts`: payload contracts.
- `safe-capture.ts`: единственная функция отправки событий.
- `sanitizer.ts`: удаляет sensitive keys и секреты.
- `posthog-client.ts`: lazy PostHog setup.

Когда добавляете событие: обновите `events.ts`, `types.ts`, вызовите только `safeCapture`, проверьте `tests/analytics-sanitizer.test.ts`.

## `src/features/admin`

Скрытый admin-доступ через Telegram OIDC.

- `server/config.ts`: env parsing для Telegram client и numeric whitelist.
- `server/crypto.ts`: PKCE и HMAC-signed cookie values.
- `server/session.ts`: admin, OIDC state и denied cookies.
- `server/telegram-oidc.ts`: Telegram authorization URL, token exchange и `id_token` verification.
- `server/auth-flow.ts`: server flow для start/callback/logout/session.

Правило: Telegram secrets и session signing остаются только в server helpers и route handlers. UI не доверяет Telegram user id без server-side verification.

## `src/features/board`

Центральная feature доски.

- `actions/board-api.ts`: client API для boards/cards/timer/feedback/export records.
- `components/landing-page.tsx`: экран создания доски.
- `components/landing-preview.tsx`: preview доски на главной.
- `components/board-page.tsx`: shell рабочей доски.
- `components/board-page-state.tsx`: loading/error/completed states.
- `components/board-top-bar.tsx`: header доски.
- `components/board-export-menu.tsx`: export menu.
- `components/complete-retro-button.tsx`: confirm dialog завершения ретро.
- `components/retro-column.tsx`: колонка карточек.
- `hooks/use-create-board.ts`: создание доски с аналитикой.
- `hooks/use-board-query.ts`: загрузка, polling, board opened analytics.
- `hooks/use-board-mutations.ts`: mutations и analytics для cards/timer/feedback/completion.
- `hooks/use-music-mutation.ts`: команда включить/выключить музыку на доске.
- `hooks/use-board.ts`: композиция query + mutations + derived counts.
- `hooks/use-timer-completion-event.ts`: событие completed timer.
- `lib/capture-board-error.ts`: единая отправка frontend errors для доски.
- `lib/e2ee.ts`: browser Web Crypto helpers для ключа `#key`, encrypt/decrypt и client-side aggregate decrypt.
- `model/encryption.ts`: тип encrypted envelope и serialized storage helpers.
- `model/types.ts`: domain types, columns, metadata, defaults.
- `model/schemas.ts`: Zod schemas для API.
- `model/selectors.ts`: чистые selectors и analytics summaries.
- `server/participant-cookie.ts`: participant cookie.

Правило: UI доски не вызывает `fetch` напрямую, кроме feature hooks/actions. Карточки, таймер и feedback должны идти через `useBoard`.

## `src/features/cards`

UI карточек.

- `components/card-composer.tsx`: форма добавления карточки.
- `components/retro-card-item.tsx`: shell карточки.
- `components/retro-card-actions.tsx`: menu edit/move/delete.
- `components/edit-card-dialog.tsx`: edit dialog.
- `components/delete-card-dialog.tsx`: delete confirmation.
- `components/empty-card-list.tsx`: empty state.

Правило: компонент карточки не знает про API. Он получает callbacks от board feature.

## `src/features/timer`

Таймер ретро.

- `model/timer.ts`: чистая логика timer state и применение timer-команд.
- `hooks/use-visible-timer.ts`: client ticking, progress, auto-complete callback.
- `components/timer-panel.tsx`: UI управления.

Правило: новые состояния таймера сначала добавляются в pure model, затем в hook/UI/API.

## `src/features/feedback`

Анонимная feedback form.

- `model/feedback-draft.ts`: draft type, поля формы, агрегированная статистика ответов.
- `hooks/use-feedback-form.ts`: загрузка/создание формы, draft, submit, analytics.
- `hooks/use-open-feedback-form.ts`: создание/открытие формы с safe analytics event.
- `components/feedback-page.tsx`: рабочий экран формы.
- `components/feedback-page-state.tsx`: loading/unavailable/submitted states.

Правило: ответы формы не отправляются в аналитику. Разрешены только count, average length, rating metadata.

## `src/features/music`

Музыкальное сопровождение ретро.

- `model/types.ts`: `MusicTrack` и `MusicPlaybackState`.
- `model/schemas.ts`: title/upload validation и board music commands.
- `actions/music-api.ts`: admin API client для списка, загрузки и переименования тем.
- `components/admin-music-settings.tsx`: admin UI для mp3-библиотеки.
- `components/music-panel.tsx`: board UI для выбора темы фасилитатором и плеера участников.
- `hooks/use-music-player.ts`: hidden audio playback, unlock, volume и mute.
- `server/file-storage.ts`: server-only file path helpers для `data/music`.

Правило: участники не получают stop/pause controls. Файлы хранятся как mp3, а доска хранит только текущий playback state.

## `src/features/export`

Экспорт отчета.

- `components/export-report.tsx`: PNG report layout.
- `components/pdf-report.tsx`: PDF document.
- `services/export-service.tsx`: download + analytics + export record API.

Правило: export layout отдельный от live UI, чтобы изменения доски не ломали отчет.

## `src/features/storage`

Persistence boundary.

- `types.ts`: `RetroRepository` interface и input types.
- `repository.ts`: singleton repository для runtime и test override.
- `db/connection.ts`: SQLite connection, schema и indexes.
- `sqlite-repository.ts`: SQLite implementation.
- `sqlite-mappers.ts`: SQLite row types и domain mapping.

Правило: только API routes и tests импортируют repository/storage. Client code и UI не импортируют storage. Mp3-файлы остаются за repository boundary: UI получает только `MusicTrack` metadata и stream URL.

## `tests`

- `tests/*.test.ts`: быстрые unit/repository tests на `node:test`.
- `tests/e2e/*.spec.ts`: Playwright сценарии с Allure шагами.
- `tests/e2e/support/board-helpers.ts`: E2E helpers.

Правило: новая бизнес-логика получает unit test, новый пользовательский поток — E2E или обновление существующего сценария.
