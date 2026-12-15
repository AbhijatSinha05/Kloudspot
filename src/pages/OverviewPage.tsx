import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Activity, Clock, Footprints, Play, RefreshCw } from 'lucide-react'
import type { DemographicsBucket, OccupancyBucket } from '@/api/types'
import { getDemographics, getDwell, getEntryExit, getFootfall, getOccupancy } from '@/api/analytics'
import { DemographicsCharts } from '@/components/dashboard/DemographicsCharts'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { OccupancyChart } from '@/components/dashboard/OccupancyChart'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDashboardFilters } from '@/context/DashboardFilterContext'
import { computeDeltaPercent, formatDwellMinutes } from '@/lib/metrics'
import { getPreviousPeriodRange, getSiteDateString } from '@/lib/timezone'
import { useRealtime } from '@/realtime/SocketContext'

const HISTORICAL_STALE_MS = 24 * 60 * 60 * 1000
const LIVE_STALE_MS = 60_000
const EMPTY_OCCUPANCY_BUCKETS: OccupancyBucket[] = []
const EMPTY_DEMOGRAPHICS_BUCKETS: DemographicsBucket[] = []

/** Main overview analytics screen combining live occupancy, KPIs, and time-series charts. */
export function OverviewPage() {
  const {
    selectedSite,
    selectedSiteId,
    isLoadingSites,
    sitesError,
    preset,
    range,
    setPreset,
    setCustomDate,
  } = useDashboardFilters()
  const { liveOccupancy, liveOccupancyUpdatedAt, zoneOccupancy, startSim, simBusy } = useRealtime()
  const [mountNowMs] = useState(() => Date.now())

  const prevRange = getPreviousPeriodRange(range.fromUtc, range.toUtc)
  const enabled = Boolean(selectedSiteId)
  const multiDay = preset === 'last7d'
  const staleTime =
    preset !== 'today' && range.toUtc < mountNowMs - 3600_000 ? HISTORICAL_STALE_MS : LIVE_STALE_MS

  // Ordered fastest-first through the analytics queue so KPIs & charts populate progressively.
  const dwellQuery = useQuery({
    queryKey: ['dwell', selectedSiteId, range.fromUtc, range.toUtc],
    queryFn: () =>
      getDwell({ siteId: selectedSiteId!, fromUtc: range.fromUtc, toUtc: range.toUtc }, 'high'),
    enabled,
    staleTime,
  })

  const occupancyQuery = useQuery({
    queryKey: ['occupancy', selectedSiteId, range.fromUtc, range.toUtc],
    queryFn: () =>
      getOccupancy({ siteId: selectedSiteId!, fromUtc: range.fromUtc, toUtc: range.toUtc }),
    enabled,
    staleTime,
  })

  const demographicsQuery = useQuery({
    queryKey: ['demographics', selectedSiteId, range.fromUtc, range.toUtc],
    queryFn: () =>
      getDemographics({ siteId: selectedSiteId!, fromUtc: range.fromUtc, toUtc: range.toUtc }),
    enabled,
    staleTime,
  })

  const footfallQuery = useQuery({
    queryKey: ['footfall', selectedSiteId, range.fromUtc, range.toUtc],
    queryFn: () =>
      getFootfall({ siteId: selectedSiteId!, fromUtc: range.fromUtc, toUtc: range.toUtc }, 'high'),
    enabled,
    staleTime,
  })

  const primaryLoaded =
    footfallQuery.isSuccess &&
    dwellQuery.isSuccess &&
    occupancyQuery.isSuccess &&
    demographicsQuery.isSuccess

  // Defer previous-period comparison scans until all primary metrics/charts have rendered.
  const prevDwellQuery = useQuery({
    queryKey: ['dwell', selectedSiteId, prevRange.fromUtc, prevRange.toUtc],
    queryFn: () =>
      getDwell(
        { siteId: selectedSiteId!, fromUtc: prevRange.fromUtc, toUtc: prevRange.toUtc },
        'low',
      ),
    enabled: enabled && primaryLoaded,
    staleTime,
  })

  const prevFootfallQuery = useQuery({
    queryKey: ['footfall', selectedSiteId, prevRange.fromUtc, prevRange.toUtc],
    queryFn: () =>
      getFootfall(
        { siteId: selectedSiteId!, fromUtc: prevRange.fromUtc, toUtc: prevRange.toUtc },
        'low',
      ),
    enabled: enabled && primaryLoaded,
    staleTime,
  })

  const buckets = occupancyQuery.data?.buckets ?? EMPTY_OCCUPANCY_BUCKETS
  const demographicsBuckets = demographicsQuery.data?.buckets ?? EMPTY_DEMOGRAPHICS_BUCKETS

  // Reflect real-time Socket.IO occupancy into the active current-hour bucket without polling.
  const chartBuckets = useMemo(() => {
    if (liveOccupancy === null || buckets.length === 0) return buckets
    const refMs = liveOccupancyUpdatedAt ?? mountNowMs
    let updated = false
    const next = buckets.map((b) => {
      if (refMs >= b.utc && refMs < b.utc + 3_600_000 && b.avg !== liveOccupancy) {
        updated = true
        return { ...b, avg: liveOccupancy }
      }
      return b
    })
    return updated ? next : buckets
  }, [buckets, liveOccupancy, liveOccupancyUpdatedAt, mountNowMs])

  const latestActiveBucket = [...buckets].reverse().find((b) => b.avg > 0)
  const latestBucketOcc = latestActiveBucket
    ? Math.round(latestActiveBucket.avg)
    : buckets.length > 0
      ? Math.round(buckets[buckets.length - 1].avg)
      : 0
  const displayedLiveOccupancy = liveOccupancy ?? latestBucketOcc

  const footfallDelta =
    footfallQuery.data && prevFootfallQuery.data
      ? computeDeltaPercent(footfallQuery.data.footfall, prevFootfallQuery.data.footfall)
      : null

  const dwellDelta =
    dwellQuery.data && prevDwellQuery.data
      ? computeDeltaPercent(dwellQuery.data.avgDwellMinutes, prevDwellQuery.data.avgDwellMinutes)
      : null

  const firstError =
    sitesError ||
    footfallQuery.error ||
    dwellQuery.error ||
    occupancyQuery.error ||
    demographicsQuery.error

  const isOverviewLoading =
    !firstError &&
    (isLoadingSites ||
      !selectedSiteId ||
      dwellQuery.isLoading ||
      occupancyQuery.isLoading ||
      demographicsQuery.isLoading ||
      footfallQuery.isLoading)

  const noDataInRange =
    !firstError &&
    !isOverviewLoading &&
    (footfallQuery.data?.footfall ?? 0) === 0 &&
    buckets.every((b) => b.avg === 0)

  // If "Today" has zero records, look up the newest recorded visit and jump to its date dynamically.
  const latestRecordQuery = useQuery({
    queryKey: ['latest-entry-date', selectedSiteId],
    queryFn: () =>
      getEntryExit({
        siteId: selectedSiteId!,
        fromUtc: 0,
        toUtc: mountNowMs + 86_400_000,
        pageSize: 1,
        pageNumber: 1,
      }),
    enabled: Boolean(selectedSiteId) && preset === 'today' && noDataInRange,
    staleTime: 5 * 60_000,
  })

  useEffect(() => {
    if (!selectedSiteId || !selectedSite || preset !== 'today' || !noDataInRange) return
    const latestEntry = latestRecordQuery.data?.records?.[0]
    if (!latestEntry) return
    const latestDate = getSiteDateString(latestEntry.entryUtc, selectedSite.timezone)
    const todayDate = getSiteDateString(mountNowMs, selectedSite.timezone)
    if (latestDate !== todayDate) {
      setCustomDate(latestDate)
      setPreset('custom')
    }
  }, [
    latestRecordQuery.data,
    mountNowMs,
    noDataInRange,
    preset,
    selectedSite,
    selectedSiteId,
    setCustomDate,
    setPreset,
  ])

  const zoneEntries = Object.entries(zoneOccupancy)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {selectedSite
              ? `${selectedSite.name} (${selectedSite.city}, ${selectedSite.country}) • ${selectedSite.zones.length} zones • ${range.label}`
              : 'Loading site analytics...'}
          </p>
        </div>
        {zoneEntries.length > 0 && (
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span className="text-xs text-muted-foreground">Current zone occupancy</span>
            <div className="flex max-w-full flex-wrap gap-1.5 sm:justify-end">
              {zoneEntries.map(([zone, count]) => (
                <Badge key={zone} variant="outline" className="tabular-nums">
                  {zone}: {count}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {firstError && (
        <Alert variant="destructive">
          <AlertTitle>Failed to load analytics</AlertTitle>
          <AlertDescription className="mt-2 flex items-center justify-between gap-3">
            <span>{firstError instanceof Error ? firstError.message : 'Unexpected API error'}</span>
            <Button
              size="sm"
              variant="outline"
              className="ps-2 pe-2.5"
              onClick={() => {
                void dwellQuery.refetch()
                void occupancyQuery.refetch()
                void demographicsQuery.refetch()
                void footfallQuery.refetch()
              }}
            >
              <RefreshCw className="size-3.5" strokeWidth={2} absoluteStrokeWidth />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {noDataInRange && (
        <Alert>
          <AlertTitle>No activity recorded for {range.label}</AlertTitle>
          <AlertDescription className="mt-2 flex flex-wrap items-center gap-2">
            <span>
              Start the live simulator to stream real-time activity, or choose another date range
              in the header.
            </span>
            <Button
              size="sm"
              variant="outline"
              className="ps-2 pe-2.5"
              disabled={simBusy}
              onClick={startSim}
            >
              <Play className="size-3.5 translate-x-px" strokeWidth={2} absoluteStrokeWidth />
              Start Simulator
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          title="Live Occupancy"
          value={displayedLiveOccupancy}
          icon={Activity}
          liveBadge
          loading={isOverviewLoading}
          subtitle={
            liveOccupancy !== null ? 'Real-time Socket.IO feed' : 'Latest hourly baseline'
          }
        />
        <KpiCard
          title={preset === 'today' ? "Today's Footfall" : 'Total Footfall'}
          value={footfallQuery.data?.footfall ?? 0}
          icon={Footprints}
          loading={isOverviewLoading}
          delta={footfallDelta}
          subtitle="vs previous equal period"
        />
        <KpiCard
          title="Average Dwell Time"
          value={formatDwellMinutes(dwellQuery.data?.avgDwellMinutes ?? 0)}
          icon={Clock}
          loading={isOverviewLoading}
          delta={dwellDelta}
          subtitle={
            dwellQuery.data
              ? `${dwellQuery.data.dwellRecords.toLocaleString()} dwell records`
              : undefined
          }
        />
      </div>

      <OccupancyChart
        buckets={chartBuckets}
        timezone={occupancyQuery.data?.timezone ?? selectedSite?.timezone}
        multiDay={multiDay}
        loading={isOverviewLoading}
      />

      <DemographicsCharts
        buckets={demographicsBuckets}
        timezone={demographicsQuery.data?.timezone ?? selectedSite?.timezone}
        multiDay={multiDay}
        loading={isOverviewLoading}
      />
    </div>
  )
}
