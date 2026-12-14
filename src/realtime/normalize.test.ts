import { describe, expect, it } from 'vitest'
import { extractOccupancyCount, normalizeAlertEvent } from './normalize'

describe('Socket.IO payload normalization', () => {
  it('normalizes alert event fields across possible backend shapes', () => {
    const alert = normalizeAlertEvent({
      action: 'entry',
      siteName: 'Dubai Mall',
      zoneName: 'HIGH Zone',
      severity: 'high',
      personName: 'Rosa Cronin',
      timestamp: 1793388964740,
    })

    expect(alert.action).toBe('entry')
    expect(alert.siteLabel).toBe('Dubai Mall')
    expect(alert.zoneLabel).toBe('HIGH Zone')
    expect(alert.severity).toBe('high')
    expect(alert.personName).toBe('Rosa Cronin')
    expect(alert.timestamp).toBe(1793388964740)
  })

  it('extracts numeric live occupancy from occupancy/count/totalOccupancy keys', () => {
    expect(extractOccupancyCount({ occupancy: 142 })).toBe(142)
    expect(extractOccupancyCount({ count: 88 })).toBe(88)
    expect(extractOccupancyCount({ totalOccupancy: 310 })).toBe(310)
    expect(extractOccupancyCount({})).toBeNull()
  })
})
