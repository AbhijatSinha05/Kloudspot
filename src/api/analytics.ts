import { apiRequest } from './client'
import type {
  AnalyticsRangeRequest,
  DemographicsResponse,
  DwellResponse,
  EntryExitRequest,
  EntryExitResponse,
  FootfallResponse,
  OccupancyResponse,
} from './types'

function postAnalytics<TRes, TReq extends AnalyticsRangeRequest>(path: string, body: TReq): Promise<TRes> {
  return apiRequest<TRes>(path, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function getFootfall(body: AnalyticsRangeRequest): Promise<FootfallResponse> {
  return postAnalytics('/api/analytics/footfall', body)
}

export function getDwell(body: AnalyticsRangeRequest): Promise<DwellResponse> {
  return postAnalytics('/api/analytics/dwell', body)
}

export function getOccupancy(body: AnalyticsRangeRequest): Promise<OccupancyResponse> {
  return postAnalytics('/api/analytics/occupancy', body)
}

export function getDemographics(body: AnalyticsRangeRequest): Promise<DemographicsResponse> {
  return postAnalytics('/api/analytics/demographics', body)
}

export function getEntryExit(body: EntryExitRequest): Promise<EntryExitResponse> {
  return postAnalytics('/api/analytics/entry-exit', body)
}
