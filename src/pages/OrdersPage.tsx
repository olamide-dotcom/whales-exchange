import { Search } from 'lucide-react'

export default function OrdersPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Orders</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Order management</h1>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
            <Search size={16} className="text-slate-500" />
            <input className="bg-transparent text-sm outline-none placeholder:text-slate-400" placeholder="Search orders" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {['Open orders', 'Order history', 'Trade history', 'P2P orders'].map((tab, index) => (
          <button key={tab} className={`rounded-xl px-4 py-3 text-sm font-semibold ${index === 0 ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900' : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`}>
            {tab}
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
              {[
                { pair: 'BTC/USDT', type: 'Limit', side: 'Buy', price: '$68,420.90', amount: '0.25 BTC', status: 'Open', time: '10:42:13' },
                { pair: 'ETH/USDT', type: 'Market', side: 'Sell', price: '$3,540.12', amount: '1.20 ETH', status: 'Filled', time: '09:10:22' },
                { pair: 'SOL/USDT', type: 'Stop', side: 'Buy', price: '$174.12', amount: '85 SOL', status: 'Triggered', time: '08:16:09' },
              ].map((order) => (
                <tr key={`${order.pair}-${order.time}`} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{order.pair}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{order.type}</td>
                  <td className={`px-4 py-3 font-medium ${order.side === 'Buy' ? 'text-emerald-500' : 'text-rose-500'}`}>{order.side}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{order.price}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{order.amount}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase ${order.status === 'Open' ? 'bg-amber-500/10 text-amber-500' : order.status === 'Filled' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-500/10 text-slate-500'}`}>{order.status}</span></td>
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
