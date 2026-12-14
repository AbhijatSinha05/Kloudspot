import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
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

const SITE_STORAGE_KEY = 'kloudspot_selected_site'
const PRESET_STORAGE_KEY = 'kloudspot_date_preset_v2'
const CUSTOM_DATE_STORAGE_KEY = 'kloudspot_custom_date'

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

function readInitialPreset(): DatePreset {
  const saved = sessionStorage.getItem(PRESET_STORAGE_KEY)
  if (
    saved === 'latest' ||
    saved === 'today' ||
    saved === 'yesterday' ||
    saved === 'last7d' ||
    saved === 'custom'
  ) {
    return saved
  }
  return 'latest'
}

/** Shares and persists selected site and site-timezone UTC date range across views. */
export function DashboardFilterProvider({ children }: { children: React.ReactNode }) {
  const { data: sites = [], isLoading, error } = useQuery({
    queryKey: ['sites'],
    queryFn: getSites,
    staleTime: 5 * 60_000,
  })

  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(() =>
    sessionStorage.getItem(SITE_STORAGE_KEY),
  )
  const [preset, setPreset] = useState<DatePreset>(readInitialPreset)
  const [mountNowMs] = useState<number>(() => Date.now())
  const [customDateState, setCustomDateState] = useState<string | null>(() =>
    sessionStorage.getItem(CUSTOM_DATE_STORAGE_KEY),
  )

  const selectedSite = useMemo(
    () => sites.find((s) => s.siteId === selectedSiteId) ?? sites[0] ?? null,
    [sites, selectedSiteId],
  )

  useEffect(() => {
    if (selectedSite?.siteId) {
      sessionStorage.setItem(SITE_STORAGE_KEY, selectedSite.siteId)
    }
  }, [selectedSite?.siteId])

  useEffect(() => {
    sessionStorage.setItem(PRESET_STORAGE_KEY, preset)
  }, [preset])

  useEffect(() => {
    if (customDateState) {
      sessionStorage.setItem(CUSTOM_DATE_STORAGE_KEY, customDateState)
    }
  }, [customDateState])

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
