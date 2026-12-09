import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Check, Coins, Copy, History, Pencil, RefreshCw, ShieldCheck, SlidersHorizontal, Trash2, WalletCards, X } from 'lucide-react'
import { useAuth } from '../services/AuthContext'
import { apiRequest } from '../services/api'
import { getTicker } from '../services/marketFeed'

type AdminUser = {
  id: string
  email: string
  status: string
  kycStatus: string
  profile: { fullName: string | null; country: string | null } | null
}
type DepositRequest = {
  id: string
  userId: string
  userEmail: string
  fullName: string | null
  assetCode: string
  assetName: string
  amount: string
  network: string
  depositAddress: string | null
  txHash: string | null
  createdAt: string
}
type WalletSetupRequest = {
  id: string
  userId: string
  userEmail: string
  fullName: string | null
  assetCode: string
  assetName: string
  requestedAt: string
}
type Address = { id: string; assetCode: string; assetName: string; network: string; address: string; updatedAt: string }
type UserBalance = { assetCode: string; assetName: string; available: string; locked: string }
type PriceOverride = { assetCode: string; price: string; updatedAt: string }
type Summary = { totalUsers: number; pendingKyc: number; pendingDeposits: number; rejectedDeposits: number }
type AdminTransaction = {
  id: string
  entryType: string
  direction: 'CREDIT' | 'DEBIT'
  assetCode: string
  assetName: string
  walletType: string
  amount: string
  description: string | null
  balanceAfter: string
  createdAt: string
}

const assets = ['USDT', 'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX']
const tabs = [
  { key: 'deposits', label: 'Deposit review', icon: WalletCards },
  { key: 'walletSetup', label: 'Wallet setup', icon: ShieldCheck },
  { key: 'balances', label: 'User balances', icon: Coins },
  { key: 'addresses', label: 'User addresses', icon: Copy },
  { key: 'prices', label: 'User prices', icon: SlidersHorizontal },
  { key: 'history', label: 'Transaction history', icon: History },
] as const
type Tab = typeof tabs[number]['key']

const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80'
const input = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-950'

