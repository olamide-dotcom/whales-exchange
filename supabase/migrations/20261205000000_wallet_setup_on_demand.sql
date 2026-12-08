create or replace function public.deposit_addresses()
returns jsonb language sql stable security definer set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'assetCode', d.asset_code,
        'assetName', a.name,
        'network', d.network,
        'address', d.address,
        'updatedAt', d.updated_at
      ) order by d.asset_code, d.network
    ),
    '[]'::jsonb
  )
  from public.deposit_addresses d
  join public.assets a on a.code = d.asset_code
  join public.wallet_setup_requests r
    on r.user_id = d.user_id
   and r.asset_code = d.asset_code
   and r.status = 'READY'
  where d.user_id = auth.uid()
$$;

create or replace function public.wallet_setup_status(p_asset_code text)
returns text language plpgsql stable security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(p_asset_code));
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if not exists (select 1 from public.assets where code = v_code) then raise exception 'Unsupported asset'; end if;

  if exists (
    select 1
    from public.wallet_setup_requests r
    join public.deposit_addresses d on d.user_id = r.user_id and d.asset_code = r.asset_code
    where r.user_id = v_uid and r.asset_code = v_code and r.status = 'READY'
  ) then
    return 'READY';
  end if;

  if exists (
    select 1 from public.wallet_setup_requests
    where user_id = v_uid and asset_code = v_code and status = 'PENDING'
  ) then
    return 'PENDING';
  end if;

  return 'NONE';
end;
$$;

create or replace function public.request_wallet_setup(p_asset_code text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(p_asset_code));
  v_req public.wallet_setup_requests;
  v_previous_status text;
  v_has_address boolean;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if not exists (select 1 from public.assets where code = v_code) then raise exception 'Unsupported asset'; end if;

  select status into v_previous_status
  from public.wallet_setup_requests
  where user_id = v_uid and asset_code = v_code;

  select exists (
    select 1 from public.deposit_addresses
    where user_id = v_uid and asset_code = v_code
  ) into v_has_address;

  insert into public.wallet_setup_requests (user_id, asset_code, status, completed_at)
  values (
    v_uid,
    v_code,
    case when v_has_address then 'READY' else 'PENDING' end,
    case when v_has_address then now() else null end
  )
  on conflict (user_id, asset_code) do update set
    status = excluded.status,
    requested_at = case
      when wallet_setup_requests.status = 'PENDING' and excluded.status = 'PENDING'
        then wallet_setup_requests.requested_at
      else now()
    end,
    completed_at = excluded.completed_at
  returning * into v_req;

  if v_req.status = 'PENDING' and v_previous_status is distinct from 'PENDING' then
    insert into public.notifications (user_id, type, title, body)
    select p.id, 'WALLET_SETUP', 'Wallet setup needed',
      (select email from public.profiles where id = v_uid) || ' needs a ' || v_code || ' deposit address.'
    from public.profiles p where p.is_admin;
  end if;

  return jsonb_build_object(
    'id', v_req.id,
    'status', v_req.status,
    'assetCode', v_code,
    'message', case when v_req.status = 'READY'
      then 'Your deposit wallet is ready.'
      else 'Your deposit wallet is being prepared.'
    end
  );
end;
$$;

drop policy if exists "users read own addresses" on public.deposit_addresses;
create policy "users read ready own addresses" on public.deposit_addresses
for select to authenticated
using (
  public.is_exchange_admin()
  or (
    user_id = auth.uid()
    and exists (
      select 1 from public.wallet_setup_requests r
      where r.user_id = deposit_addresses.user_id
        and r.asset_code = deposit_addresses.asset_code
        and r.status = 'READY'
    )
  )
);

revoke all on function public.wallet_setup_status(text) from public, anon;
grant execute on function public.wallet_setup_status(text) to authenticated;

notify pgrst, 'reload schema';
