const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:8000/api/'
const CACHE_SECONDS = 60

type Paginated<T> = {
  results: T[]
  next: string | null
}

function buildUrl(path: string, params: Record<string, string | undefined> = {}): URL {
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL : `${API_BASE_URL}/`
  const url = new URL(path, base)
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value)
  }
  return url
}

export type ApiResponse = {
  status: number
  body: unknown
}

export function firstValidationMessage(body: unknown): string | null {
  const error = (body as { error?: { details?: unknown } } | null)?.error
  const details = error?.details ?? body
  if (!details || typeof details !== 'object') return null
  for (const value of Object.values(details)) {
    if (typeof value === 'string') return value
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  }
  return null
}

export async function apiPost(path: string, payload: unknown): Promise<ApiResponse> {
  const response = await fetch(buildUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  const body: unknown = await response.json().catch(() => null)
  return { status: response.status, body }
}

// A 404 means the resource does not exist or is not public, so callers get null instead of an error page.
async function fetchJson<T>(url: string): Promise<T | null> {
  const response = await fetch(url, { next: { revalidate: CACHE_SECONDS } })
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`EventFlow API responded ${response.status} for ${url}`)
  }
  return (await response.json()) as T
}

export async function apiGet<T>(path: string): Promise<T | null> {
  return fetchJson<T>(buildUrl(path).toString())
}

export async function apiGetAll<T>(path: string, params?: Record<string, string | undefined>): Promise<T[]> {
  const items: T[] = []
  let next: string | null = buildUrl(path, params).toString()

  while (next) {
    const page: Paginated<T> | null = await fetchJson<Paginated<T>>(next)
    if (!page) break
    items.push(...page.results)
    next = page.next
  }

  return items
}

export async function apiWithToken(
  method: 'POST' | 'DELETE',
  path: string,
  token: string,
  payload?: unknown,
): Promise<ApiResponse> {
  const hasBody = payload !== undefined
  const response = await fetch(buildUrl(path), {
    method,
    headers: {
      Accept: 'application/json',
      Authorization: `Token ${token}`,
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    },
    body: hasBody ? JSON.stringify(payload) : undefined,
    cache: 'no-store',
  })
  const body: unknown = await response.json().catch(() => null)
  return { status: response.status, body }
}

// Returns null for 401 (session expired) and 404 so the caller can decide between sign-in and not-found.
export async function apiGetWithToken<T>(path: string, token: string): Promise<T | null> {
  const response = await fetch(buildUrl(path), {
    headers: { Accept: 'application/json', Authorization: `Token ${token}` },
    cache: 'no-store',
  })
  if (response.status === 401 || response.status === 404) return null
  if (!response.ok) {
    throw new Error(`EventFlow API responded ${response.status} for ${path}`)
  }
  return (await response.json()) as T
}

// Per-user data must never be cached across users, so this variant skips the shared revalidation cache.
// A 401 returns null so the caller can send the visitor to sign in again.
export async function apiGetAllWithToken<T>(path: string, token: string): Promise<T[] | null> {
  const items: T[] = []
  let next: string | null = buildUrl(path).toString()

  while (next) {
    const response = await fetch(next, {
      headers: { Accept: 'application/json', Authorization: `Token ${token}` },
      cache: 'no-store',
    })
    if (response.status === 401) return null
    if (!response.ok) {
      throw new Error(`EventFlow API responded ${response.status} for ${next}`)
    }
    const page = (await response.json()) as Paginated<T>
    items.push(...page.results)
    next = page.next
  }

  return items
}
