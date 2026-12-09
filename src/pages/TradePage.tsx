import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Activity, CandlestickChart, Clock3 } from 'lucide-react'
import {
  buildOrderBook,
  buildTape,
  fmtChange,
  fmtCompact,
  fmtPrice,
  getTicker,
  getSourceLabel,
  TRACKED_MARKETS,
  type BookLevel,
  type TapeTrade,
} from '../services/marketFeed'
import { getEngine, placeSpotOrder, subscribeEngine, cancelSpotOrder, portfolioValue } from '../services/tradingEngine'
import { useLiveMarketTick } from '../services/useLiveTick'

const FEE_RATE = 0.0008

export default function TradePage() {
  const [searchParams] = useSearchParams()
  const tick = useLiveMarketTick()
  const [, force] = useState(0)
  const [symbol, setSymbol] = useState(() => {
    const requested = searchParams.get('symbol')?.toUpperCase()
    return TRACKED_MARKETS.some((market) => market.symbol === requested) ? requested! : 'BTC'
  })
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [orderType, setOrderType] = useState<'market' | 'limit'>('market')
  const [amount, setAmount] = useState('0.25')
  const [limitPrice, setLimitPrice] = useState('')
  const [flash, setFlash] = useState<{ ok: boolean; message: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [book, setBook] = useState<BookLevel[]>([])
  const [tape, setTape] = useState<TapeTrade[]>([])
  const [candles, setCandles] = useState<number[]>([])
  const [timeframe, setTimeframe] = useState('1m')

  useEffect(() => {
    const requested = searchParams.get('symbol')?.toUpperCase()
    if (TRACKED_MARKETS.some((market) => market.symbol === requested)) setSymbol(requested!)
  }, [searchParams])

  useEffect(() => subscribeEngine(() => force((n) => n + 1)), [])

  const ticker = getTicker(symbol)
  const engine = getEngine()
  const price = ticker?.price ?? 0

  // refresh derived book / tape / candles around the live price
  useEffect(() => {
    if (price <= 0) return
    const id = window.setTimeout(() => {
      setBook(buildOrderBook(price))
      setTape(buildTape(price, 7))
      setCandles((prev) => {
        const next = prev.length ? [...prev.slice(1), price] : Array.from({ length: 20 }, (_, i) => price * (0.97 + i * 0.0015))
        return next
      })
    }, 0)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, Math.round(price * 100)])

  useEffect(() => {
    if (!flash) return
    const id = window.setTimeout(() => setFlash(null), 3500)
    return () => window.clearTimeout(id)
  }, [flash])

  const amtNum = parseFloat(amount) || 0
  const effectivePrice = orderType === 'market' ? price : parseFloat(limitPrice) || price
  const total = amtNum * effectivePrice
  const fee = total * FEE_RATE
  const available = side === 'buy' ? engine.usdt : (engine.balances[symbol] ?? 0)
  const maxAmt = side === 'buy'
    ? engine.usdt / (effectivePrice > 0 ? effectivePrice * (1 + FEE_RATE) : 1)
    : (engine.balances[symbol] ?? 0)

  const candleMax = useMemo(() => Math.max(...candles, 1), [candles])
  const openOrders = engine.spotOrders.filter((o) => o.symbol === symbol && o.status === 'open')

  async function submit() {
    setSubmitting(true)
    try {
      const result = await placeSpotOrder({
        symbol,
        side,
        type: orderType,
        amount: amtNum,
        limitPrice: parseFloat(limitPrice) || undefined,
      })
      setFlash(result)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-sm font-bold text-slate-900">
              {symbol.slice(0, 1)}
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">{ticker?.pair ?? 'BTC/USDT'}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {TRACKED_MARKETS.find((m) => m.symbol === symbol)?.name} / Tether
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TRACKED_MARKETS.slice(0, 6).map((m) => {
              const t = getTicker(m.symbol)
              const active = m.symbol === symbol
              return (
                <button
                  key={m.symbol}
                  onClick={() => setSymbol(m.symbol)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${active
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                >
                  {m.symbol} <span className="opacity-70">{t ? fmtPrice(t.price) : '—'}</span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <div className={`rounded-xl px-3 py-2 font-semibold ${(ticker?.change ?? 0) >= 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
              {fmtChange(ticker?.change ?? 0)} Today
            </div>
            <div className="rounded-xl border border-slate-200 px-3 py-2 text-slate-700 dark:border-slate-700 dark:text-slate-200">Last: {fmtPrice(price)}</div>
            <div className="rounded-xl border border-slate-200 px-3 py-2 text-slate-700 dark:border-slate-700 dark:text-slate-200">24H Vol: {fmtCompact(ticker?.volume ?? 0)}</div>
            <div className="rounded-xl bg-slate-900 px-3 py-2 text-[10px] font-bold tracking-wider text-emerald-400 dark:bg-white dark:text-emerald-600">
              Reference prices
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_0.8fr_0.7fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <CandlestickChart size={16} />
                <span>Realtime</span>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{getSourceLabel()}</span>
                <div className="ml-1 flex gap-1">{['1m','5m','15m','1h','4h'].map((frame) => <button key={frame} onClick={() => setTimeframe(frame)} className={`rounded-md px-2 py-1 text-[10px] font-bold ${timeframe === frame ? 'bg-amber-400 text-slate-950' : 'text-slate-500'}`}>{frame}</button>)}</div>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Activity size={16} />
                <span>{TRACKED_MARKETS.find((m) => m.symbol === symbol)?.name}</span>
                <span>H: {fmtPrice(ticker?.high ?? 0)}</span>
                <span>L: {fmtPrice(ticker?.low ?? 0)}</span>
              </div>
            </div>

            <div className="h-80 rounded-2xl bg-gradient-to-b from-slate-50 to-white p-3 dark:from-slate-950/60 dark:to-slate-900">
              <div className="flex h-full items-end gap-1.5">
                {candles.map((value, idx) => {
                  const prev = candles[idx - 1] ?? value
                  const up = value >= prev
                  return (
                    <span
                      key={idx}
                      className={up ? 'bg-emerald-500' : 'bg-rose-500'}
                      style={{ height: `${Math.max(4, (value / candleMax) * 100)}%`, width: '100%' }}
                    />
                  )
                })}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white">Order book</h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">{ticker?.pair}</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
                  <span>Price</span><span>Size</span><span>Total</span>
                </div>
                {book.map((lvl, idx) => (
                  <div key={`${lvl.side}-${idx}`} className="flex items-center justify-between text-xs">
                    <span className={lvl.side === 'sell' ? 'text-rose-500' : 'text-emerald-500'}>{lvl.price.toFixed(lvl.price >= 1000 ? 2 : 4)}</span>
                    <span className="text-slate-500 dark:text-slate-400">{lvl.size.toFixed(3)}</span>
                    <span className="text-slate-500 dark:text-slate-400">{lvl.total.toFixed(3)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white">Recent trades</h3>
                <Clock3 size={14} className="text-slate-500" />
              </div>
              <div className="space-y-2">
                {tape.map((trade, idx) => (
                  <div key={`${trade.time}-${idx}`} className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">{trade.time}</span>
                    <span className={trade.side === 'buy' ? 'text-emerald-500' : 'text-rose-500'}>{trade.price.toFixed(2)}</span>
                    <span className="text-slate-500 dark:text-slate-400">{trade.size}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white">Spot trade</h3>
            <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['buy', 'sell'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSide(s)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${side === s
                      ? s === 'buy'
                        ? 'bg-emerald-500 text-white'
                        : 'bg-rose-500 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                    }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['market', 'limit'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setOrderType(t)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${orderType === t ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Available</span>
                <span>{available.toLocaleString('en-US', { maximumFractionDigits: 6 })} {side === 'buy' ? 'USDT' : symbol}</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <input
                  className="w-full bg-transparent text-xl font-bold text-slate-900 outline-none dark:text-white"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                  inputMode="decimal"
                />
                <span className="rounded-lg bg-slate-200 px-2 py-1 text-xs font-semibold dark:bg-slate-800 dark:text-slate-100">{symbol}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Price</span>
                <span>{orderType === 'market' ? 'Live market' : 'Limit price'} · USDT</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                {orderType === 'market' ? (
                  <span className="text-xl font-bold text-slate-900 dark:text-white">{price ? price.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'}</span>
                ) : (
                  <input
                    className="w-full bg-transparent text-xl font-bold text-slate-900 outline-none dark:text-white"
                    value={limitPrice}
                    onChange={(e) => setLimitPrice(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder={price.toFixed(2)}
                    inputMode="decimal"
                  />
                )}
                <span className="rounded-lg bg-slate-200 px-2 py-1 text-xs font-semibold dark:bg-slate-800 dark:text-slate-100">USDT</span>
              </div>
            </div>

            <div className="flex gap-2">
              {[25, 50, 75, 100].map((percent) => (
                <button
                  key={percent}
                  onClick={() => {
                    const precision = maxAmt > 100 ? 2 : 6
                    const scale = 10 ** precision
                    const value = Math.floor((maxAmt * percent / 100) * scale) / scale
                    setAmount(value.toFixed(precision))
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  {percent}%
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-950">
              <div className="flex items-center justify-between"><span>Estimated fee</span><span>{fee.toFixed(2)} USDT</span></div>
              <div className="mt-2 flex items-center justify-between"><span>Total</span><span>{total ? `$${total.toFixed(2)}` : '—'}</span></div>
            </div>

            {flash && (
              <div className={`rounded-xl px-3 py-2 text-xs font-semibold ${flash.ok ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                {flash.message}
              </div>
            )}

            <button
              onClick={submit}
              disabled={submitting}
              className={`w-full rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm ${side === 'buy' ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : 'bg-gradient-to-r from-rose-500 to-rose-400'
                }`}
            >
              {submitting ? 'Submitting…' : side === 'buy' ? `Buy ${symbol}` : `Sell ${symbol}`}
            </button>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Portfolio: ${portfolioValue().toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>
              <span className="text-xs text-slate-400">Saved to your account</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">Open orders</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">{openOrders.length} active</span>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              {openOrders.length === 0 && <p className="text-xs text-slate-400">No open {symbol} orders. Limit orders fill automatically when the live price crosses your level.</p>}
              {openOrders.map((order) => (
                <div key={order.id} className={`flex items-center justify-between rounded-xl p-3 ${order.side === 'buy' ? 'bg-emerald-500/5' : 'bg-rose-500/5'}`}>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{side === 'buy' ? 'Buy' : 'Sell'} {order.symbol}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{order.amount} @ {order.price.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={order.side === 'buy' ? 'text-emerald-500' : 'text-rose-500'}>Open</span>
                    <button onClick={() => cancelSpotOrder(order.id)} className="text-xs text-slate-400 underline">Cancel</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <h3 className="font-bold text-slate-900 dark:text-white">Market stats</h3>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between"><span>24h high</span><span>{fmtPrice(ticker?.high ?? 0)}</span></div>
              <div className="flex items-center justify-between"><span>24h low</span><span>{fmtPrice(ticker?.low ?? 0)}</span></div>
              <div className="flex items-center justify-between"><span>24h open</span><span>{fmtPrice(ticker?.open ?? 0)}</span></div>
              <div className="flex items-center justify-between"><span>24h volume</span><span>{fmtCompact(ticker?.volume ?? 0)}</span></div>
              <div className="flex items-center justify-between"><span>Tick count</span><span className="text-emerald-500">#{tick}</span></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <h3 className="font-bold text-slate-900 dark:text-white">Recent fills</h3>
            <div className="mt-4 space-y-3 text-sm">
              {engine.trades.slice(0, 4).map((trade) => (
                <div key={trade.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{trade.side === 'buy' ? 'Bought' : 'Sold'} {trade.symbol}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{trade.amount} @ {trade.price.toFixed(2)}</p>
                  </div>
                  <span className={trade.side === 'buy' ? 'text-emerald-500' : 'text-rose-500'}>
                    {new Date(trade.time).toLocaleTimeString('en-GB')}
                  </span>
                </div>
              ))}
              {engine.trades.length === 0 && <p className="text-xs text-slate-400">Your executed trades will appear here.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
