import { useWallet } from '@solana/wallet-adapter-react'
import { useQuery } from '@tanstack/react-query'
import { getJson, type PortfolioResponse } from '../lib/api'
import { queryKeys, STALE } from '../lib/queryKeys'

/**
 * ['portfolio', owner]: saldo USDC + USDT beserta nilai rupiah dari backend (/api/portfolio).
 * Saldo token tetap dari useTokenBalances (RPC langsung); hook ini dipakai untuk nilai IDR.
 * Di-invalidate otomatis oleh useTxMutation setelah transaksi.
 */
export function usePortfolio() {
  const { publicKey } = useWallet()
  const owner = publicKey?.toBase58() ?? ''
  return useQuery({
    queryKey: queryKeys.portfolio(owner),
    enabled: !!publicKey,
    staleTime: STALE.portfolio,
    refetchOnWindowFocus: true,
    retry: 1,
    queryFn: ({ signal }) => getJson<PortfolioResponse>(`/api/portfolio?owner=${encodeURIComponent(owner)}`, signal),
  })
}
