import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DashboardFilterProvider } from '@/context/DashboardFilterContext'
import { CrowdEntriesPage } from './CrowdEntriesPage'

describe('CrowdEntriesPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders visitor entry/exit rows including Inside status for null exitUtc', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/api/sites')) {
        return new Response(
          JSON.stringify([
            {
              siteId: 's1',
              name: 'Dubai Mall',
              city: 'Dubai',
              country: 'UAE',
              timezone: 'Asia/Dubai',
              zones: [],
            },
          ]),
          { status: 200 },
        )
      }
      return new Response(
        JSON.stringify({
          siteId: 's1',
          fromUtc: 0,
          toUtc: 1,
          pageSize: 25,
          pageNumber: 1,
          totalRecords: 1,
          totalPages: 1,
          records: [
            {
              personId: 'p1',
              personName: 'Rosa Cronin',
              gender: 'male',
              zoneId: 'z1',
              zoneName: 'Dubai Mall MEDIUM Zone',
              severity: 'medium',
              entryUtc: 1793388964740,
              entryLocal: '30/10/2026 19:36:04',
              exitUtc: null,
              exitLocal: null,
              dwellMinutes: null,
            },
          ],
        }),
        { status: 200 },
      )
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <DashboardFilterProvider>
          <CrowdEntriesPage />
        </DashboardFilterProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Rosa Cronin')).toBeInTheDocument()
    expect(screen.getByText('Inside')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
  })
})
