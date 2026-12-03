import { ArrowRight, CircleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fmtPrice, getTickers, TRACKED_MARKETS } from '../services/marketFeed'
import { useLiveTick } from '../services/useLiveTick'

export default function BuyCryptoPage() {
  useLiveTick()
  const markets = getTickers().slice(0, 4)

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Buy crypto</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Funding your practice account</h1>
      </header>

      <section className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
        <div className="flex items-start gap-3 text-amber-600 dark:text-amber-300">
          <CircleAlert className="mt-0.5 shrink-0" size={19} />
          <div>
            <h2 className="font-bold">Fiat purchases are not connected</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">This simulator has no card processor or bank transfer provider. You can submit a simulated crypto deposit request and an administrator can approve it to update your practice balance.</p>
            <Link to="/wallet/deposit" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-bold text-slate-950">Go to deposit request <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Current practice prices</h2>
        <p className="mt-1 text-sm text-slate-500">Prices follow the market simulator and any account-specific admin setting.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {markets.map((ticker) => (
            <div key={ticker.symbol} className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
              <div><p className="font-bold text-slate-900 dark:text-white">{TRACKED_MARKETS.find((market) => market.symbol === ticker.symbol)?.name}</p><p className="text-xs text-slate-500">{ticker.pair}</p></div>
              <p className="font-semibold text-slate-900 dark:text-white">{fmtPrice(ticker.price)}</p>
            </div>
          ))}
          {markets.length === 0 && <p className="text-sm text-slate-500">Loading market prices...</p>}
        </div>
      </section>
    </div>
  )
}
