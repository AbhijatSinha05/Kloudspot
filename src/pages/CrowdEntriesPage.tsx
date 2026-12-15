import { useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, RefreshCw, Search, X } from 'lucide-react'
import { getEntryExit } from '@/api/analytics'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboardFilters } from '@/context/DashboardFilterContext'
import { formatDwellMinutes } from '@/lib/metrics'

const HISTORICAL_STALE_MS = 24 * 60 * 60 * 1000
const LIVE_STALE_MS = 60_000
const MAX_FILTER_SCAN_RECORDS = 2000

/** Paginated visit-level entry/exit audit table for the selected site and date window. */
export function CrowdEntriesPage() {
  const { selectedSite, selectedSiteId, preset, range } = useDashboardFilters()
  const [mountNowMs] = useState(() => Date.now())
  const [pageSize, setPageSize] = useState(25)
  const [searchTerm, setSearchTerm] = useState('')
  const [insideOnly, setInsideOnly] = useState(false)
  const trimmedSearch = searchTerm.trim()
  const isFilterActive = Boolean(trimmedSearch) || insideOnly
  const filterKey = `${selectedSiteId ?? ''}:${range.fromUtc}:${range.toUtc}:${trimmedSearch}:${insideOnly ? '1' : '0'}`
  const [pagination, setPagination] = useState({ key: filterKey, page: 1 })
  const staleTime =
    preset !== 'today' && range.toUtc < mountNowMs - 3600_000 ? HISTORICAL_STALE_MS : LIVE_STALE_MS

  const pageNumber = pagination.key === filterKey ? pagination.page : 1
  const setPageNumber = (next: number | ((prev: number) => number)) =>
    setPagination((prev) => {
      const current = prev.key === filterKey ? prev.page : 1
      return { key: filterKey, page: typeof next === 'function' ? next(current) : next }
    })

  const query = useQuery({
    queryKey: ['entry-exit', selectedSiteId, range.fromUtc, range.toUtc, pageSize, pageNumber],
    queryFn: () =>
      getEntryExit({
        siteId: selectedSiteId!,
        fromUtc: range.fromUtc,
        toUtc: range.toUtc,
        pageSize,
        pageNumber,
      }),
    enabled: Boolean(selectedSiteId),
    placeholderData: keepPreviousData,
    staleTime,
  })

  const data = query.data
  const totalRecords = data?.totalRecords ?? 0
  const needsFullScan = isFilterActive && (data?.totalPages ?? 1) > 1
  const scanPageSize = Math.min(Math.max(totalRecords, pageSize), MAX_FILTER_SCAN_RECORDS)

  const fullRangeQuery = useQuery({
    queryKey: ['entry-exit-scan', selectedSiteId, range.fromUtc, range.toUtc, scanPageSize],
    queryFn: () =>
      getEntryExit({
        siteId: selectedSiteId!,
        fromUtc: range.fromUtc,
        toUtc: range.toUtc,
        pageSize: scanPageSize,
        pageNumber: 1,
      }),
    enabled: Boolean(selectedSiteId) && needsFullScan,
    staleTime,
  })

  const sourceRecords = needsFullScan ? fullRangeQuery.data?.records : data?.records
  const filteredRecords = useMemo(() => {
    const list = sourceRecords ?? []
    const q = trimmedSearch.toLowerCase()
    return list.filter((rec) => {
      if (insideOnly && rec.exitUtc !== null) return false
      if (!q) return true
      return (
        rec.personName.toLowerCase().includes(q) ||
        rec.zoneName.toLowerCase().includes(q) ||
        String(rec.severity).toLowerCase().includes(q)
      )
    })
  }, [sourceRecords, trimmedSearch, insideOnly])

  const isScanning = needsFullScan && fullRangeQuery.isLoading
  const visibleRecords = needsFullScan
    ? filteredRecords.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
    : filteredRecords

  const totalPages = needsFullScan
    ? Math.max(1, Math.ceil(filteredRecords.length / pageSize))
    : Math.max(1, data?.totalPages ?? 1)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Crowd entries</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {selectedSite
            ? `Visit-level entry and exit records for ${selectedSite.name} · ${range.label}`
            : 'Loading entries...'}
        </p>
      </div>

      {query.error && (
        <Alert variant="destructive">
          <AlertTitle>Failed to load entry records</AlertTitle>
          <AlertDescription className="mt-2 flex items-center justify-between gap-3">
            <span>
              {query.error instanceof Error ? query.error.message : 'Unexpected API error'}
            </span>
            <Button
              size="sm"
              variant="outline"
              className="ps-2 pe-2.5"
              onClick={() => void query.refetch()}
            >
              <RefreshCw className="size-3.5" strokeWidth={2} absoluteStrokeWidth />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-col items-stretch gap-4 border-b sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Visitor log</CardTitle>
            <CardDescription className="tabular-nums">
              {needsFullScan && !isScanning ? (
                <>
                  <span className="font-medium text-foreground">
                    {filteredRecords.length.toLocaleString()}
                  </span>{' '}
                  matching records
                  {totalRecords > MAX_FILTER_SCAN_RECORDS
                    ? ` (first ${MAX_FILTER_SCAN_RECORDS.toLocaleString()} of ${totalRecords.toLocaleString()})`
                    : ` out of ${totalRecords.toLocaleString()}`}
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">{totalRecords.toLocaleString()}</span>
                  {' '}records in this period
                </>
              )}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:w-[220px]">
              <Search
                className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.5}
                absoluteStrokeWidth
              />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search visitor, zone, severity..."
                aria-label="Filter entries"
                className="h-9 w-full ps-8 sm:h-8"
              />
            </div>

            <Button
              type="button"
              size="sm"
              variant={insideOnly ? 'default' : 'outline'}
              aria-pressed={insideOnly}
              onClick={() => setInsideOnly((prev) => !prev)}
            >
              Inside Only
            </Button>

            {(searchTerm || insideOnly) && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="ps-2 pe-2.5"
                onClick={() => {
                  setSearchTerm('')
                  setInsideOnly(false)
                }}
              >
                <X className="size-3.5" strokeWidth={2} absoluteStrokeWidth />
                Clear
              </Button>
            )}

            <div className="flex items-center gap-2 sm:ms-1 sm:border-s sm:ps-3">
              <span className="text-xs text-muted-foreground">Rows</span>
              <Select
                value={String(pageSize)}
                onValueChange={(v) => {
                  if (v) {
                    setPageSize(Number(v))
                    setPageNumber(1)
                  }
                }}
              >
                <SelectTrigger className="h-8 w-[72px]" aria-label="Rows per page">
                  <SelectValue>{String(pageSize)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {query.isLoading || isScanning ? (
            <div className="space-y-2" aria-label="Loading visitor records">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-10 w-full" />
              ))}
            </div>
          ) : visibleRecords.length === 0 ? (
            <div className="py-14 text-center text-sm text-muted-foreground">
              {(sourceRecords?.length ?? 0) === 0
                ? 'No entry/exit records found for this site and date range.'
                : needsFullScan
                  ? 'No records match your current filter.'
                  : 'No records on this page match your current filter.'}
            </div>
          ) : (
            <>
              <Table className="min-w-[760px]">
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead className="h-10 font-medium text-muted-foreground">
                      Visitor
                    </TableHead>
                    <TableHead className="h-10 font-medium text-muted-foreground">
                      Gender
                    </TableHead>
                    <TableHead className="h-10 font-medium text-muted-foreground">
                      Zone
                    </TableHead>
                    <TableHead className="h-10 font-medium text-muted-foreground">
                      Entry Time
                    </TableHead>
                    <TableHead className="h-10 font-medium text-muted-foreground">
                      Exit Time
                    </TableHead>
                    <TableHead className="h-10 text-right font-medium text-muted-foreground">
                      Dwell Time
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleRecords.map((rec) => (
                    <TableRow key={`${rec.personId}-${rec.entryUtc}`} className="hover:bg-muted/30">
                      <TableCell className="font-medium">{rec.personName}</TableCell>
                      <TableCell className="capitalize text-muted-foreground">
                        {rec.gender ?? '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{rec.zoneName}</span>
                          <Badge
                            variant={rec.severity === 'high' ? 'destructive' : 'outline'}
                            className="capitalize"
                          >
                            {rec.severity}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {rec.entryLocal}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {rec.exitLocal ? (
                          <span className="text-muted-foreground">{rec.exitLocal}</span>
                        ) : (
                          <Badge variant="secondary" className="gap-1.5">
                            <span className="size-1.5 rounded-full bg-status-live motion-safe:animate-pulse" />
                            Inside
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatDwellMinutes(rec.dwellMinutes)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="mt-4 flex items-center justify-between gap-2 border-t pt-4 text-sm">
                <span className="text-muted-foreground tabular-nums">
                  Page {pageNumber} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="ps-2 pe-2.5"
                    disabled={pageNumber <= 1 || query.isFetching}
                    onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft
                      className="size-4 rtl:-scale-x-100"
                      strokeWidth={2}
                      absoluteStrokeWidth
                    />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="ps-2.5 pe-2"
                    disabled={pageNumber >= totalPages || query.isFetching}
                    onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight
                      className="size-4 rtl:-scale-x-100"
                      strokeWidth={2}
                      absoluteStrokeWidth
                    />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
