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
}

/** Slide-over real-time alert feed with severity filtering tabs. */
export function AlertsDrawer({ open, onOpenChange, alerts, onClear }: AlertsDrawerProps) {
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all')
  const visible = filter === 'all' ? alerts : alerts.filter((a) => a.severity === filter)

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
              <p className="text-sm font-medium">No alerts recorded yet</p>
              <p className="text-xs">Incoming Socket.IO alert events appear here in real time.</p>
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
