import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts'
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
export function DemographicsCharts({
  buckets,
  timezone,
  multiDay,
  loading,
}: DemographicsChartsProps) {
  const reducedMotion = usePrefersReducedMotion()
  const series = buckets.map((b) => ({
    time: formatBucketHourLabel(b.local, multiDay),
    fullLocal: b.local,
    male: Math.round(b.male * 10) / 10,
    female: Math.round(b.female * 10) / 10,
  }))

  const totals = buckets.reduce(
    (acc, b) => ({ male: acc.male + b.male, female: acc.female + b.female }),
    { male: 0, female: 0 },
  )
  const grandTotal = totals.male + totals.female
  const pieData = [
    { name: 'Male', value: Math.round(totals.male), fill: 'var(--chart-2)' },
    { name: 'Female', value: Math.round(totals.female), fill: 'var(--chart-4)' },
  ]

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Demographics Timeline</CardTitle>
          <CardDescription>
            Male vs Female hourly presence {timezone ? `(${timezone})` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[280px] w-full" />
          ) : series.length === 0 ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
              No demographic data for this period.
            </div>
          ) : (
            <ChartContainer
              config={chartConfig}
              className="h-[280px] w-full animate-in fade-in-0 duration-300 ease-out"
            >
              <LineChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="time" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tickLine={false} axisLine={false} width={40} />
                <ChartTooltip content={<ChartTooltipContent labelKey="fullLocal" />} />
                <Line
                  type="monotone"
                  dataKey="male"
                  stroke="var(--color-male)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={!reducedMotion}
                  animationDuration={850}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="female"
                  stroke="var(--color-female)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={!reducedMotion}
                  animationBegin={100}
                  animationDuration={850}
                  animationEasing="ease-out"
                />
              </LineChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gender Breakdown</CardTitle>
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
            <div className="flex flex-col items-center animate-in fade-in-0 duration-300 ease-out">
              <ChartContainer config={chartConfig} className="h-[210px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={3}
                    isAnimationActive={!reducedMotion}
                    animationDuration={800}
                    animationEasing="ease-out"
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="mt-2 flex gap-6 text-sm tabular-nums">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: 'var(--chart-2)' }} />
                  <TextMorph respectReducedMotion>{`Male ${Math.round((totals.male / grandTotal) * 100)}%`}</TextMorph>
                </div>
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: 'var(--chart-4)' }} />
                  <TextMorph respectReducedMotion>{`Female ${Math.round((totals.female / grandTotal) * 100)}%`}</TextMorph>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
