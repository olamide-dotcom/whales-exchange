-- Run this only if the exchange schema is already installed and an Auth user
-- was registered before the public.profiles signup trigger was available.
insert into public.profiles (id, email)
select id, lower(email) from auth.users where email is not null
on conflict (id) do nothing;

insert into public.wallets (user_id, wallet_type, label)
select p.id, 'SPOT', 'Simulation wallet' from public.profiles p
on conflict (user_id, wallet_type) do nothing;

with starting_balances as (
  insert into public.wallet_balances (wallet_id, asset_code, available, locked)
  select w.id, 'USDT', 10000, 0
  from public.wallets w
  where w.wallet_type = 'SPOT'
    and not exists (select 1 from public.wallet_balances b where b.wallet_id = w.id and b.asset_code = 'USDT')
  returning wallet_id, available
)
insert into public.ledger_entries (wallet_id, asset_code, entry_type, direction, amount, balance_after, reference_type, reference_id, description, actor_user_id)
select b.wallet_id, 'USDT', 'DEMO_CREDIT', 'CREDIT', b.available, b.available, 'DEMO_ACCOUNT', w.user_id, 'Initial simulated USDT balance', w.user_id
from starting_balances b join public.wallets w on w.id = b.wallet_id;

notify pgrst, 'reload schema';
