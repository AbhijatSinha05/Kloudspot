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
})
