import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardFilterProvider } from '@/context/DashboardFilterContext'
import { CrowdEntriesPage } from './CrowdEntriesPage'

describe('CrowdEntriesPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders visitor entry/exit rows and filters by search and Inside Only', async () => {
    const user = userEvent.setup()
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
          totalRecords: 2,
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
            {
              personId: 'p2',
              personName: 'Dixie Okuneva',
              gender: 'female',
              zoneId: 'z2',
              zoneName: 'Dubai Mall HIGH Zone',
              severity: 'high',
              entryUtc: 1793388900000,
              entryLocal: '30/10/2026 19:35:00',
              exitUtc: 1793389200000,
              exitLocal: '30/10/2026 19:40:00',
              dwellMinutes: 5,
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
    expect(screen.getByText('Dixie Okuneva')).toBeInTheDocument()
    expect(screen.getByText('Inside')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /inside only/i }))
    expect(screen.getByText('Rosa Cronin')).toBeInTheDocument()
    expect(screen.queryByText('Dixie Okuneva')).not.toBeInTheDocument()

    await user.type(screen.getByLabelText(/filter entries/i), 'nomatch')
    expect(screen.getByText(/no records on this page match your current filter/i)).toBeInTheDocument()
  })

  it('scans across all pages when filtering a multi-page date range', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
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
      const body = init?.body ? (JSON.parse(String(init.body)) as { pageSize?: number }) : {}
      if ((body.pageSize ?? 25) > 25) {
        return new Response(
          JSON.stringify({
            siteId: 's1',
            fromUtc: 0,
            toUtc: 1,
            pageSize: 60,
            pageNumber: 1,
            totalRecords: 60,
            totalPages: 1,
            records: [
              {
                personId: 'p99',
                personName: 'Amina Farooq',
                gender: 'female',
                zoneId: 'z2',
                zoneName: 'Dubai Mall HIGH Zone',
                severity: 'high',
                entryUtc: 1793388900000,
                entryLocal: '30/10/2026 19:35:00',
                exitUtc: null,
                exitLocal: null,
                dwellMinutes: null,
              },
            ],
          }),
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
          totalRecords: 60,
          totalPages: 3,
          records: [
            {
              personId: 'p1',
              personName: 'First Page Visitor',
              gender: 'male',
              zoneId: 'z1',
              zoneName: 'Dubai Mall LOW Zone',
              severity: 'low',
              entryUtc: 1793388964740,
              entryLocal: '30/10/2026 19:36:04',
              exitUtc: 1793389200000,
              exitLocal: '30/10/2026 19:40:00',
              dwellMinutes: 4,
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

    expect(await screen.findByText('First Page Visitor')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /inside only/i }))
    expect(await screen.findByText('Amina Farooq')).toBeInTheDocument()
  })
})
