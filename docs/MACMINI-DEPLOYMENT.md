# Deployment and maintenance — MacMini

Last updated: 2026-12-03. No credentials or private hostnames belong in this public repository.

## Architecture and language strategy

One application, one database, one image supports all languages. The French development branch adds a shared translation catalog, English fallback, French UI translations, browser locale detection for anonymous visitors and per-user language preferences. English, French and Turkish are selectable locales; Turkish is presently a formatting locale, not a complete Turkish UI. French coverage is incremental. `DEFAULT_LOCALE=fr` sets the default for new accounts and the fallback for unsupported browser languages; existing users retain their saved locale. Add further translations to the common catalog, not separate Docker images per language.

The second instance is a temporary staging environment, not a requirement for multilingual deployment.

| | Stable | French/multilingual staging |
|---|---|---|
| Directory | `~/opencalendar` | `~/opencalendar-fr` |
| Branch | `main` | `feature/french-localization` |
| Compose project | `opencalendar` | `opencalendar-fr` |
| Image | `ghcr.io/kudretyilmazz/opencalendar:1` | `opencalendar-fr:local` |
| Host port | 3000 | 8098 |
| Database volume | `opencalendar_pgdata` | `opencalendar-fr_pgdata` |
| Optional Mailpit UI | — | 127.0.0.1:8026 |

On 2026-12-03 the staging application and PostgreSQL were healthy, the worker was running, and port 8098 was published on all interfaces. This confirms startup, not full translation or end-to-end calendar/booking validation. The original instance was not stopped during the staging rollout.

## Stable installation (new server only)

```bash
cd ~
git clone -b main https://github.com/youssefdaoud23/opencalendar.git opencalendar
cd ~/opencalendar
cp .env.example .env
chmod 600 .env
nano .env
```

Generate independent database, auth and encryption secrets locally: `openssl rand -hex 24` for the database and two separate executions of `openssl rand -base64 32` for auth and encryption. Preserve these across upgrades. Set SMTP and OAuth as described below. Relevant non-secret settings:

```dotenv
COMPOSE_PROJECT_NAME=opencalendar
OPENCALENDAR_IMAGE=ghcr.io/kudretyilmazz/opencalendar:1
APP_BIND=0.0.0.0
APP_PORT=3000
APP_URL=https://calendar.example.com
WORKER_MODE=external
MIGRATE_ON_START=true
SIGNUP_MODE=invite_only
CAPTCHA=altcha
EMBED_ALLOWED_ORIGINS=none
CALENDAR_POLL_SECONDS=300
```

Compose overrides the example DATABASE_URL with its internal PostgreSQL service address. Do not edit that URL to point to a different instance.

```bash
sudo docker compose -p opencalendar config --quiet
sudo docker compose -p opencalendar pull
sudo docker compose -p opencalendar up -d --no-build
sudo docker compose -p opencalendar ps
curl -fsS http://127.0.0.1:3000/api/health/ready
```

For an existing installation, do not repeat initialization. Use sudo if Docker socket permissions require it; joining the docker group is optional and grants root-equivalent access.

## Isolated staging installation

```bash
cd ~
git clone -b feature/french-localization https://github.com/youssefdaoud23/opencalendar.git opencalendar-fr
cd ~/opencalendar-fr
(umask 077; test ! -e .env && cp ~/opencalendar/.env .env)
chmod 600 .env
nano .env
```

If .env already exists, edit it instead. cp -n skips existing files; it does not refresh them. Back up sensitive configuration outside the repository. Copying .env copies settings, not accounts or bookings.

Set or update these entries, without duplicate keys:

```dotenv
COMPOSE_PROJECT_NAME=opencalendar-fr
OPENCALENDAR_IMAGE=opencalendar-fr:local
APP_BIND=0.0.0.0
APP_PORT=8098
APP_URL=https://calendar-fr.example.com
DEFAULT_LOCALE=fr
SOURCE_URL=https://github.com/youssefdaoud23/opencalendar
WORKER_MODE=external
SIGNUP_MODE=invite_only
```

Before first database initialization, generate fresh database, auth and encryption secrets for staging. Once initialized, do not replace the database password merely by copying .env. Reusing SMTP/OAuth credentials is technically possible, but separate test credentials are preferable. If reusing OAuth, add the staging callbacks without removing stable callbacks. Test with non-production calendar accounts.

```bash
sudo ss -ltnp 'sport = :8098'
sudo docker compose -p opencalendar-fr config --quiet
sudo docker compose -p opencalendar-fr build app
sudo docker compose -p opencalendar-fr up -d --no-build
sudo docker compose -p opencalendar-fr ps
curl -fsS http://127.0.0.1:8098/api/health/ready
curl -fsS http://127.0.0.1:3000/api/health/ready
```

Optional Mailpit: set SMTP_HOST=mailpit, SMTP_PORT=1025, SMTP_SECURE=false, empty SMTP_USER/SMTP_PASSWORD, MAILPIT_PORT=8026, and start with the dev profile. Keep the Mailpit UI bound to loopback using a Compose override or a private test Compose file; the upstream default publishes it on all interfaces. Never expose the mail capture UI publicly. With real SMTP instead, invitations are real emails.

## Domain and SMTP/OAuth

Use your actual HTTPS hostname in APP_URL, with no trailing slash. Reverse proxy/tunnel stable to host port 3000 and staging to 8098. If cloudflared is a container, its localhost is not the host; use appropriate network connectivity. APP_BIND=0.0.0.0 makes LAN access possible; firewall the ports against direct Internet access. Loopback binding is preferred when the reverse proxy runs on the same host. Preserve Host, X-Forwarded-Host, X-Forwarded-Proto and trusted client-IP forwarding.

