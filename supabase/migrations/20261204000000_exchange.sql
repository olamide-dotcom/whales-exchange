-- Supabase-native storage for the Whales Exchange simulator.
-- All balances and trades in this project are virtual; this schema does not process real funds.

create table public.assets (
  code text primary key,
  name text not null,
  created_at timestamptz not null default now()
);

insert into public.assets (code, name) values
  ('USDT', 'Tether USD'), ('BTC', 'Bitcoin'), ('ETH', 'Ethereum'),
  ('SOL', 'Solana'), ('BNB', 'BNB'), ('XRP', 'XRP'),
  ('ADA', 'Cardano'), ('DOGE', 'Dogecoin'), ('AVAX', 'Avalanche')
on conflict (code) do nothing;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  phone text,
  full_name text,
  country text,
  date_of_birth date,
  residential_address text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','SUSPENDED','LOCKED','DELETED')),
  kyc_status text not null default 'PENDING' check (kyc_status in ('PENDING','REVIEWING','VERIFIED','REJECTED')),
  account_level text not null default 'BASIC',
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  wallet_type text not null default 'SPOT',
  label text not null default 'Simulation wallet',
  status text not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  unique (user_id, wallet_type)
);

create table public.wallet_balances (
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  asset_code text not null references public.assets(code),
  available numeric(38,18) not null default 0 check (available >= 0),
  locked numeric(38,18) not null default 0 check (locked >= 0),
  updated_at timestamptz not null default now(),
  primary key (wallet_id, asset_code)
);

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  asset_code text not null references public.assets(code),
  entry_type text not null,
  direction text not null check (direction in ('CREDIT','DEBIT')),
  amount numeric(38,18) not null,
  balance_after numeric(38,18) not null,
  reference_type text not null,
  reference_id uuid not null,
  description text,
  actor_user_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.deposit_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  asset_code text not null references public.assets(code),
  network text not null,
  address text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, asset_code, network)
);

create table public.wallet_setup_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  asset_code text not null references public.assets(code),
  status text not null default 'PENDING' check (status in ('PENDING','READY')),
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, asset_code)
);

create table public.deposits (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  asset_code text not null references public.assets(code),
  network text not null,
  address_snapshot text,
  tx_hash text,
  amount numeric(38,18) not null check (amount > 0),
  status text not null default 'PENDING' check (status in ('PENDING','CONFIRMED','REJECTED')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  asset_code text not null references public.assets(code),
  destination text not null,
  network text not null default 'SIMULATED',
  amount numeric(38,18) not null check (amount > 0),
  fee numeric(38,18) not null default 0,
  status text not null default 'COMPLETED',
  created_at timestamptz not null default now()
);

create table public.user_asset_prices (
  user_id uuid not null references public.profiles(id) on delete cascade,
  asset_code text not null references public.assets(code),
  price numeric(38,18) not null check (price > 0),
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  primary key (user_id, asset_code)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.spot_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('BUY','SELL')),
  order_type text not null check (order_type in ('MARKET','LIMIT')),
  status text not null check (status in ('OPEN','PARTIALLY_FILLED','FILLED','CANCELLED')),
  quantity numeric(38,18) not null,
  price numeric(38,18) not null,
  total numeric(38,18) not null,
  remaining_quantity numeric(38,18) not null default 0,
  fee_rate numeric(12,10) not null default 0.0008,
  created_at timestamptz not null default now()
);

create table public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('BUY','SELL')),
  product text not null check (product in ('SPOT','FUTURES')),
  price numeric(38,18) not null,
  quantity numeric(38,18) not null,
  fee numeric(38,18) not null default 0,
  created_at timestamptz not null default now()
);

create table public.futures_positions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('LONG','SHORT')),
  leverage integer not null check (leverage between 1 and 125),
  margin numeric(38,18) not null,
  entry_price numeric(38,18) not null,
  quantity numeric(38,18) not null,
  take_profit numeric(38,18),
  stop_loss numeric(38,18),
  status text not null default 'OPEN' check (status in ('OPEN','CLOSED')),
  realized_pnl numeric(38,18),
  exit_price numeric(38,18),
  close_reason text,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create index deposits_pending_idx on public.deposits(status, created_at);
create index wallet_setups_pending_idx on public.wallet_setup_requests(status, requested_at);
create index futures_open_idx on public.futures_positions(user_id, status);

create or replace function public.is_exchange_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select is_admin from public.profiles where id = auth.uid()), false) $$;

create or replace function public.handle_exchange_signup()
returns trigger language plpgsql security definer set search_path = public
as $$
declare v_wallet uuid;
begin
  insert into public.profiles (id, email) values (new.id, lower(new.email))
  on conflict (id) do update set email = excluded.email, updated_at = now();
  insert into public.wallets (user_id, wallet_type, label)
  values (new.id, 'SPOT', 'Simulation wallet') returning id into v_wallet;
  insert into public.wallet_balances (wallet_id, asset_code, available, locked)
  values (v_wallet, 'USDT', 10000, 0);
  insert into public.ledger_entries (wallet_id, asset_code, entry_type, direction, amount, balance_after, reference_type, reference_id, description, actor_user_id)
  values (v_wallet, 'USDT', 'DEMO_CREDIT', 'CREDIT', 10000, 10000, 'DEMO_ACCOUNT', new.id, 'Initial simulated USDT balance', new.id);
  return new;
