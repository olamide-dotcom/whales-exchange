import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowDownToLine, CheckCircle2, CircleAlert, Copy, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'
import { useWalletSummary } from '../services/useWalletSummary'

type DepositAddress = { id: string; assetCode: string; assetName: string; network: string; address: string }
type DepositRequestResult = {
  id: string
  assetCode: string
  amount: string
  status: 'PENDING'
  message: string
}
type SetupStatus = 'NONE' | 'PENDING' | 'READY'
type SetupState = 'loading' | 'idle' | 'requesting' | 'waiting' | 'ready' | 'error'

const assets = ['USDT', 'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX']
const input = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 outline-none dark:border-slate-700 dark:bg-slate-950'

export default function DepositPage() {
  const { summary, refresh: refreshWallet } = useWalletSummary()
  const [addresses, setAddresses] = useState<DepositAddress[]>([])
  const [addressesLoading, setAddressesLoading] = useState(true)
  const [assetCode, setAssetCode] = useState('USDT')
  const [network, setNetwork] = useState('')
  const [setupStatus, setSetupStatus] = useState<SetupState>('loading')
  const [setupRefresh, setSetupRefresh] = useState(0)
  const [amount, setAmount] = useState('')
  const [txHash, setTxHash] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [depositSent, setDepositSent] = useState(false)
  const [depositId, setDepositId] = useState('')
  const [depositStatus, setDepositStatus] = useState<'PENDING' | 'CONFIRMED' | 'REJECTED'>('PENDING')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setAddressesLoading(true)
    setSetupStatus('loading')
    Promise.all([
      apiRequest<DepositAddress[]>('/wallets/deposit-addresses'),
      apiRequest<SetupStatus>(`/wallets/deposit-addresses/setup-status?assetCode=${encodeURIComponent(assetCode)}`),
    ]).then(([items, status]) => {
      if (!active) return
      setAddresses(items)
      const assigned = items.filter((item) => item.assetCode === assetCode)
      if (status === 'READY' && assigned.length) {
        setNetwork((current) => assigned.some((item) => item.network === current) ? current : assigned[0].network)
        setSetupStatus('ready')
      } else if (status === 'PENDING') {
        setNetwork('')
        setSetupStatus('waiting')
      } else {
        setNetwork('')
        setSetupStatus('idle')
      }
    })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Could not load your deposit wallet')
          setSetupStatus('error')
        }
      })
      .finally(() => { if (active) setAddressesLoading(false) })
    return () => { active = false }
  }, [assetCode, setupRefresh])

  useEffect(() => {
    if (setupStatus !== 'waiting') return
    let active = true
    const poll = async () => {
      try {
        const [items, status] = await Promise.all([
          apiRequest<DepositAddress[]>('/wallets/deposit-addresses'),
          apiRequest<SetupStatus>(`/wallets/deposit-addresses/setup-status?assetCode=${encodeURIComponent(assetCode)}`),
        ])
        if (!active) return
        setAddresses(items)
        const assigned = items.filter((item) => item.assetCode === assetCode)
        if (status === 'READY' && assigned.length) {
          setNetwork(assigned[0].network)
          setMessage('Your wallet is ready.')
          setSetupStatus('ready')
        }
      } catch {
        // Keep checking until the wallet is ready.
      }
    }
    void poll()
    const timer = window.setInterval(() => { void poll() }, 5000)
    return () => { active = false; window.clearInterval(timer) }
  }, [assetCode, setupStatus])

  useEffect(() => {
    if (!depositId || !summary) return
    const reviewedDeposit = summary.activity.find((item) => item.id === depositId)
    if (!reviewedDeposit) return
    if (reviewedDeposit.status === 'CONFIRMED' && depositStatus !== 'CONFIRMED') {
      setDepositStatus('CONFIRMED')
      setMessage(`Your ${reviewedDeposit.amount} ${reviewedDeposit.assetCode} deposit was approved and added to your wallet.`)
    } else if (reviewedDeposit.status === 'REJECTED' && depositStatus !== 'REJECTED') {
      setDepositStatus('REJECTED')
      setMessage(`Your ${reviewedDeposit.assetCode} deposit was rejected. Check your wallet activity for the review note.`)
    }
  }, [summary, depositId, depositStatus])

  const availableNetworks = addresses.filter((item) => item.assetCode === assetCode)
  const selectedAddress = useMemo(
    () => addresses.find((item) => item.assetCode === assetCode && item.network === network),
    [addresses, assetCode, network],
  )
  const currentBalance = Number(summary?.wallets.flatMap((wallet) => wallet.balances)
    .find((balance) => balance.assetCode === assetCode)?.available ?? 0)

  function changeAsset(nextAsset: string) {
    setAssetCode(nextAsset)
    setNetwork('')
    setCopied(false)
    setDepositSent(false)
    setAmount('')
    setTxHash('')
    setMessage('')
    setError('')
    setAddressesLoading(true)
    setSetupStatus('loading')
  }

  async function createWallet() {
    setSetupStatus('requesting')
    setError('')
    setMessage('')
    try {
      const result = await apiRequest<{ status: Exclude<SetupStatus, 'NONE'> }>('/wallets/deposit-addresses/setup-requests', {
        method: 'POST',
        body: JSON.stringify({ assetCode }),
      })
      if (result.status === 'READY') {
        const items = await apiRequest<DepositAddress[]>('/wallets/deposit-addresses')
        setAddresses(items)
        const assigned = items.filter((item) => item.assetCode === assetCode)
        if (assigned.length) {
          setNetwork(assigned[0].network)
          setSetupStatus('ready')
          setMessage('Your deposit wallet is ready.')
          return
        }
      }
      setSetupStatus('waiting')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create your deposit wallet')
      setSetupStatus('error')
    }
  }

  function retryWalletSetup() {
    setError('')
    setMessage('')
    setSetupRefresh((value) => value + 1)
  }

  async function copyAddress() {
    if (!selectedAddress) return
    try {
      await navigator.clipboard.writeText(selectedAddress.address)
      setCopied(true)
      setError('')
    } catch {
      setError('Clipboard access is unavailable. Copy the address manually, then use the button below.')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedAddress || !copied) return
    setMessage('')
    setError('')
    setSubmitting(true)
    try {
      const result = await apiRequest<DepositRequestResult>('/wallets/deposits/request', {
        method: 'POST',
        body: JSON.stringify({ assetCode, network, amount: Number(amount), txHash }),
      })
      await refreshWallet()
      setDepositId(result.id)
      setDepositStatus('PENDING')
      setMessage(`Your ${assetCode} deposit is waiting for review.`)
      setAmount('')
      setTxHash('')
      setDepositSent(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit your deposit details')
    } finally {
      setSubmitting(false)
    }
  }

  function startAnotherDeposit() {
    setDepositSent(false)
    setDepositId('')
    setDepositStatus('PENDING')
    setCopied(false)
    setMessage('')
    setError('')
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Deposit</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Deposit funds</h1>
          </div>
          <Link to="/wallet" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">Back to wallet</Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Coin to deposit
              <select value={assetCode} onChange={(event) => changeAsset(event.target.value)} disabled={setupStatus === 'requesting'} className={`${input} disabled:opacity-50`}>
                {assets.map((asset) => <option key={asset} value={asset}>{asset}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Network
              <select value={network} onChange={(event) => { setNetwork(event.target.value); setCopied(false) }} disabled={!availableNetworks.length || addressesLoading} className={`${input} disabled:opacity-50`}>
                {availableNetworks.length ? availableNetworks.map((item) => <option key={item.id} value={item.network}>{item.network}</option>) : <option value="">Create your wallet to view networks</option>}
              </select>
            </label>
          </div>

          {setupStatus === 'loading' && <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-950 dark:text-slate-300"><Loader2 size={18} className="animate-spin" />Checking your {assetCode} wallet…</div>}
          {setupStatus === 'idle' && <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950"><p className="text-sm text-slate-600 dark:text-slate-300">Create your {assetCode} deposit wallet to view its address.</p><button type="button" onClick={() => void createWallet()} className="mt-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 font-bold text-slate-950">Create wallet</button></div>}
          {setupStatus === 'requesting' && <div role="status" className="flex items-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-slate-700 dark:text-slate-300"><Loader2 size={18} className="animate-spin text-amber-500" /><span><strong className="text-amber-600 dark:text-amber-300">Setting up your {assetCode} deposit wallet…</strong></span></div>}
          {setupStatus === 'waiting' && <div role="status" className="flex items-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-slate-700 dark:text-slate-300"><Loader2 size={18} className="animate-spin text-amber-500" /><span><strong className="text-amber-600 dark:text-amber-300">Your {assetCode} deposit wallet is being prepared.</strong> We’ll show your deposit details here when they’re ready.</span></div>}
          {setupStatus === 'error' && <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-500"><p>{error || 'Could not load your deposit wallet.'}</p><button onClick={retryWalletSetup} className="mt-3 font-semibold underline">Try again</button></div>}

          {selectedAddress && !depositSent && <>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Your deposit address</p>
                <button type="button" onClick={() => void copyAddress()} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"><Copy size={14} />{copied ? 'Copied' : 'Copy address'}</button>
              </div>
              <p className="mt-3 break-all font-mono text-sm text-slate-900 dark:text-white">{selectedAddress.address}</p>
              <p className="mt-2 text-xs text-slate-500">{selectedAddress.assetCode} · {selectedAddress.network}</p>
            </div>
            <p className="text-sm text-slate-500">Current balance: {currentBalance.toLocaleString('en-US', { maximumFractionDigits: 8 })} {assetCode}</p>

            {!copied ? <>
              {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{error}</p>}
              {error.startsWith('Clipboard access') && <button type="button" onClick={() => { setCopied(true); setError('') }} className="text-sm font-semibold text-amber-600 underline">I copied the address manually</button>}
              <p className="text-sm text-slate-500">Copy your address to deposit crypto assets.</p>
            </> : (
              <form onSubmit={submit} className="space-y-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={17} />Address copied.</p>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Amount
                  <div className="mt-2 flex rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950">
                    <input type="number" min="0.00000001" max="10000000" step="0.00000001" required value={amount} onChange={(event) => setAmount(event.target.value)} className="min-w-0 flex-1 rounded-l-xl bg-transparent px-3 py-3 outline-none" placeholder="0.00" />
                    <span className="px-4 py-3 text-sm font-semibold text-slate-500">{assetCode}</span>
                  </div>
                </label>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Transaction ID
                  <input required minLength={8} maxLength={160} value={txHash} onChange={(event) => setTxHash(event.target.value)} className={input} placeholder="Enter the transaction ID" />
                </label>
                {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{error}</p>}
                <button disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 font-bold text-slate-950 disabled:opacity-50"><ArrowDownToLine size={17} />I’ve deposited</button>
              </form>
            )}
          </>}

          {depositSent && <div role="status" aria-live="polite" className={`space-y-3 rounded-xl p-4 text-sm ${depositStatus === 'PENDING' ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300' : depositStatus === 'REJECTED' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'}`}><p className="flex items-center gap-2 font-semibold">{depositStatus === 'PENDING' ? <Loader2 size={18} className="animate-spin" /> : depositStatus === 'CONFIRMED' ? <CheckCircle2 size={18} /> : <CircleAlert size={18} />}{message}</p>{depositStatus === 'PENDING' ? <p>Waiting for your transaction to be reviewed. Your balance updates after approval.</p> : depositStatus === 'CONFIRMED' ? <p>Your updated balance is now shown in your wallet.</p> : <p>Your balance was not changed.</p>}{depositStatus !== 'PENDING' && <button type="button" onClick={startAnotherDeposit} className="rounded-lg border border-current/30 px-3 py-2 font-semibold">Submit another deposit</button>}</div>}
        </section>

        <aside className="h-fit rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5 text-sm leading-6 text-slate-700 dark:text-slate-300">
          <div className="flex items-center gap-2 font-bold text-amber-600 dark:text-amber-300"><CircleAlert size={18} />Before you deposit</div>
          <p className="mt-3">Use the correct network for {assetCode} and include your transaction ID.</p>
          <p className="mt-3">Your deposit is reviewed before your balance changes. This page does not automatically verify blockchain transactions.</p>
        </aside>
      </div>

      {submitting && <div role="status" aria-live="polite" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-6 backdrop-blur-sm"><div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-7 text-center text-white shadow-2xl"><Loader2 size={34} className="mx-auto animate-spin text-amber-400" /><h2 className="mt-4 text-xl font-bold">Submitting deposit request</h2><p className="mt-2 text-sm text-slate-300">Your request is being reviewed…</p></div></div>}
    </div>
  )
}
