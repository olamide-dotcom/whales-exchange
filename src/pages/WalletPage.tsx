import { ArrowDown, ArrowUp, CreditCard, Send } from 'lucide-react'
import { walletBalances } from '../data/mockData'

export default function WalletPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Wallet</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Portfolio overview</h1>
            <div className="mt-5 flex items-end gap-3">
              <span className="text-4xl font-black text-slate-900 dark:text-white">$856,420.78</span>
              <span className="mb-1 text-sm font-semibold text-emerald-500">+8.43%</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { label: 'Available balance', value: '$324,180.24' },
              { label: 'Today P&L', value: '+$12,460.10' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{stat.label}</p>
                <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {walletBalances.map((asset) => (
          <div key={asset.asset} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white">{asset.asset}</span>
              <span className="text-xs font-semibold text-emerald-500">{asset.change}</span>
            </div>
            <div className="mt-4">
              <p className="text-xl font-black text-slate-900 dark:text-white">{asset.balance}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">≈ {asset.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Wallet actions</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Deposit', icon: ArrowDown, tone: 'emerald' },
              { label: 'Withdraw', icon: ArrowUp, tone: 'rose' },
              { label: 'Transfer', icon: Send, tone: 'amber' },
              { label: 'Card', icon: CreditCard, tone: 'slate' },
            ].map((action) => (
              <button key={action.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left dark:border-slate-700 dark:bg-slate-950">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${action.tone === 'emerald' ? 'bg-emerald-500/10 text-emerald-500' : action.tone === 'rose' ? 'bg-rose-500/10 text-rose-500' : action.tone === 'amber' ? 'bg-amber-500/10 text-amber-500' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
                  <action.icon size={18} />
                </div>
                <p className="mt-3 font-semibold text-slate-900 dark:text-white">{action.label}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Asset allocation</h2>
          <div className="mt-4 flex h-40 items-end gap-2">
            {[42, 58, 66, 74, 52, 48].map((bar, idx) => (
              <div key={idx} className="flex-1 rounded-t-xl bg-gradient-to-t from-amber-500 to-yellow-400" style={{ height: `${bar}%` }} />
            ))}
          </div>
          <div className="mt-4 flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>BTC</span>
            <span>ETH</span>
            <span>USDT</span>
            <span>SOL</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent transactions</h2>
          <button className="text-sm font-medium text-amber-500">View all</button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/80 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Asset</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {[
                { type: 'Deposit', asset: 'USDT', amount: '+$3,500.00', status: 'Completed', date: '2026-11-16' },
                { type: 'Trade', asset: 'BTC/USDT', amount: '-0.12 BTC', status: 'Completed', date: '2026-11-15' },
                { type: 'Withdraw', asset: 'ETH', amount: '-2.15 ETH', status: 'Pending', date: '2026-11-14' },
              ].map((item) => (
                <tr key={`${item.type}-${item.date}`} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{item.type}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.asset}</td>
                  <td className="px-4 py-3 text-slate-800 dark:text-slate-100">{item.amount}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase ${item.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{item.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
