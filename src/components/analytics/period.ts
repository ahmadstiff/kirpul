import type { AnalyticsSummary } from '../../hooks/useAnalytics'
import { currentLocale } from '../../lib/i18n'

/** "December" untuk periode bulan, "2026" untuk periode tahun. */
export function periodName(s: Pick<AnalyticsSummary, 'period' | 'periodStart'>) {
  const d = new Date(s.periodStart * 1000)
  return s.period === 'month'
    ? new Intl.DateTimeFormat(currentLocale(), { month: 'long' }).format(d)
    : String(d.getFullYear())
}
