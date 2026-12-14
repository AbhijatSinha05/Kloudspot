import type { LucideIcon } from 'lucide-react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { TextMorph } from 'torph/react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { DeltaResult } from '@/lib/metrics'

interface KpiCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  loading?: boolean
  delta?: DeltaResult | null
  subtitle?: string
  liveBadge?: boolean
}

/** Summary metric card with Torph animated text transitions and comparison delta badge. */
export function KpiCard({
  title,
  value,
  icon: Icon,
  loading,
  delta,
  subtitle,
  liveBadge,
}: KpiCardProps) {
  return (
    <Card className="min-h-[144px] justify-between">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className="flex items-center gap-2">
          {liveBadge && (
            <Badge variant="secondary" className="gap-1 text-[11px]">
              <span className="size-1.5 rounded-full bg-status-live motion-safe:animate-pulse" />
              Live
            </Badge>
          )}
          <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Icon className="size-4" strokeWidth={1.75} absoluteStrokeWidth />
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : (
          <>
            <div className="text-3xl font-semibold tracking-tight tabular-nums">
              <TextMorph respectReducedMotion>
                {typeof value === 'number' ? value.toLocaleString() : value}
              </TextMorph>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              {delta && (
                <Badge
                  variant={delta.direction === 'down' ? 'destructive' : 'secondary'}
                  className="gap-1 tabular-nums"
                >
                  {delta.direction === 'up' && (
                    <TrendingUp className="size-3" strokeWidth={2} absoluteStrokeWidth />
                  )}
                  {delta.direction === 'down' && (
                    <TrendingDown className="size-3" strokeWidth={2} absoluteStrokeWidth />
                  )}
                  {delta.percent > 0 ? `+${delta.percent}%` : `${delta.percent}%`}
                </Badge>
              )}
              {subtitle && <span>{subtitle}</span>}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