end;
$$;

drop trigger if exists on_exchange_user_created on auth.users;
create trigger on_exchange_user_created after insert on auth.users
for each row execute procedure public.handle_exchange_signup();

-- Backfill accounts created before this migration was installed.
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

alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_balances enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.assets enable row level security;
alter table public.deposit_addresses enable row level security;
alter table public.wallet_setup_requests enable row level security;
alter table public.deposits enable row level security;
alter table public.withdrawals enable row level security;
alter table public.user_asset_prices enable row level security;
alter table public.notifications enable row level security;
alter table public.spot_orders enable row level security;
alter table public.trades enable row level security;
alter table public.futures_positions enable row level security;

create policy "users read own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_exchange_admin());
create policy "users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "users read own wallets" on public.wallets for select to authenticated using (user_id = auth.uid() or public.is_exchange_admin());
create policy "users read own balances" on public.wallet_balances for select to authenticated using (exists (select 1 from public.wallets w where w.id = wallet_id and (w.user_id = auth.uid() or public.is_exchange_admin())));
create policy "read active asset list" on public.assets for select to anon, authenticated using (true);
create policy "users read own addresses" on public.deposit_addresses for select to authenticated using (user_id = auth.uid() or public.is_exchange_admin());
create policy "admins read wallet setup queue" on public.wallet_setup_requests for select to authenticated using (user_id = auth.uid() or public.is_exchange_admin());
create policy "users and admins read deposits" on public.deposits for select to authenticated using (public.is_exchange_admin() or exists (select 1 from public.wallets w where w.id = wallet_id and w.user_id = auth.uid()));
create policy "users read own withdrawals" on public.withdrawals for select to authenticated using (public.is_exchange_admin() or exists (select 1 from public.wallets w where w.id = wallet_id and w.user_id = auth.uid()));
create policy "users read own price overrides" on public.user_asset_prices for select to authenticated using (user_id = auth.uid() or public.is_exchange_admin());
create policy "users read own notifications" on public.notifications for select to authenticated using (user_id = auth.uid() or public.is_exchange_admin());
create policy "users read own orders" on public.spot_orders for select to authenticated using (user_id = auth.uid() or public.is_exchange_admin());
create policy "users read own trades" on public.trades for select to authenticated using (user_id = auth.uid() or public.is_exchange_admin());
create policy "users read own positions" on public.futures_positions for select to authenticated using (user_id = auth.uid() or public.is_exchange_admin());

grant select on public.assets to anon, authenticated;
grant select on public.profiles, public.wallets, public.wallet_balances, public.deposit_addresses,
  public.wallet_setup_requests, public.deposits, public.withdrawals, public.user_asset_prices,
  public.notifications, public.spot_orders, public.trades, public.futures_positions to authenticated;
grant update (phone, full_name, country, date_of_birth, residential_address, updated_at) on public.profiles to authenticated;
grant execute on function public.is_exchange_admin() to authenticated;

create or replace function public.wallet_summary()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_result jsonb;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  select jsonb_build_object(
    'wallets', coalesce((select jsonb_agg(jsonb_build_object(
      'id', w.id, 'walletType', w.wallet_type, 'label', w.label,
      'balances', coalesce((select jsonb_agg(jsonb_build_object('assetCode', b.asset_code, 'assetName', a.name, 'available', b.available::text, 'locked', b.locked::text) order by b.asset_code) from public.wallet_balances b join public.assets a on a.code = b.asset_code where b.wallet_id = w.id), '[]'::jsonb)
    ) order by w.created_at) from public.wallets w where w.user_id = v_uid and w.status = 'ACTIVE'), '[]'::jsonb),
    'activity', coalesce((select jsonb_agg(row_data order by created_at desc) from (
      select jsonb_build_object('id',d.id,'type','DEPOSIT','assetCode',d.asset_code,'amount',d.amount::text,'status',d.status,'reviewNote',d.review_note,'walletType',w.wallet_type,'createdAt',d.created_at) as row_data, d.created_at from public.deposits d join public.wallets w on w.id = d.wallet_id where w.user_id = v_uid
      union all
      select jsonb_build_object('id',x.id,'type','WITHDRAWAL','assetCode',x.asset_code,'amount',x.amount::text,'status',x.status,'walletType',w.wallet_type,'createdAt',x.created_at), x.created_at from public.withdrawals x join public.wallets w on w.id = x.wallet_id where w.user_id = v_uid
      order by created_at desc limit 20
    ) activity_rows), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;

create or replace function public.deposit_addresses()
returns jsonb language sql stable security definer set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'assetCode', d.asset_code, 'assetName', a.name, 'network', d.network, 'address', d.address, 'updatedAt', d.updated_at) order by d.asset_code, d.network), '[]'::jsonb)
  from public.deposit_addresses d join public.assets a on a.code = d.asset_code where d.user_id = auth.uid()
$$;

