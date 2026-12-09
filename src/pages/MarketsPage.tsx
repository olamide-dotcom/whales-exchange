import { Search } from 'lucide-react'
import { MarketTable } from '../components/MarketTable'
import { fmtChange, fmtCompact, fmtPrice, getSourceLabel, getTickers, isLive, TRACKED_MARKETS } from '../services/marketFeed'
import { useLiveTick } from '../services/useLiveTick'
import { useState } from 'react'

export default function MarketsPage() {
  useLiveTick()
  const [query, setQuery] = useState('')

  const rows = getTickers().map((t) => ({
    pair: t.pair,
    name: TRACKED_MARKETS.find((m) => m.symbol === t.symbol)?.name ?? t.symbol,
    price: fmtPrice(t.price),
    change: fmtChange(t.change),
    volume: fmtCompact(t.volume),
    high: fmtPrice(t.high),
    low: fmtPrice(t.low),
    color: (t.change >= 0 ? 'emerald' : 'rose') as 'emerald' | 'rose',
  })).filter((row) => `${row.name} ${row.pair}`.toLowerCase().includes(query.toLowerCase()))
  const tickers = getTickers()
  const averageChange = tickers.length ? tickers.reduce((sum, ticker) => sum + ticker.change, 0) / tickers.length : 0
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Markets</p>
          <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Cryptocurrency markets</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
            <Search size={16} className="text-slate-500" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-48 bg-transparent text-sm outline-none placeholder:text-slate-400" placeholder="Search market" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Tracked markets', value: String(tickers.length), detail: 'USDT pairs' },
          { label: 'Pricing', value: 'Reference prices', detail: 'For reference only' },
          { label: 'Tracked 24h quote volume', value: fmtCompact(tickers.reduce((sum, ticker) => sum + ticker.volume, 0)), detail: 'Across displayed pairs' },
          { label: 'Average 24h change', value: fmtChange(averageChange), detail: 'Across displayed pairs' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
            <div className="mt-3 flex items-end justify-between">
              <span className="text-lg font-bold text-slate-900 dark:text-white">{stat.value}</span>
              <span className="text-xs text-slate-500">{stat.detail}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">Available USDT markets</h2>
        <MarketTable rows={rows} />
        <p className="mt-3 flex items-center justify-end gap-2 text-xs text-slate-400">
          <span className={`h-2 w-2 animate-pulse rounded-full ${isLive() ? 'bg-emerald-500' : 'bg-amber-500'}`} /> {getSourceLabel()} · {isLive() ? 'streaming public market data' : 'local fallback feed'}
        </p>
      </div>
    </div>
  )
}
