import { useQuery } from '@tanstack/react-query'
import { type ChartResponse, getJson } from '../lib/api'
import { queryKeys, STALE } from '../lib/queryKeys'

/** ['chart','idr',30], staleTime 1 jam. Hanya dipakai di layout desktop. */
export function useChart(enabled = true) {
  return useQuery({
    queryKey: queryKeys.chart(),
    queryFn: ({ signal }) => getJson<ChartResponse>('/api/chart?days=30', signal),
    staleTime: STALE.chart,
    enabled,
  })
}
