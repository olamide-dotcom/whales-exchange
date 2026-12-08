import { rpc, selectRows } from './supabase'

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function requestBody(init: RequestInit) {
  if (!init.body || typeof init.body !== 'string') return {} as Record<string, unknown>
  try { return JSON.parse(init.body) as Record<string, unknown> } catch { return {} as Record<string, unknown> }
}

function methodOf(init: RequestInit) { return (init.method ?? 'GET').toUpperCase() }

function unsupported(path: string): never {
  void path
  throw new ApiError('This action is currently unavailable.', 404)
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const [pathname, queryString = ''] = path.split('?', 2)
  const method = methodOf(init)
  const body = requestBody(init)

  try {
    if (method === 'GET' && pathname === '/wallets/summary') return await rpc<T>('wallet_summary')
    if (method === 'GET' && pathname === '/wallets/deposit-addresses') return await rpc<T>('deposit_addresses')
    if (method === 'GET' && pathname === '/wallets/deposit-addresses/setup-status') {
      const assetCode = new URLSearchParams(queryString).get('assetCode')
      if (!assetCode) throw new ApiError('Choose a coin to continue.', 400)
      return await rpc<T>('wallet_setup_status', { p_asset_code: assetCode })
    }
    if (method === 'GET' && pathname === '/markets/price-overrides') return await rpc<T>('price_overrides')
    if (method === 'POST' && pathname === '/wallets/deposit-addresses/setup-requests') {
      return await rpc<T>('request_wallet_setup', { p_asset_code: body.assetCode })
    }
    if (method === 'POST' && pathname === '/wallets/deposits/request') {
      return await rpc<T>('request_deposit', { p_asset_code: body.assetCode, p_network: body.network, p_amount: body.amount, p_tx_hash: body.txHash ?? null })
    }
    if (method === 'POST' && pathname === '/wallets/withdrawals/simulate') {
      return await rpc<T>('simulate_withdrawal', { p_asset_code: body.assetCode, p_amount: body.amount, p_destination: body.destination })
    }

    if (method === 'GET' && pathname === '/users/me') {
      const rows = await selectRows<Array<Record<string, unknown>>>('profiles', 'select=id,email,status,kyc_status,account_level,created_at,phone,full_name,country,date_of_birth,residential_address&limit=1')
      const profile = rows[0]
      if (!profile) throw new ApiError('Your account profile is not available.', 404)
      return {
        id: profile.id,
        email: profile.email,
        status: profile.status,
        kycStatus: profile.kyc_status,
        accountLevel: profile.account_level,
        createdAt: profile.created_at,
        phone: profile.phone,
        profiles: {
          fullName: profile.full_name,
          country: profile.country,
          dateOfBirth: profile.date_of_birth,
          residentialAddress: profile.residential_address,
        },
      } as T
    }
    if (method === 'PATCH' && pathname === '/users/me/profile') {
      return await rpc<T>('save_profile', {
        p_full_name: body.fullName, p_phone: body.phone, p_country: body.country,
        p_date_of_birth: body.dateOfBirth, p_residential_address: body.residentialAddress,
      })
    }

    if (method === 'GET' && pathname === '/admin/summary') return await rpc<T>('admin_summary')
    if (method === 'GET' && pathname === '/admin/deposits/pending') return await rpc<T>('admin_pending_deposits')
    if (method === 'GET' && pathname === '/admin/wallet-setup-requests') return await rpc<T>('admin_wallet_setup_requests')
    if (method === 'GET' && pathname === '/admin/users') {
      const search = new URLSearchParams(queryString).get('search') ?? ''
      return await rpc<T>('admin_users', { p_search: search })
    }

    const decisionMatch = pathname.match(/^\/admin\/deposits\/([^/]+)\/decision$/)
    if (method === 'POST' && decisionMatch) {
      return await rpc<T>('admin_decide_deposit', { p_deposit_id: decodeURIComponent(decisionMatch[1]), p_decision: body.decision, p_note: body.note ?? '' })
    }
    const adminAddressesMatch = pathname.match(/^\/admin\/users\/([^/]+)\/deposit-addresses$/)
    if (method === 'GET' && adminAddressesMatch) return await rpc<T>('admin_user_addresses', { p_user_id: decodeURIComponent(adminAddressesMatch[1]) })
    if (method === 'PUT' && adminAddressesMatch) {
      return await rpc<T>('admin_set_deposit_address', {
        p_user_id: decodeURIComponent(adminAddressesMatch[1]), p_asset_code: body.assetCode,
        p_network: body.network, p_address: body.address,
      })
    }
    const adminBalancesMatch = pathname.match(/^\/admin\/users\/([^/]+)\/balances$/)
    if (method === 'GET' && adminBalancesMatch) return await rpc<T>('admin_user_balances', { p_user_id: decodeURIComponent(adminBalancesMatch[1]) })
    const adminBalanceMatch = pathname.match(/^\/admin\/users\/([^/]+)\/balances\/([^/]+)$/)
    if (method === 'PUT' && adminBalanceMatch) {
      return await rpc<T>('admin_set_user_balance', {
        p_user_id: decodeURIComponent(adminBalanceMatch[1]), p_asset_code: decodeURIComponent(adminBalanceMatch[2]), p_amount: body.amount,
      })
    }
    const adminPricesMatch = pathname.match(/^\/admin\/users\/([^/]+)\/price-overrides$/)
    if (method === 'GET' && adminPricesMatch) return await rpc<T>('admin_user_prices', { p_user_id: decodeURIComponent(adminPricesMatch[1]) })
    const adminPriceMatch = pathname.match(/^\/admin\/users\/([^/]+)\/price-overrides\/([^/]+)$/)
    if (method === 'PUT' && adminPriceMatch) {
      return await rpc<T>('admin_set_user_price', {
        p_user_id: decodeURIComponent(adminPriceMatch[1]), p_asset_code: decodeURIComponent(adminPriceMatch[2]), p_price: body.price,
      })
    }
    if (method === 'DELETE' && adminPriceMatch) {
      return await rpc<T>('admin_clear_user_price', {
        p_user_id: decodeURIComponent(adminPriceMatch[1]), p_asset_code: decodeURIComponent(adminPriceMatch[2]),
      })
    }

    if (method === 'GET' && pathname === '/trading/state') return await rpc<T>('trading_state')
    if (method === 'POST' && pathname === '/trading/orders') {
      return await rpc<T>('place_spot_order', {
        p_symbol: body.symbol, p_side: body.side, p_order_type: body.orderType, p_amount: body.amount, p_price: body.price,
      })
    }
    const cancelOrderMatch = pathname.match(/^\/trading\/orders\/([^/]+)$/)
    if (method === 'DELETE' && cancelOrderMatch) return await rpc<T>('cancel_spot_order', { p_order_id: decodeURIComponent(cancelOrderMatch[1]) })
    if (method === 'POST' && pathname === '/trading/market-tick') return await rpc<T>('market_tick', { p_prices: body.prices ?? {} })
    if (method === 'POST' && pathname === '/trading/positions') {
      return await rpc<T>('open_futures_position', {
        p_symbol: body.symbol, p_side: body.side, p_leverage: body.leverage, p_margin: body.margin,
        p_price: body.price, p_take_profit: body.takeProfit ?? null, p_stop_loss: body.stopLoss ?? null,
      })
    }
    const closePositionMatch = pathname.match(/^\/trading\/positions\/([^/]+)\/close$/)
    if (method === 'POST' && closePositionMatch) {
      return await rpc<T>('close_futures_position', { p_position_id: decodeURIComponent(closePositionMatch[1]), p_price: body.price })
    }

    return unsupported(pathname)
  } catch (caught) {
    if (caught instanceof ApiError) throw caught
    const message = caught instanceof Error ? caught.message : 'Supabase request failed'
    const status = caught !== null && typeof caught === 'object' && 'status' in caught && typeof (caught as { status?: unknown }).status === 'number'
      ? (caught as { status: number }).status
      : 500
    if (status === 404 && /PGRST202|wallet_setup_status/i.test(message)) {
      throw new ApiError('Deposit wallet setup is not installed in Supabase yet. Run supabase/migrations/20261205000000_wallet_setup_on_demand.sql in the Supabase SQL Editor, then retry.', 503)
    }
    throw new ApiError(message, status)
  }
}
