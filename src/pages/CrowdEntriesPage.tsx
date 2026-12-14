import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { getEntryExit } from '@/api/analytics'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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

/** Paginated visit-level entry/exit audit table for the selected site and date window. */
export function CrowdEntriesPage() {
  const { selectedSite, selectedSiteId, range } = useDashboardFilters()
  const filterKey = `${selectedSiteId ?? ''}:${range.fromUtc}:${range.toUtc}`
  const [pagination, setPagination] = useState({ key: filterKey, page: 1 })
  const [pageSize, setPageSize] = useState(25)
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
  })

  const data = query.data
  const records = data?.records ?? []
  const totalPages = Math.max(1, data?.totalPages ?? 1)
  const totalRecords = data?.totalRecords ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Crowd Entries</h1>
        <p className="text-sm text-muted-foreground">
          {selectedSite
            ? `Visit-level entry and exit records for ${selectedSite.name} (${range.label})`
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
            <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Entry / Exit Records</CardTitle>
            <CardDescription className="tabular-nums">
              {totalRecords.toLocaleString()} total records
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                if (v) {
                  setPageSize(Number(v))
                  setPageNumber(1)
                }
              }}
            >
              <SelectTrigger className="w-[80px]" aria-label="Rows per page">
                <SelectValue>{String(pageSize)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {query.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-10 w-full" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No entry/exit records found for this site and date range.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Visitor</TableHead>
                      <TableHead>Gender</TableHead>
                      <TableHead>Zone</TableHead>
                      <TableHead>Entry Time</TableHead>
                      <TableHead>Exit Time</TableHead>
                      <TableHead className="text-right">Dwell Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((rec) => (
                      <TableRow key={`${rec.personId}-${rec.entryUtc}`}>
                        <TableCell className="font-medium">{rec.personName}</TableCell>
                        <TableCell className="capitalize text-muted-foreground">
                          {rec.gender ?? '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span>{rec.zoneName}</span>
                            <Badge
                              variant={rec.severity === 'high' ? 'destructive' : 'outline'}
                              className="text-[10px] uppercase"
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
                            <Badge variant="secondary">Inside</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatDwellMinutes(rec.dwellMinutes)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t pt-4 text-sm">
                <span className="text-muted-foreground tabular-nums">
                  Page {pageNumber} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pageNumber <= 1 || query.isFetching}
                    onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="size-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pageNumber >= totalPages || query.isFetching}
                    onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="size-4" />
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
