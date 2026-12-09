// Real-time market feed: streams live prices from Binance public WebSockets and
// falls back to a local random-walk simulator whenever the network is unavailable.

export type Ticker = {
  symbol: string // e.g. 'BTC'
  pair: string // e.g. 'BTC/USDT'
  stream: string // e.g. 'btcusdt'
  price: number
  marketPrice: number
  open: number // 24h open, used for change %
  high: number
  low: number
  volume: number // quote volume in USDT
  change: number // % vs open
  prevPrice: number
  lastUpdate: number
}

export const TRACKED_MARKETS = [
  { symbol: 'BTC', name: 'Bitcoin', base: 68420.9 },
  { symbol: 'ETH', name: 'Ethereum', base: 3540.12 },
  { symbol: 'SOL', name: 'Solana', base: 174.12 },
  { symbol: 'BNB', name: 'BNB', base: 603.74 },
  { symbol: 'XRP', name: 'XRP', base: 0.63 },
  { symbol: 'ADA', name: 'Cardano', base: 0.74 },
  { symbol: 'DOGE', name: 'Dogecoin', base: 0.183 },
  { symbol: 'AVAX', name: 'Avalanche', base: 32.44 },
] as const

type Listener = () => void
const listeners = new Set<Listener>()

const tickers = new Map<string, Ticker>()
let userPriceOverrides: Record<string, number> = {}
let userPriceAnchors: Record<string, number> = {}
let overridePositions: Record<string, number> = {}
let ws: WebSocket | null = null
let simTimer: number | null = null
let reconnectTimer: number | null = null
let started = false
let usingSimulator = false

export function getSourceLabel(): 'LIVE · Binance' | 'SIMULATED FEED' {
  return usingSimulator ? 'SIMULATED FEED' : 'LIVE · Binance'
}

export function isLive(): boolean {
  return !usingSimulator
}

function initTicker(symbol: string, base: number): Ticker {
  const drift = base * 0.01
  const displayedPrice = userPriceOverrides[symbol] ?? base
  const open = base - drift * (Math.random() * 2 - 1)
  return {
    symbol,
    pair: `${symbol}/USDT`,
    stream: `${symbol.toLowerCase()}usdt`,
    price: displayedPrice,
    marketPrice: base,
    open,
    high: base + drift,
    low: base - drift,
    volume: 1e9 + Math.random() * 3e10,
    change: ((displayedPrice - open) / open) * 100,
    prevPrice: displayedPrice,
    lastUpdate: Date.now(),
  }
}

export function getTicker(symbol: string): Ticker | undefined {
  return tickers.get(symbol)
}

export function getTickers(): Ticker[] {
  return Array.from(tickers.values())
}