For Google Workspace SMTP, use smtp.gmail.com:587, SMTP_SECURE=false (STARTTLS), the sender email, a Google app password (if permitted), and SMTP_FROM with that sender address. Use single quotes for secrets containing literal dollar signs in .env to avoid Compose interpolation. Never commit secrets, backups containing secrets or OAuth client secrets. Verify invitations and email delivery. For real deployments consider a dedicated sending account.

Google: enable Calendar API and configure a Web OAuth client; Microsoft: register a Web app with the intended tenant/account types and delegated Calendars.ReadWrite, User.Read, offline_access, openid and email. Use the actual public hostname for both callbacks:
- Google: /api/auth/callback/google and /api/integrations/google/callback
- Microsoft: /api/auth/callback/microsoft and /api/integrations/microsoft/callback

Configure the respective CLIENT_ID and CLIENT_SECRET in .env. For Google external apps check consent, test users, publishing status and refresh-token limitations; Microsoft organization policy may require admin consent. Calendar providers request read/write access for booking, even though team availability displays busy blocks rather than meeting details.

First account becomes instance admin. Create it before publicly exposing a new instance. Teams → Create team → Members → Invite someone. Members connect their calendars. Create a Collective event type, assign all team members, save hosts and enable it. Validate with test busy events before use.

## Routine updates

Staging source build:
```bash
cd ~/opencalendar-fr
git pull --ff-only
sudo docker compose -p opencalendar-fr build app
sudo docker compose -p opencalendar-fr up -d --no-build
sudo docker compose -p opencalendar-fr ps
curl -fsS http://127.0.0.1:8098/api/health/ready
```

Configuration-only changes require no image rebuild; run the appropriate project's up -d --no-build to recreate services with changed environment. Do not force-recreate PostgreSQL unnecessarily. Back up before any upgrades.

Stable upstream image updates (only if still using upstream):
```bash
cd ~/opencalendar
sudo docker compose -p opencalendar pull
sudo docker compose -p opencalendar up -d --no-build
curl -fsS http://127.0.0.1:3000/api/health/ready
```

## Recover PostgreSQL error 28P01 (staging only)

Observed error: password authentication failed for user opencalendar. PostgreSQL was healthy but the app failed readiness and the worker could not start. Cause: the existing Postgres volume retained its initialized password while the copied .env supplied a different one. Do not delete the volume.

Confirm mount first; proceed only if the mounted volume is the staging volume:

```bash
cd ~/opencalendar-fr
sudo docker inspect opencalendar-fr-postgres-1 --format '{{range .Mounts}}{{println .Name .Destination}}{{end}}'
```

Expected: opencalendar-fr_pgdata at /var/lib/postgresql/data. Stop only staging app/worker, securely back up .env outside the repo, generate a URL-safe password, restart the staging DB to load the new environment, and synchronize the actual role password over its local socket:

```bash
sudo docker compose -p opencalendar-fr stop app worker
(umask 077; cp .env "$HOME/.opencalendar-fr-env-$(date +%Y%m%d-%H%M%S)")
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
sudo docker compose -p opencalendar-fr up -d --wait postgres
sudo docker compose -p opencalendar-fr exec -T postgres psql -U opencalendar -d postgres -v ON_ERROR_STOP=1 <<'SQL'
\getenv db_password POSTGRES_PASSWORD
SELECT format('ALTER ROLE %I PASSWORD %L', current_user, :'db_password') \gexec
SQL
sudo docker compose -p opencalendar-fr up -d --no-build
sudo docker compose -p opencalendar-fr ps
curl -fsS http://127.0.0.1:8098/api/health/ready
curl -fsS http://127.0.0.1:3000/api/health/ready
```

This procedure resolved the staging startup issue on 2026-12-03. If socket authentication or SQL fails, stop and inspect logs rather than deleting data.

## Backups and eventual single-instance cutover (not yet executed)

Validate staging in English and French, including sign-in, invitation, collective booking, calendar synchronization, email and regression tests. Before modifying stable, take a PostgreSQL logical backup and independently secure the existing .env and encryption/auth secrets. A backup should be restored and tested separately. Database migrations may be forward-only.

```bash
cd ~/opencalendar
umask 077
mkdir -p "$HOME/opencalendar-backups"
sudo docker compose -p opencalendar exec -T postgres pg_dump -U opencalendar -Fc opencalendar > "$HOME/opencalendar-backups/stable-$(date +%Y%m%d-%H%M%S).dump"
```

When a reviewed, tested multilingual revision is ready, merge it into main and build a versioned fork image. Keep the production project name, existing Postgres volume, APP_URL, port 3000, credentials, auth secret and encryption key. Set OPENCALENDAR_IMAGE to the tested fork image, SOURCE_URL to the fork, and optionally DEFAULT_LOCALE=fr; existing accounts can select French under Settings → Language. Use the same stable Compose project to recreate app and worker only, not a new database. Verify health and representative bookings; preserve rollback image and backups. If migrations are incompatible, restore a verified backup rather than simply rolling back the image. Only retire staging after the production upgrade is validated. Do not execute this cutover while translations or tests are incomplete.

References: [upstream self-hosting](03-architecture/self-hosting.md), [team user guide](06-user-guide/teams.md). French implementation notes are on the feature branch.
