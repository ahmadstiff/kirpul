import { useQuery } from '@tanstack/react-query'
import { getJson, type PricesResponse } from '../lib/api'
import { type Currency, queryKeys, STALE } from '../lib/queryKeys'

/** ['prices', currency], staleTime 60 detik, refetchInterval 60 detik. */
export function usePrices(currency: Currency) {
  return useQuery({
    queryKey: queryKeys.prices(currency),
    queryFn: ({ signal }) =>
      getJson<PricesResponse>(`/api/prices?currency=${encodeURIComponent(currency)}`, signal),
    staleTime: STALE.prices,
    refetchInterval: STALE.prices,
  })
}
