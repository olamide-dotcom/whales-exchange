import { useMemo, useState, type FormEvent } from 'react'
import { ArrowUpFromLine, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'
import { useWalletSummary } from '../services/useWalletSummary'

const assets = ['USDT', 'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX']

export default function WithdrawPage() {
  const { summary, loading: balanceLoading, refresh } = useWalletSummary()
  const [assetCode, setAssetCode] = useState('USDT')
  const [amount, setAmount] = useState('')
  const [destination, setDestination] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const available = useMemo(() => summary?.wallets.reduce((total, wallet) => {
    const balance = wallet.balances.find((item) => item.assetCode === assetCode)
    return total + Number(balance?.available ?? 0)
  }, 0) ?? 0, [summary, assetCode])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    setSubmitting(true)
    try {
      const result = await apiRequest<{ message: string }>('/wallets/withdrawals/simulate', {
        method: 'POST',
        body: JSON.stringify({ assetCode, amount: Number(amount), destination }),
      })
      await refresh()
      setMessage(result.message)
      setAmount('')
      setDestination('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not complete simulated withdrawal')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Wallet · Simulated</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Withdraw practice funds</h1>
          </div>
          <Link to="/wallet" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">Back to wallet</Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Asset
            <select value={assetCode} onChange={(event) => setAssetCode(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 outline-none dark:border-slate-700 dark:bg-slate-950">
              {assets.map((asset) => <option key={asset} value={asset}>{asset}</option>)}
            </select>
          </label>
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Available</span>
            <span>{balanceLoading ? 'Loading…' : `${available.toLocaleString('en-US', { maximumFractionDigits: 8 })} ${assetCode}`}</span>
          </div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Amount
            <div className="mt-2 flex rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950">
              <input type="number" min="0.00000001" max="10000000" step="0.00000001" required value={amount} onChange={(event) => setAmount(event.target.value)} className="min-w-0 flex-1 rounded-l-xl bg-transparent px-3 py-3 outline-none" placeholder="0.00" />
              <button type="button" onClick={() => setAmount(String(available))} className="px-3 text-xs font-bold text-amber-600">MAX</button>
              <span className="px-3 py-3 text-sm font-semibold text-slate-500">{assetCode}</span>
            </div>
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Destination label
            <input required minLength={3} maxLength={120} value={destination} onChange={(event) => setDestination(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 outline-none dark:border-slate-700 dark:bg-slate-950" placeholder="For example: my practice wallet" />
          </label>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-950">
            <div className="flex items-center justify-between"><span className="text-slate-500">Network</span><span className="font-semibold text-slate-800 dark:text-slate-100">Simulation</span></div>
            <div className="mt-2 flex items-center justify-between"><span className="text-slate-500">Fee</span><span className="font-semibold text-emerald-500">None</span></div>
          </div>
          {message && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400"><CheckCircle2 size={17} />{message}</p>}
          {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{error}</p>}
          <button disabled={submitting || balanceLoading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 font-bold text-slate-950 disabled:opacity-60">
            <ArrowUpFromLine size={17} />{submitting ? 'Processing…' : 'Complete simulated withdrawal'}
          </button>
        </form>

        <aside className="h-fit rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5 text-sm leading-6 text-slate-700 dark:text-slate-300">
          <h2 className="font-bold text-amber-600 dark:text-amber-300">Practice withdrawal</h2>
          <p className="mt-3">The amount will be deducted from your available simulated balance and added to your account history.</p>
          <p className="mt-3">The destination is a label for your practice record. No real address or payment is used, and no assets leave the simulator.</p>
        </aside>
      </div>
    </div>
  )
}
