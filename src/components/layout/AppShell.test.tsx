import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/auth/AuthContext'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ThemeProvider } from '@/lib/theme'
import { AppShell } from './AppShell'

vi.mock('socket.io-client', () => ({
  io: () => ({
    on: vi.fn(),
    disconnect: vi.fn(),
  }),
}))

describe('AppShell with shadcn Sidebar', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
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
      ),
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders navigation links and toggles desktop sidebar state via SidebarTrigger', async () => {
    const user = userEvent.setup()
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <QueryClientProvider client={qc}>
            <TooltipProvider>
              <AuthProvider>
                <Routes>
                  <Route element={<AppShell />}>
                    <Route path="/" element={<div>Overview Content</div>} />
                    <Route path="/entries" element={<div>Entries Content</div>} />
                  </Route>
                </Routes>
              </AuthProvider>
            </TooltipProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /overview/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /crowd entries/i })).toBeInTheDocument()

    const sidebarWrapper = container.querySelector('[data-slot="sidebar"]')
    expect(sidebarWrapper).toHaveAttribute('data-state', 'expanded')

    const trigger = container.querySelector('[data-sidebar="trigger"]') as HTMLButtonElement
    expect(trigger).toBeInTheDocument()
    await user.click(trigger)
    expect(sidebarWrapper).toHaveAttribute('data-state', 'collapsed')
  })
})
