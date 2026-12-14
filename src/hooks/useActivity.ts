import { useWallet } from '@solana/wallet-adapter-react'
import { useMemo } from 'react'
import { fromBase } from '../lib/format'
import { displayStatusOf, type DisplayStatus } from '../lib/program'
import { symbolOfMint, type TokenSymbol } from '../lib/tokens'
import { type SentEntry, useSentStore } from '../stores/sent'
import { usePrices } from './usePrices'
import { useTransfers } from './useTransfers'

export type ActivityStatus = DisplayStatus | 'sent'

export type ActivityItem = {
  /** PDA untuk kiriman link, signature untuk kirim langsung. */
  id: string
  kind: 'link' | 'direct'
  status: ActivityStatus
  token: TokenSymbol
  /** Mint token (base58), dipakai untuk refund. */
  mint: string | null
  amountUi: number
  /** Perkiraan rupiah: dari saat kirim kalau ada, kalau tidak dari kurs sekarang. */
  idr: number
  recipientName: string
  /** Detik unix. */
  createdAt: number
  expiresAt: number | null
  link?: string
  toAddress?: string
  signature?: string
}

/**
 * Gabungan kiriman escrow on-chain (milik wallet ini) dan kirim langsung yang dicatat di perangkat.
 * Urut terbaru dulu. Dipakai Home dan Activity.
 */
export function useActivity() {
  const { publicKey } = useWallet()
  const transfers = useTransfers(publicKey)
  const byPda = useSentStore((s) => s.byPda)
  const prices = usePrices('USD')
  const rate = prices.data?.usdcInIdr ?? 0
  const usdtRate = prices.data?.usdtInIdr ?? rate

  const items = useMemo<ActivityItem[]>(() => {
    const rateOf = (t: TokenSymbol) => (t === 'USDT' ? usdtRate : rate)
    const onChain: ActivityItem[] = (transfers.data ?? []).map(({ pda, account }) => {
      const local: SentEntry | undefined = byPda[pda]
      const token = symbolOfMint(account.mint)
      const amountUi = fromBase(account.amount.toString())
      return {
        id: pda,
        kind: 'link',
        status: displayStatusOf(account),
        token,
        mint: account.mint.toBase58(),
        amountUi,
        idr: local?.idrEstimate || amountUi * rateOf(token),
        recipientName: local?.recipientName || '',
        createdAt: account.createdAt.toNumber(),
        expiresAt: account.expiresAt.toNumber(),
        link: local?.link,
      }
    })
    const direct: ActivityItem[] = Object.entries(byPda)
      .filter(([, e]) => e.kind === 'direct')
      .map(([id, e]) => ({
        id,
        kind: 'direct',
        status: 'sent',
        token: e.token ?? 'USDC',
        mint: null,
        amountUi: e.amountUi ?? 0,
        idr: e.idrEstimate || (e.amountUi ?? 0) * rateOf(e.token ?? 'USDC'),
        recipientName: e.recipientName,
        createdAt: Math.floor(e.createdAt / 1000),
        expiresAt: null,
        toAddress: e.toAddress,
        signature: e.signature,
      }))
    return [...onChain, ...direct].sort((a, b) => b.createdAt - a.createdAt)
  }, [transfers.data, byPda, rate, usdtRate])

  return {
    items,
    waiting: items.filter((i) => i.status === 'waiting'),
    expired: items.filter((i) => i.status === 'expired'),
    isLoading: !!publicKey && transfers.isLoading,
    isError: transfers.isError,
    refetch: transfers.refetch,
    connected: !!publicKey,
  }
}
