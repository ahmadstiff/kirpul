import { useQuery } from '@tanstack/react-query'
import { PublicKey } from '@solana/web3.js'
import { statusOf } from '../lib/program'
import { queryKeys, STALE } from '../lib/queryKeys'
import { useReadonlyProgram } from './useProgram'

/**
 * ['transfer', pda], staleTime 10 detik, refetchInterval 10 detik HANYA selama status Open.
 * data null = akun tidak ditemukan (link salah atau program/cluster berbeda).
 */
export function useTransfer(pda: string | undefined) {
  const program = useReadonlyProgram()
  return useQuery({
    queryKey: queryKeys.transfer(pda ?? ''),
    enabled: !!pda,
    staleTime: STALE.transfer,
    queryFn: async () => {
      const account = await program.account.transfer.fetchNullable(new PublicKey(pda!), 'confirmed')
      return account
    },
    refetchInterval: (query) => {
      const acc = query.state.data
      return acc && statusOf(acc) === 'open' ? STALE.transfer : false
    },
  })
}
