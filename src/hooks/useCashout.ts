import { useQuery } from '@tanstack/react-query'
import { type CashoutResponse, getJson } from '../lib/api'
import { type CashoutAsset, queryKeys, STALE } from '../lib/queryKeys'

/** ['cashout', asset], staleTime 5 menit. rows sudah diurutkan server (last terbesar, trust green dulu). */
export function useCashout(asset: CashoutAsset) {
  return useQuery({
    queryKey: queryKeys.cashout(asset),
    queryFn: ({ signal }) => getJson<CashoutResponse>(`/api/cashout?asset=${asset}`, signal),
    staleTime: STALE.cashout,
  })
}

/** Baris pertama = tempat cair paling untung. */
export function useBestCashout(asset: CashoutAsset = 'usdc') {
  const q = useCashout(asset)
  return { ...q, best: q.data?.rows[0] ?? null }
}