create or replace function public.price_overrides()
returns jsonb language sql stable security definer set search_path = public
as $$ select coalesce(jsonb_object_agg(asset_code, price), '{}'::jsonb) from public.user_asset_prices where user_id = auth.uid() $$;

create or replace function public.request_wallet_setup(p_asset_code text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_code text := upper(trim(p_asset_code)); v_req public.wallet_setup_requests; v_status text; v_previous_status text;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if not exists (select 1 from public.assets where code = v_code) then raise exception 'Unsupported asset'; end if;
  if exists (select 1 from public.deposit_addresses where user_id = v_uid and asset_code = v_code) then
    return jsonb_build_object('status','READY','message','A deposit address is already available for this coin.');
  end if;
  select status into v_previous_status from public.wallet_setup_requests where user_id=v_uid and asset_code=v_code;
  insert into public.wallet_setup_requests (user_id, asset_code) values (v_uid, v_code)
  on conflict (user_id, asset_code) do update set status = 'PENDING', requested_at = case when wallet_setup_requests.status = 'PENDING' then wallet_setup_requests.requested_at else now() end, completed_at = null
  returning * into v_req;
  if v_previous_status is distinct from 'PENDING' then
    insert into public.notifications (user_id, type, title, body)
    select p.id, 'WALLET_SETUP', 'Wallet setup needed', (select email from public.profiles where id = v_uid) || ' needs a ' || v_code || ' deposit address.'
    from public.profiles p where p.is_admin;
  end if;
  v_status := v_req.status;
  return jsonb_build_object('id',v_req.id,'status',v_status,'assetCode',v_code,'message','Waiting for an administrator to set up your '||v_code||' deposit address.');
end;
$$;

create or replace function public.request_deposit(p_asset_code text, p_network text, p_amount numeric, p_tx_hash text default null)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_wallet uuid; v_code text := upper(trim(p_asset_code)); v_id uuid;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if p_amount <= 0 or p_amount > 10000000 then raise exception 'Enter a valid deposit amount'; end if;
  select id into v_wallet from public.wallets where user_id = v_uid and wallet_type = 'SPOT' and status = 'ACTIVE';
  if v_wallet is null then raise exception 'Simulation wallet was not found'; end if;
  if not exists (select 1 from public.deposit_addresses where user_id = v_uid and asset_code = v_code and network = trim(p_network)) then raise exception 'A deposit address has not been assigned for this asset and network'; end if;
  insert into public.deposits (wallet_id, asset_code, network, address_snapshot, tx_hash, amount)
  select v_wallet, v_code, trim(p_network), address, nullif(trim(p_tx_hash),''), p_amount from public.deposit_addresses where user_id = v_uid and asset_code = v_code and network = trim(p_network)
  returning id into v_id;
  insert into public.notifications (user_id, type, title, body)
  select id, 'DEPOSIT_REVIEW', 'Deposit needs review', p_amount::text || ' ' || v_code || ' on ' || trim(p_network) || ' needs review. Deposit ID: ' || v_id from public.profiles where is_admin;
  return jsonb_build_object('id',v_id,'assetCode',v_code,'amount',p_amount::text,'status','PENDING','message','Deposit request sent to the admin for review. Your balance changes after approval.');
end;
$$;

create or replace function public.simulate_withdrawal(p_asset_code text, p_amount numeric, p_destination text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_wallet uuid; v_code text := upper(trim(p_asset_code)); v_id uuid; v_balance numeric;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if p_amount <= 0 or p_amount > 10000000 or length(trim(p_destination)) < 3 then raise exception 'Enter valid withdrawal details'; end if;
  select id into v_wallet from public.wallets where user_id = v_uid and wallet_type = 'SPOT' and status = 'ACTIVE';
  update public.wallet_balances set available = available - p_amount, updated_at = now() where wallet_id = v_wallet and asset_code = v_code and available >= p_amount returning available into v_balance;
  if not found then raise exception 'Insufficient available % balance', v_code; end if;
  insert into public.withdrawals (wallet_id, asset_code, destination, amount) values (v_wallet, v_code, trim(p_destination), p_amount) returning id into v_id;
  insert into public.ledger_entries (wallet_id, asset_code, entry_type, direction, amount, balance_after, reference_type, reference_id, description, actor_user_id)
  values (v_wallet, v_code, 'WITHDRAWAL', 'DEBIT', p_amount, v_balance, 'WITHDRAWAL', v_id, 'Simulated withdrawal', v_uid);
  return jsonb_build_object('id',v_id,'assetCode',v_code,'amount',p_amount::text,'status','COMPLETED','message','Simulated withdrawal completed. No real assets were sent.');
end;
$$;

create or replace function public.save_profile(p_full_name text, p_phone text, p_country text, p_date_of_birth date, p_residential_address text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_profile public.profiles;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  update public.profiles set full_name = trim(p_full_name), phone = trim(p_phone), country = trim(p_country), date_of_birth = p_date_of_birth, residential_address = trim(p_residential_address), updated_at = now() where id = v_uid returning * into v_profile;
  return jsonb_build_object('fullName',v_profile.full_name,'phone',v_profile.phone,'country',v_profile.country,'dateOfBirth',v_profile.date_of_birth,'residentialAddress',v_profile.residential_address);
end;
$$;

create or replace function public.admin_summary()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  return jsonb_build_object(
    'totalUsers',(select count(*) from public.profiles where status <> 'DELETED'),
    'pendingKyc',(select count(*) from public.profiles where status <> 'DELETED' and kyc_status = 'PENDING'),
    'pendingDeposits',(select count(*) from public.deposits where status = 'PENDING'),
    'rejectedDeposits',(select count(*) from public.deposits where status = 'REJECTED')
  );
end;
$$;

create or replace function public.admin_pending_deposits()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'userId',p.id,'userEmail',p.email,'fullName',p.full_name,'assetCode',d.asset_code,'assetName',a.name,'amount',d.amount::text,'network',d.network,'depositAddress',d.address_snapshot,'txHash',d.tx_hash,'createdAt',d.created_at) order by d.created_at) from public.deposits d join public.wallets w on w.id=d.wallet_id join public.profiles p on p.id=w.user_id join public.assets a on a.code=d.asset_code where d.status='PENDING'), '[]'::jsonb);
end;
$$;

