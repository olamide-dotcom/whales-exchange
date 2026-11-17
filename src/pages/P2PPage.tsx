import { ArrowRightLeft, BadgeCheck, Filter, ShieldCheck } from 'lucide-react'
import { p2pAds } from '../data/mockData'

export default function P2PPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">P2P Trading</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Peer-to-peer marketplace</h1>
          </div>
          <div className="flex gap-3">
            <button className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2 text-sm font-semibold text-slate-900">Buy</button>
            <button className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">Sell</button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1.7fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">P2P Express</h2>
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500">I want to</label>
              <div className="mt-2 flex gap-2">
                <button className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-white">Buy</button>
                <button className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">Sell</button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500">Fiat currency</label>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="font-semibold text-slate-900 dark:text-white">NGN</span>
                <ArrowRightLeft size={15} className="text-slate-500" />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500">Crypto</label>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="font-semibold text-slate-900 dark:text-white">USDT</span>
                <span className="text-sm text-slate-500 dark:text-slate-400">$1.00</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500">Amount</label>
              <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="text-2xl font-black text-slate-900 dark:text-white">₦100,000</span>
              </div>
            </div>

            <button className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-bold text-slate-900">Preview order</button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Marketplace</h2>
              <button className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Filter size={14} /> Filter
              </button>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {['USDT', 'BTC', 'ETH', 'BNB', 'NGN', 'USD', 'EUR', 'GBP'].map((tag) => (
                <button key={tag} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${tag === 'USDT' ? 'bg-amber-500/10 text-amber-500' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                  {tag}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {p2pAds.map((ad) => (
                <div key={ad.name} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-sm font-black text-slate-900">{ad.name.slice(0, 1)}</div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900 dark:text-white">{ad.name}</p>
                          {ad.verified && <BadgeCheck size={16} className="text-emerald-500" />}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{ad.completion} completion · {ad.orders} orders</p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-500">
                      {ad.side === 'Buy' ? 'Buy' : 'Sell'} {ad.asset}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Price</p>
                      <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">₦{ad.price.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Available</p>
                      <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{ad.asset}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Limits</p>
                      <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">{ad.limit}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {ad.methods.map((method) => (
                      <span key={method} className="rounded-full border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">{method}</span>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <ShieldCheck size={15} className="text-emerald-500" /> Trusted merchant
                    </div>
                    <button className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2 text-sm font-bold text-slate-900">Trade</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
