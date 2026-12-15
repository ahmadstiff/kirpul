import { useEffect, useRef, type ReactNode } from 'react'
import type { ActivityItem } from '../../hooks/useActivity'
import { activity } from '../../i18n/activity'
import { common } from '../../i18n/common'
import { explorerAddress, explorerTx } from '../../lib/env'
import { formatDate, formatRp, formatToken, shortAddress } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { STATUS_PILL } from '../TransferRow'
import { Avatar, Button, CoinGeckoFooter, IconButton, Pill } from '../ui'
import { displayName } from './activityLogic'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="m-0 text-right text-sm font-semibold text-ink">{children}</dd>
    </div>
  )
}

/**
 * Lembar detail satu kiriman. Mobile: sheet dari bawah. Desktop: dialog di tengah.
 * Tombol Refund hanya untuk kiriman kedaluwarsa.
 */
export function ActivityDetailSheet({
  item,
  onClose,
  onRefund,
  refundBusy,
}: {
  item: ActivityItem
  onClose: () => void
  onRefund: (item: ActivityItem) => void
  refundBusy?: boolean
}) {
  const t = useT(activity)
  const tc = useT(common)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const name = displayName(item, tc('noName'), shortAddress)
  const statusText = {
    waiting: tc('statusWaiting'),
    expired: tc('statusExpired'),
    claimed: tc('statusClaimed'),
    refunded: tc('statusRefunded'),
    sent: tc('statusSent'),
  }[item.status]
  const explorer = item.kind === 'link' ? explorerAddress(item.id) : explorerTx(item.signature ?? item.id)

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 lg:items-center" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-mobile animate-rise overflow-y-auto rounded-t-[28px] bg-surface px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))] outline-none lg:rounded-[28px]"
      >
        <div className="flex items-center justify-between">
          <h2 id="detail-title" className="m-0 text-base font-bold">
            {t('detailTitle')}
          </h2>
          <IconButton name="x" label={tc('close')} onClick={onClose} className="bg-fog shadow-none" />
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <Avatar name={name} size={56} tone={item.status === 'waiting' ? 'yel' : 'mint'} />
          <p className="m-0 mt-3 text-[17px] font-bold">{name}</p>
          <div className="mt-2">
            <Pill kind={STATUS_PILL[item.status]}>{statusText}</Pill>
          </div>
          <p className="num m-0 mt-4 text-[34px] leading-none font-bold tracking-[-0.04em]">
            {formatToken(item.amountUi, item.token)}
          </p>
          <p className="num m-0 mt-2 text-sm font-semibold text-ink-2">≈ {formatRp(item.idr)}</p>
        </div>

        <dl className="m-0 mt-5 divide-y divide-line rounded-row bg-fog/60 px-4">
          <Row label={t('method')}>{item.kind === 'link' ? t('methodLink') : t('methodDirect')}</Row>
          <Row label={t('created')}>{formatDate(item.createdAt)}</Row>
          {item.expiresAt !== null && (
            <Row label={item.status === 'expired' ? t('expiredOn') : t('expires')}>{formatDate(item.expiresAt)}</Row>
          )}
          {item.toAddress && (
            <Row label={t('toAddress')}>
              <span className="font-mono text-[13px]">{shortAddress(item.toAddress, 6, 6)}</span>
            </Row>
          )}
        </dl>

        {item.status === 'expired' && <p className="m-0 mt-4 text-center text-sm text-amb">{t('refundHint')}</p>}

        <div className="mt-5 flex flex-col gap-2.5">
          {item.status === 'expired' && (
            <Button icon="undo" onClick={() => onRefund(item)} loading={refundBusy}>
              {t('refund')}
            </Button>
          )}
          <a
            href={explorer}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-fog text-sm font-semibold text-ink-2 no-underline"
          >
            {t('explorer')}
            <Icon name="ext" size={16} />
          </a>
        </div>
        <CoinGeckoFooter />
      </div>
    </div>
  )
}