create or replace function public.admin_wallet_setup_requests()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'userId',p.id,'userEmail',p.email,'fullName',p.full_name,'assetCode',r.asset_code,'assetName',a.name,'requestedAt',r.requested_at) order by r.requested_at) from public.wallet_setup_requests r join public.profiles p on p.id=r.user_id join public.assets a on a.code=r.asset_code where r.status='PENDING'), '[]'::jsonb);
end;
$$;

create or replace function public.admin_users(p_search text default '')
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'email',email,'status',status,'kycStatus',kyc_status,'createdAt',created_at,'profile',case when full_name is null and country is null then null else jsonb_build_object('fullName',full_name,'country',country) end) order by created_at desc) from (select * from public.profiles where status <> 'DELETED' and (trim(coalesce(p_search,''))='' or email ilike '%'||trim(p_search)||'%' or coalesce(full_name,'') ilike '%'||trim(p_search)||'%') order by created_at desc limit 100) u), '[]'::jsonb);
end;
$$;

create or replace function public.admin_user_addresses(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'assetCode',d.asset_code,'assetName',a.name,'network',d.network,'address',d.address,'updatedAt',d.updated_at) order by d.asset_code,d.network) from public.deposit_addresses d join public.assets a on a.code=d.asset_code where d.user_id=p_user_id), '[]'::jsonb);
end;
$$;

create or replace function public.admin_user_prices(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('assetCode',asset_code,'price',price::text,'updatedAt',updated_at) order by asset_code) from public.user_asset_prices where user_id=p_user_id), '[]'::jsonb);
end;
$$;

create or replace function public.admin_decide_deposit(p_deposit_id uuid, p_decision text, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_deposit public.deposits; v_balance numeric; v_status text; v_admin uuid := auth.uid();
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  if p_decision not in ('APPROVE','REJECT') then raise exception 'Invalid deposit decision'; end if;
  select d.* into v_deposit from public.deposits d where d.id=p_deposit_id and d.status='PENDING' for update;
  if not found then raise exception 'Pending deposit was not found'; end if;
  v_status := case when p_decision='APPROVE' then 'CONFIRMED' else 'REJECTED' end;
  update public.deposits set status=v_status, reviewed_by=v_admin, reviewed_at=now(), review_note=nullif(trim(p_note),'') where id=v_deposit.id;
  if p_decision='APPROVE' then
    insert into public.wallet_balances(wallet_id,asset_code,available) values(v_deposit.wallet_id,v_deposit.asset_code,v_deposit.amount)
    on conflict(wallet_id,asset_code) do update set available=public.wallet_balances.available+excluded.available,updated_at=now()
    returning available into v_balance;
    insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id)
    values(v_deposit.wallet_id,v_deposit.asset_code,'DEPOSIT','CREDIT',v_deposit.amount,v_balance,'DEPOSIT',v_deposit.id,'Deposit approved by administrator',v_admin);
  end if;
  insert into public.notifications(user_id,type,title,body)
  select w.user_id,'DEPOSIT_'||v_status,case when p_decision='APPROVE' then 'Deposit approved' else 'Deposit rejected' end,coalesce(nullif(trim(p_note),''),case when p_decision='APPROVE' then v_deposit.amount::text||' '||v_deposit.asset_code||' was added to your wallet.' else 'Your '||v_deposit.asset_code||' deposit request was rejected.' end) from public.wallets w where w.id=v_deposit.wallet_id;
  return jsonb_build_object('id',v_deposit.id,'status',v_status,'message',case when p_decision='APPROVE' then 'Deposit approved and credited' else 'Deposit rejected' end);
end;
$$;

