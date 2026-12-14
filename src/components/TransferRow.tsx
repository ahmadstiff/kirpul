import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { ActivityItem } from '../hooks/useActivity'
import { common } from '../i18n/common'
import { formatRp, formatShortDate, formatToken, shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { Avatar, cx, type PillKind } from './ui'

export const STATUS_PILL: Record<ActivityItem['status'], PillKind> = {
  waiting: 'wait',
  expired: 'exp',
  claimed: 'ok',
  refunded: 'back',
  sent: 'ok',
}

/** Sisa waktu klaim dalam kata. */
export function useTimeLeft() {
  const t = useT(common)
  return (expiresAt: number | null) => {
    if (!expiresAt) return ''
    const days = Math.floor((expiresAt - Date.now() / 1000) / 86_400)
    if (days >= 2) return t('daysLeft', { n: days })
    if (days === 1) return t('dayLeft')
    return t('hoursLeft')
  }
}

/**
 * Satu baris kiriman: avatar, nama, status, jumlah token dan rupiah.
 * Dipakai Home (Waiting to be claimed, Latest activity) dan Activity.
 */
export function TransferRow({
  item,
  to,
  subtitle,
  right,
  className,
}: {
  item: ActivityItem
  /** Tujuan saat baris diketuk. */
  to?: string
  /** Ganti teks kecil di bawah nama. */
  subtitle?: ReactNode
  /** Ganti kolom kanan. */
  right?: ReactNode
  className?: string
}) {
  const t = useT(common)
  const timeLeft = useTimeLeft()
  const name = item.recipientName || (item.toAddress ? shortAddress(item.toAddress) : t('noName'))
  const statusText = {
    waiting: t('statusWaiting'),
    expired: t('statusExpired'),
    claimed: t('statusClaimed'),
    refunded: t('statusRefunded'),
    sent: t('statusSent'),
  }[item.status]
  const sub =
    subtitle ??
    (item.status === 'waiting'
      ? `${statusText} · ${timeLeft(item.expiresAt)}`
      : `${statusText} · ${formatShortDate(item.createdAt)}`)

  const body = (
    <>
      <Avatar name={name} tone={item.status === 'waiting' ? 'yel' : 'mint'} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold text-ink">{name}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
          <span className="truncate">{sub}</span>
        </span>
      </span>
      {right ?? (
        <span className="text-right">
          <span className="num block text-[15px] font-bold text-ink">
            {item.status === 'refunded' ? '' : '-'}
            {formatToken(item.amountUi, item.token)}
          </span>
          <span className="num block text-[13px] text-muted">{formatRp(item.idr)}</span>
        </span>
      )}
    </>
  )
  const cls = cx(
    'flex min-h-[72px] items-center gap-3 rounded-row bg-surface px-3.5 py-3 text-left no-underline shadow-soft',
    className,
  )
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

