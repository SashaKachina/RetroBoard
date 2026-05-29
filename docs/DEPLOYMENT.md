# Deployment

Production-инструкция для QA Retro Board.

- Прод-домен: `https://board.cassini.ru`.
- Сервер: тот же VPS, что и `cassini-web` (доступ по SSH).
- Runtime: Docker + docker-compose, образ публикуется в GHCR.
- CI/CD: GitHub Actions, деплой на каждый push в `main`.
- Стораджи: SQLite-файл и mp3-аплоады лежат на host-volume.

В отличие от `cassini-web` (статика на Netlify/Cloudflare-like хостинг), RetroBoard — это Next.js-сервер с `node:sqlite`. Это значит, что на сервере нужен реальный Node-процесс (мы запускаем его в контейнере) и nginx-реверс.

## Архитектура деплоя

```text
┌─────────────────────────────────────────────────────────────┐
│ GitHub repo (main)                                          │
│   └─ push commit                                            │
│        └─ GitHub Actions (.github/workflows/deploy.yml)     │
│             1. build Docker image                           │
│             2. push -> ghcr.io/<owner>/retroboard:sha-...   │
│             3. ssh -> server: docker compose pull && up -d  │
└────────────────────────────┬────────────────────────────────┘
                             │ SSH (ключ DEPLOY_SSH_KEY)
                             ▼
┌─────────────────────────────────────────────────────────────┐
│ VPS (board.cassini.ru)                                      │
│                                                             │
│  nginx :443 ──TLS── certbot ── Let's Encrypt                │
│      │                                                      │
│      └─ proxy_pass http://127.0.0.1:3000                    │
│             │                                               │
│             ▼                                               │
│       docker container `retro-board`                        │
│         node server.js (Next.js standalone)                 │
│         volume retro-board-data -> /app/data                │
│             ├─ retro-board.sqlite                           │
│             └─ music/*.mp3                                  │
└─────────────────────────────────────────────────────────────┘
```

## Что лежит в репозитории под деплой

| Файл | Зачем |
|---|---|
| `Dockerfile` | Multi-stage prod-образ (Node 24, standalone Next.js). |
| `.dockerignore` | Не тащим тесты, data, env в образ. |
| `docker-compose.yml` | Service `app`, bind на `127.0.0.1:3000`, volume `retro-board-data`, healthcheck. |
| `deploy/nginx/board.cassini.ru.conf` | Шаблон nginx-конфига с TLS и proxy. |
| `.github/workflows/ci.yml` | lint + typecheck + tests + build на PR и push. |
| `.github/workflows/deploy.yml` | Сборка образа, push в GHCR, SSH-деплой. |
| `.env.example` | Шаблон env. Реальный `.env.production` хранится в GitHub Secrets. |

## Что должно быть на сервере

Один раз перед первым деплоем (далее всё автоматически):

- Docker Engine 24+ и плагин `docker compose v2`.
- nginx (`apt install nginx`).
- certbot для Let's Encrypt (`apt install certbot python3-certbot-nginx`).
- DNS-запись `board.cassini.ru` -> IP сервера (A/AAAA).
- Открытые порты 80 и 443 во внешний firewall.
- Системный пользователь для деплоя (например `deploy`) в группе `docker`.
- Каталог под compose (например `/srv/retro-board`), владелец — `deploy`.

## One-time: подготовка сервера

Команды выполняются на VPS под `root` (или через `sudo`). Замени `<deploy-user>` на реального пользователя.

```bash
# 1. Системные пакеты
apt update
apt install -y docker.io docker-compose-plugin nginx certbot python3-certbot-nginx rsync

# 2. Пользователь для деплоя
useradd -m -s /bin/bash deploy
usermod -aG docker deploy

# 3. Каталог под compose
install -d -o deploy -g deploy -m 0750 /srv/retro-board

# 4. SSH-ключ для GitHub Actions
sudo -u deploy mkdir -p /home/deploy/.ssh
sudo -u deploy chmod 700 /home/deploy/.ssh
sudo -u deploy touch /home/deploy/.ssh/authorized_keys
sudo -u deploy chmod 600 /home/deploy/.ssh/authorized_keys
# В authorized_keys положить публичный ключ из пары DEPLOY_SSH_KEY (см. ниже).

# 5. nginx конфиг
cp deploy/nginx/board.cassini.ru.conf /etc/nginx/sites-available/board.cassini.ru
ln -sf /etc/nginx/sites-available/board.cassini.ru /etc/nginx/sites-enabled/board.cassini.ru
mkdir -p /var/www/certbot
nginx -t

# 6. TLS-сертификат (DNS уже должен указывать на сервер)
certbot certonly --webroot -w /var/www/certbot -d board.cassini.ru \
  --email ops@cassini.ru --agree-tos --no-eff-email

# 7. Перезапустить nginx
systemctl reload nginx
```

