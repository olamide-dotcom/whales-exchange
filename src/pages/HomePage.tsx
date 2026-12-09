import { ArrowDownToLine, ArrowUpFromLine, ChartCandlestick, CircleUserRound, RefreshCw, WalletCards } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../services/AuthContext'
import { fmtChange, fmtPrice, getTicker, getTickers, TRACKED_MARKETS } from '../services/marketFeed'
import { useLiveMarketTick } from '../services/useLiveTick'
import { useWalletSummary } from '../services/useWalletSummary'
import { unrealizedFuturesPnl } from '../services/tradingEngine'

const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80'

export default function HomePage() {
  useLiveMarketTick()
  const { user } = useAuth()
  const { summary, loading, error, refresh } = useWalletSummary()
  const balances = summary?.wallets.flatMap((wallet) => wallet.balances.map((balance) => ({ ...balance, walletType: wallet.walletType }))) ?? []
  const walletValue = balances.reduce((sum, balance) => {
    const quantity = Number(balance.available) + Number(balance.locked)
    return sum + quantity * (balance.assetCode === 'USDT' ? 1 : getTicker(balance.assetCode)?.price ?? 0)
  }, 0)
  const futuresPnl = unrealizedFuturesPnl()
  const totalValue = walletValue + futuresPnl
  const availableUsdt = balances.filter((balance) => balance.assetCode === 'USDT').reduce((sum, balance) => sum + Number(balance.available), 0)
  const markets = getTickers()
  const gainers = [...markets].sort((a, b) => b.change - a.change).slice(0, 4)

  return (
    <div className="space-y-6">
      <section className={`${panel} flex flex-wrap items-center justify-between gap-5 bg-gradient-to-r from-amber-400/10 to-yellow-500/5`}>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Signed in as {user?.email}</p>
          <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">Your account dashboard</h1>
          <p className="mt-3 text-sm text-slate-500">Estimated portfolio value</p>
          <p className="mt-1 text-3xl font-black text-amber-600 dark:text-amber-300">{loading ? 'Loading...' : `$${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT`}</p>
          <p className="mt-1 text-xs text-slate-500">Available USDT: {loading ? '...' : `$${availableUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</p>
          <p className={`mt-1 text-xs ${futuresPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>Unrealized futures PnL: {loading ? '...' : `${futuresPnl >= 0 ? '+' : ''}$${futuresPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/wallet/deposit" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-bold text-slate-950"><ArrowDownToLine size={16} /> Request deposit</Link>
          <Link to="/wallet/withdraw" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"><ArrowUpFromLine size={16} /> Withdraw funds</Link>
          <button onClick={() => void refresh()} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"><RefreshCw size={15} /> Refresh</button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { title: 'Spot trading', text: 'Place market and limit orders.', path: '/trade', icon: ChartCandlestick },
          { title: 'Futures trading', text: 'Open and manage leveraged positions.', path: '/futures', icon: ChartCandlestick },
          { title: 'Account details', text: 'Save your personal profile information.', path: '/profile', icon: CircleUserRound },
        ].map((item) => <Link key={item.title} to={item.path} className={`${panel} group transition hover:border-amber-400`}><item.icon size={19} className="text-amber-500" /><h2 className="mt-4 font-bold text-slate-900 dark:text-white">{item.title}</h2><p className="mt-1 text-sm text-slate-500">{item.text}</p></Link>)}
      </div>

      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Market overview</h2><p className="mt-1 text-xs text-slate-500">Reference prices only · updated when available</p></div>
          <Link to="/markets" className="text-sm font-semibold text-amber-600 dark:text-amber-400">All markets</Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {gainers.map((ticker) => (
            <Link key={ticker.symbol} to={`/trade?symbol=${encodeURIComponent(ticker.symbol)}`} className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
              <div><p className="font-bold text-slate-900 dark:text-white">{TRACKED_MARKETS.find((market) => market.symbol === ticker.symbol)?.name ?? ticker.symbol}</p><p className="text-xs text-slate-500">{ticker.symbol}/USDT</p></div>
              <div className="text-right"><p className="font-semibold text-slate-900 dark:text-white">{fmtPrice(ticker.price)}</p><p className={`text-xs font-medium ${ticker.change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{fmtChange(ticker.change)}</p></div>
            </Link>
          ))}
          {gainers.length === 0 && <p className="text-sm text-slate-500">Loading market data...</p>}
        </div>
      </section>

      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent wallet activity</h2><p className="mt-1 text-xs text-slate-500">Deposit requests remain pending until reviewed.</p></div>
          <Link to="/wallet" className="inline-flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400"><WalletCards size={16} /> Wallet</Link>
        </div>
        <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
          {summary?.activity.slice(0, 5).map((activity) => (
            <div key={activity.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div><p className="font-semibold text-slate-800 dark:text-slate-100">{activity.type === 'DEPOSIT' ? 'Deposit request' : 'Withdrawal'} · {activity.assetCode}</p><p className="text-xs text-slate-500">{new Date(activity.createdAt).toLocaleString()}</p></div>
              <div className="flex items-center gap-3"><div className="text-right"><span className="font-medium text-slate-800 dark:text-slate-200">{Number(activity.amount).toLocaleString('en-US', { maximumFractionDigits: 8 })}</span>{activity.reviewNote && <p className="max-w-56 text-xs text-slate-500">{activity.reviewNote}</p>}</div><span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase ${activity.status === 'PENDING' ? 'bg-amber-500/10 text-amber-500' : activity.status === 'REJECTED' ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>{activity.status}</span></div>
            </div>
          ))}
          {!loading && (!summary || summary.activity.length === 0) && <p className="py-5 text-sm text-slate-500">Wallet activity will appear here.</p>}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-xl shadow-slate-950/10 sm:p-7">
        <div className="relative">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-400">Spot · Futures · Earn</p>
              <p className="mt-4 text-sm text-slate-400">Estimated account balance</p>
              <p className="mt-1 text-3xl font-black tracking-tight sm:text-5xl">{loading ? '—' : `$${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} <span className="text-base font-bold text-slate-400">USDT</span></p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
                <span className="text-slate-400">Available <b className="ml-1 text-slate-100">${availableUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></span>
                <span className={futuresPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{futuresPnl >= 0 ? '+' : ''}${futuresPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PnL</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 lg:flex">
              <Link to="/wallet/deposit" className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl bg-amber-400 px-3 text-xs font-black text-slate-950 lg:min-w-24"><ArrowDownToLine size={18} /> Deposit</Link>
              <Link to="/wallet/withdraw" className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-bold text-white lg:min-w-24"><ArrowUpFromLine size={18} /> Withdraw</Link>
              <button onClick={() => void refresh()} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-bold text-white lg:min-w-24"><RefreshCw size={18} /> Refresh</button>
            </div>
          </div>
        </div>
      </section>

      <p className="text-center text-xs leading-5 text-slate-500">Balances and trade activity shown here do not represent real funds. Cryptocurrency transfers are not processed or verified on this site.</p>
    </div>
  )
}
