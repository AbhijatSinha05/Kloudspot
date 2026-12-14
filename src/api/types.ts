export type SecurityLevel = 'high' | 'medium' | 'low'

export interface Zone {
  zoneId: string
  name: string
  securityLevel: SecurityLevel
}

export interface Site {
  siteId: string
  name: string
  city: string
  country: string
  timezone: string
  zones: Zone[]
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
}

export interface AnalyticsRangeRequest {
  siteId: string
  fromUtc: number
  toUtc: number
}

export interface FootfallResponse {
  siteId: string
  fromUtc: number
  toUtc: number
  footfall: number
}

export interface DwellResponse {
  siteId: string
  fromUtc: number
  toUtc: number
  avgDwellMinutes: number
  dwellRecords: number
}

export interface OccupancyBucket {
  utc: number
  local: string
  avg: number
}

export interface OccupancyResponse {
  siteId: string
  fromUtc: number
  toUtc: number
  timezone: string
  buckets: OccupancyBucket[]
}

export interface DemographicsBucket {
  utc: number
  local: string
  male: number
  female: number
}

export interface DemographicsResponse {
  siteId: string
  fromUtc: number
  toUtc: number
  timezone: string
  buckets: DemographicsBucket[]
}

export interface EntryExitRequest extends AnalyticsRangeRequest {
  pageSize: number
  pageNumber: number
}

export interface EntryExitRecord {
  personId: string
  personName: string
  gender?: string
  zoneId: string
  zoneName: string
  severity: SecurityLevel | string
  entryUtc: number
  entryLocal: string
  exitUtc: number | null
  exitLocal: string | null
  dwellMinutes: number | null
}

export interface EntryExitResponse {
  siteId: string
  fromUtc: number
  toUtc: number
  pageSize: number
  pageNumber: number
  totalRecords: number
  totalPages: number
  records: EntryExitRecord[]
}

export interface LiveOccupancyEvent {
  siteId?: string
  zoneId?: string
  zoneName?: string
  floor?: string
  occupancy?: number
  count?: number
  totalOccupancy?: number
  timestamp?: number
  [key: string]: unknown
}

export interface SocketAlertEvent {
  id?: string
  action?: string
  type?: string
  eventType?: string
  siteId?: string
  siteName?: string
  site?: string
  zoneId?: string
  zoneName?: string
  zone?: string
  severity?: SecurityLevel | string
  personName?: string
  timestamp?: number
  utc?: number
  local?: string
  message?: string
  [key: string]: unknown
}