create or replace function public.admin_set_deposit_address(p_user_id uuid,p_asset_code text,p_network text,p_address text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_row public.deposit_addresses;
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  if not exists(select 1 from public.profiles where id=p_user_id and status <> 'DELETED') then raise exception 'User was not found'; end if;
  if not exists(select 1 from public.assets where code=upper(trim(p_asset_code))) then raise exception 'Unsupported asset'; end if;
  insert into public.deposit_addresses(user_id,asset_code,network,address) values(p_user_id,upper(trim(p_asset_code)),trim(p_network),trim(p_address))
  on conflict(user_id,asset_code,network) do update set address=excluded.address,updated_at=now() returning * into v_row;
  update public.wallet_setup_requests set status='READY',completed_at=now() where user_id=p_user_id and asset_code=v_row.asset_code and status='PENDING';
  return jsonb_build_object('id',v_row.id,'assetCode',v_row.asset_code,'assetName',(select name from public.assets where code=v_row.asset_code),'network',v_row.network,'address',v_row.address,'updatedAt',v_row.updated_at);
end;
$$;

create or replace function public.admin_set_user_price(p_user_id uuid,p_asset_code text,p_price numeric)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_row public.user_asset_prices;
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  if p_price <= 0 or p_price > 1000000000000 then raise exception 'Enter a valid positive price'; end if;
  insert into public.user_asset_prices(user_id,asset_code,price,updated_by) values(p_user_id,upper(trim(p_asset_code)),p_price,auth.uid())
  on conflict(user_id,asset_code) do update set price=excluded.price,updated_by=excluded.updated_by,updated_at=now() returning * into v_row;
  return jsonb_build_object('assetCode',v_row.asset_code,'price',v_row.price::text,'updatedAt',v_row.updated_at);
end;
$$;

create or replace function public.admin_clear_user_price(p_user_id uuid,p_asset_code text)
returns jsonb language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  delete from public.user_asset_prices where user_id=p_user_id and asset_code=upper(trim(p_asset_code));
  return jsonb_build_object('assetCode',upper(trim(p_asset_code)),'message','Live market price restored for this user');
end;
$$;

grant execute on function public.wallet_summary(), public.deposit_addresses(), public.price_overrides(), public.request_wallet_setup(text), public.request_deposit(text,text,numeric,text), public.simulate_withdrawal(text,numeric,text), public.save_profile(text,text,text,date,text), public.admin_summary(), public.admin_pending_deposits(), public.admin_wallet_setup_requests(), public.admin_users(text), public.admin_user_addresses(uuid), public.admin_user_prices(uuid), public.admin_decide_deposit(uuid,text,text), public.admin_set_deposit_address(uuid,text,text,text), public.admin_set_user_price(uuid,text,numeric), public.admin_clear_user_price(uuid,text) to authenticated;

create or replace function public.trading_state()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_wallet uuid; v_result jsonb;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  select id into v_wallet from public.wallets where user_id=v_uid and wallet_type='SPOT' and status='ACTIVE';
  select jsonb_build_object(
    'usdt',coalesce((select available from public.wallet_balances where wallet_id=v_wallet and asset_code='USDT'),0),
    'balances',coalesce((select jsonb_object_agg(asset_code,available) from public.wallet_balances where wallet_id=v_wallet and asset_code<>'USDT'), '{}'::jsonb),
    'spotOrders',coalesce((select jsonb_agg(jsonb_build_object('id',id,'pair',symbol||'/USDT','symbol',symbol,'side',lower(side),'type',lower(order_type),'price',price,'amount',quantity,'filled',quantity-remaining_quantity,'status',case when status in ('OPEN','PARTIALLY_FILLED') then 'open' when status='CANCELLED' then 'cancelled' else 'filled' end,'time',extract(epoch from created_at)*1000) order by created_at desc) from public.spot_orders where user_id=v_uid), '[]'::jsonb),
    'positions',coalesce((select jsonb_agg(jsonb_build_object('id',id,'symbol',symbol,'side',lower(side),'leverage',leverage,'margin',margin,'entryPrice',entry_price,'size',quantity,'tp',take_profit,'sl',stop_loss,'time',extract(epoch from created_at)*1000) order by created_at) from public.futures_positions where user_id=v_uid and status='OPEN'), '[]'::jsonb),
    'trades',coalesce((select jsonb_agg(jsonb_build_object('id',case when product='FUTURES' then 'FX-'||id::text else id::text end,'pair',symbol||'/USDT','symbol',symbol,'side',lower(side),'type','market','price',price,'amount',quantity,'filled',quantity,'status','filled','time',extract(epoch from created_at)*1000) order by created_at desc) from public.trades where user_id=v_uid), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;

create or replace function public.place_spot_order(p_symbol text,p_side text,p_order_type text,p_amount numeric,p_price numeric)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid(); v_wallet uuid; v_symbol text := upper(trim(p_symbol)); v_side text := upper(p_side); v_type text := upper(p_order_type);
  v_price numeric := p_price; v_override numeric; v_gross numeric; v_fee numeric; v_reserve numeric; v_asset text; v_order uuid; v_balance numeric;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if v_symbol not in ('BTC','ETH','SOL','BNB','XRP','ADA','DOGE','AVAX') then raise exception 'Unsupported market'; end if;
  if v_side not in ('BUY','SELL') or v_type not in ('MARKET','LIMIT') then raise exception 'Invalid order'; end if;
  if p_amount <= 0 or p_amount > 10000000 or p_price <= 0 or p_price > 1000000000 then raise exception 'Enter a valid order amount and price'; end if;
  select id into v_wallet from public.wallets where user_id=v_uid and wallet_type='SPOT' and status='ACTIVE';
  if v_wallet is null then raise exception 'Simulation wallet was not found'; end if;
  insert into public.wallet_balances(wallet_id,asset_code) values(v_wallet,v_symbol),(v_wallet,'USDT') on conflict do nothing;
  if v_type='MARKET' then
    select price into v_override from public.user_asset_prices where user_id=v_uid and asset_code=v_symbol;
    v_price := coalesce(v_override,p_price);
  end if;
  v_gross := p_amount*v_price; v_fee := v_gross*0.0008;
  if v_side='BUY' then v_asset := 'USDT'; v_reserve := v_gross+v_fee; else v_asset := v_symbol; v_reserve := p_amount; end if;
  if v_type='LIMIT' then
    update public.wallet_balances set available=available-v_reserve,locked=locked+v_reserve,updated_at=now() where wallet_id=v_wallet and asset_code=v_asset and available>=v_reserve returning available into v_balance;
    if not found then raise exception 'Insufficient % balance to reserve this limit order',v_asset; end if;
  else
    update public.wallet_balances set available=available-v_reserve,updated_at=now() where wallet_id=v_wallet and asset_code=v_asset and available>=v_reserve returning available into v_balance;
    if not found then raise exception 'Insufficient % balance',v_asset; end if;
    if v_side='BUY' then
      update public.wallet_balances set available=available+p_amount,updated_at=now() where wallet_id=v_wallet and asset_code=v_symbol;
    else
      update public.wallet_balances set available=available+(v_gross-v_fee),updated_at=now() where wallet_id=v_wallet and asset_code='USDT' returning available into v_balance;
    end if;
  end if;
  insert into public.spot_orders(user_id,symbol,side,order_type,status,quantity,price,total,remaining_quantity)
  values(v_uid,v_symbol,v_side,v_type,case when v_type='MARKET' then 'FILLED' else 'OPEN' end,p_amount,v_price,v_gross,case when v_type='MARKET' then 0 else p_amount end)
  returning id into v_order;
  if v_type='MARKET' then
    insert into public.trades(user_id,symbol,side,product,price,quantity,fee) values(v_uid,v_symbol,v_side,'SPOT',v_price,p_amount,v_fee);
    if v_side='BUY' then
      insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id) values(v_wallet,'USDT','TRADE','DEBIT',v_reserve,v_balance,'SPOT_ORDER',v_order,'Spot purchase including fee',v_uid);
      select available into v_balance from public.wallet_balances where wallet_id=v_wallet and asset_code=v_symbol;
      insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id) values(v_wallet,v_symbol,'TRADE','CREDIT',p_amount,v_balance,'SPOT_ORDER',v_order,'Spot purchase',v_uid);
    else
      select available into v_balance from public.wallet_balances where wallet_id=v_wallet and asset_code=v_symbol;
      insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id) values(v_wallet,v_symbol,'TRADE','DEBIT',p_amount,v_balance,'SPOT_ORDER',v_order,'Spot sale',v_uid);
      select available into v_balance from public.wallet_balances where wallet_id=v_wallet and asset_code='USDT';
      insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id) values(v_wallet,'USDT','TRADE','CREDIT',v_gross-v_fee,v_balance,'SPOT_ORDER',v_order,'Spot sale proceeds after fee',v_uid);
    end if;
  else
    insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id)
    select v_wallet,v_asset,'TRADE','DEBIT',v_reserve,available,'ORDER_RESERVE',v_order,'Funds reserved for limit order',v_uid from public.wallet_balances where wallet_id=v_wallet and asset_code=v_asset;
  end if;
  return jsonb_build_object('ok',true,'message',case when v_type='MARKET' then 'Market '||lower(v_side)||' filled' else 'Limit order placed' end,'orderId',v_order);
