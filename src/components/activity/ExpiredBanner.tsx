import type { ActivityItem } from '../../hooks/useActivity'
import { activity } from '../../i18n/activity'
import { common } from '../../i18n/common'
import { formatRp, formatShortDate, shortAddress } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { Spinner } from '../ui'
import { displayName } from './activityLogic'

/** Kartu kuning-amber: kiriman kedaluwarsa yang bisa ditarik kembali. */
export function ExpiredBanner({
  item,
  onRefund,
  busy,
  disabled,
}: {
  item: ActivityItem
  onRefund: (item: ActivityItem) => void
  busy?: boolean
  disabled?: boolean
}) {
  const t = useT(activity)
  const tc = useT(common)
  const name = displayName(item, tc('noName'), shortAddress)
  const date = item.expiresAt ? formatShortDate(item.expiresAt) : ''
  const [before, after] = t('expiredBanner', { name: '\u0000', date }).split('\u0000')
  return (
    <div className="flex flex-none items-center gap-3 rounded-[20px] bg-amb-bg px-4 py-3.5">
      <p className="m-0 flex-1 text-sm leading-[1.45] text-amb">
        {before}
        <b>{name}</b>
        {after} <span className="num">{formatRp(item.idr)}</span>
      </p>
      <button
        type="button"
        onClick={() => onRefund(item)}
        disabled={disabled || busy}
        aria-busy={busy || undefined}
        className="flex h-9 flex-none items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-bold text-white disabled:opacity-60"
      >
        {busy ? <Spinner size={16} /> : <Icon name="undo" size={16} stroke={2} />}
        {t('refund')}
      </button>
    </div>
  )
}
