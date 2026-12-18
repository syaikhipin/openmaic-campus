# OpenMAIC — campus-pc deployment

Deployment package for [THU-MAIC/OpenMAIC](https://github.com/THU-MAIC/OpenMAIC)
(MIT) inside Coolify on campus-pc, served at https://openmaic.arifin.uk.

## Shape

- `openmaic` — the app, built by Coolify from the pinned upstream commit
  in `docker-compose.yml` (bump the commit hash to upgrade). Workbench UI
  enabled at build time.
- `postgres` — PostgreSQL 16 for course persistence.
- `ocproxy` — tiny sidecar that adds the `x-opencode-session` header and a
  browser user agent Opencode Go requires, plus the real API key from the
  environment. OpenMAIC talks to it as an OpenAI-compatible provider.

Models (see `openmaic.yml`): `deepseek-v4.1-flash` for course generation
(fallback `glm-5.3-flash`), `glm-5.3-flash` for the workbench agent,
browser-native TTS/ASR. Image, video and web search are off.

Identity: local username/password accounts (the GitHub gateway was
retired at the owner's request after his GitHub sign-in failed). The
campus fork verifies signed session cookies against a Postgres users
table (scrypt password hashes; password changes revoke other
sessions). Sign in at `/login`; admins create and delete accounts at
`/admin/users` — there is no public registration, so the account list
is the quota guard for the server's Opencode Go quota. Every account
may publish. The first admin is seeded from `ADMIN_USERNAME` /
`ADMIN_PASSWORD` at boot. Owner ids are `user:local:<username>`.

## Coolify setup

1. New resource → Docker Compose → public git repository, this repo,
   server `campus-pc`.
2. Domain: `https://openmaic.arifin.uk` on the `openmaic` service
   (port 3000). Public routing runs through the `sumopod-coolify`
   Cloudflare Tunnel: a proxied tunnel DNS record plus an ingress
   route on the VPS to `https://100.102.144.57:443` (campus-pc).
3. Environment variables:
   - `POSTGRES_PASSWORD` — letters and digits only
   - `OPENMAIC_SECRET_KEY` — `openssl rand -base64 32`
   - `OPENCODE_API_KEY` — the Opencode Go key; the placeholder boots the
     app, course generation works once the real key is in place
   - `ADMIN_USERNAME` / `ADMIN_PASSWORD` — first admin account, seeded
     once at boot; change the password in the UI after first sign-in
   - `ACCESS_CODE` — leave empty (gate off; accounts are the gate)
4. Enable "Preserve repository during deployment" (the `openmaic.yml`
   bind mount needs the repo file present).
5. Deploy. First build compiles the Next.js app and takes a while.

## Upgrading

Change the commit hash in the `openmaic` build context, push, redeploy.
Check the upstream release notes first: OpenMAIC marks one-way upgrades.
