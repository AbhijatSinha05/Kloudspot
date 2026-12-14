import { useQuery } from '@tanstack/react-query'
import { Activity, Clock, Footprints, Play, RefreshCw } from 'lucide-react'
import { getDemographics, getDwell, getFootfall, getOccupancy } from '@/api/analytics'
import { DemographicsCharts } from '@/components/dashboard/DemographicsCharts'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { OccupancyChart } from '@/components/dashboard/OccupancyChart'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useDashboardFilters } from '@/context/DashboardFilterContext'
import { computeDeltaPercent, formatDwellMinutes } from '@/lib/metrics'
import { getPreviousPeriodRange } from '@/lib/timezone'
import { useRealtime } from '@/realtime/SocketContext'

/** Main overview analytics screen combining live occupancy, KPIs, and time-series charts. */
export function OverviewPage() {
  const { selectedSite, selectedSiteId, preset, range, setPreset, setCustomDate } =
    useDashboardFilters()
  const { liveOccupancy, zoneOccupancy, startSim, simBusy } = useRealtime()

  const prevRange = getPreviousPeriodRange(range.fromUtc, range.toUtc)
  const enabled = Boolean(selectedSiteId)
  const multiDay = preset === 'last7d'

  const footfallQuery = useQuery({
    queryKey: ['footfall', selectedSiteId, range.fromUtc, range.toUtc],
    queryFn: () =>
      getFootfall({ siteId: selectedSiteId!, fromUtc: range.fromUtc, toUtc: range.toUtc }),
    enabled,
  })

  const prevFootfallQuery = useQuery({
    queryKey: ['footfall', selectedSiteId, prevRange.fromUtc, prevRange.toUtc],
    queryFn: () =>
      getFootfall({ siteId: selectedSiteId!, fromUtc: prevRange.fromUtc, toUtc: prevRange.toUtc }),
    enabled,
  })

  const dwellQuery = useQuery({
    queryKey: ['dwell', selectedSiteId, range.fromUtc, range.toUtc],
    queryFn: () =>
      getDwell({ siteId: selectedSiteId!, fromUtc: range.fromUtc, toUtc: range.toUtc }),
    enabled,
  })

  const prevDwellQuery = useQuery({
    queryKey: ['dwell', selectedSiteId, prevRange.fromUtc, prevRange.toUtc],
    queryFn: () =>
      getDwell({ siteId: selectedSiteId!, fromUtc: prevRange.fromUtc, toUtc: prevRange.toUtc }),
    enabled,
  })

  const occupancyQuery = useQuery({
    queryKey: ['occupancy', selectedSiteId, range.fromUtc, range.toUtc],
    queryFn: () =>
      getOccupancy({ siteId: selectedSiteId!, fromUtc: range.fromUtc, toUtc: range.toUtc }),
    enabled,
  })

  const demographicsQuery = useQuery({
    queryKey: ['demographics', selectedSiteId, range.fromUtc, range.toUtc],
    queryFn: () =>
      getDemographics({ siteId: selectedSiteId!, fromUtc: range.fromUtc, toUtc: range.toUtc }),
    enabled,
  })

  const buckets = occupancyQuery.data?.buckets ?? []
  const latestBucketOcc = buckets.length > 0 ? Math.round(buckets[buckets.length - 1].avg) : 0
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
    footfallQuery.error || dwellQuery.error || occupancyQuery.error || demographicsQuery.error

  const noDataInRange =
    !firstError &&
    !footfallQuery.isLoading &&
    !occupancyQuery.isLoading &&
    (footfallQuery.data?.footfall ?? 0) === 0 &&
    buckets.every((b) => b.avg === 0)

  const zoneEntries = Object.entries(zoneOccupancy)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            {selectedSite ? `${selectedSite.name} • ${range.label}` : 'Loading site analytics...'}
          </p>
        </div>
        {zoneEntries.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {zoneEntries.map(([zone, count]) => (
              <Badge key={zone} variant="outline" className="tabular-nums">
                {zone}: {count}
              </Badge>
            ))}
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
              onClick={() => {
                void footfallQuery.refetch()
                void dwellQuery.refetch()
                void occupancyQuery.refetch()
                void demographicsQuery.refetch()
              }}
            >
              <RefreshCw className="size-3.5" />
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
              Start the live simulator for real-time events or inspect historical staging data
              (e.g. Oct 30, 2026).
            </span>
            <Button size="sm" variant="outline" disabled={simBusy} onClick={startSim}>
              <Play className="size-3.5" />
              Start Simulator
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setCustomDate('2026-10-30')
                setPreset('custom')
              }}
            >
              View Oct 30, 2026 Sample
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <KpiCard
          title="Live Occupancy"
          value={displayedLiveOccupancy}
          icon={Activity}
          liveBadge
          loading={occupancyQuery.isLoading && liveOccupancy === null}
          subtitle={
            liveOccupancy !== null ? 'Real-time Socket.IO feed' : 'Latest hourly baseline'
          }
        />
        <KpiCard
          title="Today's Footfall"
          value={footfallQuery.data?.footfall ?? 0}
          icon={Footprints}
          loading={footfallQuery.isLoading}
          delta={footfallDelta}
          subtitle="vs previous equal period"
        />
        <KpiCard
          title="Average Dwell Time"
          value={formatDwellMinutes(dwellQuery.data?.avgDwellMinutes ?? 0)}
          icon={Clock}
          loading={dwellQuery.isLoading}
          delta={dwellDelta}
          subtitle={
            dwellQuery.data
              ? `${dwellQuery.data.dwellRecords.toLocaleString()} dwell records`
              : undefined
          }
        />
      </div>

      <OccupancyChart
        buckets={buckets}
        timezone={occupancyQuery.data?.timezone ?? selectedSite?.timezone}
        multiDay={multiDay}
        loading={occupancyQuery.isLoading}
      />

      <DemographicsCharts
        buckets={demographicsQuery.data?.buckets ?? []}
        timezone={demographicsQuery.data?.timezone ?? selectedSite?.timezone}
        multiDay={multiDay}
        loading={demographicsQuery.isLoading}
      />
    </div>
  )
}
