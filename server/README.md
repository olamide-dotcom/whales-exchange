# Whales Exchange API

NestJS API for the exchange simulator. PostgreSQL and Prisma persist user accounts, cookie sessions, wallets, ledger entries, deposits, withdrawals, spot orders, trades, and futures positions.

All protected API paths are under `/api`. Registration and login issue an HTTP-only session cookie. Wallet and trading routes use the authenticated user from that session and do not accept a user ID from the browser.

## Local setup

1. Create a PostgreSQL database named `whales_exchange`.
2. Copy `.env.example` to `.env` and set the database URL and a private JWT secret.
3. Install packages, create the initial database migration, and generate the Prisma client:

   ```sh
   npm install
   npx prisma migrate dev --name initial
   ```

4. Start the API:

   ```sh
   npm run dev
   ```

The web app's Vite server proxies `/api` to this API on port 4000. Set `FRONTEND_ORIGIN` if the browser app uses a different origin.

## Simulator flows

- `POST /api/auth/register` creates a user and a spot wallet with 10,000 virtual USDT.
- `GET /api/wallets/deposit-addresses` returns deposit addresses assigned to the signed-in account.
- `POST /api/wallets/deposits/request` creates a pending request and notifies administrator accounts. It does not credit the wallet.
- `POST /api/admin/deposits/:id/decision` lets an administrator approve or reject a pending request. Approval credits the wallet and adds a ledger entry.
- `POST /api/wallets/withdrawals/simulate` checks and debits the user's available balance, then records a completed simulated withdrawal.
- `/api/admin/users/:userId/deposit-addresses` lets an administrator set simulated asset and network addresses for individual accounts.
- `/api/admin/users/:userId/price-overrides/:assetCode` lets an administrator set or clear a displayed price for an individual account.
- `/api/trading/*` handles user-scoped spot orders and futures positions. Simulated prices are used for execution, take-profit, stop-loss, and liquidation calculations.

Grant an administrator role to a registered account with `npm run admin:grant -- admin@example.com` from this directory. Sign out and sign back in after granting the role.

These endpoints do not integrate payment providers, blockchain custody, or real asset transfers. Deposit requests are manually reviewed and not verified on-chain. Simulated price inputs are suitable for this simulator only; do not use this system for real-money trading.
