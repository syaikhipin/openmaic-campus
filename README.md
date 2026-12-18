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

Identity: multi-user mode (`OWNER_SINGLE_USER=false`) — each browser is
its own anonymous owner with its own course library, behind the shared
`ACCESS_CODE` gate. Everyone holding the code spends the server's
Opencode Go quota. Course publishing refuses anonymous owners, so
publishing is unavailable in this mode; true accounts would need a host
auth method (see upstream hosting docs).

## Coolify setup

1. New resource → Docker Compose → public git repository, this repo,
   server `campus-pc`.
2. Domain: `https://openmaic.arifin.uk` on the `openmaic` service.
3. Environment variables:
   - `ACCESS_CODE` — shared visitor code (single-user mode; without it
     anyone reaching the site owns the library and spends the model quota)
   - `POSTGRES_PASSWORD` — letters and digits only
   - `OPENMAIC_SECRET_KEY` — `openssl rand -base64 32`
   - `OPENCODE_API_KEY` — the Opencode Go key; the placeholder boots the
     app, course generation works once the real key is in place
4. Deploy. First build compiles the Next.js app and takes a while.

## Upgrading

Change the commit hash in the `openmaic` build context, push, redeploy.
Check the upstream release notes first: OpenMAIC marks one-way upgrades.
