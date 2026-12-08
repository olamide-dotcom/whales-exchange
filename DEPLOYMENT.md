# Deploy the simulator with Supabase

The website is a static React app. Supabase provides hosted login and the shared database functions for accounts, wallets, deposits, withdrawals, trading, and administrator changes. There is no NestJS/Node API server to deploy or keep running.

## Vercel deployment

The root [`vercel.json`](vercel.json) rewrites direct visits to React Router paths such as `/register`, `/login`, and `/wallet` to `index.html`. Vercel then lets the browser router render the requested page.

Set the Vite build environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel for the Production and Preview environments, then redeploy. Vite embeds these values during the build, so changing them requires a new deployment.

## 1. Prepare Supabase

1. Create or open a Supabase project.
2. In the Supabase dashboard, open **SQL Editor** and run the complete file [`supabase/migrations/20261204000000_exchange.sql`](supabase/migrations/20261204000000_exchange.sql). It creates the simulator tables, row access rules, signup trigger, and database functions. New accounts receive 10,000 virtual USDT.
3. Under **Authentication → Providers**, enable Email and Password. For immediate registration and login without an email round trip, turn off email confirmation. If confirmation stays on, users must click the email link and then sign in.
4. Under **Authentication → URL Configuration**, set the Site URL to your deployed site URL. Add the production URL and `http://localhost:5173/**` to the allowed redirect URLs. The Site URL is used for confirmation links.
5. Copy the project URL and the public publishable/anon key from the project API settings. The browser needs these two values; never put a Supabase secret or service-role key in the website.

If an Auth account was created before the exchange migration was installed, run [`supabase/repair-existing-users.sql`](supabase/repair-existing-users.sql) once after the main migration. It creates missing profile/wallet rows without overwriting existing balances.

To add the administrator's per-user balance editor, run [`supabase/migrations/20261204120000_admin_balance_management.sql`](supabase/migrations/20261204120000_admin_balance_management.sql) in the Supabase SQL Editor after the main exchange migration. The new functions check the administrator role in the database and write balance changes to the wallet ledger.

Run [`supabase/migrations/20261205000000_wallet_setup_on_demand.sql`](supabase/migrations/20261205000000_wallet_setup_on_demand.sql) after the main exchange migration. It makes deposit wallet setup user initiated, keeps assigned addresses private until setup is requested and completed, and adds the status function used by the deposit page.

Run [`supabase/migrations/20261206000000_trading_rules.sql`](supabase/migrations/20261206000000_trading_rules.sql) after the wallet setup migration to validate futures risk settings, apply each user's configured market price when closing a position, and align database liquidation rules with the futures screen. If the deposit page reports that `wallet_setup_status` is missing from the schema cache, apply the wallet setup migration above in this same Supabase project and refresh the page.

## 2. Deploy the website to Render

The included [`render.yaml`](render.yaml) defines a **new static site** named `whales-exchange-frontend`. It builds with `npm install && npm run build`, publishes `dist/`, and rewrites client-side routes such as `/login` to `index.html`. The `type: web` plus `runtime: static` combination is Render's Blueprint syntax for a Static Site; there is no server start command.

Render does not convert an existing Node Web Service to a Static Site in place. Keep the current `whales-exchange-simulator-cals` service while bringing up the new site:

1. Push the Blueprint change and sync the Blueprint, or create a new Static Site in the Render Dashboard from this repository and branch. If syncing, inspect the proposed changes and proceed only if Render adds `whales-exchange-frontend` as a Static Site without removing the existing service.
2. On the new static site's **Environment** page, set these build variables. `sync: false` keeps their values out of this repository; when adding a service to an existing Blueprint, Render may require entering them in the dashboard.

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | The project's public publishable/anon key |

3. Deploy and verify the new site's URL, including direct refreshes of `/register`, `/login`, and `/dashboard`, plus Supabase sign-in and session restoration. Once it is verified, move any custom domain to the new static site. Retire the old Node service separately only when you are certain it is no longer needed; this repository change does not delete it.

Other static hosts can use the same build command and publish directory; configure an SPA fallback to `/index.html` if the host does not read `public/_redirects`.

For local development, copy [`.env.production.example`](.env.production.example) to `.env.local`, replace the two example values, and run:

```powershell
npm ci
npm run dev
```

The site's authentication and shared actions communicate directly with Supabase. The `server/` folder contains the previous API implementation and is not part of this deployment.

## 3. Enable the administrator account

Create your account through the site and sign in once. In Supabase **SQL Editor**, grant administrator access to that exact account email:

```sql
update public.profiles
set is_admin = true
where email = lower('your-email@example.com');
```

Sign out and back in. Admin status is stored in Supabase, and admin database functions check that flag on every request. Regular users cannot edit it through the site.

## What the simulator stores

Supabase stores account profiles and shared simulated wallet data, so users can sign in on another device and administrators can update addresses, deposits, and displayed prices. Database functions apply deposit approvals and trading balance changes atomically. The app still uses virtual funds only: it does not verify blockchain transfers, accept payments, or send cryptocurrency.

If you change the database setup later, make the SQL changes in Supabase SQL Editor and keep the migration file in the repository as the deployment record.
