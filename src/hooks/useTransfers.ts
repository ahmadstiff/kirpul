import { useQuery } from '@tanstack/react-query'
import type { PublicKey } from '@solana/web3.js'
import { queryKeys, STALE } from '../lib/queryKeys'
import { useReadonlyProgram } from './useProgram'

/**
 * ['transfers', sender], staleTime 30 detik, refetchOnWindowFocus.
 * memcmp offset 8 = field sender tepat setelah discriminator.
 */
export function useTransfers(sender: PublicKey | null | undefined) {
  const program = useReadonlyProgram()
  return useQuery({
    queryKey: queryKeys.transfers(sender?.toBase58() ?? ''),
    enabled: !!sender,
    staleTime: STALE.transfers,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const rows = await program.account.transfer.all([
        { memcmp: { offset: 8, bytes: sender!.toBase58() } },
      ])
      return rows
        .map((r) => ({ pda: r.publicKey.toBase58(), account: r.account }))
        .sort((a, b) => b.account.createdAt.toNumber() - a.account.createdAt.toNumber())
    },
  })
}
