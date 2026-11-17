import { Activity, CandlestickChart, Clock3 } from 'lucide-react'
import { orderBook, recentTrades } from '../data/mockData'

export default function TradePage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-sm font-bold text-slate-900">B</div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">BTC/USDT</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Bitcoin / Tether</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <div className="rounded-xl bg-emerald-500/10 px-3 py-2 text-emerald-500">+2.84% Today</div>
            <div className="rounded-xl border border-slate-200 px-3 py-2 text-slate-700 dark:border-slate-700 dark:text-slate-200">Last: $68,420.90</div>
            <div className="rounded-xl border border-slate-200 px-3 py-2 text-slate-700 dark:border-slate-700 dark:text-slate-200">24H Vol: $31.2B</div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_0.8fr_0.7fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <CandlestickChart size={16} />
                <span>1D</span>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">4H</span>
                <span>1W</span>
                <span>1M</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Activity size={16} />
                <span>Indicators</span>
                <span>Tools</span>
              </div>
            </div>

            <div className="h-80 rounded-2xl bg-gradient-to-b from-slate-50 to-white p-3 dark:from-slate-950/60 dark:to-slate-900">
              <div className="flex h-full items-end gap-1.5">
                {[20, 28, 22, 33, 47, 35, 51, 45, 63, 58, 72, 80, 69, 82, 96, 88, 102, 97, 108, 112].map((bar, idx) => (
                  <span
                    key={idx}
                    className={bar > 90 ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}
                    style={{ height: `${bar}%`, width: '100%' }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white">Order book</h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">BTC/USDT</span>
              </div>
              <div className="space-y-2">
                {orderBook.map((book, idx) => (
                  <div key={`${book.price}-${idx}`} className="flex items-center justify-between text-xs">
                    <span className={book.side === 'sell' ? 'text-rose-500' : 'text-emerald-500'}>{book.price}</span>
                    <span className="text-slate-500 dark:text-slate-400">{book.size}</span>
                    <span className="text-slate-500 dark:text-slate-400">{book.total}</span>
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
                {recentTrades.map((trade) => (
                  <div key={trade.time} className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">{trade.time}</span>
                    <span className={trade.side === 'buy' ? 'text-emerald-500' : 'text-rose-500'}>{trade.price}</span>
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
              <button className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-100">Buy</button>
              <button className="px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">Sell</button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Available</span>
                <span>1.842 BTC</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <input className="w-full bg-transparent text-xl font-bold text-slate-900 outline-none dark:text-white" value="0.25" readOnly />
                <span className="rounded-lg bg-slate-200 px-2 py-1 text-xs font-semibold dark:bg-slate-800 dark:text-slate-100">BTC</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Price</span>
                <span>USDT</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <input className="w-full bg-transparent text-xl font-bold text-slate-900 outline-none dark:text-white" value="68,420.90" readOnly />
                <span className="rounded-lg bg-slate-200 px-2 py-1 text-xs font-semibold dark:bg-slate-800 dark:text-slate-100">USDT</span>
              </div>
            </div>

            <div className="flex gap-2">
              {['25%', '50%', '75%', '100%'].map((percent) => (
                <button key={percent} className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
                  {percent}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-950">
              <div className="flex items-center justify-between"><span>Estimated fee</span><span>0.08%</span></div>
              <div className="mt-2 flex items-center justify-between"><span>Total</span><span>$17,105.23</span></div>
            </div>

            <button className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 px-4 py-3.5 text-sm font-bold text-white shadow-sm">
              Buy BTC
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <h3 className="font-bold text-slate-900 dark:text-white">Open orders</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-emerald-500/5 p-3">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">Buy BTC</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">1.4 BTC</p>
                </div>
                <span className="text-emerald-500">Open</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-rose-500/5 p-3">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">Sell ETH</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">0.8 ETH</p>
                </div>
                <span className="text-rose-500">Pending</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <h3 className="font-bold text-slate-900 dark:text-white">Market stats</h3>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between"><span>24h high</span><span>$68,900.15</span></div>
              <div className="flex items-center justify-between"><span>24h low</span><span>$66,320.40</span></div>
              <div className="flex items-center justify-between"><span>Funding</span><span>0.0100%</span></div>
              <div className="flex items-center justify-between"><span>Turnover</span><span>$8.2B</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
