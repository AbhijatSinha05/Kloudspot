import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { NormalizedAlert } from '@/realtime/normalize'
import { AlertsDrawer } from './AlertsDrawer'

const alerts: NormalizedAlert[] = [
  {
    id: '1',
    action: 'entry',
    siteLabel: 'Dubai Mall',
    zoneLabel: 'HIGH Zone',
    severity: 'high',
    personName: 'Dixie Okuneva',
    timestamp: 1793388950719,
  },
  {
    id: '2',
    action: 'exit',
    siteLabel: 'Dubai Mall',
    zoneLabel: 'LOW Zone',
    severity: 'low',
    timestamp: 1793388940000,
  },
]

describe('AlertsDrawer', () => {
  it('filters displayed alerts by severity tab', async () => {
    const user = userEvent.setup()
    render(<AlertsDrawer open onOpenChange={vi.fn()} alerts={alerts} onClear={vi.fn()} />)

    expect(screen.getByText('HIGH Zone')).toBeInTheDocument()
    expect(screen.getByText('LOW Zone')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /high/i }))
    expect(screen.getByText('HIGH Zone')).toBeInTheDocument()
    expect(screen.queryByText('LOW Zone')).not.toBeInTheDocument()
  })

  it('scopes alerts to the active site by default and lets operators switch to All sites', async () => {
    const user = userEvent.setup()
    const multiSiteAlerts: NormalizedAlert[] = [
      { ...alerts[0], id: 's1-a', siteId: 's1', siteLabel: 'Dubai Mall' },
      { ...alerts[1], id: 's2-a', siteId: 's2', siteLabel: 'Tokyo Station', zoneLabel: 'Tokyo Zone' },
    ]
    render(
      <AlertsDrawer
        open
        onOpenChange={vi.fn()}
        alerts={multiSiteAlerts}
        onClear={vi.fn()}
        selectedSiteId="s1"
        selectedSiteName="Dubai Mall"
      />,
    )

    expect(screen.getByText('HIGH Zone')).toBeInTheDocument()
    expect(screen.queryByText('Tokyo Zone')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /all sites \(2\)/i }))
    expect(screen.getByText('Tokyo Zone')).toBeInTheDocument()
  })
})
