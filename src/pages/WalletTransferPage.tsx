import { ArrowRightLeft, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function WalletTransferPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Transfer</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Internal wallet transfer</h1>
          </div>
          <Link to="/wallet" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">Back to wallet</Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">From wallet</label>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-3 dark:border-slate-700 dark:bg-slate-900">
                <span className="font-semibold text-slate-900 dark:text-white">Spot</span>
                <span className="text-sm text-slate-500 dark:text-slate-400">$324,180.24</span>
              </div>
            </div>

            <div className="flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"><ArrowRightLeft size={16} /></div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">To wallet</label>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-3 dark:border-slate-700 dark:bg-slate-900">
                <span className="font-semibold text-slate-900 dark:text-white">Funding</span>
                <span className="text-sm text-slate-500 dark:text-slate-400">Available</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Asset</label>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-3 dark:border-slate-700 dark:bg-slate-900">
                <span className="font-semibold text-slate-900 dark:text-white">USDT</span>
                <span className="text-sm text-slate-500 dark:text-slate-400">Tether</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Amount</label>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-3 dark:border-slate-700 dark:bg-slate-900">
                <span className="text-2xl font-black text-slate-900 dark:text-white">$7,250.00</span>
                <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">USDT</span>
              </div>
            </div>

            <button className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-bold text-slate-900">Review transfer</button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Transfer summary</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between"><span>Network fee</span><span>$0.60</span></div>
            <div className="flex items-center justify-between"><span>Estimated arrival</span><span>Instant</span></div>
            <div className="flex items-center justify-between"><span>Security check</span><span className="text-emerald-500">Passed</span></div>
          </div>

          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-500/5 p-4 text-sm text-emerald-600 dark:border-emerald-500/20 dark:text-emerald-400">
            <div className="flex items-center gap-2"><CheckCircle2 size={16} /> <span className="font-semibold">Preview confirmed</span></div>
            <p className="mt-2">The transfer is ready to submit and will use your internal wallet confirmation flow.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
