type MarketRow = {
  pair: string
  name: string
  price: string
  change: string
  volume: string
  cap: string
  high: string
  low: string
  trend: number[]
  color: 'emerald' | 'rose'
}

export function MarketTable({ rows }: { rows: MarketRow[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/80 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Last Price</th>
              <th className="px-4 py-3 font-medium">24h Change</th>
              <th className="px-4 py-3 font-medium">24h High</th>
              <th className="px-4 py-3 font-medium">24h Low</th>
              <th className="px-4 py-3 font-medium">24h Volume</th>
              <th className="px-4 py-3 font-medium">Market Cap</th>
              <th className="px-4 py-3 font-medium">Chart</th>
              <th className="px-4 py-3 font-medium text-right">Trade</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.pair} className="border-t border-slate-200 dark:border-slate-800">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-xs font-bold text-slate-900">
                      {row.name.slice(0, 1)}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{row.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{row.pair}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{row.price}</td>
                <td className={`px-4 py-3 font-medium ${row.color === 'emerald' ? 'text-emerald-500' : 'text-rose-500'}`}>{row.change}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.high}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.low}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.volume}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.cap}</td>
                <td className="px-3 py-3">
                  <div className="flex h-10 items-end gap-1">
                    {row.trend.map((value, index) => (
                      <span
                        key={`${row.pair}-${index}`}
                        className={`w-1.5 rounded-full ${row.color === 'emerald' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                        style={{ height: `${Math.max(12, value)}px` }}
                      />
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button className="rounded-lg border border-amber-400 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-500 hover:bg-amber-400/20">
                    Trade
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
