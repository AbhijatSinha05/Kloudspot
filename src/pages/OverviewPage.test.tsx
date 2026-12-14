import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/auth/AuthContext'
import { DashboardFilterProvider } from '@/context/DashboardFilterContext'
import { SocketProvider } from '@/realtime/SocketContext'
import { OverviewPage } from './OverviewPage'

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts')
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 280 }}>{children}</div>
    ),
  }
})

describe('OverviewPage unified skeleton loading', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps all KPIs and charts in skeleton state until all primary queries resolve, then shows all together', async () => {
    let releaseFootfall!: () => void
    const footfallGate = new Promise<void>((res) => {
      releaseFootfall = res
    })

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
      if (url.endsWith('/api/analytics/dwell')) {
        return new Response(
          JSON.stringify({ siteId: 's1', fromUtc: 0, toUtc: 1, avgDwellMinutes: 22.1, dwellRecords: 100 }),
          { status: 200 },
        )
      }
      if (url.endsWith('/api/analytics/occupancy')) {
        return new Response(
          JSON.stringify({
            siteId: 's1',
            fromUtc: 0,
            toUtc: 1,
            timezone: 'Asia/Dubai',
            buckets: [{ utc: 0, local: '30/10/2026 10:00:00', avg: 115 }],
          }),
          { status: 200 },
        )
      }
      if (url.endsWith('/api/analytics/demographics')) {
        return new Response(
          JSON.stringify({
            siteId: 's1',
            fromUtc: 0,
            toUtc: 1,
            timezone: 'Asia/Dubai',
            buckets: [{ utc: 0, local: '30/10/2026 10:00:00', male: 60, female: 40 }],
          }),
          { status: 200 },
        )
      }
      if (url.endsWith('/api/analytics/footfall')) {
        await footfallGate
        return new Response(
          JSON.stringify({ siteId: 's1', fromUtc: 0, toUtc: 1, footfall: 6020 }),
          { status: 200 },
        )
      }
      return new Response(JSON.stringify({}), { status: 200 })
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container } = render(
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <DashboardFilterProvider>
            <SocketProvider selectedSiteId="s1">
              <OverviewPage />
            </SocketProvider>
          </DashboardFilterProvider>
        </AuthProvider>
      </QueryClientProvider>,
    )

    // Even after dwell/occupancy/demographics finish, skeletons stay visible while footfall is pending.
    await new Promise((r) => setTimeout(r, 80))
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0)
    expect(screen.queryByText('22.1m')).not.toBeInTheDocument()
    expect(screen.queryByText('Male 60%')).not.toBeInTheDocument()

    releaseFootfall()

    expect((await screen.findAllByText('6,020')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('22.1m').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Male 60%').length).toBeGreaterThan(0)
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBe(0)
  })
})
