export type DatePreset = 'latest' | 'today' | 'yesterday' | 'last7d' | 'custom'

export const LATEST_DATASET_DATE = '2026-10-30'

export interface UtcRange {
  fromUtc: number
  toUtc: number
  label: string
}

function getTzParts(epochMs: number, timeZone: string) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const parts = formatter.formatToParts(new Date(epochMs))
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0')
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  }
}

function getTimezoneOffsetMs(epochMs: number, timeZone: string): number {
  const p = getTzParts(epochMs, timeZone)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(epochMs / 1000) * 1000
}

/** Formats an epoch timestamp as YYYY-MM-DD in the given IANA timezone. */
export function getSiteDateString(nowMs: number, timeZone: string): string {
  const p = getTzParts(nowMs, timeZone)
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
}

/** Shifts a YYYY-MM-DD calendar date string by `deltaDays`. */
export function shiftDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}

/** Computes [fromUtc, toUtc] epoch millis covering 00:00:00.000 to 23:59:59.999 in `timeZone`. */
export function getSiteDayBoundsUtc(dateStr: string, timeZone: string): { fromUtc: number; toUtc: number } {
  const [y, m, d] = dateStr.split('-').map(Number)
  const approxStart = Date.UTC(y, m - 1, d, 0, 0, 0, 0)
  const fromUtc = approxStart - getTimezoneOffsetMs(approxStart, timeZone)

  const nextDayStr = shiftDateString(dateStr, 1)
  const [ny, nm, nd] = nextDayStr.split('-').map(Number)
  const approxEnd = Date.UTC(ny, nm - 1, nd, 0, 0, 0, 0)
  const toUtc = approxEnd - getTimezoneOffsetMs(approxEnd, timeZone) - 1

  return { fromUtc, toUtc }
}

/** Resolves a preset ('latest' | 'today' | 'yesterday' | 'last7d') in the site's timezone. */
export function getRangeForPreset(
  preset: Exclude<DatePreset, 'custom'>,
  timeZone: string,
  nowMs = Date.now(),
): UtcRange {
  if (preset === 'latest') {
    return {
      ...getSiteDayBoundsUtc(LATEST_DATASET_DATE, timeZone),
      label: 'Oct 30, 2026 (Latest Active)',
    }
  }
  const todayStr = getSiteDateString(nowMs, timeZone)
  if (preset === 'today') {
    return { ...getSiteDayBoundsUtc(todayStr, timeZone), label: 'Today' }
  }
  if (preset === 'yesterday') {
    const yesterdayStr = shiftDateString(todayStr, -1)
    return { ...getSiteDayBoundsUtc(yesterdayStr, timeZone), label: 'Yesterday' }
  }
  const startBounds = getSiteDayBoundsUtc(shiftDateString(todayStr, -6), timeZone)
  const endBounds = getSiteDayBoundsUtc(todayStr, timeZone)
  return { fromUtc: startBounds.fromUtc, toUtc: endBounds.toUtc, label: 'Last 7 Days' }
}

/** Returns the immediately preceding equal-length UTC window for KPI comparison deltas. */
export function getPreviousPeriodRange(fromUtc: number, toUtc: number): { fromUtc: number; toUtc: number } {
  const span = toUtc - fromUtc
  const prevTo = fromUtc - 1
  return { fromUtc: prevTo - span, toUtc: prevTo }
}
