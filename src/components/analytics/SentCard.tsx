import type { AnalyticsSummary } from '../../hooks/useAnalytics'
import { analytics } from '../../i18n/analytics'
import { formatRp, formatUsd } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Card } from '../ui'
import { ChangePill } from './ChangePill'
import { MonthBars } from './MonthBars'
import { periodName } from './period'

/**
 * Mobile: total periode, rupiah, jumlah kiriman, pil perubahan, lalu batang per bulan.
 * Desktop: total pindah ke deretan stat, kartu ini hanya "Sent per month".
 */
export function SentCard({ s }: { s: AnalyticsSummary }) {
  const t = useT(analytics)
  return (
    <Card className="px-[18px] pt-[18px] pb-3 lg:px-6 lg:py-[22px]">
      <div className="flex items-start justify-between lg:hidden">
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] text-muted">{t('sentIn', { period: periodName(s) })}</span>
          <span className="num text-[30px] font-bold tracking-[-0.04em]" aria-live="polite">
            {formatUsd(s.totalUsd)}
          </span>
          <span className="num text-[13px] font-semibold text-ink-2">
            {s.count === 1
              ? t('transfersLineOne', { rp: formatRp(s.totalIdr) })
              : t('transfersLine', { rp: formatRp(s.totalIdr), n: s.count })}
          </span>
        </span>
        <ChangePill pct={s.changePct} unit={s.period} />
      </div>
      <div className="hidden items-center justify-between lg:flex">
        <h2 className="m-0 text-[17px] font-bold">{t('perMonth')}</h2>
        <span className="text-[13px] text-muted">{t('inUsdc')}</span>
      </div>
      <div className="mt-2.5 lg:mt-5">
        <MonthBars buckets={s.buckets} />
      </div>
    </Card>
  )
}
