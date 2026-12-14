import type { WalletName } from '@solana/wallet-adapter-base'
import { useWallet } from '@solana/wallet-adapter-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { classifyConnectError, isConnectable, type WalletOption } from './wallets'

export type ConnectError = { kind: 'rejected' | 'failed'; wallet: string }

/**
 * Pilih lalu hubungkan wallet. select() baru berlaku di render berikutnya,
 * jadi connect() dipanggil di effect setelah wallet terpilih (hindari WalletNotSelectedError).
 * Provider memakai autoConnect, jadi bisa saja provider yang memulai connect: kegagalannya dipantau lewat event 'error' adapter.
 */
export function useConnectWallet() {
  const { wallets, wallet, select, connect, connected } = useWallet()
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<ConnectError | null>(null)
  const attempted = useRef<string | null>(null)

  const entryOf = useCallback((name: string) => wallets.find((w) => w.adapter.name === name), [wallets])

  const fail = useCallback((name: string, e: unknown) => {
    setError({ kind: classifyConnectError(e), wallet: name })
    setPending(null)
    attempted.current = null
  }, [])

  // Setelah wallet terpilih: hubungkan sekali.
  useEffect(() => {
    if (!pending || connected || wallet?.adapter.name !== pending || attempted.current === pending) return
    attempted.current = pending
    const name = pending
    connect().catch((e: unknown) => fail(name, e))
  }, [pending, wallet, connected, connect, fail])

  /** true bila wallet bisa dihubungkan. false berarti buka situs resminya. */
  const connectTo = useCallback(
    (opt: WalletOption) => {
      const entry = entryOf(opt.name)
      if (!entry || !isConnectable(entry.readyState)) return false
      setError(null)
      attempted.current = null
      // Gagal connect (juga yang dimulai autoConnect provider) selalu memancarkan 'error' dari adapter.
      const adapter = entry.adapter
      const onError = (e: unknown) => fail(opt.name, e)
      adapter.once('error', onError)
      adapter.once('connect', () => adapter.off('error', onError))
      setPending(opt.name)
      select(opt.name as WalletName)
      return true
    },
    [entryOf, select, fail],
  )

  return { connectTo, entryOf, pending: connected ? null : pending, error, connected }
}
