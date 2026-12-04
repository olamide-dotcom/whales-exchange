# Whales Exchange Simulator

A multi-page crypto exchange simulator built with React, TypeScript, and Vite. Supabase Auth and Postgres provide shared account and simulated exchange data; the frontend deploys as a static site, with no custom API server to host.

The simulator stores per-user profiles, wallet balances, pending deposit requests, withdrawals, spot orders, and futures positions. Administrators can approve or reject simulated deposits, set each user's deposit addresses, and override the coin prices shown to a selected user. All funds and transfers are virtual. The app does not receive real cryptocurrency or connect to payment providers.

## Start locally

1. Create a Supabase project and run [`supabase/migrations/20261204000000_exchange.sql`](supabase/migrations/20261204000000_exchange.sql) in its SQL Editor.
2. Copy [`.env.production.example`](.env.production.example) to `.env.local` and fill in the Supabase project URL and public publishable/anon key.
3. Run:

   ```powershell
   npm ci
   npm run dev
   ```

See [DEPLOYMENT.md](DEPLOYMENT.md) for Supabase Auth settings, static hosting, and the one-time admin setup.

## Account behavior

- New accounts receive 10,000 virtual USDT.
- A user can request a deposit address; an administrator assigns the address, then reviews the user's transfer details and approves or rejects the request.
- An approved simulated deposit credits the user's virtual wallet. A simulated withdrawal deducts virtual funds immediately.
- Spot orders and futures positions use the signed-in account's wallet. Futures supports leverage, take-profit, stop-loss, and simulated liquidation.
- Users can save profile details. Profile completion does not submit identity documents or mark KYC as verified.
- Per-user market price overrides affect only the selected account.

The previous NestJS API remains in `server/` as legacy source code, but the current website and Render Blueprint do not build or run it.