end;
$$;

create or replace function public.cancel_spot_order(p_order_id uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_order public.spot_orders; v_wallet uuid; v_asset text; v_reserve numeric; v_balance numeric;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  select * into v_order from public.spot_orders where id=p_order_id and user_id=v_uid and status='OPEN' and order_type='LIMIT' for update;
  if not found then raise exception 'Open order was not found'; end if;
  select id into v_wallet from public.wallets where user_id=v_uid and wallet_type='SPOT' and status='ACTIVE';
  v_asset := case when v_order.side='BUY' then 'USDT' else v_order.symbol end;
  v_reserve := case when v_order.side='BUY' then v_order.quantity*v_order.price*(1+v_order.fee_rate) else v_order.quantity end;
  update public.wallet_balances set available=available+v_reserve,locked=locked-v_reserve,updated_at=now() where wallet_id=v_wallet and asset_code=v_asset and locked>=v_reserve returning available into v_balance;
  if not found then raise exception 'Reserved balance was not found'; end if;
  update public.spot_orders set status='CANCELLED' where id=v_order.id;
  insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id) values(v_wallet,v_asset,'TRADE','CREDIT',v_reserve,v_balance,'ORDER_CANCEL',v_order.id,'Released reserve for cancelled limit order',v_uid);
  return jsonb_build_object('ok',true,'message','Order cancelled and reserved balance released');
end;
$$;

