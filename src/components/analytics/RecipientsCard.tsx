import type { RecipientStat } from '../../hooks/useAnalytics'
import { analytics } from '../../i18n/analytics'
import { formatCompact, shortAddress } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Avatar, Card } from '../ui'

/** Daftar per penerima: avatar, total rupiah ringkas, bar porsi dan persen. */
export function RecipientsCard({ rows }: { rows: RecipientStat[] }) {
  const t = useT(analytics)
  const label = (r: RecipientStat) =>
    r.others ? t('others') : r.name || (r.address ? shortAddress(r.address) : t('noName'))
  return (
    <Card className="px-[18px] py-4 lg:px-6 lg:py-[22px]">
      <h2 className="m-0 mb-3.5 text-[15px] font-bold lg:mb-6 lg:text-[17px]">{t('byRecipient')}</h2>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0 lg:gap-[22px]">
        {rows.map((r) => {
          const pct = Math.round(r.share * 100)
          const name = label(r)
          return (
            <li key={r.key} className="flex items-center gap-3">
              <Avatar name={r.others ? '+' : name} size={36} tone={r.others ? 'fog' : 'mint'} />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex justify-between gap-2 text-sm">
                  <b className={r.address && !r.name ? 'truncate font-mono text-[13px]' : 'truncate'}>{name}</b>
                  <span className="num flex-none text-ink-2">Rp {formatCompact(r.idr)}</span>
                </span>
                <span className="block h-1.5 w-full rounded-full bg-fog" aria-hidden="true">
                  <span className="block h-1.5 rounded-full bg-green-m" style={{ width: `${Math.max(pct, 2)}%` }} />
                </span>
              </span>
              <span className="num w-10 flex-none text-right text-[13px] font-bold lg:text-[15px]">{pct}%</span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
