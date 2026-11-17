import { Search, SlidersHorizontal, Star } from 'lucide-react'
import { marketRows } from '../data/mockData'
import { MarketTable } from '../components/MarketTable'

export default function MarketsPage() {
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
            <input className="w-48 bg-transparent text-sm outline-none placeholder:text-slate-400" placeholder="Search market" />
          </div>
          <button className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <SlidersHorizontal size={16} />
            Filters
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        {['Overview', 'Spot', 'Futures', 'New Listings', 'Trending', 'Watchlist'].map((tab, index) => (
          <button
            key={tab}
            className={`rounded-xl px-4 py-3 text-sm font-semibold ${
              index === 0
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {[
          { label: 'Market Cap', value: '$2.74T', change: '+3.1%' },
          { label: '24h Volume', value: '$95.4B', change: '+7.8%' },
          { label: 'BTC Dominance', value: '52.8%', change: '+0.4%' },
          { label: 'Favorites', value: '18 Assets', change: '+3' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
            <div className="mt-3 flex items-end justify-between">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</span>
              <span className="text-xs font-semibold text-emerald-500">{stat.change}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Star size={15} className="text-amber-500" />
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Favorites</span>
          </div>
          <button className="text-sm font-medium text-amber-500">Manage Watchlist</button>
        </div>
        <MarketTable rows={marketRows} />
      </div>
    </div>
  )
}