export function applyUserPriceOverrides(overrides: Record<string, number>) {
  userPriceOverrides = Object.fromEntries(
    Object.entries(overrides).filter(([symbol, price]) =>
      TRACKED_MARKETS.some((market) => market.symbol === symbol) && Number.isFinite(price) && price > 0,
    ),
  )
  userPriceAnchors = { ...userPriceOverrides }
  overridePositions = { ...userPriceOverrides }
  tickers.forEach((ticker) => {
    const anchor = userPriceAnchors[ticker.symbol]
    if (anchor) {
      ticker.prevPrice = ticker.price
      ticker.price = anchor
      ticker.marketPrice = anchor
      ticker.change = ((anchor - ticker.open) / ticker.open) * 100
    } else {
      ticker.prevPrice = ticker.price
      ticker.price = ticker.marketPrice
    }
    ticker.lastUpdate = Date.now()
  })
  emit()
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function emit() {
  listeners.forEach((fn) => fn())
}

function applyPrice(symbol: string, price: number, prev?: number) {
  const t = tickers.get(symbol)
  if (!t || !Number.isFinite(price) || price <= 0) return

  const anchor = userPriceAnchors[symbol]
  if (anchor) {
    const current = overridePositions[symbol] ?? anchor
    const floor = anchor * 0.90
    const ceiling = anchor * 1.30
    const distanceFromAnchor = (current - anchor) / anchor
    const meanPull = -distanceFromAnchor * 0.0025
    const randomMove = (Math.random() - 0.5) * 0.004
    const next = Math.max(floor, Math.min(ceiling, current * (1 + meanPull + randomMove)))

    t.prevPrice = prev ?? t.price
    t.marketPrice = price
    t.price = next
    overridePositions[symbol] = next
    t.high = Math.max(t.high, next)
    t.low = Math.min(t.low, next)
  } else {
    t.prevPrice = prev ?? t.price
    t.marketPrice = price
    t.price = price
    t.high = Math.max(t.high, price)
    t.low = Math.min(t.low, price)
  }

  t.change = ((t.price - t.open) / t.open) * 100
  t.lastUpdate = Date.now()
}

function connectWebSocket() {
  const streams = TRACKED_MARKETS.map((m) => `${m.symbol.toLowerCase()}usdt@ticker`).join('/')
  try {
    ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`)
  } catch {
    startSimulator()
    return
  }

  ws.onopen = () => {
    usingSimulator = false
    if (simTimer !== null) {
      window.clearInterval(simTimer)
      simTimer = null
    }
    emit()
  }

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data as string)
      const d = msg.data ?? msg
      if (!d || !d.s) return
      const streamBase = String(d.s).replace(/USDT$/i, '')
      const tracked = TRACKED_MARKETS.find((m) => m.symbol === streamBase)
      if (!tracked) return
      const prev = tickers.get(tracked.symbol)?.price
      applyPrice(tracked.symbol, parseFloat(d.c), prev)
      const t = tickers.get(tracked.symbol)
      if (t) {
        if (d.h) t.high = parseFloat(d.h)
        if (d.l) t.low = parseFloat(d.l)
        if (d.q) t.volume = parseFloat(d.q)
        if (d.o) t.open = parseFloat(d.o)
        t.change = ((t.price - t.open) / t.open) * 100
      }
      emit()
    } catch {
      /* ignore malformed frames */
    }
  }

  ws.onerror = () => ws?.close()
  ws.onclose = () => {
    if (!started) return
    startSimulator()
    reconnectTimer = window.setTimeout(() => {
      connectWebSocket()
    }, 5000)
  }
}

function startSimulator() {
  if (usingSimulator) return
  usingSimulator = true
  if (simTimer !== null) window.clearInterval(simTimer)
  simTimer = window.setInterval(() => {
    tickers.forEach((t) => {
      const volatility = t.marketPrice * 0.0009
      const next = Math.max(t.marketPrice + (Math.random() - 0.5) * 2 * volatility, t.marketPrice * 0.5)
      applyPrice(t.symbol, next)
      t.volume += volatility * 5000
    })
    emit()
  }, 1200)
}

export function startMarketFeed() {
  if (started) return
  started = true
  TRACKED_MARKETS.forEach((m) => tickers.set(m.symbol, initTicker(m.symbol, m.base)))
  if (typeof WebSocket !== 'undefined') {
    connectWebSocket()
    // If Binance is unreachable, the simulator keeps numbers moving immediately.
    window.setTimeout(() => {
      if (!usingSimulator && ws && ws.readyState !== WebSocket.OPEN) startSimulator()
    }, 4000)
  } else {
    startSimulator()
  }
}

export function stopMarketFeed() {
  started = false
  ws?.close()
  ws = null
  if (simTimer !== null) window.clearInterval(simTimer)
  simTimer = null
  if (reconnectTimer !== null) window.clearTimeout(reconnectTimer)
  reconnectTimer = null
}

// ---- formatting helpers shared by all pages ----

export function fmtPrice(price: number): string {
  if (price >= 1000) return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (price >= 1) return `$${price.toFixed(3)}`
  return `$${price.toFixed(price < 0.001 ? 6 : 4)}`
}

export function fmtCompact(value: number): string {
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`
  if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export function fmtChange(change: number): string {
  return `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`
}

// ---- simulated order book + trade tape around the live price ----

export type BookLevel = { price: number; size: number; total: number; side: 'buy' | 'sell' }
export type TapeTrade = { time: string; price: number; size: number; side: 'buy' | 'sell' }

export function buildOrderBook(mid: number): BookLevel[] {
  const levels: BookLevel[] = []
  const step = mid * 0.0002
  let askTotal = 0
  let bidTotal = 0
  for (let i = 5; i >= 1; i--) {
    const price = mid + step * i
    const size = 0.4 + Math.random() * 2.2
    askTotal += size
    levels.push({ price, size, total: askTotal, side: 'sell' })
  }
  for (let i = 1; i <= 4; i++) {
    const price = mid - step * i
    const size = 0.4 + Math.random() * 2.2
    bidTotal += size
    levels.push({ price, size, total: bidTotal, side: 'buy' })
  }
  return levels
}

export function buildTape(mid: number, count = 6): TapeTrade[] {
  const now = new Date()
  const out: TapeTrade[] = []
  for (let i = 0; i < count; i++) {
    const t = new Date(now.getTime() - i * 3000)
    out.push({
      time: t.toLocaleTimeString('en-GB'),
      price: mid * (1 + (Math.random() - 0.5) * 0.0004),
      size: +(0.01 + Math.random() * 0.5).toFixed(3),
      side: Math.random() > 0.5 ? 'buy' : 'sell',
    })
  }
  return out
}
