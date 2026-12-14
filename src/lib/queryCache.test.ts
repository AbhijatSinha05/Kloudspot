import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearPersistedQueryCache, hydrateQueryClient } from './queryCache'

describe('queryCache persistence', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('hydrates valid entries and drops expired ones', () => {
    const now = Date.now()
    localStorage.setItem(
      'kloudspot_query_cache_v1',
      JSON.stringify([
        { queryKey: ['footfall', 's1', 1, 2], data: { footfall: 6020 }, dataUpdatedAt: now - 1000 },
        {
          queryKey: ['footfall', 'old', 1, 2],
          data: { footfall: 10 },
          dataUpdatedAt: now - 48 * 60 * 60 * 1000,
        },
      ]),
    )

    const qc = new QueryClient()
    hydrateQueryClient(qc, now)

    expect(qc.getQueryData(['footfall', 's1', 1, 2])).toEqual({ footfall: 6020 })
    expect(qc.getQueryData(['footfall', 'old', 1, 2])).toBeUndefined()

    clearPersistedQueryCache()
    expect(localStorage.getItem('kloudspot_query_cache_v1')).toBeNull()
  })
})
