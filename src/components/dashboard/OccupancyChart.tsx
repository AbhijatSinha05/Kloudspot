import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import type { OccupancyBucket } from '@/api/types'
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
export function OccupancyChart({ buckets, timezone, multiDay, loading }: OccupancyChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const data = buckets.map((b) => ({
    time: formatBucketHourLabel(b.local, multiDay),
    fullLocal: b.local,
    avg: Math.round(b.avg * 10) / 10,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Overall Occupancy Timeline</CardTitle>
        <CardDescription>
          Hourly average occupancy {timezone ? `(${timezone})` : ''}
        </CardDescription>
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
            className="h-[280px] w-full animate-in fade-in-0 duration-300 ease-out"
          >
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tickLine={false} axisLine={false} width={40} />
              <ChartTooltip content={<ChartTooltipContent labelKey="fullLocal" />} />
              <Area
                type="monotone"
                dataKey="avg"
                stroke="var(--color-avg)"
                fill="var(--color-avg)"
                fillOpacity={0.18}
                strokeWidth={2}
                isAnimationActive={!reducedMotion}
                animationDuration={850}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
