import { claimDict } from '../../i18n/claim'
import type { NotListedExchange } from '../../lib/api'
import { formatPct, formatRp } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { ExchangeLogo } from '../Brand'
import { Icon } from '../Icon'
import { cx, EmptyState, ErrorState, LoadingList, Pill, Skeleton } from '../ui'
import { type RankedExchange, trustToneOf } from './claimLogic'

type Props = {
  rows: RankedExchange[] | undefined
  symbol: string
  recipientName: string
  isPending: boolean
  isError: boolean
  onRetry: () => void
  onChoose: (row: RankedExchange) => void
  /** Baris dengan bingkai hitam (pilihan aktif). Default: baris terbaik. */
  selectedId?: string
  /** Exchange tanpa kurs live (tidak ada di CoinGecko). Ditampilkan sebagai info, tanpa angka. */
  notListed?: NotListedExchange[]
}

/** Pil kepercayaan dari trust score CoinGecko. Hijau cukup ikon kecil supaya baris tetap lega. */
function Trust({ score }: { score: RankedExchange['trustScore'] }) {
  const t = useT(claimDict)
  const tone = trustToneOf(score)
  if (tone === 'trusted')
    return (
      <span className="inline-flex text-green-m" title={t('trusted')}>
        <Icon name="shield" size={16} aria-hidden="true" />
        <span className="sr-only">{t('trusted')}</span>
      </span>
    )
  if (tone === 'check') return <Pill kind="wait">{t('checkFirst')}</Pill>
  if (tone === 'low') return <Pill kind="exp">{t('lowTrust')}</Pill>
  return null
}

/**
 * Daftar exchange Indonesia, rupiah terbanyak di atas.
 * Mobile: baris kartu. Desktop (lg): tabel seperti Desktop-Claim.
 */
export function ExchangeList({ rows, symbol, recipientName, isPending, isError, onRetry, onChoose, selectedId, notListed }: Props) {
  const t = useT(claimDict)
  const getsLabel = recipientName ? t('gets', { name: recipientName }) : t('youGet')

  if (isPending) return <ExchangeSkeleton label={t('loadingExchanges')} />
  if (isError) return <ErrorState message={t('exchangesFail')} onRetry={onRetry} />
  if (!rows?.length) return <EmptyState icon="chart" title={t('noExchanges')} body={t('noExchangesBody')} />

  const active = selectedId ?? rows[0].exchangeId

  return (
    <>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 lg:hidden">
        {rows.map((r) => (
          <li key={r.exchangeId}>
            <button
              type="button"
              onClick={() => onChoose(r)}
              aria-label={t('choose', { name: r.exchangeName })}
              className={cx(
                'flex w-full items-center gap-3 rounded-[20px] border-2 bg-surface p-3.5 text-left text-ink shadow-soft',
                r.exchangeId === active ? 'border-ink' : 'border-transparent',
              )}
            >
              <ExchangeLogo id={r.exchangeId} name={r.exchangeName} size={40} />
              <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <span className="flex flex-wrap items-center gap-2 text-base font-bold">
                  {r.exchangeName}
                  {r.best && <Pill kind="best">{t('best')}</Pill>}
                  <Trust score={r.trustScore} />
                </span>
                <span className="num text-xs text-muted">
                  {t('perToken', { rp: formatRp(r.last), token: symbol })} · {r.spreadPct == null ? null : t('spread', { pct: formatPct(r.spreadPct) })}
                </span>
              </span>
              <span className="flex-none text-right">
                <span className="block text-[11px] text-muted">{getsLabel}</span>
                <span className="num block text-base font-bold">≈ {formatRp(r.gets)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-[20px] bg-surface shadow-soft lg:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line text-xs font-bold text-muted">
              <th scope="col" className="w-[32%] px-5 py-3.5 font-bold">
                {t('colExchange')}
              </th>
              <th scope="col" className="w-[20%] px-5 py-3.5 font-bold">
                {t('colPrice', { token: symbol })}
              </th>
              <th scope="col" className="w-[14%] px-5 py-3.5 font-bold">
                {t('colSpread')}
              </th>
              <th scope="col" className="w-[22%] px-5 py-3.5 font-bold">
                {getsLabel}
              </th>
              <th scope="col" className="w-[12%] px-5 py-3.5">
                <span className="sr-only">{t('best')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.exchangeId}
                onClick={() => onChoose(r)}
                className={cx(
                  'cursor-pointer border-b border-line last:border-b-0 hover:bg-fog',
                  r.best && 'bg-yel-soft hover:bg-yel-soft',
                )}
              >
                <th scope="row" className="px-5 py-[18px] text-left">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onChoose(r)
                    }}
                    aria-label={t('choose', { name: r.exchangeName })}
                    className="inline-flex items-center gap-3 rounded-lg border-0 bg-transparent p-0 text-[15px] font-bold text-ink"
                  >
                    <ExchangeLogo id={r.exchangeId} name={r.exchangeName} size={36} />
                    {r.exchangeName}
                  </button>
                </th>
                <td className="num px-5 py-[18px] text-[15px]">{formatRp(r.last)}</td>
                <td className="num px-5 py-[18px] text-[15px] text-ink-2">{r.spreadPct == null ? '-' : formatPct(r.spreadPct)}</td>
                <td className="num px-5 py-[18px] text-[15px] font-bold">≈ {formatRp(r.gets)}</td>
                <td className="px-5 py-[18px] text-right">
                  <span className="inline-flex items-center justify-end gap-2">
                    {r.best && <Pill kind="best">{t('best')}</Pill>}
                    <Trust score={r.trustScore} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {notListed?.map((x) => <NotListedRow key={x.id} ex={x} />)}
    </>
  )
}

/** Baris info untuk exchange tanpa kurs live. Tidak bisa dipilih di sini, alamatnya tetap bisa dipakai. */
function NotListedRow({ ex }: { ex: NotListedExchange }) {
  const t = useT(claimDict)
  return (
    <div className="mt-2.5 flex items-center gap-3 rounded-[20px] border border-dashed border-line bg-surface/60 p-3.5">
      <ExchangeLogo id={ex.id} name={ex.name} size={40} />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="text-base font-bold text-ink">{ex.name}</span>
        <span className="text-xs text-muted">{t('notListed', { name: ex.name })}</span>
      </span>
      <span className="flex-none text-right text-xs font-semibold text-muted">{t('noLiveRate')}</span>
    </div>
  )
}

function ExchangeSkeleton({ label }: { label: string }) {
  return (
    <>
      <div className="lg:hidden">
        <LoadingList rows={3} label={label} />
      </div>
      <div role="status" aria-label={label} className="hidden flex-col gap-4 rounded-[20px] bg-surface p-5 shadow-soft lg:flex">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex items-center gap-4" aria-hidden="true">
            <Skeleton w={36} h={36} />
            <Skeleton w="22%" h={14} />
            <Skeleton w="16%" h={14} className="ml-auto" />
            <Skeleton w="20%" h={14} />
          </div>
        ))}
      </div>
    </>
  )
}