certbot ставит свой systemd-timer `certbot.timer`, который сам продлевает сертификат.

## GitHub-секреты и переменные

Все секреты задаются в `Settings -> Secrets and variables -> Actions` репозитория.

### Secrets

| Имя | Значение |
|---|---|
| `DEPLOY_HOST` | IP или DNS сервера (например `board.cassini.ru` или прямой IP VPS). |
| `DEPLOY_USER` | Пользователь на сервере (`deploy`). |
| `DEPLOY_PATH` | Путь к compose-каталогу на сервере (`/srv/retro-board`). |
| `DEPLOY_SSH_KEY` | Приватный SSH-ключ (полное содержимое `id_ed25519`). Публичная часть лежит в `~deploy/.ssh/authorized_keys` на сервере. |
| `NEXT_PUBLIC_POSTHOG_KEY` | Публичный PostHog browser-ключ. |
| `TELEGRAM_CLIENT_ID` | Telegram OAuth client id. |
| `TELEGRAM_CLIENT_SECRET` | Telegram OAuth client secret. |
| `TELEGRAM_ADMIN_IDS` | Whitelist numeric ids через запятую. |
| `ADMIN_SESSION_SECRET` | Случайная строка >= 32 символа (`openssl rand -base64 48`). |

### Variables (нечувствительные)

| Имя | Значение |
|---|---|
| `NEXT_PUBLIC_POSTHOG_HOST` | `https://eu.i.posthog.com` или другой регион. |
| `NEXT_PUBLIC_ANALYTICS_ENABLED` | `true` для прода. |
| `TELEGRAM_REDIRECT_URI` | `https://board.cassini.ru/auth/telegram/callback`. |

### Как создать SSH-ключ для CI

Локально на машине, на которой ты администрируешь сервер:

```bash
ssh-keygen -t ed25519 -C "github-actions@retro-board" -f ./retro-board-deploy
# Публичный ключ -> на сервер в /home/deploy/.ssh/authorized_keys
ssh-copy-id -i ./retro-board-deploy.pub deploy@<server>
# Приватный ключ -> в GitHub Secret DEPLOY_SSH_KEY (cat ./retro-board-deploy)
```

Ключ не должен быть с паролем. Не используй личный SSH-ключ.

## Как работает деплой по коммиту

1. Разработчик делает `git push origin main`.
2. Триггерится `.github/workflows/deploy.yml`:
   - **build-and-push** собирает Docker-образ, тегает его `latest` и `sha-<commit>`, пушит в `ghcr.io/<owner>/retroboard`.
   - **deploy** генерирует `.env.production` из GitHub Secrets, rsync-ит `docker-compose.yml` и env на сервер, по SSH делает `docker compose pull && docker compose up -d`.
   - **health check** дергает `https://board.cassini.ru/` до 10 раз, при провале джоба падает.
3. nginx и certbot сервера не трогаются деплоем — только контейнер.

Что **не** едет при деплое:

- `data/` — sqlite и mp3 живут в Docker named volume `retro-board-data` на сервере, контейнер их монтирует. Контейнер можно пересоздавать без потери данных.
- secrets — `.env.production` не коммитится в репо.

## Первый деплой

После того как сервер настроен и секреты в GitHub заведены:

```bash
# Локально, если репо ещё не инициализирован
cd RetroBoard-main
git init
git add .
git commit -m "init: deployable QA retro board"
git branch -M main
git remote add origin git@github.com:<owner>/<repo>.git
git push -u origin main
```

Дальше GitHub Actions сам:

1. Поставит зависимости и пройдёт CI (`ci.yml`).
2. Соберёт образ и опубликует в GHCR.
3. Зальёт compose-файл и `.env.production` на сервер, поднимет контейнер.
4. Прогонит health check.

Ход смотри во вкладке Actions.

## Обновление env без передеплоя кода

Если нужно поменять только секрет (например, `TELEGRAM_CLIENT_SECRET`):

1. Обновить значение в GitHub Secrets.
2. Запустить `Deploy to prod` руками: Actions -> `Deploy to prod` -> Run workflow.

CI пересоберёт образ и заодно обновит `.env.production` на сервере.

