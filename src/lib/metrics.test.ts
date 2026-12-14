import { describe, expect, it } from 'vitest'
import { computeDeltaPercent, formatBucketHourLabel, formatDwellMinutes } from './metrics'

describe('metrics helpers', () => {
  it('computes positive, negative, and null delta when previous is zero', () => {
    expect(computeDeltaPercent(120, 100)).toEqual({ percent: 20, direction: 'up' })
    expect(computeDeltaPercent(75, 100)).toEqual({ percent: -25, direction: 'down' })
    expect(computeDeltaPercent(100, 100)).toEqual({ percent: 0, direction: 'flat' })
    expect(computeDeltaPercent(50, 0)).toBeNull()
  })

  it('formats dwell minutes cleanly', () => {
    expect(formatDwellMinutes(null)).toBe('Active')
    expect(formatDwellMinutes(22.19)).toBe('22.2m')
    expect(formatDwellMinutes(0)).toBe('0m')
  })

  it('formats bucket local strings for single-day and multi-day charts', () => {
    expect(formatBucketHourLabel('30/10/2026 14:00:00', false)).toBe('14:00')
    expect(formatBucketHourLabel('30/10/2026 14:00:00', true)).toBe('30/10 14:00')
  })
})
