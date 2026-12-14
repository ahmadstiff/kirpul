import { useWallet } from '@solana/wallet-adapter-react'
import { useCallback, useState } from 'react'
import type { ActivityItem } from '../../hooks/useActivity'
import { type RefundVars, useRefund } from '../../hooks/useRefund'
import { activity } from '../../i18n/activity'
import { useT } from '../../lib/i18n'
import { TOKENS } from '../../lib/tokens'
import { isTxBusy } from '../../lib/txStage'
import { TxProgress } from '../TxProgress'

/**
 * Alur tarik dana untuk kiriman kedaluwarsa. Dipakai banner dan lembar detail.
 * Kembalikan `start(item)` dan `sheet` (TxProgress) untuk dirender sekali di halaman.
 */
export function useRefundFlow(onDone?: () => void) {
  const t = useT(activity)
  const { wallet } = useWallet()
  const refund = useRefund()
  const [last, setLast] = useState<RefundVars | null>(null)

  const run = useCallback(
    (vars: RefundVars) => {
      setLast(vars)
      refund.mutate(vars)
    },
    [refund],
  )

  const start = useCallback(
    (item: ActivityItem) => run({ pda: item.id, mint: item.mint ?? TOKENS[item.token].mint?.toBase58() }),
    [run],
  )

  const { tx, resetTx } = refund
  const onClose = useCallback(() => {
    const ok = tx.stage === 'success'
    resetTx()
    if (ok) onDone?.()
  }, [tx.stage, resetTx, onDone])

  const sheet = (
    <TxProgress
      tx={tx}
      walletName={wallet?.adapter.name}
      onRetry={() => last && run(last)}
      onClose={onClose}
      titles={{ success: t('refundDone') }}
    />
  )

  return {
    start,
    sheet,
    busy: isTxBusy(tx.stage),
    /** PDA yang sedang diproses, untuk status loading di tombol. */
    pendingId: tx.stage === 'idle' ? null : (last?.pda ?? null),
  }
}
