import { useEffect, useRef, type ReactNode } from 'react'
import { common } from '../i18n/common'
import { explorerTx } from '../lib/env'
import { useT } from '../lib/i18n'
import { isTxBusy, type TxState } from '../lib/txStage'
import { Icon } from './Icon'
import { Button, cx, Spinner } from './ui'

type Props = {
  tx: TxState
  /** Nama wallet untuk teks "Approve in Phantom". */
  walletName?: string
  onRetry?: () => void
  onClose: () => void
  /** Tombol di layar sukses (mis. "Share link"). Tanpa ini tampil tombol Done. */
  success?: ReactNode
  /** Ganti judul tahap tertentu, mis. { success: 'Money sent' }. */
  titles?: Partial<Record<TxState['stage'], string>>
  /** Tahap "signing" tidak dipakai (klaim lewat relay tanpa wallet). */
  noWallet?: boolean
}

const STEPS = ['signing', 'sending', 'confirming'] as const

/**
 * Lembar loading transaksi bertahap. Mobile: sheet dari bawah. Desktop: dialog di tengah.
 * Tahap: signing -> sending -> confirming -> success | rejected | expired | failed.
 */
export function TxProgress({ tx, walletName = 'your wallet', onRetry, onClose, success, titles, noWallet }: Props) {
  const t = useT(common)
  const ref = useRef<HTMLDivElement>(null)
  const busy = isTxBusy(tx.stage)

  useEffect(() => {
    if (tx.stage !== 'idle') ref.current?.focus()
  }, [tx.stage])

  useEffect(() => {
    if (tx.stage === 'idle') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tx.stage, busy, onClose])

  if (tx.stage === 'idle') return null

  const copy: Record<Exclude<TxState['stage'], 'idle'>, [string, string]> = {
    signing: [t('txSigning'), t('txSigningSub', { wallet: walletName })],
    sending: [t('txSending'), t('txSendingSub')],
    confirming: [t('txConfirming'), t('txConfirmingSub')],
    success: [t('txSuccess'), t('txSuccessSub')],
    rejected: [t('txRejected'), t('txRejectedSub')],
    expired: [t('txExpired'), t('txExpiredSub')],
    failed: [t('txFailed'), t('txFailedSub')],
  }
  const [title, body] = copy[tx.stage]
  const shownTitle = titles?.[tx.stage] ?? title
  const steps = noWallet ? STEPS.slice(1) : STEPS
  const reached = (s: (typeof STEPS)[number]) => {
    const order = ['signing', 'sending', 'confirming', 'success']
    const cur = order.indexOf(tx.stage)
    return cur > order.indexOf(s) || tx.stage === 'success'
  }
  const stepLabel = { signing: t('stepSign'), sending: t('stepSend'), confirming: t('stepConfirm') }

  const tone =
    tx.stage === 'success'
      ? 'bg-yel text-ink'
      : tx.stage === 'rejected'
        ? 'bg-fog text-ink-2'
        : tx.stage === 'expired'
          ? 'bg-amb-bg text-amb'
          : tx.stage === 'failed'
            ? 'bg-neg-soft text-neg'
            : 'bg-mint-soft text-green'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:items-center"
      onClick={() => !busy && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-title"
        aria-describedby="tx-body"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-mobile animate-rise rounded-t-[28px] bg-surface px-6 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] outline-none lg:rounded-[28px]"
      >
        <div className="flex flex-col items-center text-center">
          <span className={cx('flex size-16 items-center justify-center rounded-full', tone)}>
            {busy ? (
              <Spinner size={30} />
            ) : tx.stage === 'success' ? (
              <Icon name="check" size={30} stroke={2.4} />
            ) : tx.stage === 'expired' ? (
              <Icon name="clock" size={28} stroke={2} />
            ) : tx.stage === 'rejected' ? (
              <Icon name="x" size={28} stroke={2.2} />
            ) : (
              <Icon name="alert" size={28} stroke={2} />
            )}
          </span>
          <h2 id="tx-title" className="m-0 mt-4 text-[22px] font-bold tracking-[-0.02em]" aria-live="polite">
            {shownTitle}
          </h2>
          <p id="tx-body" className="m-0 mt-1.5 max-w-80 text-[15px] text-muted">
            {body}
          </p>
          {tx.stage === 'failed' && tx.error && (
            <p className="m-0 mt-2 max-w-80 font-mono text-xs break-all text-muted">{tx.error}</p>
          )}
        </div>

        {(busy || tx.stage === 'success') && (
          <ol className="m-0 mt-6 flex list-none items-center gap-2 p-0" aria-label="Progress">
            {steps.map((s, i) => {
              const done = reached(s)
              const active = tx.stage === s
              return (
                <li key={s} className="flex flex-1 items-center gap-2">
                  <span
                    className={cx(
                      'flex size-7 flex-none items-center justify-center rounded-full text-xs font-bold',
                      done ? 'bg-ink text-yel' : active ? 'bg-mint-soft text-green' : 'bg-fog text-muted',
                    )}
                    aria-current={active ? 'step' : undefined}
                  >
                    {done ? <Icon name="check" size={14} stroke={2.6} /> : active ? <Spinner size={14} /> : i + 1}
                  </span>
                  <span className={cx('text-[13px] font-semibold', done || active ? 'text-ink' : 'text-muted')}>
                    {stepLabel[s]}
                  </span>
                  {i < steps.length - 1 && <span className={cx('h-px flex-1', done ? 'bg-ink' : 'bg-line')} />}
                </li>
              )
            })}
          </ol>
        )}

        {tx.signature && (
          <a
            href={explorerTx(tx.signature)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full bg-fog text-sm font-semibold text-ink-2 no-underline"
          >
            {t('viewExplorer')}
            <Icon name="ext" size={16} />
          </a>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {tx.stage === 'success' &&
            (success ?? (
              <Button onClick={onClose} kind="primary">
                {t('done')}
              </Button>
            ))}
          {(tx.stage === 'rejected' || tx.stage === 'expired' || tx.stage === 'failed') && (
            <>
              {onRetry && (
                <Button onClick={onRetry} icon="refresh">
                  {t('retry')}
                </Button>
              )}
              <Button onClick={onClose} kind="white">
                {t('close')}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
