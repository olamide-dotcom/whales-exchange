// Account trading state is loaded from the authenticated server session.
import { apiRequest } from './api'
import { getTicker, getTickers } from './marketFeed'

export type SpotOrder = {
  id: string
  pair: string
  symbol: string
  side: 'buy' | 'sell'
  type: 'market' | 'limit'
  price: number
  amount: number
  filled: number
  status: 'open' | 'filled' | 'cancelled'
  time: number
}

export type Position = {
  id: string
  symbol: string
  side: 'long' | 'short'
  leverage: number
  margin: number
  entryPrice: number
  size: number
  tp?: number
  sl?: number
  time: number
}

export type EngineState = {
  usdt: number
  balances: Record<string, number>
  spotOrders: SpotOrder[]
  positions: Position[]
  trades: SpotOrder[]
}

const EMPTY_STATE: EngineState = { usdt: 0, balances: {}, spotOrders: [], positions: [], trades: [] }
let state = EMPTY_STATE
const listeners = new Set<() => void>()
let lastMarketSync = 0
let marketSyncActive = false
let accountEpoch = 0

function emit() {
  listeners.forEach((listener) => listener())
}

function setState(next: EngineState) {
  state = next
  emit()
}

export function subscribeEngine(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getEngine(): EngineState {
  return state
}

export function clearEngine() {
  accountEpoch += 1
  state = EMPTY_STATE
  emit()
}

export async function refreshEngine() {
  const requestEpoch = accountEpoch
  try {
    const nextState = await apiRequest<EngineState>('/trading/state')
    if (requestEpoch === accountEpoch) setState(nextState)
    return true
  } catch {
    if (requestEpoch === accountEpoch) setState(EMPTY_STATE)
    return false
  }
}

export async function placeSpotOrder(input: {
  symbol: string
  side: 'buy' | 'sell'
  type: 'market' | 'limit'
  amount: number
  limitPrice?: number
}): Promise<{ ok: boolean; message: string }> {
  const ticker = getTicker(input.symbol)
  if (!ticker) return { ok: false, message: 'Market price is not available yet' }
  if (!(input.amount > 0)) return { ok: false, message: 'Enter an amount' }

  try {
    const result = await apiRequest<{ ok: boolean; message: string }>('/trading/orders', {
      method: 'POST',
      body: JSON.stringify({
        symbol: input.symbol,
        side: input.side.toUpperCase(),
        orderType: input.type.toUpperCase(),
        amount: input.amount,
        price: input.type === 'market' ? ticker.price : input.limitPrice ?? ticker.price,
      }),
    })
    await refreshEngine()
    return result
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Order could not be placed' }
  }
}

export async function cancelSpotOrder(id: string) {
  try {
    await apiRequest(`/trading/orders/${encodeURIComponent(id)}`, { method: 'DELETE' })
    await refreshEngine()
  } catch {
    // The order list is refreshed on the next page update if the request fails.
  }
}

export function onTick() {
  const now = Date.now()
  if (marketSyncActive || now - lastMarketSync < 1400) return
  lastMarketSync = now
  marketSyncActive = true
  const requestEpoch = accountEpoch
  const prices = Object.fromEntries(getTickers().map((ticker) => [ticker.symbol, ticker.price]))
  apiRequest<EngineState>('/trading/market-tick', {
    method: 'POST',
    body: JSON.stringify({ prices }),
  })
    .then((nextState) => { if (requestEpoch === accountEpoch) setState(nextState) })
    .catch(() => undefined)
    .finally(() => { marketSyncActive = false })
}

export async function openPosition(input: {
  symbol: string
  side: 'long' | 'short'
  leverage: number
  margin: number
  tp?: number
  sl?: number
}): Promise<{ ok: boolean; message: string }> {
  const ticker = getTicker(input.symbol)
  if (!ticker) return { ok: false, message: 'Market price is not available yet' }
  try {
    const result = await apiRequest<{ ok: boolean; message: string }>('/trading/positions', {
      method: 'POST',
      body: JSON.stringify({
        symbol: input.symbol,
        side: input.side.toUpperCase(),
        leverage: input.leverage,
        margin: input.margin,
        price: ticker.price,
        takeProfit: input.tp,
        stopLoss: input.sl,
      }),
    })
    await refreshEngine()
    return result
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Position could not be opened' }
  }
}

export async function closePosition(id: string): Promise<{ ok: boolean; message: string }> {
  const position = state.positions.find((item) => item.id === id)
  const ticker = position ? getTicker(position.symbol) : undefined
  if (!position || !ticker) return { ok: false, message: 'Position or market price not found' }
  try {
    const result = await apiRequest<{ ok: boolean; message: string }>(`/trading/positions/${encodeURIComponent(id)}/close`, {
      method: 'POST',
      body: JSON.stringify({ price: ticker.price }),
    })
    await refreshEngine()
    return result
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Position could not be closed' }
  }
}

export function positionPnl(position: Position, mark: number): number {
  return position.side === 'long'
    ? (mark - position.entryPrice) * position.size
    : (position.entryPrice - mark) * position.size
}

export function positionLiquidationPrice(position: Position): number {
  if (position.size <= 0) return position.entryPrice
  const maintenanceRate = 0.005
  const marginPerUnit = position.margin / position.size
  return position.side === 'long'
    ? Math.max(0, (position.entryPrice - marginPerUnit) / (1 - maintenanceRate))
    : (position.entryPrice + marginPerUnit) / (1 + maintenanceRate)
}

export function unrealizedFuturesPnl(): number {
  return state.positions.reduce((total, position) => {
    const ticker = getTicker(position.symbol)
    return total + positionPnl(position, ticker?.price ?? position.entryPrice)
  }, 0)
}

export function portfolioValue(): number {
  let value = state.usdt
  Object.entries(state.balances).forEach(([symbol, amount]) => {
    const ticker = getTicker(symbol)
    if (ticker) value += amount * ticker.price
  })
  state.spotOrders.filter((order) => order.status === 'open').forEach((order) => {
    if (order.side === 'buy') value += order.amount * order.price * (1 + 0.0008)
    else value += order.amount * (getTicker(order.symbol)?.price ?? order.price)
  })
  state.positions.forEach((position) => {
    const ticker = getTicker(position.symbol)
    value += position.margin + positionPnl(position, ticker?.price ?? position.entryPrice)
  })
  return value
}
