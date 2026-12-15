import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { toast } from 'sonner'
import { API_BASE_URL } from '@/api/client'
import { startSimulation, stopSimulation } from '@/api/simulation'
import type { LiveOccupancyEvent, SocketAlertEvent } from '@/api/types'
import { useAuth } from '@/auth/AuthContext'
import { extractOccupancyCount, normalizeAlertEvent, type NormalizedAlert } from './normalize'

interface LiveSiteState {
  siteId: string | null
  count: number | null
  updatedAt: number | null
  zones: Record<string, number>
}

interface RealtimeContextValue {
  connected: boolean
  liveOccupancy: number | null
  liveOccupancyUpdatedAt: number | null
  zoneOccupancy: Record<string, number>
  alerts: NormalizedAlert[]
  unreadCount: number
  markAllRead: () => void
  clearAlerts: () => void
  simRunning: boolean | null
  simBusy: boolean
  startSim: () => Promise<void>
  stopSim: () => Promise<void>
}

const MAX_ALERTS = 100
const RealtimeContext = createContext<RealtimeContextValue | null>(null)

/** Maintains a single authenticated Socket.IO connection for live occupancy and alert streams. */
export function SocketProvider({
  selectedSiteId,
  children,
}: {
  selectedSiteId: string | null
  children: React.ReactNode
}) {
  const { token } = useAuth()
  const socketRef = useRef<Socket | null>(null)
  const selectedSiteRef = useRef<string | null>(selectedSiteId)

  const [connected, setConnected] = useState(false)
  const [liveState, setLiveState] = useState<LiveSiteState>({
    siteId: selectedSiteId,
    count: null,
    updatedAt: null,
    zones: {},
  })
  const [alerts, setAlerts] = useState<NormalizedAlert[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [simRunning, setSimRunning] = useState<boolean | null>(null)
  const [simBusy, setSimBusy] = useState(false)

  useEffect(() => {
    selectedSiteRef.current = selectedSiteId
  }, [selectedSiteId])

  useEffect(() => {
    if (!token) return
    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    })
    socketRef.current = socket

    socket.on('connect', () => setConnected(true))
    socket.on('disconnect', () => setConnected(false))

    socket.on('live_occupancy', (payload: LiveOccupancyEvent) => {
      const currentSite = selectedSiteRef.current
      if (payload.siteId && currentSite && payload.siteId !== currentSite) {
        return
      }
      const nextCount = extractOccupancyCount(payload)
      const zoneKey = payload.zoneName ?? payload.floor ?? payload.zoneId
      const zoneVal = typeof payload.occupancy === 'number' ? payload.occupancy : undefined

      setLiveState((prev) => {
        const sameSite = prev.siteId === currentSite
        const baseZones = sameSite ? prev.zones : {}
        const eventTs =
          typeof payload.timestamp === 'number' && Number.isFinite(payload.timestamp)
            ? payload.timestamp
            : Date.now()
        return {
          siteId: currentSite,
          count: nextCount !== null ? nextCount : sameSite ? prev.count : null,
          updatedAt: nextCount !== null ? eventTs : sameSite ? prev.updatedAt : null,
          zones:
            zoneKey && zoneVal !== undefined
              ? { ...baseZones, [String(zoneKey)]: zoneVal }
              : baseZones,
        }
      })
    })

    socket.on('alert', (payload: SocketAlertEvent) => {
      const normalized = normalizeAlertEvent(payload)
      setAlerts((prev) => [normalized, ...prev].slice(0, MAX_ALERTS))
      setUnreadCount((c) => c + 1)
      if (normalized.severity === 'high') {
        toast.warning(`${normalized.zoneLabel}: ${normalized.action}`, {
          description: `${normalized.siteLabel}${normalized.personName ? ` — ${normalized.personName}` : ''}`,
        })
      }
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
      setConnected(false)
    }
  }, [token])

  const markAllRead = useCallback(() => setUnreadCount(0), [])
  const clearAlerts = useCallback(() => {
    setAlerts([])
    setUnreadCount(0)
  }, [])

  const startSim = useCallback(async () => {
    setSimBusy(true)
    try {
      const res = await startSimulation()
      setSimRunning(true)
      toast.success(res.message)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to start simulator')
    } finally {
      setSimBusy(false)
    }
  }, [])

  const stopSim = useCallback(async () => {
    setSimBusy(true)
    try {
      const res = await stopSimulation()
      setSimRunning(false)
      toast.info(res.message)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to stop simulator')
    } finally {
      setSimBusy(false)
    }
  }, [])

  const isCurrentSite = liveState.siteId === selectedSiteId

  return (
    <RealtimeContext.Provider
      value={{
        connected,
        liveOccupancy: isCurrentSite ? liveState.count : null,
        liveOccupancyUpdatedAt: isCurrentSite ? liveState.updatedAt : null,
        zoneOccupancy: isCurrentSite ? liveState.zones : {},
        alerts,
        unreadCount,
        markAllRead,
        clearAlerts,
        simRunning,
        simBusy,
        startSim,
        stopSim,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  )
}

/** Accesses live Socket.IO occupancy metrics, alerts, and simulator controls. */
export function useRealtime(): RealtimeContextValue {
  const ctx = useContext(RealtimeContext)
  if (!ctx) throw new Error('useRealtime must be used within SocketProvider')
  return ctx
}
