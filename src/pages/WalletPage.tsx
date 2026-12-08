import { ArrowDown, ArrowUp, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLiveMarketTick } from '../services/useLiveTick'
import { getTicker, fmtPrice } from '../services/marketFeed'
import { useWalletSummary } from '../services/useWalletSummary'
import { unrealizedFuturesPnl } from '../services/tradingEngine'

const money = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function WalletPage() {
  useLiveMarketTick()
  const { summary, loading, error, refresh } = useWalletSummary()
  const balances = summary?.wallets.flatMap((wallet) => wallet.balances.map((balance) => ({ ...balance, walletType: wallet.walletType }))) ?? []
  const walletValue = balances.reduce((total, balance) => {
    const amount = Number(balance.available) + Number(balance.locked)
    const price = balance.assetCode === 'USDT' ? 1 : getTicker(balance.assetCode)?.price ?? 0
    return total + amount * price
  }, 0)
  const futuresPnl = unrealizedFuturesPnl()
  const totalValue = walletValue + futuresPnl
  const availableUsdt = balances.filter((balance) => balance.assetCode === 'USDT').reduce((sum, balance) => sum + Number(balance.available), 0)

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Account wallet</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Portfolio overview</h1>
            <div className="mt-5 flex items-end gap-3">
              <span className="text-4xl font-black text-slate-900 dark:text-white">{loading ? '—' : `$${money(totalValue)}`}</span>
              <span className="mb-1 text-sm font-semibold text-amber-600 dark:text-amber-400">Portfolio value</span>
            </div>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Your wallet balance refreshes automatically.</p>
            <p className={`mt-1 text-xs ${futuresPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>Unrealized futures PnL: {loading ? '—' : `${futuresPnl >= 0 ? '+' : ''}$${money(futuresPnl)}`}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Available USDT</p>
              <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{loading ? '—' : `$${money(availableUsdt)}`}</p>
            </div>
            <button onClick={() => void refresh()} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
              <RefreshCw size={16} /> Refresh balance
            </button>
          </div>
        </div>
      </section>

      {error && <div role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-500">{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {balances.map((balance) => {
          const available = Number(balance.available)
          const locked = Number(balance.locked)
          const price = balance.assetCode === 'USDT' ? 1 : getTicker(balance.assetCode)?.price ?? 0
          return (
            <article key={`${balance.walletType}-${balance.assetCode}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex items-center justify-between"><span className="font-bold text-slate-900 dark:text-white">{balance.assetCode}</span><span className="text-xs text-slate-500">{balance.walletType}</span></div>
              <p className="mt-4 text-xl font-black text-slate-900 dark:text-white">{(available + locked).toLocaleString('en-US', { maximumFractionDigits: 8 })}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">≈ ${money((available + locked) * price)}{price > 1 && ` · ${fmtPrice(price)}`}</p>
              {locked > 0 && <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">{locked.toLocaleString('en-US', { maximumFractionDigits: 8 })} locked</p>}
            </article>
          )
        })}
        {!loading && balances.length === 0 && <p className="text-sm text-slate-500">No asset balances yet.</p>}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Wallet actions</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link to="/wallet/deposit" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-amber-400 dark:border-slate-700 dark:bg-slate-950">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500"><ArrowDown size={18} /></span>
            <span className="mt-3 block font-semibold text-slate-900 dark:text-white">Deposit</span>
            <span className="mt-1 block text-xs text-slate-500">Deposit address details</span>
          </Link>
          <Link to="/wallet/withdraw" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-amber-400 dark:border-slate-700 dark:bg-slate-950">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-500/10 text-rose-500"><ArrowUp size={18} /></span>
            <span className="mt-3 block font-semibold text-slate-900 dark:text-white">Withdraw funds</span>
            <span className="mt-1 block text-xs text-slate-500">Withdrawal details</span>
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent transactions</h2><span className="text-xs text-slate-500">Last 20</span></div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/80 dark:text-slate-400"><tr><th className="px-4 py-3">Type</th><th className="px-4 py-3">Asset</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th></tr></thead>
            <tbody>
              {summary?.activity.map((activity) => (
                <tr key={activity.id} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{activity.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{activity.assetCode}</td>
                  <td className="px-4 py-3 text-slate-800 dark:text-slate-100">{Number(activity.amount).toLocaleString('en-US', { maximumFractionDigits: 8 })}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase ${activity.status === 'PENDING' ? 'bg-amber-500/10 text-amber-500' : activity.status === 'REJECTED' ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>{activity.status}</span>{activity.reviewNote && <p className="mt-1 max-w-48 text-xs text-slate-500">{activity.reviewNote}</p>}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(activity.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {(!summary || summary.activity.length === 0) && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Your deposits and withdrawals will appear here.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
