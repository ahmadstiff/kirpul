import { analytics } from '../../i18n/analytics'
import { formatPct } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { cx } from '../ui'

/** Pil perubahan terhadap periode sebelumnya, mis. "+55%". */
export function ChangePill({ pct, unit }: { pct: number | null; unit: 'month' | 'year' }) {
  const t = useT(analytics)
  if (pct === null || !Number.isFinite(pct)) return null
  const up = pct >= 0
  const u = unit === 'month' ? t('unitMonth') : t('unitYear')
  return (
    <span
      className={cx(
        'inline-flex h-[26px] flex-none items-center gap-1 rounded-full px-2.5 text-xs font-bold',
        up ? 'bg-mint-soft text-green' : 'bg-neg-soft text-neg',
      )}
      aria-label={t(up ? 'changeUp' : 'changeDown', { pct: formatPct(pct), unit: u })}
    >
      <Icon name="trend" size={14} stroke={2.4} className={up ? undefined : '-scale-y-100'} />
      <span className="num" aria-hidden="true">
        {up ? '+' : '-'}
        {formatPct(pct).replace(/[.,]0%$/, '%')}
      </span>
    </span>
  )
}
