# Deployment on Ubuntu 24.04

## Host setup

1. Provision Ubuntu 24.04 and connect with SSH. Update packages with `sudo apt update && sudo apt upgrade`. Install Git, curl and OpenSSL if absent.
2. Install Docker Engine and the Compose plugin from Docker's Ubuntu repository. Check `docker compose version` and `sudo systemctl status docker`. Use an account authorized for Docker administration. [Docker Engine for Ubuntu](https://docs.docker.com/engine/install/ubuntu/)
3. Allow SSH and inbound TCP 80/443 in the hosting firewall. Docker publishes only Caddy ports. Verify reachable ports against your hosting firewall and Docker's packet filtering. [Docker packet filtering and firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/)
4. Clone or copy the checkout to the VPS. Set `umask 077`, copy `.env.example` to `.env` and generate two independent hex secrets with `openssl rand -hex 32`. Put one in `POSTGRES_PASSWORD` and the other in `JWT_SECRET`. Use the same database password on later launches with the existing PostgreSQL volume.

## Initial check by IP

Set `BIND_ADDRESS=0.0.0.0`, `SITE_ADDRESS=http://YOUR_VPS_IP`, `PUBLIC_ORIGIN=http://YOUR_VPS_IP` and `SECURE_COOKIES=false`. Include a nonstandard port in the origin if you publish one. For the HTTP check, register a disposable account or temporarily set `DEMO_ENABLED=true`. Send account credentials over HTTPS.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl --fail http://YOUR_VPS_IP/api/health
docker compose exec api alembic current
```

Caddy serves SPA deep links. API startup applies migrations before seeding. Use `docker compose logs --tail 100 api db web` for diagnosis. PostgreSQL and Caddy state use named volumes. The budget configuration limits service memory and rotates JSON logs. During builds leave additional memory and disk space for the build cache.

## HTTPS with a domain or free subdomain

Point an A record to the public IPv4 address. Add an AAAA record only if the host serves that public IPv6 address. Use a provider that allows you to manage a DNS record for your hostname. Confirm resolution and make sure ports 80 and 443 are reachable by Caddy and not occupied by another web server. [Caddy automatic HTTPS requirements](https://caddyserver.com/docs/automatic-https)

Set `BIND_ADDRESS=0.0.0.0`, `SITE_ADDRESS=your-hostname.example`, `PUBLIC_ORIGIN=https://your-hostname.example`, `SECURE_COOKIES=true`, `HTTP_PORT=80` and `HTTPS_PORT=443`. Run `docker compose up -d`; then check `curl --fail https://your-hostname.example/api/health` and test login in a browser. Caddy stores and renews the certificate in its data volume.

Certificates are issued for hostnames only, never for a bare IP. If the old HTTP address stays in use, set `LEGACY_HOST` to it and `CANONICAL_HOST` to the HTTPS hostname: plain-HTTP requests to the old address then redirect to the valid certificate instead of failing on `https://YOUR_VPS_IP`. Without a domain, a wildcard DNS service such as `203.0.113.10.nip.io` resolves to the address and passes Let's Encrypt validation, which is acceptable for a demo but not for permanent hosting.

## Updates and database

Back up before applying updates. Store dumps outside the checkout with restricted permissions.

```sh
umask 077
docker compose exec -T db pg_dump -U cyberlab -d cyberlab -Fc > cyberlab-backup.dump
docker compose up -d --build
docker compose exec api alembic current
docker compose exec api python -m app.seed
```

Verify a restore against a separate database using PostgreSQL `pg_restore`. Preserve the production volumes during routine stop and upgrade. When rotating the database password, update the PostgreSQL role and API environment together. Rotating the JWT secret invalidates existing cookies.

## Development without Docker

Use Python 3.12 and Node 22.12 or later. A native run uses SQLite by default, while Compose runs PostgreSQL. In the first terminal:

```sh
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
export PRODUCTION=false SECURE_COOKIES=false
export PUBLIC_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
.venv/bin/alembic upgrade head
.venv/bin/python -m app.seed
.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 --no-access-log
```

In a second terminal run `cd frontend && npm ci && npm run dev`. For browser tests run `npx playwright install chromium` and then `npm run test:e2e` with the API running. Set `E2E_BASE_URL` to test an existing Compose instance. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Google Chrome.
