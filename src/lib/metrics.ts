export interface DeltaResult {
  percent: number
  direction: 'up' | 'down' | 'flat'
}

/** Computes percentage delta vs previous period; returns null when previous baseline is <= 0. */
export function computeDeltaPercent(current: number, previous: number): DeltaResult | null {
  if (!Number.isFinite(previous) || previous <= 0) return null
  const percent = Math.round(((current - previous) / previous) * 1000) / 10
  if (percent > 0) return { percent, direction: 'up' }
  if (percent < 0) return { percent, direction: 'down' }
  return { percent: 0, direction: 'flat' }
}

/** Formats dwell duration in minutes, displaying 'Active' when the visitor is still inside. */
export function formatDwellMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return 'Active'
  if (minutes === 0) return '0m'
  return `${Math.round(minutes * 10) / 10}m`
}

/** Formats backend "DD/MM/YYYY HH:mm:ss" bucket timestamps for chart axes. */
export function formatBucketHourLabel(localStr: string, multiDay: boolean): string {
  const [datePart, timePart = '00:00:00'] = localStr.split(' ')
  const hhmm = timePart.slice(0, 5)
  if (!multiDay) return hhmm
  const [dd, mm] = (datePart ?? '').split('/')
  return dd && mm ? `${dd}/${mm} ${hhmm}` : hhmm
}
