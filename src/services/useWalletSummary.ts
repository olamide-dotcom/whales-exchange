import { useCallback, useEffect, useRef, useState } from 'react'
import { apiRequest } from './api'

export type WalletBalance = {
  assetCode: string
  assetName: string
  available: string
  locked: string
}

export type WalletActivity = {
  id: string
  type: string
  assetCode: string
  amount: string
  status: string
  reviewNote?: string | null
  walletType: string
  createdAt: string
  direction?: 'CREDIT' | 'DEBIT'
}

export type WalletSummary = {
  wallets: {
    id: string
    walletType: string
    label: string
    balances: WalletBalance[]
  }[]
  activity: WalletActivity[]
}

export function useWalletSummary() {
  const [summary, setSummary] = useState<WalletSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const hasLoaded = useRef(false)

  const refresh = useCallback(async () => {
    if (!hasLoaded.current) setLoading(true)
    try {
      setSummary(await apiRequest<WalletSummary>('/wallets/summary'))
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load wallet balances')
    } finally {
      hasLoaded.current = true
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, 5000)
    return () => window.clearInterval(timer)
  }, [refresh])
  return { summary, loading, error, refresh }
}
