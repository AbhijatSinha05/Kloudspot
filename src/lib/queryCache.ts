import type { QueryClient } from '@tanstack/react-query'

const CACHE_KEY = 'kloudspot_query_cache_v1'
const MAX_CACHE_AGE_MS = 24 * 60 * 60 * 1000
const MAX_PERSISTED_ENTRIES = 40

interface PersistedEntry {
  queryKey: unknown[]
  data: unknown
  dataUpdatedAt: number
}

/** Hydrates a QueryClient synchronously from localStorage cache entries younger than 24h. */
export function hydrateQueryClient(queryClient: QueryClient, nowMs = Date.now()): void {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (!raw) return
    const entries = JSON.parse(raw) as PersistedEntry[]
    if (!Array.isArray(entries)) return

    for (const entry of entries) {
      if (
        !entry ||
        !Array.isArray(entry.queryKey) ||
        typeof entry.dataUpdatedAt !== 'number' ||
        nowMs - entry.dataUpdatedAt > MAX_CACHE_AGE_MS
      ) {
        continue
      }
      queryClient.setQueryData(entry.queryKey, entry.data, {
        updatedAt: entry.dataUpdatedAt,
      })
    }
  } catch {
    // Corrupt cache should never block app startup
  }
}

/** Subscribes to QueryClient cache updates and persists successful responses to localStorage. */
export function attachQueryCachePersistence(queryClient: QueryClient): () => void {
  let timer: number | null = null

  const flush = () => {
    timer = null
    try {
      const queries = queryClient
        .getQueryCache()
        .getAll()
        .filter((q) => q.state.status === 'success' && q.state.data !== undefined)
        .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
        .slice(0, MAX_PERSISTED_ENTRIES)

      const payload: PersistedEntry[] = queries.map((q) => ({
        queryKey: [...q.queryKey],
        data: q.state.data,
        dataUpdatedAt: q.state.dataUpdatedAt,
      }))

      window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota / serialization errors
    }
  }

  return queryClient.getQueryCache().subscribe(() => {
    if (timer !== null) window.clearTimeout(timer)
    timer = window.setTimeout(flush, 150)
  })
}

/** Clears persisted query cache (used on sign-out / 401). */
export function clearPersistedQueryCache(): void {
  try {
    window.localStorage.removeItem(CACHE_KEY)
  } catch {
    // Ignore storage errors
  }
}
