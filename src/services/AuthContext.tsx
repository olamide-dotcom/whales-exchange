import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiRequest, ApiError } from './api'
import { clearEngine } from './tradingEngine'
import { applyUserPriceOverrides } from './marketFeed'

export type AuthUser = { id: string; email: string; isAdmin: boolean }

type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function syncUserPriceOverrides() {
  try {
    applyUserPriceOverrides(await apiRequest<Record<string, number>>('/markets/price-overrides'))
  } catch {
    applyUserPriceOverrides({})
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function restoreSession() {
      try {
        const currentUser = await apiRequest<AuthUser>('/auth/me')
        await syncUserPriceOverrides()
        if (active) setUser(currentUser)
      } catch (error: unknown) {
        if (active && !(error instanceof ApiError && error.status === 401)) {
          console.error('Unable to restore the exchange session', error)
        }
        applyUserPriceOverrides({})
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    void restoreSession()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!user) return
    const timer = window.setInterval(() => { void syncUserPriceOverrides() }, 30000)
    return () => window.clearInterval(timer)
  }, [user?.id])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    async login(email, password) {
      const result = await apiRequest<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      clearEngine()
      await syncUserPriceOverrides()
      setUser(result.user)
    },
    async register(email, password) {
      const result = await apiRequest<{ user: AuthUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      clearEngine()
      await syncUserPriceOverrides()
      setUser(result.user)
    },
    async logout() {
      try {
        await apiRequest('/auth/logout', { method: 'POST' })
      } finally {
        clearEngine()
        applyUserPriceOverrides({})
        setUser(null)
      }
    },
  }), [user, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
