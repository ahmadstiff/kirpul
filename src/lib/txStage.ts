/**
 * Tahap transaksi untuk UI loading bertahap (TxProgress):
 * idle -> signing (wallet) -> sending -> confirming (ada signature, link explorer) -> success
 * Akhir gagal: rejected (pengguna menolak di wallet), expired (blockhash habis), failed (lainnya).
 */
export type TxStage = 'idle' | 'signing' | 'sending' | 'confirming' | 'success' | 'rejected' | 'expired' | 'failed'

export type TxState = {
  stage: TxStage
  signature: string | null
  error: string | null
}

export const TX_IDLE: TxState = { stage: 'idle', signature: null, error: null }

export const isTxBusy = (s: TxStage) => s === 'signing' || s === 'sending' || s === 'confirming'
export const isTxEnd = (s: TxStage) => s === 'success' || s === 'rejected' || s === 'expired' || s === 'failed'

/** Kelompokkan error dari wallet-adapter, web3.js, dan relay ke tahap akhir. */
export function classifyTxError(err: unknown): Exclude<TxStage, 'idle' | 'signing' | 'sending' | 'confirming' | 'success'> {
  const e = err as { name?: string; message?: string; code?: number; error?: { code?: number } } | null
  const name = e?.name ?? ''
  const msg = (e?.message ?? String(err ?? '')).toLowerCase()
  const code = e?.code ?? e?.error?.code
  if (
    code === 4001 ||
    msg.includes('user rejected') ||
    msg.includes('rejected the request') ||
    msg.includes('user denied') ||
    msg.includes('declined') ||
    msg.includes('cancel') ||
    name === 'WalletWindowClosedError'
  ) {
    return 'rejected'
  }
  if (
    name === 'TransactionExpiredBlockheightExceededError' ||
    name === 'TransactionExpiredTimeoutError' ||
    msg.includes('block height exceeded') ||
    msg.includes('blockhash not found') ||
    msg.includes('expired') ||
    msg.includes('was not confirmed in')
  ) {
    return 'expired'
  }
  return 'failed'
}

/** Pesan error singkat yang aman ditampilkan. */
export function txErrorText(err: unknown): string {
  const m = (err as { message?: string } | null)?.message ?? String(err ?? '')
  return m.length > 160 ? `${m.slice(0, 157)}…` : m
}
