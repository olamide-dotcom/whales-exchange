# Whales Exchange Simulator

A multi-page crypto exchange simulator built with React, TypeScript, Vite, and a NestJS API backed by PostgreSQL and Prisma.

The app uses live public market prices when available and a local price simulator as a fallback. User balances, simulated deposits and withdrawals, spot orders, and futures positions are stored per account on the server. Funds are virtual; this project does not connect to payment providers or send cryptocurrency.

## Start the app on Windows

Account creation needs both the web app and the API, plus a running PostgreSQL database. If the API is stopped, the website shows a 502 error when you register or sign in.

1. Use a local PostgreSQL database named `whales_exchange`, or create a Supabase project and copy its Session pooler URL.
2. In File Explorer, copy `server/.env.example` to `server/.env`. Set `DATABASE_URL` to your local or Supabase database URL and set a private `JWT_SECRET`.
3. Open PowerShell in this project folder and start the API for the first time:

   ```powershell
   cd server
   npm install
   npx prisma migrate dev --name initial
   npm run dev
   ```

   Keep this window open. The API listens on port 4000.

4. Open a second PowerShell window in the project folder and start the website:

   ```powershell
   npm run dev
   ```

   Open the address Vite prints, usually `http://localhost:5173`.

The API shortcut `npm run dev:api` is also available from the project folder after setup. The website proxies `/api` requests to `http://localhost:4000`.

For production hosting, follow [DEPLOYMENT.md](DEPLOYMENT.md). If you host the website separately, the API and PostgreSQL database must also be deployed, and the API URL must be set at frontend build time.

For a simpler hosted setup, use Supabase for PostgreSQL and connect the repository to Render with the included `render.yaml` Blueprint. It serves the website and API from one URL; setup steps are in the deployment guide.

## Account behavior

- Register with an email and a password of at least eight characters.
- New practice accounts receive 10,000 virtual USDT in their spot wallet.
- When a user chooses a coin to deposit, the app asks an administrator to set up that coin's deposit address. After the user copies the address and submits transfer details, the request stays pending until an administrator approves or rejects it. Approval credits the account and writes a ledger entry; rejection does not change the balance.
- Simulated withdrawals deduct virtual funds immediately. Neither deposit nor withdrawal sends or receives real assets.
- Spot orders and futures positions use the signed-in account's wallet. Futures positions use a simulated price feed and support take-profit, stop-loss, and liquidation behavior.
- Users can save personal account details from Profile. Profile completion does not submit identity documents or mark KYC as verified.
- Administrators can set up requested deposit wallets, review deposit requests, assign a simulated deposit address per user and network, and set or clear per-user displayed coin prices. New wallet setup and deposit requests appear in the dashboard automatically. Price changes are audit logged.

## Administrator access

Register the account that should administer the simulator, then run this from `server/` after configuring the database:

```sh
npm run admin:grant -- admin@example.com
```

Sign out and back in for the administrator menu to appear. The address and deposit review flows are practice-only; requests are manually approved and are not verified against a blockchain.

P2P trading, fiat purchases, yield products, identity document review, and advanced account security controls are not implemented. Their pages are labeled as unavailable and do not create transactions.

## Project structure

- `src/` — React pages, layout, market feed, and API-backed account UI
- `server/src/modules/` — NestJS auth, wallet, trading, markets, and other API modules
- `server/prisma/schema.prisma` — PostgreSQL data model