create or replace function public.private_close_futures_position(p_user_id uuid,p_position_id uuid,p_price numeric,p_reason text)
returns numeric language plpgsql security definer set search_path = public
as $$
declare v_pos public.futures_positions; v_wallet uuid; v_pnl numeric; v_fee numeric; v_release numeric; v_balance numeric;
begin
  select * into v_pos from public.futures_positions where id=p_position_id and user_id=p_user_id and status='OPEN' for update;
  if not found then raise exception 'Open position was not found'; end if;
  v_pnl := case when v_pos.side='LONG' then (p_price-v_pos.entry_price)*v_pos.quantity else (v_pos.entry_price-p_price)*v_pos.quantity end;
  v_fee := v_pos.quantity*p_price*0.0008;
  v_release := greatest(0,v_pos.margin+v_pnl-v_fee);
  select id into v_wallet from public.wallets where user_id=p_user_id and wallet_type='SPOT' and status='ACTIVE';
  update public.wallet_balances set locked=locked-v_pos.margin,available=available+v_release,updated_at=now() where wallet_id=v_wallet and asset_code='USDT' and locked>=v_pos.margin returning available into v_balance;
  if not found then raise exception 'Reserved futures margin was not found'; end if;
  update public.futures_positions set status='CLOSED',realized_pnl=v_pnl,exit_price=p_price,close_reason=p_reason,closed_at=now() where id=v_pos.id;
  insert into public.trades(user_id,symbol,side,product,price,quantity,fee) values(p_user_id,v_pos.symbol,case when v_pos.side='LONG' then 'SELL' else 'BUY' end,'FUTURES',p_price,v_pos.quantity,v_fee);
  insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id) values(v_wallet,'USDT','TRADE','CREDIT',v_release,v_balance,'FUTURES_CLOSE',v_pos.id,'Released futures margin and simulated PnL: '||p_reason,p_user_id);
  return v_pnl;
end;
$$;

create or replace function public.open_futures_position(p_symbol text,p_side text,p_leverage integer,p_margin numeric,p_price numeric,p_take_profit numeric default null,p_stop_loss numeric default null)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_wallet uuid; v_symbol text := upper(trim(p_symbol)); v_side text := upper(p_side); v_price numeric := p_price; v_override numeric; v_quantity numeric; v_balance numeric; v_position uuid;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if v_symbol not in ('BTC','ETH','SOL','BNB','XRP','ADA','DOGE','AVAX') then raise exception 'Unsupported market'; end if;
  if v_side not in ('LONG','SHORT') or p_leverage < 1 or p_leverage > 125 or p_margin <= 0 or p_margin > 10000000 or p_price <= 0 then raise exception 'Enter valid futures position details'; end if;
  select id into v_wallet from public.wallets where user_id=v_uid and wallet_type='SPOT' and status='ACTIVE';
  select price into v_override from public.user_asset_prices where user_id=v_uid and asset_code=v_symbol;
  v_price := coalesce(v_override,p_price); v_quantity := p_margin*p_leverage/v_price;
  update public.wallet_balances set available=available-p_margin,locked=locked+p_margin,updated_at=now() where wallet_id=v_wallet and asset_code='USDT' and available>=p_margin returning available into v_balance;
  if not found then raise exception 'Insufficient USDT balance'; end if;
  insert into public.futures_positions(user_id,symbol,side,leverage,margin,entry_price,quantity,take_profit,stop_loss)
  values(v_uid,v_symbol,v_side,p_leverage,p_margin,v_price,v_quantity,nullif(p_take_profit,0),nullif(p_stop_loss,0)) returning id into v_position;
  insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id) values(v_wallet,'USDT','TRADE','DEBIT',p_margin,v_balance,'FUTURES_MARGIN',v_position,'Margin reserved for simulated futures position',v_uid);
  return jsonb_build_object('ok',true,'message',initcap(lower(v_side))||' opened at '||round(v_price,2)::text,'positionId',v_position);
end;
$$;

create or replace function public.close_futures_position(p_position_id uuid,p_price numeric)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_pnl numeric;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if p_price <= 0 or p_price > 1000000000 then raise exception 'Enter a valid market price'; end if;
  v_pnl := public.private_close_futures_position(v_uid,p_position_id,p_price,'Manual close');
  return jsonb_build_object('ok',true,'message','Position closed · PnL '||round(v_pnl,2)::text||' USDT');
end;
$$;

