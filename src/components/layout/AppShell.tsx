import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  Bell,
  LogOut,
  Menu,
  Moon,
  Play,
  ShieldCheck,
  Square,
  Sun,
  Users,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { useAuth } from '@/auth/AuthContext'
import { DashboardFilterProvider, useDashboardFilters } from '@/context/DashboardFilterContext'
import { useTheme } from '@/lib/theme'
import type { DatePreset } from '@/lib/timezone'
import { SocketProvider, useRealtime } from '@/realtime/SocketContext'
import { AlertsDrawer } from './AlertsDrawer'

const PRESET_LABELS: Record<DatePreset, string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  last7d: 'Last 7 Days',
  custom: 'Custom Date',
}

function ShellNav({ onNavigate }: { onNavigate?: () => void }) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    }`

  return (
    <nav className="flex flex-col gap-1 p-3">
      <NavLink to="/" end className={linkClass} onClick={onNavigate}>
        <Activity className="size-4" />
        Overview
      </NavLink>
      <NavLink to="/entries" className={linkClass} onClick={onNavigate}>
        <Users className="size-4" />
        Crowd Entries
      </NavLink>
    </nav>
  )
}

function AuthenticatedShellInner() {
  const { email, logout } = useAuth()
  const queryClient = useQueryClient()
  const { theme, toggleTheme } = useTheme()
  const {
    sites,
    selectedSite,
    selectedSiteId,
    setSelectedSiteId,
    preset,
    setPreset,
    customDate,
    setCustomDate,
  } = useDashboardFilters()
  const {
    connected,
    alerts,
    unreadCount,
    markAllRead,
    clearAlerts,
    simRunning,
    simBusy,
    startSim,
    stopSim,
  } = useRealtime()

  const [alertsOpen, setAlertsOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  function handleLogout() {
    queryClient.clear()
    logout()
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-60 shrink-0 flex-col border-r bg-sidebar md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b px-4">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-none">Kloudspot</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">Crowd Analytics</p>
          </div>
        </div>
        <div className="flex-1">
          <ShellNav />
        </div>
        <div className="border-t p-3">
          <p className="truncate text-xs text-muted-foreground">{email ?? 'Operator'}</p>
          <Button variant="ghost" size="sm" className="mt-2 w-full justify-start" onClick={handleLogout}>
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b bg-background/95 px-4 py-2.5 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <div className="flex flex-wrap items-center gap-2">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="md:hidden"
                    aria-label="Open menu"
                  />
                }
              >
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <div className="flex h-14 items-center gap-2 border-b px-4 font-semibold">
                  <ShieldCheck className="size-4" />
                  Kloudspot
                </div>
                <ShellNav onNavigate={() => setMobileNavOpen(false)} />
                <div className="mt-auto border-t p-3">
                  <p className="truncate text-xs text-muted-foreground">{email ?? 'Operator'}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 w-full justify-start"
                    onClick={handleLogout}
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            <Select value={selectedSiteId ?? ''} onValueChange={(v) => v && setSelectedSiteId(v)}>
              <SelectTrigger className="w-[220px]" aria-label="Select site">
                <SelectValue placeholder="Select site">
                  {selectedSite ? `${selectedSite.name} (${selectedSite.city})` : 'Loading sites...'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {sites.map((site) => (
                  <SelectItem key={site.siteId} value={site.siteId}>
                    {site.name} ({site.city})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={preset} onValueChange={(v) => v && setPreset(v as DatePreset)}>
              <SelectTrigger className="w-[140px]" aria-label="Date range">
                <SelectValue>{PRESET_LABELS[preset]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last7d">Last 7 Days</SelectItem>
                <SelectItem value="custom">Custom Date</SelectItem>
              </SelectContent>
            </Select>

            {preset === 'custom' && (
              <Input
                type="date"
                value={customDate}
                onChange={(e) => e.target.value && setCustomDate(e.target.value)}
                className="w-[155px] tabular-nums"
                aria-label="Custom date"
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={connected ? 'secondary' : 'outline'} className="gap-1.5">
              <span
                className={`size-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground'}`}
              />
              {connected ? 'Live' : 'Offline'}
            </Badge>

            <Button
              variant="outline"
              size="sm"
              disabled={simBusy}
              onClick={simRunning ? stopSim : startSim}
              title={simRunning ? 'Stop live simulator' : 'Start live simulator'}
            >
              {simRunning ? <Square className="size-3.5" /> : <Play className="size-3.5" />}
              <span className="hidden sm:inline">{simRunning ? 'Stop Sim' : 'Start Sim'}</span>
            </Button>

            <Button
              variant="outline"
              size="icon"
              aria-label="Open alerts"
              className="relative"
              onClick={() => {
                markAllRead()
                setAlertsOpen(true)
              }}
            >
              <Bell className="size-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Button>

            <Button variant="outline" size="icon" aria-label="Toggle theme" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      <AlertsDrawer
        open={alertsOpen}
        onOpenChange={setAlertsOpen}
        alerts={alerts}
        onClear={clearAlerts}
      />
    </div>
  )
}

function SocketConnector() {
  const { selectedSiteId } = useDashboardFilters()
  return (
    <SocketProvider selectedSiteId={selectedSiteId}>
      <AuthenticatedShellInner />
    </SocketProvider>
  )
}

/** Authenticated dashboard layout shell with site/date filters and real-time Socket.IO stream. */
export function AppShell() {
  return (
    <DashboardFilterProvider>
      <SocketConnector />
    </DashboardFilterProvider>
  )
}
