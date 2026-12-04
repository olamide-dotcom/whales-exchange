-- Admin-only controls for viewing and setting simulated available balances.
-- Every change is recorded in the wallet ledger; locked funds are preserved.

create or replace function public.admin_user_balances(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id and status <> 'DELETED') then
    raise exception 'User was not found';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'assetCode', balance.asset_code,
      'assetName', balance.asset_name,
      'available', balance.available::text,
      'locked', balance.locked::text
    ) order by balance.asset_code)
    from (
      select b.asset_code, a.name as asset_name, b.available, b.locked
      from public.wallets w
      join public.wallet_balances b on b.wallet_id = w.id
      join public.assets a on a.code = b.asset_code
      where w.user_id = p_user_id and w.wallet_type = 'SPOT' and w.status = 'ACTIVE'
    ) balance
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_set_user_balance(
  p_user_id uuid,
  p_asset_code text,
  p_amount numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_wallet_id uuid;
  v_asset_code text := upper(trim(coalesce(p_asset_code, '')));
  v_previous numeric := 0;
  v_available numeric;
  v_locked numeric;
  v_reference_id uuid;
begin
  if not public.is_exchange_admin() then raise exception 'Administrator access required'; end if;
  if p_amount is null or p_amount < 0 or p_amount > 1000000000000 then
    raise exception 'Enter an available balance between 0 and 1,000,000,000,000';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and status <> 'DELETED') then
    raise exception 'User was not found';
  end if;
  if not exists (select 1 from public.assets where code = v_asset_code) then
    raise exception 'Unsupported asset';
  end if;

  select w.id into v_wallet_id
  from public.wallets w
  where w.user_id = p_user_id and w.wallet_type = 'SPOT' and w.status = 'ACTIVE'
  for update;
  if not found then raise exception 'Active spot wallet was not found'; end if;

  select b.available into v_previous
  from public.wallet_balances b
  where b.wallet_id = v_wallet_id and b.asset_code = v_asset_code
  for update;
  if not found then v_previous := 0; end if;

  insert into public.wallet_balances (wallet_id, asset_code, available, locked)
  values (v_wallet_id, v_asset_code, p_amount, 0)
  on conflict (wallet_id, asset_code)
  do update set available = excluded.available, updated_at = now()
  returning available, locked into v_available, v_locked;

  if v_available <> v_previous then
    v_reference_id := gen_random_uuid();
    insert into public.ledger_entries (
      wallet_id, asset_code, entry_type, direction, amount, balance_after,
      reference_type, reference_id, description, actor_user_id
    ) values (
      v_wallet_id, v_asset_code, 'ADMIN_ADJUSTMENT',
      case when v_available > v_previous then 'CREDIT' else 'DEBIT' end,
      abs(v_available - v_previous), v_available, 'ADMIN_ADJUSTMENT', v_reference_id,
      'Administrator adjustment of available simulated balance', v_admin
    );

    insert into public.notifications (user_id, type, title, body)
    values (
      p_user_id, 'ADMIN_BALANCE_ADJUSTED', 'Balance updated',
      'An administrator updated your simulated ' || v_asset_code || ' available balance.'
    );
  end if;

  return jsonb_build_object(
    'assetCode', v_asset_code,
    'assetName', (select name from public.assets where code = v_asset_code),
    'available', v_available::text,
    'locked', v_locked::text
  );
end;
$$;

revoke all on function public.admin_user_balances(uuid) from public, anon;
revoke all on function public.admin_set_user_balance(uuid, text, numeric) from public, anon;
grant execute on function public.admin_user_balances(uuid) to authenticated;
grant execute on function public.admin_set_user_balance(uuid, text, numeric) to authenticated;
