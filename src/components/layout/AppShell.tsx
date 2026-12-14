import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { TextMorph } from 'torph/react'
import {
  Activity,
  Bell,
  LogOut,
  Moon,
  Play,
  RefreshCw,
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
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { useAuth } from '@/auth/AuthContext'
import { DashboardFilterProvider, useDashboardFilters } from '@/context/DashboardFilterContext'
import { useTheme } from '@/lib/theme'
import type { DatePreset } from '@/lib/timezone'
import { SocketProvider, useRealtime } from '@/realtime/SocketContext'
import { AlertsDrawer } from './AlertsDrawer'

const PRESET_LABELS: Record<DatePreset, string> = {
  latest: 'Latest Active',
  today: 'Today',
  yesterday: 'Yesterday',
  last7d: 'Last 7 Days',
  custom: 'Custom Date',
}

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: Activity },
  { to: '/entries', label: 'Crowd Entries', icon: Users },
] as const

function AppSidebar({ onLogout }: { onLogout: () => void }) {
  const { email } = useAuth()
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 shrink-0 justify-center border-b border-sidebar-border px-3 py-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="h-11 rounded-lg p-1"
              tooltip="Kloudspot Crowd Analytics"
              render={<Link to="/" onClick={() => setOpenMobile(false)} />}
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" strokeWidth={2} absoluteStrokeWidth />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Kloudspot</span>
                <span className="truncate text-xs text-muted-foreground">Crowd Analytics</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
                const isActive = pathname === to
                return (
                  <SidebarMenuItem key={to}>
                    <SidebarMenuButton
                      isActive={isActive}
                      className="h-10 rounded-lg"
                      tooltip={label}
                      render={
                        <Link
                          to={to}
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => setOpenMobile(false)}
                        />
                      }
                    >
                      <Icon strokeWidth={isActive ? 2 : 1.5} absoluteStrokeWidth />
                      <span>{label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="px-2 py-1 text-xs text-muted-foreground truncate group-data-[collapsible=icon]:hidden">
              {email ?? 'Operator'}
            </div>
            <SidebarMenuButton tooltip="Sign out" onClick={onLogout}>
              <LogOut strokeWidth={1.5} absoluteStrokeWidth />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}

function AuthenticatedShellInner() {
  const { logout } = useAuth()
  const queryClient = useQueryClient()
  const isFetching = useIsFetching()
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

  function handleLogout() {
    queryClient.clear()
    logout()
  }

  return (
    <SidebarProvider>
      <AppSidebar onLogout={handleLogout} />

      <SidebarInset>
        <header className="sticky top-0 z-30 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 border-b bg-background px-4 py-2 sm:px-5 xl:h-14 xl:flex-nowrap xl:gap-4 xl:px-6">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <SidebarTrigger className="-ms-1" />

            <Select value={selectedSiteId ?? ''} onValueChange={(v) => v && setSelectedSiteId(v)}>
              <SelectTrigger
                className="h-9 w-[min(220px,calc(100vw-100px))] min-w-0 sm:w-[220px]"
                aria-label="Select site"
                title={
                  selectedSite
                    ? `${selectedSite.name} (${selectedSite.city})`
                    : 'Loading sites...'
                }
              >
                <SelectValue placeholder="Select site">
                  {selectedSite ? `${selectedSite.name} (${selectedSite.city})` : 'Loading sites...'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {sites.map((site) => (
                  <SelectItem
                    key={site.siteId}
                    value={site.siteId}
                    title={`${site.name} (${site.city})`}
                  >
                    <span className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">
                      {site.name} ({site.city})
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={preset} onValueChange={(v) => v && setPreset(v as DatePreset)}>
              <SelectTrigger className="h-9 w-[140px]" aria-label="Date range">
                <SelectValue>{PRESET_LABELS[preset]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="latest">Latest Active</SelectItem>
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
                className="toolbar-control-enter h-9 w-full max-w-[155px] shrink-0 tabular-nums sm:w-[155px]"
                aria-label="Custom date"
              />
            )}
          </div>

          <div className="flex w-full items-center justify-between gap-2 sm:justify-end xl:w-auto xl:shrink-0">
            <Badge variant={connected ? 'secondary' : 'outline'} className="gap-1.5">
              <span
                className={`size-2 rounded-full ${connected ? 'bg-status-live motion-safe:animate-pulse' : 'bg-muted-foreground'}`}
              />
              {connected ? 'Live' : 'Offline'}
            </Badge>

            <Button
              variant="outline"
              size="sm"
              className="ps-2 pe-2.5"
              aria-label={simRunning ? 'Stop live simulator' : 'Start live simulator'}
              disabled={simBusy}
              onClick={simRunning ? stopSim : startSim}
              title={simRunning ? 'Stop live simulator' : 'Start live simulator'}
            >
              {simRunning ? (
                <Square className="size-3.5" strokeWidth={2} absoluteStrokeWidth />
              ) : (
                <Play className="size-3.5 translate-x-px" strokeWidth={2} absoluteStrokeWidth />
              )}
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
              <Bell className="size-4" strokeWidth={1.5} absoluteStrokeWidth />
              {unreadCount > 0 && (
                <span className="alert-badge-enter absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-destructive-foreground tabular-nums">
                  <TextMorph respectReducedMotion>
                    {unreadCount > 9 ? '9+' : String(unreadCount)}
                  </TextMorph>
                </span>
              )}
            </Button>

            <Button
              variant="outline"
              size="icon"
              aria-label="Refresh analytics"
              title="Refresh data"
              onClick={() => void queryClient.invalidateQueries()}
            >
              <RefreshCw
                className={`size-4 ${isFetching > 0 ? 'animate-spin' : ''}`}
                strokeWidth={1.5}
                absoluteStrokeWidth
              />
            </Button>

            <Button
              variant="outline"
              size="icon"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? (
                <Sun className="size-4" strokeWidth={1.5} absoluteStrokeWidth />
              ) : (
                <Moon className="size-4" strokeWidth={1.5} absoluteStrokeWidth />
              )}
            </Button>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-5 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1680px]">
            <Outlet />
          </div>
        </div>
      </SidebarInset>

      <AlertsDrawer
        open={alertsOpen}
        onOpenChange={setAlertsOpen}
        alerts={alerts}
        onClear={clearAlerts}
      />
    </SidebarProvider>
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

/** Authenticated dashboard layout shell with shadcn Sidebar, site/date filters, and Socket.IO stream. */
export function AppShell() {
  return (
    <DashboardFilterProvider>
      <SocketConnector />
    </DashboardFilterProvider>
  )
}
