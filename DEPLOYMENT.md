# Hosting the exchange

The app has three parts for account creation and login to work:

1. The React website.
2. The NestJS API in `server/`.
3. A persistent PostgreSQL database.

The website and API can run together as one web service, while Supabase stores the account and wallet data. Hosting only the React `dist/` folder is not enough: the API creates accounts, checks passwords, stores sessions, and reads each user's wallet from PostgreSQL.

## Supabase database with a hosted app

The repository includes `render.yaml` to deploy the website and NestJS API together. Supabase provides the PostgreSQL database. The API uses Prisma to connect to it; the browser never receives the database password.

This keeps the app's existing login and exchange API, but stores their data in Supabase Postgres. Supabase Auth is not enabled in this setup, and no Supabase browser key is needed. Render is only used to run the web app and API; the database is on Supabase.

1. Create a Supabase project and set its database password.
2. In the Supabase dashboard, open **Connect** and copy the **Session pooler** connection string. If it contains `[YOUR-PASSWORD]`, replace that with the database password you set. Use port `5432`; Supabase documents Session pooler for persistent backends that need IPv4 connectivity. See [Supabase's connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres).
3. Push the project to a GitHub repository.
4. In Render, create a Blueprint and select that repository. When prompted for `DATABASE_URL`, paste the Supabase Session pooler connection string. Keep this value private.
5. Deploy the Blueprint, then open the service URL Render provides. The service runs the Prisma migrations on Supabase before starting the app.

Supabase's Free projects can pause after a week with low activity; a paused project can be resumed from the Supabase dashboard. For an always-available site, Supabase says projects on paid plans are not paused for inactivity. See [Supabase's project pausing guide](https://supabase.com/docs/guides/platform/free-project-pausing). Render's free web service can also take about a minute to wake after 15 minutes without traffic; use a paid web plan to avoid that sleep behavior. See [Render's free plan limits](https://render.com/docs/free).

## Manual hosting (alternative)

Use these steps if you are not using the included Render Blueprint.

### 1. Create the production database

Create a PostgreSQL database with your database host and copy its connection URL. Keep the URL private.

### 2. Deploy the API

Configure the API host to use the `server/` folder. Install both production and development packages for the build, then use:

- Build command: `npm ci --include=dev && npx prisma generate && npm run build`
- Migration command, before the first start: `npx prisma migrate deploy`
- Start command: `npm run start`
- Optional health-check path: `/api/health`

Set these environment variables on the API host:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Supabase Session pooler connection URL (port `5432`) |
| `JWT_SECRET` | Private random value, at least 32 characters |
| `NODE_ENV` | `production` |
| `FRONTEND_ORIGINS` | Exact website origin, for example `https://app.example.com` |
| `COOKIE_SAME_SITE` | `lax` when website and API share a domain; `none` for different domains |
| `PORT` | Use the port assigned by the API host |

For multiple website origins, separate them with commas. Use HTTPS for both deployed services. Cross-domain cookies require `COOKIE_SAME_SITE=none`; custom domains on the same parent domain are generally more reliable with browser cookie settings.

### 3. Deploy the website

Build the project root as a static Vite site:

- Build command: `npm ci && npm run build`
- Publish directory: `dist`
- Build environment variable: `VITE_API_BASE_URL=https://api.example.com/api`
- Configure the static host to send unknown page paths such as `/login` and `/register` to `index.html`. The included `public/_redirects` file provides this fallback on hosts that support Netlify-style redirects.

Replace `https://api.example.com` with the API's real HTTPS address. Vite embeds this value when it builds the website. Redeploy the website after changing it.

If the frontend host can proxy `/api` to the API, you can keep `VITE_API_BASE_URL=/api`; this keeps sign-in cookies on the website's own origin. In that setup, set `FRONTEND_ORIGINS` to the website origin on the API.

### 4. Create the first administrator

Register your own account on the deployed website. Then run this once against the production database from the API project:

```sh
npm run admin:grant -- your-email@example.com
```

Sign out and back in to show the administrator page.

## Account storage

Accounts, password hashes, sessions, profiles, wallets, and transactions are stored in PostgreSQL. The deployment must use a persistent database. The migrations in `server/prisma/migrations/` create and update the tables needed by the current app. Run `npx prisma migrate deploy` again during a later API deployment whenever a new migration is added.
