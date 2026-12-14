import type { MonthBucket } from '../../hooks/useAnalytics'
import { analytics } from '../../i18n/analytics'
import { formatUsd } from '../../lib/format'
import { currentLocale, useT } from '../../lib/i18n'
import { cx } from '../ui'
import { barRatios } from './spark'

const monthName = (unix: number) =>
  new Intl.DateTimeFormat(currentLocale(), { month: 'short' }).format(new Date(unix * 1000))

/**
 * Batang USDC terkirim per bulan. Bulan berjalan kuning dengan garis tepi tinta.
 * Nilai tiap batang tampil di desktop, di mobile lewat hover/fokus.
 */
export function MonthBars({ buckets }: { buckets: MonthBucket[] }) {
  const t = useT(analytics)
  const ratios = barRatios(buckets.map((b) => b.usd))
  const label =
    buckets.length > 0
      ? t('barsLabel', { from: monthName(buckets[0].start), to: monthName(buckets[buckets.length - 1].start) })
      : ''
  const dense = buckets.length > 6
  return (
    <ul aria-label={label} className={cx('m-0 flex list-none items-end p-0', dense ? 'gap-1.5 lg:gap-3' : 'gap-3 lg:gap-8')}>
      {buckets.map((b, i) => {
        const value = formatUsd(b.usd)
        const name = monthName(b.start)
        return (
          <li key={b.start} className="group flex min-w-0 flex-1 flex-col items-center">
            <span
              className={cx(
                'num mb-1.5 text-[11px] font-semibold whitespace-nowrap text-ink-2 lg:text-xs',
                dense ? 'hidden group-hover:block group-focus-within:block' : 'invisible group-hover:visible lg:visible',
              )}
            >
              {b.usd > 0 ? value : ''}
            </span>
            <span className="flex h-[106px] w-full items-end justify-center lg:h-[192px]" tabIndex={0} aria-label={`${name}: ${value}`}>
              <span
                className={cx(
                  'block w-full max-w-14 rounded-[9px] lg:rounded-xl',
                  b.current ? 'border-[1.5px] border-ink bg-yel' : 'bg-mint',
                )}
                style={{ height: `${Math.max(ratios[i] * 100, b.usd > 0 ? 6 : 3)}%` }}
              />
            </span>
            <span className={cx('mt-2 text-[11px] font-semibold lg:text-[13px]', b.current ? 'text-ink lg:font-bold' : 'text-muted lg:font-medium')}>
              {name}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
