import { render, screen } from '@testing-library/react'
import { Users } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { KpiCard } from './KpiCard'

describe('KpiCard', () => {
  it('renders formatted value and positive delta comparison badge', () => {
    render(
      <KpiCard
        title="Today's Footfall"
        value={6020}
        icon={Users}
        delta={{ percent: 14.5, direction: 'up' }}
        subtitle="vs previous period"
      />,
    )

    expect(screen.getByText("Today's Footfall")).toBeInTheDocument()
    expect(screen.getByText('+14.5%')).toBeInTheDocument()
    expect(screen.getByText('vs previous period')).toBeInTheDocument()
  })

  it('renders long titles and subtitles without flattening the card text', () => {
    const { container } = render(
      <KpiCard
        title="Paramètres de confidentialité et de sécurité"
        value={12345678.9}
        icon={Users}
        delta={{ percent: -42.5, direction: 'down' }}
        subtitle="1,284 dwell records across all visitor management zones"
      />,
    )

    expect(screen.getByText('Paramètres de confidentialité et de sécurité')).toBeInTheDocument()
    expect(screen.getByText(/12,?345,?678\.9|1,23,45,678\.9/)).toBeInTheDocument()
    expect(screen.getByText('-42.5%')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="card-title"]')).toHaveClass('min-w-0')
  })

  it('guards non-finite metric and delta values', () => {
    render(
      <KpiCard
        title="Average"
        value={Number.NaN}
        icon={Users}
        delta={{ percent: Number.POSITIVE_INFINITY, direction: 'up' }}
      />,
    )

    expect(screen.getAllByText('Unavailable')).toHaveLength(2)
  })
})
