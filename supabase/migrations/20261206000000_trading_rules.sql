-- Keep the futures rules aligned with prices and risk shown in the client.

create or replace function public.open_futures_position(
  p_symbol text,
  p_side text,
  p_leverage integer,
  p_margin numeric,
  p_price numeric,
  p_take_profit numeric default null,
  p_stop_loss numeric default null
)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_wallet uuid;
  v_symbol text := upper(trim(p_symbol));
  v_side text := upper(p_side);
  v_price numeric := p_price;
  v_override numeric;
  v_quantity numeric;
  v_balance numeric;
  v_position uuid;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if v_symbol not in ('BTC','ETH','SOL','BNB','XRP','ADA','DOGE','AVAX') then raise exception 'Unsupported market'; end if;
  if v_side not in ('LONG','SHORT') or p_leverage < 1 or p_leverage > 125 or p_margin <= 0 or p_margin > 10000000 or p_price <= 0 or p_price > 1000000000000 then
    raise exception 'Enter valid futures position details';
  end if;
  if p_take_profit is not null and (p_take_profit <= 0 or p_take_profit > 1000000000000) then raise exception 'Enter a valid take profit price'; end if;
  if p_stop_loss is not null and (p_stop_loss <= 0 or p_stop_loss > 1000000000000) then raise exception 'Enter a valid stop loss price'; end if;

  select id into v_wallet from public.wallets where user_id=v_uid and wallet_type='SPOT' and status='ACTIVE';
  if v_wallet is null then raise exception 'Trading wallet was not found'; end if;
  select price into v_override from public.user_asset_prices where user_id=v_uid and asset_code=v_symbol;
  v_price := coalesce(v_override,p_price);

  if v_side='LONG' and ((p_take_profit is not null and p_take_profit <= v_price) or (p_stop_loss is not null and p_stop_loss >= v_price)) then
    raise exception 'For a long position, take profit must be above the entry price and stop loss must be below it';
  end if;
  if v_side='SHORT' and ((p_take_profit is not null and p_take_profit >= v_price) or (p_stop_loss is not null and p_stop_loss <= v_price)) then
    raise exception 'For a short position, take profit must be below the entry price and stop loss must be above it';
  end if;

  v_quantity := p_margin*p_leverage/v_price;
  update public.wallet_balances
     set available=available-p_margin,locked=locked+p_margin,updated_at=now()
   where wallet_id=v_wallet and asset_code='USDT' and available>=p_margin
   returning available into v_balance;
  if not found then raise exception 'Insufficient USDT balance'; end if;

  insert into public.futures_positions(user_id,symbol,side,leverage,margin,entry_price,quantity,take_profit,stop_loss)
  values(v_uid,v_symbol,v_side,p_leverage,p_margin,v_price,v_quantity,nullif(p_take_profit,0),nullif(p_stop_loss,0))
  returning id into v_position;
  insert into public.ledger_entries(wallet_id,asset_code,entry_type,direction,amount,balance_after,reference_type,reference_id,description,actor_user_id)
  values(v_wallet,'USDT','TRADE','DEBIT',p_margin,v_balance,'FUTURES_MARGIN',v_position,'Margin reserved for simulated futures position',v_uid);
  return jsonb_build_object('ok',true,'message',initcap(lower(v_side))||' opened at '||round(v_price,2)::text,'positionId',v_position);
end;
$$;

create or replace function public.close_futures_position(p_position_id uuid,p_price numeric)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_symbol text;
  v_override numeric;
  v_exit_price numeric := p_price;
  v_pnl numeric;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  if p_price <= 0 or p_price > 1000000000000 then raise exception 'Enter a valid market price'; end if;
  select symbol into v_symbol from public.futures_positions where id=p_position_id and user_id=v_uid and status='OPEN';
  if not found then raise exception 'Open position was not found'; end if;
  select price into v_override from public.user_asset_prices where user_id=v_uid and asset_code=v_symbol;
  v_exit_price := coalesce(v_override,p_price);
  v_pnl := public.private_close_futures_position(v_uid,p_position_id,v_exit_price,'Manual close');
  return jsonb_build_object('ok',true,'message','Position closed · PnL '||round(v_pnl,2)::text||' USDT');
end;
$$;

create or replace function public.market_tick(p_prices jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_wallet uuid;
  v_order public.spot_orders;
  v_pos public.futures_positions;
  v_mark numeric;
  v_price numeric;
  v_gross numeric;
  v_fee numeric;
  v_reserve numeric;
  v_asset text;
  v_balance numeric;
  v_pnl numeric;
  v_hit boolean;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;
  select id into v_wallet from public.wallets where user_id=v_uid and wallet_type='SPOT' and status='ACTIVE';

  for v_order in select * from public.spot_orders where user_id=v_uid and status='OPEN' and order_type='LIMIT' for update loop
    v_mark := nullif(p_prices->>v_order.symbol,'')::numeric;
    select price into v_price from public.user_asset_prices where user_id=v_uid and asset_code=v_order.symbol;
    v_mark := coalesce(v_price,v_mark);
    if v_mark is null or v_mark <= 0 then continue; end if;
    if (v_order.side='BUY' and v_mark <= v_order.price) or (v_order.side='SELL' and v_mark >= v_order.price) then
      v_price := v_order.price;
      v_gross := v_order.quantity*v_price;
      v_fee := v_gross*v_order.fee_rate;
      v_asset := case when v_order.side='BUY' then 'USDT' else v_order.symbol end;
      v_reserve := case when v_order.side='BUY' then v_gross+v_fee else v_order.quantity end;
      update public.wallet_balances set locked=locked-v_reserve,updated_at=now()
       where wallet_id=v_wallet and asset_code=v_asset and locked>=v_reserve;
      if not found then continue; end if;
      if v_order.side='BUY' then
        update public.wallet_balances set available=available+v_order.quantity,updated_at=now() where wallet_id=v_wallet and asset_code=v_order.symbol;
      else
        update public.wallet_balances set available=available+(v_gross-v_fee),updated_at=now() where wallet_id=v_wallet and asset_code='USDT';
      end if;
      update public.spot_orders set status='FILLED',remaining_quantity=0,total=v_gross where id=v_order.id;
      insert into public.trades(user_id,symbol,side,product,price,quantity,fee)
      values(v_uid,v_order.symbol,v_order.side,'SPOT',v_price,v_order.quantity,v_fee);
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

    -- Isolated position equity is its reserved margin plus unrealized PnL.
    -- Maintenance margin is 0.5% of the live notional value.
    if v_pos.margin+v_pnl <= v_pos.quantity*v_mark*0.005 then
      perform public.private_close_futures_position(v_uid,v_pos.id,v_mark,'Liquidated');
    end if;
  end loop;

  return public.trading_state();
end;
$$;

revoke all on function public.open_futures_position(text,text,integer,numeric,numeric,numeric,numeric), public.close_futures_position(uuid,numeric), public.market_tick(jsonb) from public, anon;
grant execute on function public.open_futures_position(text,text,integer,numeric,numeric,numeric,numeric), public.close_futures_position(uuid,numeric), public.market_tick(jsonb) to authenticated;

notify pgrst, 'reload schema';
