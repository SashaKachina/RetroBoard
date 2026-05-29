# Разработка и vibe-coding loop

Документ описывает быстрый рабочий цикл для небольших итераций. Идея простая: менять один вертикальный сценарий за раз, держать границы модулей чистыми и проверять приватность аналитики до финала.

## Локальный запуск

Требования:

- Node 22.15+ из-за `node:sqlite`.
- Node 24 рекомендуется.
- Установленные зависимости в `node_modules`.
- pnpm 9.15.9; `pnpm-lock.yaml` — source of truth для зависимостей.

Базовый путь:

```bash
pnpm install
pnpm run dev
```

Если pnpm в окружении недоступен, но зависимости уже установлены, npm можно использовать только для запуска существующих scripts:

```bash
npm run dev
```

Приложение открывается на `http://localhost:3000`.

Если dev-сервер остановлен или открыт другой порт, UI в development покажет красный баннер сверху, а действия вроде «Создать ретро» вернут понятный тост вместо «тихого» сбоя.

### Доступ по сети (LAN, Tailscale)

Next.js 16 в dev по умолчанию блокирует запросы с не-localhost origin. `next.config.ts` автоматически добавляет в `allowedDevOrigins` все локальные IPv4 интерфейсов хоста (включая Tailscale `100.x.x.x` и LAN `192.168.x.x`). Если нужно расширить список — задайте `ALLOWED_DEV_ORIGINS` (через запятую) перед `pnpm run dev`:

```bash
ALLOWED_DEV_ORIGINS=team-laptop.tail-scale.ts.net,192.168.1.42 pnpm run dev
```

Но даже после этого сама доска по plain HTTP с не-localhost адреса работать не будет: браузер выключает `window.crypto.subtle` в insecure-контексте, а приложение использует Web Crypto для E2EE-шифрования. Открывайте dev по `http://localhost:<port>` или поднимайте HTTPS-туннель (например `caddy reverse-proxy --from <host>.local --to localhost:3000`). UI показывает явный красный баннер, если контекст небезопасный.

## Быстрый цикл изменения

1. Найдите feature в `docs/MODULES.md`.
2. Измените самый близкий hook/model/component, не тащите логику через слои.
3. Если меняется API input, обновите Zod schema и repository contract.
4. Если меняется событие аналитики, обновите typed payload и sanitizer tests.
5. Запустите быстрые проверки.

```bash
rm -rf .next/types .next/dev/types
./node_modules/.bin/next typegen
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint .
node --experimental-strip-types --loader ./scripts/ts-alias-loader.mjs --test tests/*.test.ts
```

## Полный прогон

Когда доступны package scripts:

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

Перед релизом:

```bash
pnpm run verify:release
```

## Ручной smoke test

- Создать доску с главной страницы.
- Открыть participant link.
- Создать карточки во всех трех колонках.
- Отредактировать, переместить и удалить карточку.
- Запустить, поставить на паузу, возобновить, сбросить и завершить таймер.
- Включить mp3-тему фасилитатором и проверить participant-плеер с unlock, mute и громкостью.
- Открыть feedback form, отправить частичный ответ и rating.
- Скачать PDF и PNG.
- Завершить ретро и проверить read-only состояние.

## Privacy search перед финалом

```bash
rg "posthog\\.capture|localStorage|sessionStorage|node:sqlite|getDatabase\\(|DatabaseSync" src -g '*.ts' -g '*.tsx'
rg "text:|answer:|email:|name:|author:|content:" src/features/analytics src/features/board src/features/feedback -g '*.ts' -g '*.tsx'
```

Ожидаемо:

- `posthog.capture` встречается только внутри analytics layer.
- `node:sqlite`, `DatabaseSync`, `getDatabase` встречаются только в storage.
- sensitive-поля не отправляются в `safeCapture`.

## Как добавлять новую фичу

Для UI-фичи:

- `src/features/<feature>/model`: типы, selectors, pure helpers.
- `src/features/<feature>/hooks`: client state и orchestration.
- `src/features/<feature>/components`: UI без storage и PostHog.
- `src/features/<feature>/server`: серверные команды, если route handler начинает толстеть.

Для API-фичи:

- schema в `board/model/schemas.ts` или отдельной feature schema;
- client action в `actions`;
- route handler в `src/app/api`;
- repository method или отдельный сервис;
- tests.

## Что не делать

- Не импортировать storage в client components.
- Не вызывать `posthog.capture` вне analytics layer.
- Не отправлять пользовательский контент в аналитику.
- Не добавлять auth/workspaces/realtime/voting/templates без явного запроса.
- Не делать общий abstraction layer до появления реального повторения.
