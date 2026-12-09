import { ArrowDown, ArrowUp, History, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLiveMarketTick } from '../services/useLiveTick'
import { getTicker, fmtPrice } from '../services/marketFeed'
import { useWalletSummary } from '../services/useWalletSummary'
import { unrealizedFuturesPnl } from '../services/tradingEngine'
import { useState } from 'react'

const money = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function WalletPage() {
  const [historyOpen, setHistoryOpen] = useState(false)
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
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-white shadow-xl shadow-slate-950/10">
        <div className="grid lg:grid-cols-[1.35fr_0.65fr]">
          <div className="relative p-5 sm:p-7">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(250,204,21,0.16),transparent_32%)]" />
            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-400">Funding · Spot · Futures</p>
                <div className="flex items-center gap-2">
                  <button onClick={() => void refresh()} aria-label="Refresh wallet" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/5 text-slate-300"><RefreshCw size={15} /></button>
                  <button onClick={() => setHistoryOpen((open) => !open)} className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-bold text-slate-300"><History size={15} /> History</button>
                </div>
              </div>
              <h1 className="mt-5 text-sm font-medium text-slate-400">Estimated total assets</h1>
              <p className="mt-1 text-[2.25rem] font-black leading-tight tracking-tight sm:text-5xl">{loading ? '—' : `$${money(totalValue)}`} <span className="text-base font-bold text-slate-400">USDT</span></p>
              <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
                <Link to="/wallet/deposit" className="inline-flex min-w-28 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950"><ArrowDown size={16} /> Deposit</Link>
                <Link to="/wallet/withdraw" className="inline-flex min-w-28 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-bold text-white"><ArrowUp size={16} /> Withdraw</Link>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 border-t border-white/10 lg:grid-cols-1 lg:border-l lg:border-t-0">
            <div className="p-5">
              <p className="text-xs text-slate-400">Available balance</p>
              <p className="mt-2 text-xl font-bold">${loading ? '—' : money(availableUsdt)}</p>
              <p className="mt-1 text-xs text-emerald-400">USDT</p>
            </div>
            <div className="border-l border-white/10 p-5 lg:border-l-0 lg:border-t">
              <p className="text-xs text-slate-400">Unrealized PnL</p>
              <p className={`mt-2 text-xl font-bold ${futuresPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{loading ? '—' : `${futuresPnl >= 0 ? '+' : ''}$${money(futuresPnl)}`}</p>
              <p className="mt-1 text-xs text-slate-500">Futures</p>
            </div>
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
            <article key={`${balance.walletType}-${balance.assetCode}`} className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
              <div className="absolute right-0 top-0 h-16 w-16 rounded-bl-full bg-amber-400/5" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-full bg-slate-950 text-xs font-black text-amber-400 dark:bg-slate-800 dark:text-amber-300">{balance.assetCode.slice(0, 2)}</span><span className="font-bold text-slate-900 dark:text-white">{balance.assetCode}</span></div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">{balance.walletType}</span>
              </div>
              <p className="mt-5 text-2xl font-black tracking-tight text-slate-900 dark:text-white">{(available + locked).toLocaleString('en-US', { maximumFractionDigits: 8 })}</p>
              <div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-500 dark:text-slate-400">≈ ${money((available + locked) * price)}</span>{price > 1 && <span className="text-slate-500">{fmtPrice(price)}</span>}</div>
              <div className="mt-4 grid grid-cols-2 border-t border-slate-100 pt-3 dark:border-slate-800"><div><p className="text-[10px] text-slate-500">Available</p><p className="mt-1 text-xs font-bold text-slate-800 dark:text-slate-200">{available.toLocaleString('en-US', { maximumFractionDigits: 8 })}</p></div><div className="border-l border-slate-100 pl-3 dark:border-slate-800"><p className="text-[10px] text-slate-500">Locked</p><p className="mt-1 text-xs font-bold text-amber-600 dark:text-amber-400">{locked.toLocaleString('en-US', { maximumFractionDigits: 8 })}</p></div></div>
            </article>
          )
        })}
        {!loading && balances.length === 0 && <p className="text-sm text-slate-500">No asset balances yet.</p>}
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
        <div className="space-y-2 md:hidden">
          {summary?.activity.map((activity) => (
            <div key={activity.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{activity.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} · {activity.assetCode}</p><p className="mt-1 text-xs text-slate-500">{new Date(activity.createdAt).toLocaleString()}</p></div>
                <div className="text-right"><p className="text-sm font-black text-slate-800 dark:text-slate-100">{Number(activity.amount).toLocaleString('en-US', { maximumFractionDigits: 8 })}</p><span className={`mt-1 inline-block rounded-full px-2 py-1 text-[9px] font-bold ${activity.status === 'PENDING' ? 'bg-amber-500/10 text-amber-500' : activity.status === 'REJECTED' ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>{activity.status}</span></div>
              </div>
              {activity.reviewNote && <p className="mt-2 text-xs text-slate-500">{activity.reviewNote}</p>}
            </div>
          ))}
          {(!summary || summary.activity.length === 0) && <p className="py-8 text-center text-sm text-slate-500">Your deposits and withdrawals will appear here.</p>}
        </div>
      </section>

      {historyOpen && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Wallet history</h2><p className="mt-1 text-xs text-slate-500">All recent deposits, withdrawals, and administrator adjustments</p></div><button onClick={() => setHistoryOpen(false)} className="text-xs font-bold text-slate-500">Close</button></div>
        <div className="space-y-2">{summary?.activity.map((activity) => <div key={activity.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800"><div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{activity.type.replace('_',' ')} · {activity.assetCode}</p><p className="mt-1 text-xs text-slate-500">{activity.walletType} · {new Date(activity.createdAt).toLocaleString()}</p>{activity.reviewNote && <p className="mt-1 text-xs text-slate-500">{activity.reviewNote}</p>}</div><div className="text-right"><p className="text-sm font-black text-slate-800 dark:text-slate-100">{activity.direction === 'DEBIT' ? '-' : '+'}{Number(activity.amount).toLocaleString('en-US',{maximumFractionDigits:8})}</p><p className="mt-1 text-[10px] font-bold text-slate-500">{activity.status}</p></div></div>)}{(!summary || summary.activity.length === 0) && <p className="py-8 text-center text-sm text-slate-500">No wallet history yet.</p>}</div>
      </section>}
    </div>
  )
}