Альтернатива: SSH на сервер, поменять `.env.production` руками, `docker compose up -d --force-recreate app`. Но GitHub Secrets — источник истины, ручные правки на сервере перезатрутся следующим деплоем.

## Откат

В порядке предпочтения:

1. **Откат образа.** На сервере:

   ```bash
   cd /srv/retro-board
   # Список последних 10 образов
   docker images ghcr.io/<owner>/retroboard --format '{{.Tag}}\t{{.CreatedAt}}' | head
   RETRO_BOARD_IMAGE=ghcr.io/<owner>/retroboard:sha-<previous> docker compose up -d
   ```

2. **Revert коммита.** `git revert <bad-commit>` + push в main -> CI задеплоит предыдущее состояние.

3. **Тушим прод.** `docker compose down` остановит контейнер. nginx начнёт отдавать `502`. Минимально-инвазивно, не теряет данные.

## Бэкап данных

В Docker volume `retro-board-data` лежат `retro-board.sqlite` и mp3-аплоады. Бэкап раз в сутки:

```bash
# на сервере
install -d -m 0700 /var/backups/retro-board
docker run --rm \
  -v retro-board-data:/data:ro \
  -v /var/backups/retro-board:/backup \
  alpine sh -c 'tar -czf /backup/retro-board-$(date +%Y%m%d-%H%M%S).tar.gz -C /data .'
```

Можно завернуть в `cron` или systemd-timer. Хранить минимум 7 ежедневных + 4 еженедельных.

Восстановление: `docker compose down`, распаковать tar в volume, `docker compose up -d`.

## Локальная проверка Docker-сборки

Чтобы убедиться, что образ собирается и поднимается до push в main:

```bash
docker build -t retro-board:local .
docker run --rm -it \
  --env-file .env.local \
  -e RETRO_BOARD_DB_PATH=/app/data/retro-board.sqlite \
  -e RETRO_BOARD_MUSIC_DIR=/app/data/music \
  -v "$PWD/data:/app/data" \
  -p 3000:3000 \
  retro-board:local
```

Открыть `http://localhost:3000`. Это эмулирует то, что будет на сервере, минус nginx и TLS.

## Troubleshooting

**`502 Bad Gateway` от nginx.**
Контейнер не поднялся. На сервере: `docker compose logs app --tail 200`.

**`Health check failed` в GitHub Actions.**
nginx 502, контейнер падает на старте, или DNS отдает не тот IP. Проверь:

```bash
docker compose ps
docker compose logs --tail 200 app
curl -I http://127.0.0.1:3000/   # без nginx
```

**`PORT already in use`.**
На сервере уже что-то слушает 3000. Поменяй порт в `docker-compose.yml` (`"127.0.0.1:3001:3000"`) и `proxy_pass` в nginx-конфиге.

**`SQLITE_BUSY` или потеря данных после рестарта.**
Volume не примонтирован. Проверь, что в `docker-compose.yml` присутствует `retro-board-data:/app/data` и что переменные `RETRO_BOARD_DB_PATH` указывают внутрь `/app/data`.

**Telegram login возвращает `redirect_uri_mismatch`.**
В `@BotFather` -> `Web Login` должно быть `https://board.cassini.ru/auth/telegram/callback`, а `TELEGRAM_REDIRECT_URI` в GitHub Variables — ровно та же строка.

**`Permission denied` при `docker compose` через SSH.**
Пользователь `deploy` не в группе `docker`. `usermod -aG docker deploy`, выйти и зайти заново.

**GHCR-логин фейлится на сервере.**
Токен `GITHUB_TOKEN` в Actions имеет `packages: write` (уже стоит в workflow). Если репо приватный — пакет тоже приватный, и нужно либо публичный пакет, либо PAT-токен с read:packages, который кладётся отдельным секретом.

## Что осознанно не входит в этот деплой

- **Realtime sync.** RetroBoard MVP — polling, не WebSocket. nginx-конфиг готов к WS upgrade на будущее.
- **Multi-instance.** SQLite + named volume = один инстанс. Горизонтальное масштабирование = вынос на Postgres (вне MVP).
- **Staging.** Если понадобится — добавить `board-staging.cassini.ru`, второй nginx server-block, второй compose-проект с другим volume и отдельной workflow по push в `staging`.
- **Auto-rollback при failed health check.** Сейчас Actions только падает с алертом; продакшен останется на последнем образе, который удалось поднять.

Подробнее про общую архитектуру — [ARCHITECTURE.md](ARCHITECTURE.md).