export default function AdminPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('deposits')
  const [summary, setSummary] = useState<Summary | null>(null)
  const [deposits, setDeposits] = useState<DepositRequest[]>([])
  const [walletSetups, setWalletSetups] = useState<WalletSetupRequest[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [userSearch, setUserSearch] = useState('')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [addresses, setAddresses] = useState<Address[]>([])
  const [overrides, setOverrides] = useState<PriceOverride[]>([])
  const [balances, setBalances] = useState<UserBalance[]>([])
  const [transactions, setTransactions] = useState<AdminTransaction[]>([])
  const [assetCode, setAssetCode] = useState('USDT')
  const [network, setNetwork] = useState('')
  const [address, setAddress] = useState('')
  const [price, setPrice] = useState('')
  const [priceChangePercent, setPriceChangePercent] = useState('5')
  const [balanceAmount, setBalanceAmount] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [txAsset, setTxAsset] = useState('USDT')
  const [txWallet, setTxWallet] = useState('SPOT')
  const [txEntryType, setTxEntryType] = useState('DEPOSIT')
  const [txDirection, setTxDirection] = useState<'CREDIT' | 'DEBIT'>('CREDIT')
  const [txAmount, setTxAmount] = useState('')
  const [txDescription, setTxDescription] = useState('')
  const [editingTransactionId, setEditingTransactionId] = useState('')

  const refreshDashboard = useCallback(async () => {
    try {
      const [nextSummary, nextDeposits, nextWalletSetups] = await Promise.all([
        apiRequest<Summary>('/admin/summary'),
        apiRequest<DepositRequest[]>('/admin/deposits/pending'),
        apiRequest<WalletSetupRequest[]>('/admin/wallet-setup-requests'),
      ])
      setSummary(nextSummary)
      setDeposits(nextDeposits)
      setWalletSetups(nextWalletSetups)
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load administrator data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user?.isAdmin) return
    let active = true
    const timer = window.setTimeout(() => {
      apiRequest<AdminUser[]>(`/admin/users?search=${encodeURIComponent(userSearch)}`)
        .then((nextUsers) => {
          if (!active) return
          setUsers(nextUsers)
          setSelectedUserId((current) => nextUsers.some((item) => item.id === current) ? current : nextUsers[0]?.id ?? '')
        })
        .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : 'Could not load user accounts') })
    }, 250)
    return () => { active = false; window.clearTimeout(timer) }
  }, [user?.isAdmin, userSearch])

  useEffect(() => {
    if (!user?.isAdmin) return
    void refreshDashboard()
    const timer = window.setInterval(() => { void refreshDashboard() }, 5000)
    return () => window.clearInterval(timer)
  }, [user?.isAdmin, refreshDashboard])

  useEffect(() => {
    if (!selectedUserId || (tab !== 'addresses' && tab !== 'prices' && tab !== 'balances' && tab !== 'history')) {
      setAddresses([])
      setOverrides([])
      setBalances([])
      setTransactions([])
      return
    }
    let active = true
    setAddresses([])
    setOverrides([])
    setBalances([])
    setTransactions([])
    if (tab === 'history') {
      apiRequest<AdminTransaction[]>(`/admin/users/${selectedUserId}/transactions`)
        .then((nextTransactions) => { if (active) setTransactions(nextTransactions) })
        .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : 'Could not load transaction history') })
      return () => { active = false }
    }
    if (tab === 'balances') {
      apiRequest<UserBalance[]>(`/admin/users/${selectedUserId}/balances`)
        .then((nextBalances) => { if (active) setBalances(nextBalances) })
        .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : 'Could not load user balances') })
      return () => { active = false }
    }
    Promise.all([
      apiRequest<Address[]>(`/admin/users/${selectedUserId}/deposit-addresses`),
      apiRequest<PriceOverride[]>(`/admin/users/${selectedUserId}/price-overrides`),
    ]).then(([nextAddresses, nextOverrides]) => {
      if (!active) return
      setAddresses(nextAddresses)
      setOverrides(nextOverrides)
    }).catch((caught) => {
      if (active) setError(caught instanceof Error ? caught.message : 'Could not load user settings')
    })
    return () => { active = false }
  }, [selectedUserId, tab])

  const selectedUser = useMemo(() => users.find((item) => item.id === selectedUserId), [users, selectedUserId])

  function openWalletSetup(request: WalletSetupRequest) {
    setUserSearch(request.userEmail)
    setSelectedUserId(request.userId)
    setAssetCode(request.assetCode)
    setNetwork('')
    setAddress('')
    setTab('addresses')
  }

  async function decideDeposit(depositId: string, decision: 'APPROVE' | 'REJECT', note = '') {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await apiRequest<{ message: string }>(`/admin/deposits/${depositId}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decision, note }),
      })
      setNotice(result.message)
      await refreshDashboard()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not review deposit')
    } finally {
      setBusy(false)
    }
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedUserId) return
    setBusy(true)
    setError('')
    try {
      const saved = await apiRequest<Address>(`/admin/users/${selectedUserId}/deposit-addresses`, {
        method: 'PUT',
        body: JSON.stringify({ assetCode, network, address }),
      })
      setAddresses((current) => [...current.filter((item) => !(item.assetCode === saved.assetCode && item.network === saved.network)), saved])
      setAddress('')
      setNotice(`Deposit address updated for ${selectedUser?.email ?? 'user'}`)
      await refreshDashboard()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save deposit address')
    } finally {
      setBusy(false)
    }
  }

  async function savePrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedUserId) return
    setBusy(true)
    setError('')
    try {
      const saved = await apiRequest<PriceOverride>(`/admin/users/${selectedUserId}/price-overrides/${assetCode}`, {
        method: 'PUT',
        body: JSON.stringify({ price: Number(price) }),
      })
      setOverrides((current) => [...current.filter((item) => item.assetCode !== saved.assetCode), saved])
      setPrice('')
      setNotice(`${saved.assetCode} display price updated for ${selectedUser?.email ?? 'user'}`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update displayed price')
    } finally {
      setBusy(false)
    }
  }

  async function saveBalance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedUserId) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const saved = await apiRequest<UserBalance>(`/admin/users/${selectedUserId}/balances/${assetCode}`, {
        method: 'PUT',
        body: JSON.stringify({ amount: Number(balanceAmount) }),
      })
      setBalances((current) => [...current.filter((item) => item.assetCode !== saved.assetCode), saved].sort((a, b) => a.assetCode.localeCompare(b.assetCode)))
      setBalanceAmount('')
      setNotice(`${saved.assetCode} available balance set for ${selectedUser?.email ?? 'user'}. The adjustment is recorded in wallet activity.`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update user balance')
    } finally {
      setBusy(false)
    }
  }

  async function clearPrice(asset: string) {
    if (!selectedUserId) return
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/admin/users/${selectedUserId}/price-overrides/${asset}`, { method: 'DELETE' })
      setOverrides((current) => current.filter((item) => item.assetCode !== asset))
      setNotice(`${asset} now uses the public market price for this user`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not restore market price')
    } finally {
      setBusy(false)
    }
  }

  async function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedUserId || txAmount === '') return
    setBusy(true); setError(''); setNotice('')
    try {
      const payload = { entryType: txEntryType, direction: txDirection, assetCode: txAsset, walletType: txWallet, amount: Number(txAmount), description: txDescription }
      const result = await apiRequest<{ message: string }>(editingTransactionId
        ? `/admin/users/${selectedUserId}/transactions/${editingTransactionId}`
        : `/admin/users/${selectedUserId}/transactions`, {
        method: editingTransactionId ? 'PUT' : 'POST', body: JSON.stringify(payload),
      })
      setNotice(result.message)
      setEditingTransactionId(''); setTxAmount(''); setTxDescription('')
      setTransactions(await apiRequest<AdminTransaction[]>(`/admin/users/${selectedUserId}/transactions`))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save transaction')
    } finally { setBusy(false) }
  }

  function editTransaction(transaction: AdminTransaction) {
    setEditingTransactionId(transaction.id)
    setTxAsset(transaction.assetCode)
    setTxWallet(transaction.walletType)
    setTxEntryType(transaction.entryType)
    setTxDirection(transaction.direction)
    setTxAmount(transaction.amount)
    setTxDescription(transaction.description ?? '')
  }

  async function deleteTransaction(transactionId: string) {
    if (!selectedUserId) return
    setBusy(true); setError(''); setNotice('')
    try {
      const result = await apiRequest<{ message: string }>(`/admin/users/${selectedUserId}/transactions/${transactionId}`, { method: 'DELETE' })
      setTransactions((current) => current.filter((item) => item.id !== transactionId))
      setNotice(result.message)
      if (editingTransactionId === transactionId) { setEditingTransactionId(''); setTxAmount(''); setTxDescription('') }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove transaction')
    } finally { setBusy(false) }
  }

  function adjustPriceAnchor(percent: number) {
    const override = overrides.find((item) => item.assetCode === assetCode)
    const base = override ? Number(override.price) : getTicker(assetCode)?.marketPrice ?? getTicker(assetCode)?.price ?? 0
    if (base <= 0) return
    const adjusted = base * (1 + percent / 100)
    setPrice(adjusted.toFixed(assetCode === 'BTC' || assetCode === 'ETH' || assetCode === 'SOL' || assetCode === 'BNB' ? 2 : 8))
  }

  if (!user?.isAdmin) {
    return <section className={panel}><h1 className="text-2xl font-black text-slate-900 dark:text-white">Administrator access required</h1><p className="mt-2 text-sm text-slate-500">This page is available only to accounts with the ADMIN role.</p></section>
  }

  return (
    <div className="space-y-6">
      <header className={`${panel} flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Operations</p>
          <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Administrator dashboard</h1>
          <p className="mt-2 text-sm text-slate-500">Set up deposit wallets, review transfers, and manage account-specific settings.</p>
        </div>
        <button onClick={() => void refreshDashboard()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"><RefreshCw size={15} /> Refresh</button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Registered users', value: summary?.totalUsers ?? '—' },
          { label: 'Wallets to set up', value: walletSetups.length },
          { label: 'Deposits to review', value: summary?.pendingDeposits ?? deposits.length },
          { label: 'Pending KYC', value: summary?.pendingKyc ?? '—' },
          { label: 'Rejected deposits', value: summary?.rejectedDeposits ?? '—' },
        ].map((item) => <div key={item.label} className={panel}><p className="text-xs uppercase tracking-wider text-slate-500">{item.label}</p><p className="mt-3 text-2xl font-black text-slate-900 dark:text-white">{item.value}</p></div>)}
      </div>

      {deposits.length > 0 && <div role="status" className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm font-semibold text-amber-700 dark:text-amber-300"><ShieldCheck size={18} />{deposits.length} deposit {deposits.length === 1 ? 'request needs' : 'requests need'} administrator review.</div>}
      {walletSetups.length > 0 && <div role="status" className="flex items-center gap-3 rounded-xl border border-sky-400/30 bg-sky-400/10 p-4 text-sm font-semibold text-sky-700 dark:text-sky-300"><ShieldCheck size={18} />{walletSetups.length} {walletSetups.length === 1 ? 'wallet needs' : 'wallets need'} a deposit address.</div>}
      {notice && <p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400">{notice}</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{error}</p>}

      <nav className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {tabs.map((item) => <button key={item.key} onClick={() => setTab(item.key)} className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${tab === item.key ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950' : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`}><item.icon size={16} />{item.label}{item.key === 'deposits' && deposits.length > 0 && <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs text-white">{deposits.length}</span>}{item.key === 'walletSetup' && walletSetups.length > 0 && <span className="rounded-full bg-sky-500 px-2 py-0.5 text-xs text-white">{walletSetups.length}</span>}</button>)}
      </nav>

      {tab === 'deposits' && <section className={`${panel} space-y-4`}>
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900 dark:text-white">Pending deposits</h2><span className="text-xs text-slate-500">Refreshes every 5 seconds</span></div>
        {loading && <p className="text-sm text-slate-500">Loading review queue…</p>}
        {!loading && deposits.length === 0 && <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500 dark:bg-slate-950">No deposit requests are waiting for review.</p>}
        {deposits.map((deposit) => <DepositReviewCard key={deposit.id} deposit={deposit} disabled={busy} onDecision={decideDeposit} />)}
      </section>}

      {tab === 'walletSetup' && <section className={`${panel} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Wallets waiting for an address</h2><p className="mt-1 text-sm text-slate-500">Choose a request to open that user and coin in the address editor.</p></div><span className="text-xs text-slate-500">Refreshes every 5 seconds</span></div>
        {loading && <p className="text-sm text-slate-500">Loading wallet setup requests…</p>}
        {!loading && walletSetups.length === 0 && <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500 dark:bg-slate-950">No users are waiting for a deposit address.</p>}
        {walletSetups.map((request) => <article key={request.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div><p className="font-semibold text-slate-900 dark:text-white">{request.fullName || request.userEmail}</p><p className="mt-1 text-sm text-slate-500">{request.userEmail} · {request.assetName} ({request.assetCode})</p><p className="mt-2 text-xs text-slate-400">Requested {new Date(request.requestedAt).toLocaleString()}</p></div>
          <button onClick={() => openWalletSetup(request)} className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-bold text-slate-950">Open wallet</button>
        </article>)}
      </section>}

      {(tab === 'addresses' || tab === 'prices' || tab === 'balances' || tab === 'history') && <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className={`${panel} space-y-4`}>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Choose user account</h2>
          <input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} className={input} placeholder="Search by name or email" aria-label="Search users by name or email" />
          <select value={selectedUserId} onChange={(event) => setSelectedUserId(event.target.value)} className={input}>
            {users.map((item) => <option key={item.id} value={item.id}>{item.profile?.fullName ? `${item.profile.fullName} · ` : ''}{item.email}</option>)}
          </select>
          {selectedUser && <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-950"><p className="font-semibold text-slate-900 dark:text-white">{selectedUser.profile?.fullName || 'Profile name not added'}</p><p className="text-slate-500">{selectedUser.email}</p><p className="text-slate-500">Country: {selectedUser.profile?.country || 'Not added'} · KYC: {selectedUser.kycStatus}</p><p className="break-all text-xs text-slate-400">{selectedUser.id}</p></div>}
          {users.length === 0 && <p className="text-sm text-slate-500">No users found.</p>}
        </div>

        {tab === 'addresses' ? <div className={`${panel} space-y-5`}>
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Set user deposit address</h2><p className="mt-1 text-sm text-slate-500">The selected user can copy this address on their deposit page.</p></div>
          <form onSubmit={saveAddress} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Asset<select required value={assetCode} onChange={(event) => setAssetCode(event.target.value)} className={`${input} mt-2`}>{assets.map((asset) => <option key={asset}>{asset}</option>)}</select></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Network<input required minLength={2} maxLength={80} value={network} onChange={(event) => setNetwork(event.target.value)} className={`${input} mt-2`} placeholder="For example: Ethereum ERC20" /></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">Deposit address<input required minLength={3} maxLength={180} value={address} onChange={(event) => setAddress(event.target.value)} className={`${input} mt-2 font-mono`} placeholder="Enter deposit address" /></label>
            <button disabled={busy || !selectedUserId} className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-50 sm:col-span-2">{busy ? 'Saving…' : 'Save and approve wallet'}</button>
          </form>
          <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800"><h3 className="text-sm font-semibold text-slate-900 dark:text-white">Assigned addresses</h3>{addresses.map((item) => <div key={item.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><div className="flex items-center justify-between text-xs text-slate-500"><span>{item.assetCode} · {item.network}</span><button onClick={() => { void navigator.clipboard.writeText(item.address) }} aria-label="Copy address" className="inline-flex items-center gap-1 text-amber-600"><Copy size={13} /> Copy</button></div><p className="mt-2 break-all font-mono text-xs text-slate-800 dark:text-slate-200">{item.address}</p></div>)}{addresses.length === 0 && <p className="text-sm text-slate-500">No address assigned to this user.</p>}</div>
        </div> : tab === 'prices' ? <div className={`${panel} space-y-5`}>
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Set displayed coin price</h2><p className="mt-1 text-sm text-slate-500">This override applies only to the selected user. Leave the override cleared to use the public market feed.</p></div>
          <form onSubmit={savePrice} className="grid gap-3 sm:grid-cols-[0.7fr_1fr_auto] sm:items-end">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Asset<select required value={assetCode} onChange={(event) => setAssetCode(event.target.value)} className={`${input} mt-2`}>{assets.filter((asset) => asset !== 'USDT').map((asset) => <option key={asset}>{asset}</option>)}</select></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Displayed price<input required type="number" min="0.00000001" max="1000000000000" step="0.00000001" value={price} onChange={(event) => setPrice(event.target.value)} className={`${input} mt-2`} placeholder="Price in USDT" /></label>
            <button disabled={busy || !selectedUserId} className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{busy ? 'Saving…' : 'Set price'}</button>
          </form>
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><span className="mr-1 text-xs font-bold text-slate-500">Quick adjust</span>{[-10,-5,-1,1,5,10,30].map((percent) => <button key={percent} type="button" onClick={() => adjustPriceAnchor(percent)} className={`rounded-lg px-3 py-2 text-xs font-bold ${percent < 0 ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-600'}`}>{percent > 0 ? '+' : ''}{percent}%</button>)}<button type="button" onClick={() => adjustPriceAnchor(Number(priceChangePercent) || 0)} className="rounded-lg border border-amber-400 px-3 py-2 text-xs font-bold text-amber-600">Apply {Number(priceChangePercent) || 0}%</button><input type="number" min="-10" max="30" step="1" value={priceChangePercent} onChange={(e) => setPriceChangePercent(e.target.value)} className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-900" aria-label="Custom percentage adjustment" /></div>
          <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800"><h3 className="text-sm font-semibold text-slate-900 dark:text-white">Current overrides</h3>{overrides.map((item) => <div key={item.assetCode} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><span className="font-semibold text-slate-900 dark:text-white">{item.assetCode}</span><span className="text-sm text-slate-600 dark:text-slate-300">${Number(item.price).toLocaleString('en-US', { maximumFractionDigits: 8 })}</span><button disabled={busy} onClick={() => void clearPrice(item.assetCode)} className="text-xs font-semibold text-rose-500 disabled:opacity-50">Restore market price</button></div>)}{overrides.length === 0 && <p className="text-sm text-slate-500">No per-user price overrides.</p>}</div>
        </div> : tab === 'balances' ? <div className={`${panel} space-y-5`}>
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Set user available balance</h2><p className="mt-1 text-sm text-slate-500">Set the selected user's available amount for an asset. Locked funds stay reserved. Every change is written to wallet activity.</p></div>
          <form onSubmit={saveBalance} className="grid gap-3 sm:grid-cols-[0.7fr_1fr_auto] sm:items-end">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Asset<select required value={assetCode} onChange={(event) => setAssetCode(event.target.value)} className={`${input} mt-2`}>{assets.map((asset) => <option key={asset}>{asset}</option>)}</select></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">New available amount<input required type="number" min="0" max="1000000000000" step="0.00000001" value={balanceAmount} onChange={(event) => setBalanceAmount(event.target.value)} className={`${input} mt-2`} placeholder="0.00" /></label>
            <button disabled={busy || !selectedUserId || balanceAmount === ''} className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{busy ? 'Saving…' : 'Set balance'}</button>
          </form>
          <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800"><h3 className="text-sm font-semibold text-slate-900 dark:text-white">Current wallet balances</h3>{balances.map((item) => <div key={item.assetCode} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><div><span className="font-semibold text-slate-900 dark:text-white">{item.assetCode}</span><span className="ml-2 text-xs text-slate-500">{item.assetName}</span></div><div className="text-right text-sm text-slate-600 dark:text-slate-300"><span>{Number(item.available).toLocaleString('en-US', { maximumFractionDigits: 8 })} available</span><span className="ml-3 text-xs text-slate-500">{Number(item.locked).toLocaleString('en-US', { maximumFractionDigits: 8 })} locked</span></div></div>)}{balances.length === 0 && <p className="text-sm text-slate-500">No asset balances exist for this user's spot wallet yet.</p>}</div>
        </div> : <div className={`${panel} space-y-5`}>
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Transaction history</h2><p className="mt-1 text-sm text-slate-500">Add, edit, or remove wallet ledger entries. Balance changes are applied automatically.</p></div>
          {loading && <p className="text-sm text-slate-500">Loading transaction history…</p>}
          {!loading && transactions.length === 0 && <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500 dark:bg-slate-950">No transactions found for this user.</p>}
          <div className="grid gap-4">
            {transactions.map((item) => <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{item.entryType} {item.direction === 'CREDIT' ? 'credited' : 'debited'} to {item.walletType}</p>
                  <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{Number(item.amount).toLocaleString('en-US', { maximumFractionDigits: 8 })} {item.assetCode}</p>
                </div>
                <time dateTime={item.createdAt} className="whitespace-nowrap text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</time>
              </div>
              {item.description && <p className="mt-2 text-sm text-slate-500">{item.description}</p>}
              <p className="mt-2 text-xs text-slate-400">Balance after transaction: {Number(item.balanceAfter).toLocaleString('en-US', { maximumFractionDigits: 8 })} {item.assetCode}</p>
              <div className="mt-3 flex items-center justify-end gap-2"><button type="button" onClick={() => editTransaction(item)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"><Pencil size={13} /> Edit</button><button type="button" disabled={busy} onClick={() => void deleteTransaction(item.id)} className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500"><Trash2 size={13} /> Remove</button></div>
            </div>)}
          </div>

          {/* TRANSACTION_EDITOR */}
          <form onSubmit={saveTransaction} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
            <label className="text-xs font-medium text-slate-500">Type<select value={txEntryType} onChange={(e) => setTxEntryType(e.target.value)} className={`${input} mt-1`}>{['DEPOSIT','WITHDRAWAL','TRANSFER','TRADE','P2P_ESCROW','P2P_RELEASE','EARN','FEE','DEMO_CREDIT'].map((type) => <option key={type}>{type}</option>)}</select></label>
            <label className="text-xs font-medium text-slate-500">Asset<select value={txAsset} onChange={(e) => setTxAsset(e.target.value)} className={`${input} mt-1`}>{assets.map((asset) => <option key={asset}>{asset}</option>)}</select></label>
            <label className="text-xs font-medium text-slate-500">Wallet<select value={txWallet} onChange={(e) => setTxWallet(e.target.value)} className={`${input} mt-1`}>{['SPOT','FUNDING','FUTURES','P2P','EARN'].map((wallet) => <option key={wallet}>{wallet}</option>)}</select></label>
            <label className="text-xs font-medium text-slate-500">Direction<select value={txDirection} onChange={(e) => setTxDirection(e.target.value as 'CREDIT' | 'DEBIT')} className={`${input} mt-1`}><option>CREDIT</option><option>DEBIT</option></select></label>
            <label className="text-xs font-medium text-slate-500 sm:col-span-2">Amount<input required type="number" min="0.00000001" step="0.00000001" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} className={`${input} mt-1`} placeholder="0.00" /></label>
            <label className="text-xs font-medium text-slate-500 sm:col-span-2">Description<input value={txDescription} onChange={(e) => setTxDescription(e.target.value)} maxLength={300} className={`${input} mt-1`} placeholder="Transaction note" /></label>
            <button disabled={busy || !selectedUserId || txAmount === ''} className="rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-50 lg:col-span-4">{editingTransactionId ? 'Save transaction changes' : 'Add transaction'}</button>
            {editingTransactionId && <button type="button" onClick={() => { setEditingTransactionId(''); setTxAmount(''); setTxDescription('') }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 lg:col-span-4 dark:border-slate-700">Cancel editing</button>}
          </form>
        </div>}
      </section>}
    </div>
  )
}

function DepositReviewCard({ deposit, disabled, onDecision }: {
  deposit: DepositRequest
  disabled: boolean
  onDecision: (id: string, decision: 'APPROVE' | 'REJECT', note?: string) => Promise<void>
}) {
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState(false)
  async function copyReference() {
    if (!deposit.txHash) return
    try {
      await navigator.clipboard.writeText(deposit.txHash)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch { setCopied(false) }
  }

  return (
    <article className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="font-semibold text-slate-900 dark:text-white">{deposit.fullName || deposit.userEmail}</p><p className="mt-1 text-xs text-slate-500">{deposit.userEmail} · {deposit.assetName} ({deposit.assetCode}) · {deposit.network}</p><p className="mt-3 text-2xl font-black text-slate-900 dark:text-white">{Number(deposit.amount).toLocaleString('en-US', { maximumFractionDigits: 8 })} {deposit.assetCode}</p><p className="mt-1 text-xs text-slate-500">Submitted {new Date(deposit.createdAt).toLocaleString()}</p></div>
        <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold uppercase text-amber-600">Pending</span>
      </div>
      {deposit.txHash && <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950"><span className="min-w-0 flex-1 break-all font-mono text-slate-700 dark:text-slate-300">{deposit.txHash}</span><button onClick={() => void copyReference()} aria-label="Copy transaction reference" className="shrink-0 text-amber-600"><Copy size={14} /></button><span className="text-slate-500">{copied ? 'Copied' : ''}</span></div>}
      {deposit.depositAddress && <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950"><p className="text-slate-500">Assigned destination when request was submitted</p><p className="mt-1 break-all font-mono text-slate-700 dark:text-slate-300">{deposit.depositAddress}</p></div>}
      <label className="mt-4 block text-xs font-medium text-slate-500">Review note<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} className={`${input} mt-1`} placeholder="Optional note shown to the user" /></label>
      <div className="mt-3 flex flex-wrap gap-2"><button disabled={disabled} onClick={() => void onDecision(deposit.id, 'APPROVE', note)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><Check size={15} /> Approve and credit</button><button disabled={disabled} onClick={() => void onDecision(deposit.id, 'REJECT', note)} className="inline-flex items-center gap-2 rounded-lg bg-rose-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><X size={15} /> Reject</button></div>
    </article>
  )
}