create or replace function public.market_tick(p_prices jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid(); v_wallet uuid; v_order public.spot_orders; v_pos public.futures_positions;
  v_mark numeric; v_price numeric; v_gross numeric; v_fee numeric; v_reserve numeric; v_asset text; v_balance numeric; v_pnl numeric; v_hit boolean;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  select id into v_wallet from public.wallets where user_id=v_uid and wallet_type='SPOT' and status='ACTIVE';
  for v_order in select * from public.spot_orders where user_id=v_uid and status='OPEN' and order_type='LIMIT' for update loop
    v_mark := nullif(p_prices->>v_order.symbol,'')::numeric;
    select price into v_price from public.user_asset_prices where user_id=v_uid and asset_code=v_order.symbol;
    v_mark := coalesce(v_price,v_mark);
    if v_mark is null or v_mark <= 0 then continue; end if;
    if (v_order.side='BUY' and v_mark <= v_order.price) or (v_order.side='SELL' and v_mark >= v_order.price) then
      v_price := v_order.price; v_gross := v_order.quantity*v_price; v_fee := v_gross*v_order.fee_rate;
      v_asset := case when v_order.side='BUY' then 'USDT' else v_order.symbol end;
      v_reserve := case when v_order.side='BUY' then v_gross+v_fee else v_order.quantity end;
      update public.wallet_balances set locked=locked-v_reserve,updated_at=now() where wallet_id=v_wallet and asset_code=v_asset and locked>=v_reserve;
      if not found then continue; end if;
      if v_order.side='BUY' then
        update public.wallet_balances set available=available+v_order.quantity,updated_at=now() where wallet_id=v_wallet and asset_code=v_order.symbol;
      else
        update public.wallet_balances set available=available+(v_gross-v_fee),updated_at=now() where wallet_id=v_wallet and asset_code='USDT';
      end if;
      update public.spot_orders set status='FILLED',remaining_quantity=0,total=v_gross where id=v_order.id;
      insert into public.trades(user_id,symbol,side,product,price,quantity,fee) values(v_uid,v_order.symbol,v_order.side,'SPOT',v_price,v_order.quantity,v_fee);
    end if;
  end loop;
  for v_pos in select * from public.futures_positions where user_id=v_uid and status='OPEN' for update loop
    v_mark := nullif(p_prices->>v_pos.symbol,'')::numeric;
    select price into v_price from public.user_asset_prices where user_id=v_uid and asset_code=v_pos.symbol;
    v_mark := coalesce(v_price,v_mark);
    if v_mark is null or v_mark <= 0 then continue; end if;
    v_pnl := case when v_pos.side='LONG' then (v_mark-v_pos.entry_price)*v_pos.quantity else (v_pos.entry_price-v_mark)*v_pos.quantity end;
    v_hit := (v_pos.stop_loss is not null and ((v_pos.side='LONG' and v_mark<=v_pos.stop_loss) or (v_pos.side='SHORT' and v_mark>=v_pos.stop_loss)));
    if v_hit then perform public.private_close_futures_position(v_uid,v_pos.id,v_mark,'SL hit'); continue; end if;
    v_hit := (v_pos.take_profit is not null and ((v_pos.side='LONG' and v_mark>=v_pos.take_profit) or (v_pos.side='SHORT' and v_mark<=v_pos.take_profit)));
    if v_hit then perform public.private_close_futures_position(v_uid,v_pos.id,v_mark,'TP hit'); continue; end if;
    if v_pos.margin+v_pnl <= v_pos.quantity*v_mark*0.005/v_pos.leverage then perform public.private_close_futures_position(v_uid,v_pos.id,v_mark,'Liquidated'); end if;
  end loop;
  return public.trading_state();
end;
$$;

revoke all on function public.handle_exchange_signup() from public, anon, authenticated;
revoke all on function public.is_exchange_admin() from public, anon;
grant execute on function public.is_exchange_admin() to authenticated;
revoke all on function public.trading_state(), public.place_spot_order(text,text,text,numeric,numeric), public.cancel_spot_order(uuid), public.open_futures_position(text,text,integer,numeric,numeric,numeric,numeric), public.close_futures_position(uuid,numeric), public.market_tick(jsonb), public.private_close_futures_position(uuid,uuid,numeric,text) from public, anon;
grant execute on function public.trading_state(), public.place_spot_order(text,text,text,numeric,numeric), public.cancel_spot_order(uuid), public.open_futures_position(text,text,integer,numeric,numeric,numeric,numeric), public.close_futures_position(uuid,numeric), public.market_tick(jsonb) to authenticated;

revoke all on function public.wallet_summary(), public.deposit_addresses(), public.price_overrides(), public.request_wallet_setup(text), public.request_deposit(text,text,numeric,text), public.simulate_withdrawal(text,numeric,text), public.save_profile(text,text,text,date,text), public.admin_summary(), public.admin_pending_deposits(), public.admin_wallet_setup_requests(), public.admin_users(text), public.admin_user_addresses(uuid), public.admin_user_prices(uuid), public.admin_decide_deposit(uuid,text,text), public.admin_set_deposit_address(uuid,text,text,text), public.admin_set_user_price(uuid,text,numeric), public.admin_clear_user_price(uuid,text) from public, anon;
grant execute on function public.wallet_summary(), public.deposit_addresses(), public.price_overrides(), public.request_wallet_setup(text), public.request_deposit(text,text,numeric,text), public.simulate_withdrawal(text,numeric,text), public.save_profile(text,text,text,date,text), public.admin_summary(), public.admin_pending_deposits(), public.admin_wallet_setup_requests(), public.admin_users(text), public.admin_user_addresses(uuid), public.admin_user_prices(uuid), public.admin_decide_deposit(uuid,text,text), public.admin_set_deposit_address(uuid,text,text,text), public.admin_set_user_price(uuid,text,numeric), public.admin_clear_user_price(uuid,text) to authenticated;
