import type { LiveOccupancyEvent, SecurityLevel, SocketAlertEvent } from '@/api/types'

export interface NormalizedAlert {
  id: string
  action: string
  siteId?: string
  siteLabel: string
  zoneLabel: string
  severity: SecurityLevel
  personName?: string
  timestamp: number
}

function toSeverity(val: unknown): SecurityLevel {
  const s = String(val ?? 'low').toLowerCase()
  if (s === 'high' || s === 'medium' || s === 'low') return s
  return 'low'
}

/** Normalizes incoming Socket.IO `alert` payloads across varying backend field aliases. */
export function normalizeAlertEvent(raw: SocketAlertEvent): NormalizedAlert {
  const timestamp = Number(raw.timestamp ?? raw.utc ?? Date.now())
  const action = String(raw.action ?? raw.type ?? raw.eventType ?? 'activity').toLowerCase()
  const siteLabel = String(raw.siteName ?? raw.site ?? raw.siteId ?? 'Unknown Site')
  const zoneLabel = String(raw.zoneName ?? raw.zone ?? raw.zoneId ?? 'General Zone')
  const id = String(
    raw.id ?? `${timestamp}-${action}-${zoneLabel}-${Math.random().toString(36).slice(2, 7)}`,
  )
  return {
    id,
    action,
    siteId: raw.siteId ? String(raw.siteId) : undefined,
    siteLabel,
    zoneLabel,
    severity: toSeverity(raw.severity),
    personName: raw.personName ? String(raw.personName) : undefined,
    timestamp: Number.isFinite(timestamp) ? timestamp : Date.now(),
  }
}

/** Extracts the numeric occupancy count from Socket.IO `live_occupancy` payloads. */
export function extractOccupancyCount(raw: LiveOccupancyEvent): number | null {
  const candidate = raw.totalOccupancy ?? raw.occupancy ?? raw.count
  return typeof candidate === 'number' && Number.isFinite(candidate) ? candidate : null
}
