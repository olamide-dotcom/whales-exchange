import { CreditCard, Landmark, WalletCards } from 'lucide-react'

export default function BuyCryptoPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Buy Crypto</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Easy fiat-to-crypto purchase</h1>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-4 flex flex-wrap gap-2">
            {['Card', 'Bank Transfer', 'Third Party', 'Convert', 'Sell'].map((method, index) => (
              <button key={method} className={`rounded-xl px-3 py-2 text-sm font-semibold ${index === 0 ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900' : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`}>
                {method}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Fiat balance</label>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="text-xl font-bold text-slate-900 dark:text-white">$4,250.00</span>
                <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">USD</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <label className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Buy</label>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="text-xl font-bold text-slate-900 dark:text-white">0.120 BTC</span>
                <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">BTC</span>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
              <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300"><span>Rate</span><span>1 BTC = $68,420.90</span></div>
              <div className="mt-2 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300"><span>Fee</span><span>$18.21</span></div>
              <div className="mt-2 flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white"><span>Total</span><span>$8,210.11</span></div>
            </div>

            <button className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-bold text-slate-900">Continue</button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Payment methods</h2>
            <div className="mt-4 space-y-3">
              {[
                { name: 'Visa / Mastercard', icon: CreditCard },
                { name: 'Bank Transfer', icon: Landmark },
                { name: 'Bank Connect', icon: WalletCards },
              ].map((method) => (
                <div key={method.name} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200"><method.icon size={18} /></div>
                  <span className="font-medium text-slate-700 dark:text-slate-200">{method.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Supported currencies</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {['USD', 'EUR', 'NGN', 'GBP', 'AED', 'JPY'].map((currency) => (
                <span key={currency} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">{currency}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
