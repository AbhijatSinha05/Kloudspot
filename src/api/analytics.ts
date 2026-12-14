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

export type RequestPriority = 'high' | 'low'

interface QueueTask {
  priority: RequestPriority
  run: () => void
}

const pendingQueue: QueueTask[] = []
let activeCount = 0
const MAX_CONCURRENT_ANALYTICS = 1

function drainQueue() {
  while (activeCount < MAX_CONCURRENT_ANALYTICS && pendingQueue.length > 0) {
    const highIdx = pendingQueue.findIndex((t) => t.priority === 'high')
    const nextIdx = highIdx !== -1 ? highIdx : 0
    const [task] = pendingQueue.splice(nextIdx, 1)
    activeCount += 1
    task.run()
  }
}

/**
 * Serializes heavy NDJSON analytics requests (max 1 in-flight) with priority ordering
 * so primary KPIs/charts avoid backend I/O contention.
 */
export function enqueueAnalytics<T>(
  fn: () => Promise<T>,
  priority: RequestPriority = 'high',
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    pendingQueue.push({
      priority,
      run: () => {
        fn()
          .then(resolve, reject)
          .finally(() => {
            activeCount = Math.max(0, activeCount - 1)
            drainQueue()
          })
      },
    })
    drainQueue()
  })
}

function postAnalytics<TRes, TReq extends AnalyticsRangeRequest>(
  path: string,
  body: TReq,
  priority: RequestPriority = 'high',
): Promise<TRes> {
  return enqueueAnalytics(
    () =>
      apiRequest<TRes>(path, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    priority,
  )
}

export function getFootfall(
  body: AnalyticsRangeRequest,
  priority: RequestPriority = 'high',
): Promise<FootfallResponse> {
  return postAnalytics('/api/analytics/footfall', body, priority)
}

export function getDwell(
  body: AnalyticsRangeRequest,
  priority: RequestPriority = 'high',
): Promise<DwellResponse> {
  return postAnalytics('/api/analytics/dwell', body, priority)
}

export function getOccupancy(body: AnalyticsRangeRequest): Promise<OccupancyResponse> {
  return postAnalytics('/api/analytics/occupancy', body, 'high')
}

export function getDemographics(body: AnalyticsRangeRequest): Promise<DemographicsResponse> {
  return postAnalytics('/api/analytics/demographics', body, 'high')
}

export function getEntryExit(body: EntryExitRequest): Promise<EntryExitResponse> {
  return postAnalytics('/api/analytics/entry-exit', body, 'high')
}
