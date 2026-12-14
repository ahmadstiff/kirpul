import { useChart } from '../../hooks/useChart'
import { home } from '../../i18n/home'
import { formatPct, formatRp } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { UsdcIcon } from '../Brand'
import { Icon } from '../Icon'
import { CoinGeckoFooter, cx, ErrorState, Skeleton } from '../ui'
import { sparkArea, sparkPoints } from './sparkline'

/** Kartu kurs USDC/IDR 30 hari (hanya desktop, sesuai Desktop-Home). */
export function RateCard({ enabled }: { enabled: boolean }) {
  const t = useT(home)
  const chart = useChart(enabled)
  const d = chart.data
  const points = d ? sparkPoints(d.points.map(([, v]) => v)) : ''
  const up = (d?.deltaPct ?? 0) >= 0

  return (
    <section aria-label={t('rateTitle')} className="flex flex-col rounded-card bg-surface px-6 py-[22px] shadow-soft">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[15px] font-bold">
          <UsdcIcon size={20} />
          {t('rateTitle')}
        </span>
        {d && (
          <span
            className={cx(
              'inline-flex h-[26px] items-center gap-1 rounded-full px-2.5 text-xs font-bold',
              up ? 'bg-mint-soft text-green' : 'bg-neg-soft text-neg',
            )}
            aria-label={up ? t('rateUp', { pct: formatPct(d.deltaPct) }) : t('rateDown', { pct: formatPct(d.deltaPct) })}
          >
            <Icon name="trend" size={14} stroke={2} className={up ? undefined : '-scale-y-100'} />
            {formatPct(d.deltaPct)}
          </span>
        )}
      </div>
      {chart.isError ? (
        <div className="mt-4">
          <ErrorState onRetry={() => void chart.refetch()} />
        </div>
      ) : (
        <>
          <span className="num mt-3.5 block h-11 text-[36px] leading-tight font-bold tracking-[-0.04em]" aria-live="polite">
            {d ? formatRp(d.latest) : <Skeleton w={180} h={38} />}
          </span>
          <span className="text-[13px] text-muted">{t('days30')}</span>
          <div className="min-h-6 grow" />
          {d ? (
            <svg width="100%" height="160" viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label={t('rateChart')}>
              <polygon points={sparkArea(points)} fill="#25473C" opacity=".10" />
              <polyline
                points={points}
                fill="none"
                stroke="#25473C"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          ) : (
            <Skeleton h={160} className="w-full" />
          )}
        </>
      )}
      <CoinGeckoFooter extra={false} align="left" />
    </section>
  )
}
