import React, { createContext, useContext, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getSites } from '@/api/sites'
import type { Site } from '@/api/types'
import {
  getRangeForPreset,
  getSiteDateString,
  getSiteDayBoundsUtc,
  type DatePreset,
  type UtcRange,
} from '@/lib/timezone'

interface DashboardFilterContextValue {
  sites: Site[]
  selectedSite: Site | null
  selectedSiteId: string | null
  setSelectedSiteId: (id: string) => void
  preset: DatePreset
  setPreset: (preset: DatePreset) => void
  customDate: string
  setCustomDate: (dateStr: string) => void
  range: UtcRange
  isLoadingSites: boolean
  sitesError: Error | null
}

const DashboardFilterContext = createContext<DashboardFilterContextValue | null>(null)

/** Shares selected site and site-timezone UTC date range across all authenticated views. */
export function DashboardFilterProvider({ children }: { children: React.ReactNode }) {
  const { data: sites = [], isLoading, error } = useQuery({
    queryKey: ['sites'],
    queryFn: getSites,
    staleTime: 5 * 60_000,
  })

  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null)
  const [preset, setPreset] = useState<DatePreset>('today')
  const [mountNowMs] = useState<number>(() => Date.now())
  const [customDateState, setCustomDateState] = useState<string | null>(null)

  const selectedSite = useMemo(
    () => sites.find((s) => s.siteId === selectedSiteId) ?? sites[0] ?? null,
    [sites, selectedSiteId],
  )

  const tz = selectedSite?.timezone || 'UTC'
  const customDate = customDateState ?? getSiteDateString(mountNowMs, tz)

  const range = useMemo<UtcRange>(() => {
    if (preset === 'custom') {
      return { ...getSiteDayBoundsUtc(customDate, tz), label: customDate }
    }
    return getRangeForPreset(preset, tz)
  }, [tz, preset, customDate])

  return (
    <DashboardFilterContext.Provider
      value={{
        sites,
        selectedSite,
        selectedSiteId: selectedSite?.siteId ?? null,
        setSelectedSiteId,
        preset,
        setPreset,
        customDate,
        setCustomDate: setCustomDateState,
        range,
        isLoadingSites: isLoading,
        sitesError: error instanceof Error ? error : null,
      }}
    >
      {children}
    </DashboardFilterContext.Provider>
  )
}

/** Returns current site selection and UTC date range filter state. */
export function useDashboardFilters(): DashboardFilterContextValue {
  const ctx = useContext(DashboardFilterContext)
  if (!ctx) throw new Error('useDashboardFilters must be used within DashboardFilterProvider')
  return ctx
}
