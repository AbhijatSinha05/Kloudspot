import { memo, useMemo } from 'react'
import { CartesianGrid, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { TextMorph } from 'torph/react'
import type { DemographicsBucket } from '@/api/types'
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
  male: { label: 'Male', color: 'var(--chart-2)' },
  female: { label: 'Female', color: 'var(--chart-4)' },
} satisfies ChartConfig

interface DemographicsChartsProps {
  buckets: DemographicsBucket[]
  timezone?: string
  multiDay: boolean
  loading?: boolean
}

/** Dual-series Male vs Female timeline chart paired with a gender share donut breakdown. */
export const DemographicsCharts = memo(function DemographicsCharts({
  buckets,
  timezone,
  multiDay,
  loading,
}: DemographicsChartsProps) {
  const reducedMotion = usePrefersReducedMotion()
  const series = useMemo(
    () =>
      buckets.map((b) => ({
        time: formatBucketHourLabel(b.local, multiDay),
        fullLocal: b.local,
        male: Math.round(b.male * 10) / 10,
        female: Math.round(b.female * 10) / 10,
      })),
    [buckets, multiDay],
  )

  const totals = useMemo(
    () =>
      buckets.reduce(
        (acc, b) => ({ male: acc.male + b.male, female: acc.female + b.female }),
        { male: 0, female: 0 },
      ),
    [buckets],
  )
  const grandTotal = totals.male + totals.female
  const malePct = grandTotal > 0 ? Math.round((totals.male / grandTotal) * 100) : 0
  const femalePct = grandTotal > 0 ? 100 - malePct : 0

  const roundedMale = Math.round(totals.male * 10) / 10
  const roundedFemale = Math.round(totals.female * 10) / 10
  const pieData = useMemo(
    () =>
      [
        { name: 'Male', value: roundedMale, fill: 'var(--chart-2)' },
        { name: 'Female', value: roundedFemale, fill: 'var(--chart-4)' },
      ].filter((d) => d.value > 0),
    [roundedMale, roundedFemale],
  )

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>Demographic trends</CardTitle>
            <CardDescription>
              Hourly presence by gender{timezone ? ` · ${timezone}` : ''}
            </CardDescription>
          </div>
          {!loading && series.length > 0 && (
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: 'var(--chart-2)' }} />
                Male
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: 'var(--chart-4)' }} />
                Female
              </span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[280px] w-full" />
          ) : series.length === 0 ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
              No demographic data for this period.
            </div>
          ) : (
            <ChartContainer config={chartConfig} className="aspect-auto h-[280px] w-full">
              <LineChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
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
                <Line
                  type="monotone"
                  dataKey="male"
                  stroke="var(--color-male)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={!reducedMotion}
                  animationDuration={650}
                  animationEasing="ease"
                />
                <Line
                  type="monotone"
                  dataKey="female"
                  stroke="var(--color-female)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={!reducedMotion}
                  animationDuration={650}
                  animationEasing="ease"
                />
              </LineChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gender share</CardTitle>
          <CardDescription>Share across selected period</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[280px] w-full" />
          ) : grandTotal === 0 ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
              No gender breakdown available.
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="relative w-full">
                <ChartContainer config={chartConfig} className="aspect-auto h-[200px] w-full">
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      startAngle={90}
                      endAngle={-270}
                      innerRadius={58}
                      outerRadius={82}
                      paddingAngle={pieData.length > 1 ? 3 : 0}
                      stroke="none"
                      isAnimationActive={!reducedMotion}
                      animationBegin={0}
                      animationDuration={650}
                      animationEasing="ease"
                    />
                  </PieChart>
                </ChartContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-semibold tracking-tight tabular-nums">
                    {malePct >= femalePct ? `${malePct}%` : `${femalePct}%`}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {malePct >= femalePct ? 'Male' : 'Female'}
                  </span>
                </div>
              </div>

              <div className="mt-2 w-full space-y-2">
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full transition-[width] duration-300 ease-out"
                    style={{ width: `${malePct}%`, background: 'var(--chart-2)' }}
                  />
                  <div
                    className="h-full transition-[width] duration-300 ease-out"
                    style={{ width: `${femalePct}%`, background: 'var(--chart-4)' }}
                  />
                </div>
                <div className="flex items-center justify-between text-sm tabular-nums">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: 'var(--chart-2)' }} />
                    <TextMorph respectReducedMotion>{`Male ${malePct}%`}</TextMorph>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: 'var(--chart-4)' }} />
                    <TextMorph respectReducedMotion>{`Female ${femalePct}%`}</TextMorph>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
})
