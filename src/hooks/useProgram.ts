import { useAnchorWallet, useConnection } from '@solana/wallet-adapter-react'
import { useMemo } from 'react'
import { readonlyProgram, walletProgram } from '../lib/program'

export function useReadonlyProgram() {
  const { connection } = useConnection()
  return useMemo(() => readonlyProgram(connection), [connection])
}

/** null bila wallet belum terhubung. */
export function useWalletProgram() {
  const { connection } = useConnection()
  const wallet = useAnchorWallet()
  return useMemo(() => (wallet ? walletProgram(connection, wallet) : null), [connection, wallet])
}
