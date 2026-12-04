const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api'

function unavailableMessage() {
  return import.meta.env.DEV
    ? 'The account server is not running. Run "npm run dev:api" and make sure server/.env has a reachable DATABASE_URL.'
    : 'The account server is not available yet. The site owner needs to deploy the app server and connect it to the Supabase database.'
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    })
  } catch {
    throw new ApiError(unavailableMessage(), 0)
  }
  const body = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 502) {
      throw new ApiError(unavailableMessage(), response.status)
    }
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message
    throw new ApiError(message ?? `Request failed (${response.status})`, response.status)
  }

  return body as T
}
