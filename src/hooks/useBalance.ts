import { useConnection } from '@solana/wallet-adapter-react'
import { useQuery } from '@tanstack/react-query'
import type { PublicKey } from '@solana/web3.js'
import { env } from '../lib/env'
import { ataOf } from '../lib/program'
import { queryKeys, STALE } from '../lib/queryKeys'

/**
 * ['balance', owner, mint], staleTime 0, refetchOnWindowFocus.
 * Mengembalikan saldo UI (angka desimal). ATA belum ada = 0.
 */
export function useBalance(owner: PublicKey | null | undefined, mint: PublicKey | null = env.usdcMint) {
  const { connection } = useConnection()
  return useQuery({
    queryKey: queryKeys.balance(owner?.toBase58() ?? '', mint?.toBase58() ?? 'none'),
    enabled: !!owner && !!mint,
    staleTime: STALE.balance,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const ata = ataOf(owner!, mint!)
      try {
        const res = await connection.getTokenAccountBalance(ata, 'confirmed')
        return { ui: res.value.uiAmount ?? 0, base: BigInt(res.value.amount), ata: ata.toBase58() }
      } catch {
        // Akun token belum dibuat.
        return { ui: 0, base: 0n, ata: ata.toBase58() }
      }
    },
  })
}
