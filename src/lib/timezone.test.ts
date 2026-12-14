import { describe, expect, it } from 'vitest'
import { getPreviousPeriodRange, getRangeForPreset, getSiteDayBoundsUtc } from './timezone'

describe('timezone helpers', () => {
  it('computes exact UTC bounds for a date in Asia/Tokyo (UTC+9)', () => {
    const bounds = getSiteDayBoundsUtc('2025-12-10', 'Asia/Tokyo')
    expect(bounds.fromUtc).toBe(1765292400000)
    expect(bounds.toUtc).toBe(1765378799999)
  })

  it('computes exact UTC bounds for a date in Asia/Dubai (UTC+4)', () => {
    const bounds = getSiteDayBoundsUtc('2026-10-30', 'Asia/Dubai')
    expect(bounds.fromUtc).toBe(Date.UTC(2026, 9, 29, 20, 0, 0, 0))
    expect(bounds.toUtc).toBe(Date.UTC(2026, 9, 30, 19, 59, 59, 999))
  })

  it('computes equal-length previous period range', () => {
    const prev = getPreviousPeriodRange(1765292400000, 1765378799999)
    expect(prev.toUtc).toBe(1765292399999)
    expect(prev.toUtc - prev.fromUtc).toBe(1765378799999 - 1765292400000)
  })

  it('computes yesterday preset in site timezone', () => {
    const now = Date.UTC(2025, 11, 11, 2, 0, 0)
    const range = getRangeForPreset('yesterday', 'Asia/Tokyo', now)
    expect(range.fromUtc).toBe(1765292400000)
    expect(range.toUtc).toBe(1765378799999)
  })

  it('resolves latest preset to the active staging dataset day in site timezone', () => {
    const range = getRangeForPreset('latest', 'Asia/Dubai')
    expect(range.fromUtc).toBe(Date.UTC(2026, 9, 29, 20, 0, 0, 0))
    expect(range.toUtc).toBe(Date.UTC(2026, 9, 30, 19, 59, 59, 999))
  })
})
