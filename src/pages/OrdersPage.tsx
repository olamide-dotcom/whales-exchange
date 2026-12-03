import { Search } from 'lucide-react'
import { useState } from 'react'
import { getEngine } from '../services/tradingEngine'
import { useEngineTick } from '../services/useLiveTick'

export default function OrdersPage() {
  const [tab, setTab] = useState(0)
  const [query, setQuery] = useState('')
  useEngineTick() // re-render on every engine change
  const engine = getEngine()

  const openOrders = engine.spotOrders.filter((o) => o.status === 'open').map((o) => ({
    pair: o.pair, type: o.type === 'market' ? 'Market' : 'Limit', side: o.side === 'buy' ? 'Buy' : 'Sell',
    price: `$${o.price.toFixed(2)}`, amount: `${o.amount} ${o.symbol}`, status: 'Open',
    time: new Date(o.time).toLocaleTimeString('en-GB'),
  }))
  const orderHistory = engine.spotOrders.filter((o) => o.status !== 'open').map((o) => ({
    pair: o.pair, type: o.type === 'market' ? 'Market' : 'Limit', side: o.side === 'buy' ? 'Buy' : 'Sell',
    price: `$${o.price.toFixed(2)}`, amount: `${o.amount} ${o.symbol}`, status: o.status === 'filled' ? 'Filled' : 'Cancelled',
    time: new Date(o.time).toLocaleTimeString('en-GB'),
  }))
  const tradeHistory = engine.trades.map((t) => ({
    pair: t.pair, type: 'Market', side: t.side === 'buy' ? 'Buy' : 'Sell',
    price: `$${t.price.toFixed(2)}`, amount: `${t.amount.toFixed(5)} ${t.symbol}`,
    status: t.status === 'cancelled' ? 'Liquidated' : 'Filled',
    time: new Date(t.time).toLocaleTimeString('en-GB'),
  }))
  const p2pOrders: typeof openOrders = []

  const tabs = [openOrders, orderHistory, tradeHistory, p2pOrders]
  const labels = ['Open orders', 'Order history', 'Trade history', 'P2P orders']
  const rows = tabs[tab].filter((r) => r.pair.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Orders</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Order management</h1>
            <p className="mt-1 text-xs font-semibold text-emerald-500">Synced with your simulated account Â· updates on every fill</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
            <Search size={16} className="text-slate-500" />
            <input className="bg-transparent text-sm outline-none placeholder:text-slate-400" placeholder="Search orders" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {labels.map((label, index) => (
          <button
            key={label}
            onClick={() => setTab(index)}
            className={`rounded-xl px-4 py-3 text-sm font-semibold ${tab === index ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900' : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`}
          >
            {label} <span className="opacity-60">({tabs[index].length})</span>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/80 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Pair</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Side</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">{tab === 3 ? 'P2P orders are not available in this simulator.' : 'Nothing here yet. Place a trade and it will show up here.'}</td></tr>
              )}
              {rows.map((order, idx) => (
                <tr key={`${order.pair}-${order.time}-${idx}`} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{order.pair}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{order.type}</td>
                  <td className={`px-4 py-3 font-medium ${order.side === 'Buy' ? 'text-emerald-500' : 'text-rose-500'}`}>{order.side}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{order.price}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{order.amount}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase ${order.status === 'Open' ? 'bg-amber-500/10 text-amber-500' : order.status === 'Filled' ? 'bg-emerald-500/10 text-emerald-500' : order.status === 'Liquidated' ? 'bg-rose-500/10 text-rose-500' : 'bg-slate-500/10 text-slate-500'}`}>{order.status}</span></td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{order.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}


