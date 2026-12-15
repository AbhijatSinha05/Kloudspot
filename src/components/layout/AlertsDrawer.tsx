import { useState } from 'react'
import { BellOff, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { NormalizedAlert } from '@/realtime/normalize'

interface AlertsDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  alerts: NormalizedAlert[]
  onClear: () => void
  selectedSiteId?: string | null
  selectedSiteName?: string | null
}

/** Slide-over real-time alert feed with site-scope and severity filtering tabs. */
export function AlertsDrawer({
  open,
  onOpenChange,
  alerts,
  onClear,
  selectedSiteId,
  selectedSiteName,
}: AlertsDrawerProps) {
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all')
  const [siteScope, setSiteScope] = useState<'site' | 'all'>('site')
  const effectiveScope = selectedSiteId ? siteScope : 'all'

  const matchesSelectedSite = (a: NormalizedAlert) => {
    if (!selectedSiteId) return true
    if (a.siteId) return a.siteId === selectedSiteId
    return selectedSiteName ? a.siteLabel === selectedSiteName : true
  }

  const siteScopedAlerts = effectiveScope === 'site' ? alerts.filter(matchesSelectedSite) : alerts
  const thisSiteCount = alerts.filter(matchesSelectedSite).length
  const visible =
    filter === 'all' ? siteScopedAlerts : siteScopedAlerts.filter((a) => a.severity === filter)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b pb-4">
          <div className="flex items-center justify-between pr-6">
            <SheetTitle>Live Alerts</SheetTitle>
            {alerts.length > 0 && (
              <Button variant="ghost" size="xs" className="ps-1.5 pe-2" onClick={onClear}>
                <Trash2 className="size-3.5" strokeWidth={2} absoluteStrokeWidth />
                Clear
              </Button>
            )}
          </div>
          <SheetDescription>Real-time Socket.IO zone entry and exit activity.</SheetDescription>
          {selectedSiteId && (
            <div className="flex items-center gap-1.5 pt-1" role="group" aria-label="Alert site scope">
              <Button
                type="button"
                size="xs"
                variant={effectiveScope === 'site' ? 'default' : 'outline'}
                aria-pressed={effectiveScope === 'site'}
                onClick={() => setSiteScope('site')}
              >
                {selectedSiteName ? selectedSiteName : 'This site'} ({thisSiteCount})
              </Button>
              <Button
                type="button"
                size="xs"
                variant={effectiveScope === 'all' ? 'default' : 'outline'}
                aria-pressed={effectiveScope === 'all'}
                onClick={() => setSiteScope('all')}
              >
                All sites ({alerts.length})
              </Button>
            </div>
          )}
          <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="high">High</TabsTrigger>
              <TabsTrigger value="medium">Medium</TabsTrigger>
              <TabsTrigger value="low">Low</TabsTrigger>
            </TabsList>
          </Tabs>
        </SheetHeader>

        <div className="flex-1 space-y-2 overflow-y-auto overscroll-contain p-4">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
              <BellOff className="mb-2 size-8 opacity-40" strokeWidth={1.5} absoluteStrokeWidth />
              <p className="text-sm font-medium">
                {effectiveScope === 'site' && selectedSiteName
                  ? `No alerts for ${selectedSiteName}`
                  : 'No alerts recorded yet'}
              </p>
              <p className="text-xs">
                {effectiveScope === 'site' && alerts.length > 0
                  ? `${alerts.length} alert${alerts.length === 1 ? '' : 's'} in other sites — switch to All sites above.`
                  : 'Incoming Socket.IO alert events appear here in real time.'}
              </p>
            </div>
          ) : (
            visible.map((alert) => (
              <div
                key={alert.id}
                className="alert-item-enter flex flex-col gap-1 rounded-lg border border-transparent bg-card p-3 text-card-foreground shadow-(--shadow-border)"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{alert.zoneLabel}</span>
                  <Badge
                    variant={
                      alert.severity === 'high'
                        ? 'destructive'
                        : alert.severity === 'medium'
                          ? 'secondary'
                          : 'outline'
                    }
                    className="uppercase"
                  >
                    {alert.severity}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {alert.action.toUpperCase()} • {alert.siteLabel}
                    {alert.personName ? ` • ${alert.personName}` : ''}
                  </span>
                  <span className="tabular-nums">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
