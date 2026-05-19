# Google Trends Tracker

A dashboard that tracks Google Trends interest for a curated set of AI-product keywords. Data comes from SerpApi's `google_trends` engine and is refreshed on a Vercel Cron schedule.

## Getting started

Install dependencies and run the HTTPS dev server:

```bash
pnpm install
pnpm dev
```

Then open <https://localhost:3000>.

## Environment variables

Set these on Vercel and in your local `.env`:

| Var              | Purpose                                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `POSTGRES_URL`   | Vercel Postgres / Neon connection string used by Drizzle.                                                                      |
| `SERPAPI_API_KEY` | SerpApi key for `engine=google_trends` calls.                                                                                 |
| `CRON_SECRET`    | Shared secret Vercel Cron sends as `Authorization: Bearer ${CRON_SECRET}` to `/api/cron/daily` and `/api/cron/weekly`.         |
| `APP_PASSWORD`   | Site-wide password gate for the dashboard. Independent of `CRON_SECRET` — the cron endpoints ignore the `APP_PASSWORD` cookie. |
| `AUTH_SECRET`    | Signing secret for the password-cookie session.                                                                                |

## Deploying

The dashboard refreshes on two Vercel Cron schedules (registered in `vercel.json`):

- **Daily** at `0 18 * * *` UTC (01:00 Vietnam time) → `GET /api/cron/daily` runs the **Recent** tier refresh (worldwide, hourly, `now 7-d`).
- **Weekly** at `0 18 * * 1` UTC (Monday 01:00 Vietnam time) → `GET /api/cron/weekly` runs the **Macro** tier refresh across all enabled regions, then the **Discovery** refresh against the configured seed queries. The two runs are recorded as two separate `refresh_runs` rows (`tier='macro'` then `tier='discovery'`).

Vercel Cron authenticates by sending the `Authorization: Bearer ${CRON_SECRET}` header. The `APP_PASSWORD` cookie has no effect on these endpoints.

### First-deploy kickoff

A fresh deploy has no data until the first scheduled tick — up to a day for the leaderboard and up to a week for the Trend chart and Discoveries panel. After the first deploy, fire both cron endpoints manually so the dashboard has data within minutes:

```bash
# Replace with your deployment's URL and the CRON_SECRET set in Vercel.
DEPLOY_URL=https://<your-project>.vercel.app
CRON_SECRET=<value from Vercel env>

curl -sS -H "Authorization: Bearer ${CRON_SECRET}" "${DEPLOY_URL}/api/cron/daily"
curl -sS -H "Authorization: Bearer ${CRON_SECRET}" "${DEPLOY_URL}/api/cron/weekly"
```

Each call returns a JSON summary of the run. After both finish:

- The **Now** tab leaderboard shows ranked keywords from the Recent run.
- The **Trend** tab shows 12-month timelines per region from the Macro run.
- The **Discoveries** panel lists rising queries from the Discovery run.

### Manual debug

The cron endpoints double as the manual-debug surface: any caller that holds `CRON_SECRET` can invoke them. The earlier `/api/refresh/*` endpoints have been removed.

## Commands

Package manager: **pnpm**.

- `pnpm dev` — HTTPS dev server on `https://localhost:3000`
- `pnpm build` — production build
- `pnpm start` — serve the production build
- `pnpm lint` — ESLint
- `pnpm db:generate` — generate Drizzle migrations from `lib/db/schema.ts`
- `pnpm db:migrate` — apply migrations to `POSTGRES_URL`
- `pnpm db:seed` — seed reference rows (regions, categories, anchor + tracked keywords)
