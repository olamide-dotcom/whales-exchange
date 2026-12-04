type SupabaseSession = {
  access_token: string
  refresh_token: string
  expires_at: number
  user: { id: string; email?: string }
}

export type SignedInUser = { id: string; email: string; isAdmin: boolean }

const SESSION_KEY = 'whales-supabase-session'
const projectUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const publicKey = import.meta.env.VITE_SUPABASE_ANON_KEY
let refreshInFlight: Promise<SupabaseSession | null> | null = null

export function isSupabaseConfigured() {
  return Boolean(projectUrl && publicKey)
}

function config() {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the site environment, then rebuild.')
  }
  return { projectUrl, publicKey }
}

function storedSession(): SupabaseSession | null {
  try {
    const value = localStorage.getItem(SESSION_KEY)
    return value ? JSON.parse(value) as SupabaseSession : null
  } catch {
    return null
  }
}

function saveSession(value: Record<string, unknown>): SupabaseSession | null {
  if (typeof value.access_token !== 'string' || typeof value.refresh_token !== 'string' || !value.user) return null
  const session = {
    access_token: value.access_token,
    refresh_token: value.refresh_token,
    expires_at: typeof value.expires_at === 'number'
      ? value.expires_at
      : Math.floor(Date.now() / 1000) + (typeof value.expires_in === 'number' ? value.expires_in : 3600),
    user: value.user as SupabaseSession['user'],
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

function errorMessage(body: unknown, fallback: string) {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>
    const message = record.message ?? record.msg ?? record.error_description ?? record.error
    if (typeof message === 'string') return message
  }
  return fallback
}

async function refreshSession(session: SupabaseSession, url: string, key: string): Promise<SupabaseSession | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const response = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refresh_token }),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        localStorage.removeItem(SESSION_KEY)
        return null
      }
      return saveSession(body as Record<string, unknown>)
    })().finally(() => { refreshInFlight = null })
  }
  return await refreshInFlight
}

async function jsonRequest(path: string, init: RequestInit = {}, needsSession = false): Promise<unknown> {
  const { projectUrl: url, publicKey: key } = config()
  let session = storedSession()
  if (needsSession && !session) throw new Error('Sign in to continue.')

  if (session && session.expires_at <= Math.floor(Date.now() / 1000) + 45 && !path.includes('grant_type=refresh_token')) {
    session = await refreshSession(session, url, key)
    if (!session) {
      if (needsSession) throw new Error('Your session expired. Sign in again.')
    }
  }

  const headers = new Headers(init.headers)
  headers.set('apikey', key)
  headers.set('Authorization', `Bearer ${session?.access_token ?? key}`)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  let response: Response
  try {
    response = await fetch(`${url}${path}`, { ...init, headers })
  } catch {
    throw new Error('Could not connect to Supabase. Check the project URL and your internet connection.')
  }
  const body = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw new SupabaseError(errorMessage(body, `Supabase request failed (${response.status})`), response.status)
  return body
}

export class SupabaseError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'SupabaseError'
    this.status = status
  }
}

export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  return await jsonRequest(`/rest/v1/rpc/${encodeURIComponent(name)}`, {
    method: 'POST',
    body: JSON.stringify(args),
  }, true) as T
}

async function userFromSession(session: SupabaseSession): Promise<SignedInUser> {
  let profile: Array<{ id: string; email: string; is_admin: boolean }>
  try {
    profile = await jsonRequest('/rest/v1/profiles?select=id,email,is_admin&id=eq.' + encodeURIComponent(session.user.id), {}, true) as Array<{ id: string; email: string; is_admin: boolean }>
  } catch (error) {
    if (error instanceof SupabaseError && error.status === 404) {
      throw new Error('Supabase sign-in worked, but the public.profiles table is missing from the project API. Run the SQL migration in supabase/migrations/20261204000000_exchange.sql, then refresh this page. The Auth account may already exist; do not register it again.')
    }
    throw error
  }
  if (!profile[0]) throw new Error('Your account profile is not ready yet. Refresh the page and try again.')
  return { id: profile[0].id, email: profile[0].email || session.user.email || '', isAdmin: profile[0].is_admin }
}

export async function getSignedInUser(): Promise<SignedInUser | null> {
  let session = storedSession()
  if (!session) return null
  try {
    const authUser = await jsonRequest('/auth/v1/user', {}, true) as { id: string; email?: string }
    session = { ...session, user: authUser }
    return await userFromSession(session)
  } catch (error) {
    if (error instanceof SupabaseError && error.status === 401) localStorage.removeItem(SESSION_KEY)
    throw error
  }
}

export async function signIn(email: string, password: string): Promise<SignedInUser> {
  localStorage.removeItem(SESSION_KEY)
  const response = await jsonRequest('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  }) as Record<string, unknown>
  const session = saveSession(response)
  if (!session) throw new Error('Supabase signed in without returning a session. Check your Auth settings.')
  return await userFromSession(session)
}

export async function signUp(email: string, password: string): Promise<SignedInUser | null> {
  localStorage.removeItem(SESSION_KEY)
  let response: Record<string, unknown>
  try {
    response = await jsonRequest('/auth/v1/signup', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    }) as Record<string, unknown>
  } catch (error) {
    if (error instanceof SupabaseError && error.status === 404) {
      throw new Error('The Supabase sign-up URL returned 404. In Render, set VITE_SUPABASE_URL to the project URL from Supabase Connect, with no /auth/v1 or /rest/v1 suffix, then redeploy so the site rebuilds with it.')
    }
    throw error
  }
  const session = saveSession(response)
  return session ? await userFromSession(session) : null
}

export async function signOut() {
  try {
    if (storedSession()) await jsonRequest('/auth/v1/logout?scope=local', { method: 'POST' }, true)
  } finally {
    localStorage.removeItem(SESSION_KEY)
  }
}

export async function selectRows<T>(table: string, query: string): Promise<T> {
  return await jsonRequest(`/rest/v1/${encodeURIComponent(table)}?${query}`, {}, true) as T
}
