import { useState } from 'react'
import { fmtChange, fmtPrice, getTicker, getSourceLabel, TRACKED_MARKETS } from '../services/marketFeed'
import { closePosition, getEngine, openPosition, positionPnl, subscribeEngine } from '../services/tradingEngine'
import { useEffect, useMemo } from 'react'
import { getFuturesHistory, pushFuturesHistory } from '../services/futuresHistory'
import { useLiveMarketTick } from '../services/useLiveTick'

export default function FuturesPage() {
  useLiveMarketTick()
  const [, force] = useState(0)
  const [symbol, setSymbol] = useState('BTC')
  const [marginMode, setMarginMode] = useState<'cross' | 'isolated'>('cross')
  const [leverage, setLeverage] = useState(10)
  const [margin, setMargin] = useState('500')
  const [tp, setTp] = useState('')
  const [sl, setSl] = useState('')
  const [flash, setFlash] = useState<{ ok: boolean; message: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const ticker = getTicker(symbol)
  const engine = getEngine()
  const price = ticker?.price ?? 0
  const marginNum = parseFloat(margin) || 0

  useEffect(() => subscribeEngine(() => force((n) => n + 1)), [])
  useEffect(() => {
    if (price > 0) pushFuturesHistory(symbol, price)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, Math.round(price)])
  useEffect(() => {
    if (!flash) return
    const id = window.setTimeout(() => setFlash(null), 3500)
    return () => window.clearTimeout(id)
  }, [flash])

  const totalUnrealized = useMemo(
    () => engine.positions.reduce((sum, pos) => sum + positionPnl(pos, getTicker(pos.symbol)?.price ?? pos.entryPrice), 0),
    [engine.positions],
  )

  async function submit(side: 'long' | 'short') {
    setSubmitting(true)
    try {
      const result = await openPosition({
        symbol,
        side,
        leverage,
        margin: marginNum,
        tp: parseFloat(tp) || undefined,
        sl: parseFloat(sl) || undefined,
      })
      setFlash(result)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Futures</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">USDⓈ-M Markets</h1>
            <p className="mt-1 text-xs font-semibold text-emerald-500">{getSourceLabel()} · PnL settles against the realtime price</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {TRACKED_MARKETS.slice(0, 6).map((m) => {
              const t = getTicker(m.symbol)
              const active = m.symbol === symbol
              return (
                <button
                  key={m.symbol}
                  onClick={() => setSymbol(m.symbol)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold ${active ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900' : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`}
                >
                  {m.symbol}USDT <span className="opacity-70">{t ? fmtPrice(t.price) : '—'}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{symbol}USDT · Perpetual</p>
              <h2 className={`text-3xl font-black ${ticker && ticker.change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{fmtPrice(price)}</h2>
            </div>
            <div className="text-right">
              <p className={`text-sm font-semibold ${ticker && ticker.change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{fmtChange(ticker?.change ?? 0)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Mark · updates every tick</p>
            </div>
          </div>

          <div className="h-80 rounded-2xl bg-gradient-to-b from-slate-50 to-white p-3 dark:from-slate-950/60 dark:to-slate-900">
            <div className="flex h-full items-end gap-1.5">
              {(getFuturesHistory(symbol) ?? []).map((value, idx, arr) => {
                const prev = arr[idx - 1] ?? value
                const up = value >= prev
                const max = Math.max(...(getFuturesHistory(symbol) ?? [1]))
                return (
                  <span
                    key={idx}
                    className={up ? 'bg-emerald-500' : 'bg-rose-500'}
                    style={{ height: `${Math.max(4, (value / max) * 100)}%`, width: '100%' }}
                  />
                )
              })}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h3 className="font-bold text-slate-900 dark:text-white">Position control</h3>
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">Direction</span>
                <span className="rounded-full bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-500">x{leverage}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button disabled={submitting} onClick={() => submit('long')} className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50">{submitting ? 'Sending…' : 'Long'}</button>
                <button disabled={submitting} onClick={() => submit('short')} className="rounded-lg bg-rose-500 px-3 py-2 text-sm font-bold text-white hover:bg-rose-600 disabled:opacity-50">{submitting ? 'Sending…' : 'Short'}</button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-200">
                <span>Cross / Isolated</span>
                <span className="font-semibold capitalize">{marginMode}</span>
              </div>
              <div className="mt-3 flex gap-2">
                {(['cross', 'isolated'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setMarginMode(mode)}
                    className={`flex-1 rounded-lg px-2 py-2 text-xs font-semibold capitalize ${marginMode === mode ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'border border-slate-200 dark:border-slate-700 dark:text-slate-200'}`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-200">
                <span>Leverage</span>
                <span className="font-semibold">x{leverage}</span>
              </div>
              <input type="range" className="mt-3 w-full accent-amber-500" value={leverage} onChange={(e) => setLeverage(parseInt(e.target.value))} min={1} max={125} />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Margin (USDT)</span>
                <span>Available: {engine.usdt.toFixed(2)}</span>
              </div>
              <input
                className="mt-2 w-full bg-transparent text-xl font-bold text-slate-900 outline-none dark:text-white"
                value={margin}
                onChange={(e) => setMargin(e.target.value.replace(/[^0-9.]/g, ''))}
                inputMode="decimal"
              />
              <p className="mt-1 text-[11px] text-slate-400">Position size ≈ {price > 0 ? ((marginNum * leverage) / price).toFixed(5) : '0'} {symbol}</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
                <p className="text-xs text-slate-500 dark:text-slate-400">Take profit</p>
                <input className="mt-1 w-full bg-transparent font-bold text-slate-900 outline-none dark:text-white" value={tp} onChange={(e) => setTp(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="TP price" inputMode="decimal" />
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
                <p className="text-xs text-slate-500 dark:text-slate-400">Stop loss</p>
                <input className="mt-1 w-full bg-transparent font-bold text-slate-900 outline-none dark:text-white" value={sl} onChange={(e) => setSl(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="SL price" inputMode="decimal" />
              </div>
            </div>

            {flash && (
              <div className={`rounded-xl px-3 py-2 text-xs font-semibold ${flash.ok ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>{flash.message}</div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white">Open positions</h3>
            <div className="text-right text-xs">
              <span className="text-slate-500 dark:text-slate-400">{engine.positions.length} active · </span>
              <span className={`font-semibold ${totalUnrealized >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                Unrealized {totalUnrealized >= 0 ? '+' : ''}{totalUnrealized.toFixed(2)} USDT
              </span>
            </div>
          </div>
          <div className="space-y-3">
            {engine.positions.length === 0 && <p className="text-xs text-slate-400">No open positions. Open a Long or Short above — PnL, TP, SL and liquidation all run against the live price.</p>}
            {engine.positions.map((pos) => {
              const mark = getTicker(pos.symbol)?.price ?? pos.entryPrice
              const pnl = positionPnl(pos, mark)
              const pnlPct = (pnl / pos.margin) * 100
              const liq = pos.side === 'long' ? pos.entryPrice * (1 - 1 / pos.leverage) : pos.entryPrice * (1 + 1 / pos.leverage)
              return (
                <div key={pos.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{pos.symbol}USDT</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {pos.side === 'long' ? 'Long' : 'Short'} · x{pos.leverage} · {pos.size.toFixed(5)} @ {pos.entryPrice.toFixed(2)}
                    </p>
                    {pos.tp && <p className="text-[11px] text-emerald-500">TP {pos.tp.toFixed(2)}</p>}
                    {pos.sl && <p className="text-[11px] text-rose-500">SL {pos.sl.toFixed(2)}</p>}
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {pnl >= 0 ? '+' : ''}{pnl.toFixed(2)} ({pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(1)}%)
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Liq ≈ {liq.toFixed(2)}</p>
                    <button onClick={async () => { const r = await closePosition(pos.id); setFlash(r) }} className="mt-1 text-xs text-slate-400 underline hover:text-slate-600">
                      Close
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h3 className="font-bold text-slate-900 dark:text-white">Closed trades</h3>
          <div className="mt-4 space-y-3">
            {engine.trades.filter((t) => t.id.startsWith('FX-')).slice(0, 6).map((trade) => (
              <div key={trade.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-950">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{trade.side === 'buy' ? 'Closed short' : 'Closed long'} {trade.symbol}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{trade.amount.toFixed(5)} @ {trade.price.toFixed(2)} · {trade.status === 'cancelled' ? 'Liquidated' : trade.status}</p>
                </div>
                <span className="text-xs text-slate-400">{new Date(trade.time).toLocaleTimeString('en-GB')}</span>
              </div>
            ))}
            {engine.trades.filter((t) => t.id.startsWith('FX-')).length === 0 && (
              <p className="text-xs text-slate-400">Closed futures trades (TP/SL hits and liquidations included) will appear here.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
