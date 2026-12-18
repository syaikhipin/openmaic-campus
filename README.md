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

Identity: real GitHub accounts. oauth2-proxy is the public entry point;
it signs users in with GitHub and forwards the OAuth access token,
which OpenMAIC's campus-fork host auth method verifies against
GitHub's API (owner ids `user:gh:<id>`). Every verified account may
publish; `ADMIN_GITHUB_LOGINS` grants admin; `ALLOWED_GITHUB_LOGINS`
is the invite list (enforced at the gateway and in the app). Everyone
signed in spends the server's Opencode Go quota, so the invite list is
the quota guard. Anonymous libraries from the pre-accounts phase claim
into the account on first sign-in from the same browser.

## Coolify setup

1. New resource → Docker Compose → public git repository, this repo,
   server `campus-pc`.
2. Domain: `https://openmaic.arifin.uk` on the `oauth2-proxy` service
   (port 4180). The DNS record must point at the campus origin
   (147.163.7.33, proxied) like other campus-pc subdomains.
3. Environment variables:
   - `POSTGRES_PASSWORD` — letters and digits only
   - `OPENMAIC_SECRET_KEY` — `openssl rand -base64 32`
   - `OPENCODE_API_KEY` — the Opencode Go key; the placeholder boots the
     app, course generation works once the real key is in place
   - `OAUTH2_PROXY_CLIENT_ID` / `OAUTH2_PROXY_CLIENT_SECRET` — the
     "OpenMAIC Campus" GitHub OAuth App (callback
     `https://openmaic.arifin.uk/oauth2/callback`)
   - `OAUTH2_PROXY_COOKIE_SECRET` — 32-byte base64 secret
   - `ALLOWED_GITHUB_LOGINS` / `ADMIN_GITHUB_LOGINS` — comma-separated
     GitHub logins (default `syaikhipin`)
   - `ACCESS_CODE` — keep during staging, empty at cutover
4. Enable "Preserve repository during deployment" (the `openmaic.yml`
   bind mount needs the repo file present).
5. Deploy. First build compiles the Next.js app and takes a while.

## Upgrading

Change the commit hash in the `openmaic` build context, push, redeploy.
Check the upstream release notes first: OpenMAIC marks one-way upgrades.
