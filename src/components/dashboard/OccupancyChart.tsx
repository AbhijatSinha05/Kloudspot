import { memo, useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import type { OccupancyBucket } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import { usePrefersReducedMotion } from '@/hooks/use-reduced-motion'
import { formatBucketHourLabel } from '@/lib/metrics'

const chartConfig = {
  avg: {
    label: 'Avg Occupancy',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig

interface OccupancyChartProps {
  buckets: OccupancyBucket[]
  timezone?: string
  multiDay: boolean
  loading?: boolean
}

/** Time-series area chart rendering hourly occupancy averages in site local time. */
export const OccupancyChart = memo(function OccupancyChart({
  buckets,
  timezone,
  multiDay,
  loading,
}: OccupancyChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const data = useMemo(
    () =>
      buckets.map((b) => ({
        time: formatBucketHourLabel(b.local, multiDay),
        fullLocal: b.local,
        avg: Math.round(b.avg * 10) / 10,
      })),
    [buckets, multiDay],
  )

  const peakBucket = useMemo(
    () =>
      data.length > 0
        ? data.reduce((best, cur) => (cur.avg > best.avg ? cur : best), data[0])
        : null,
    [data],
  )

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle>Occupancy over time</CardTitle>
          <CardDescription>
            Hourly average occupancy{timezone ? ` · ${timezone}` : ''}
          </CardDescription>
        </div>
        {!loading && peakBucket && peakBucket.avg > 0 && (
          <Badge variant="secondary" className="tabular-nums">
            Peak {peakBucket.avg} at {peakBucket.time}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[280px] w-full" />
        ) : data.length === 0 ? (
          <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
            No occupancy data for this period.
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[280px] w-full"
          >
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="occupancyAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-avg)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--color-avg)" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tickLine={false} axisLine={false} width={40} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_label, payload) =>
                      String(payload?.[0]?.payload?.fullLocal ?? '')
                    }
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="avg"
                stroke="var(--color-avg)"
                fill="url(#occupancyAreaGradient)"
                strokeWidth={2}
                isAnimationActive={!reducedMotion}
                animationDuration={650}
                animationEasing="ease"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
})
