import { useQuote } from '../../hooks/useQuote'
import { welcome } from '../../i18n/welcome'
import { formatRp } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { AccentRings, UsdcIcon } from '../Brand'
import { Icon } from '../Icon'
import { Skeleton } from '../ui'

/** Bintang empat sudut kecil dekoratif. */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r} C${x + r * 0.15} ${y - r * 0.15} ${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y} C${x + r * 0.15} ${y + r * 0.15} ${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r} C${x - r * 0.15} ${y + r * 0.15} ${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y} C${x - r * 0.15} ${y - r * 0.15} ${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}Z`

/** Persen dari kanvas 350 x 330 desain, supaya ilustrasi ikut menyusut di layar sempit. */
const px = (v: number, of: number) => `${(v / of) * 100}%`

/**
 * Ilustrasi Welcome: jalur Hong Kong ke Indonesia, koin USDC, dan kartu kuning
 * "Mom receives Rp ..." dari kurs live (HKD 500).
 */
export function WelcomeArt() {
  const t = useT(welcome)
  const quote = useQuote('HKD', '500')
  const loading = quote.prices.isLoading
  const failed = quote.prices.isError || (!loading && quote.idr <= 0)

  return (
    <figure className="relative m-0 mx-auto mt-2 aspect-[350/330] w-full max-w-[350px] flex-none">
      <figcaption className="sr-only">{t('illustration')}</figcaption>
      <svg viewBox="0 0 350 330" aria-hidden="true" className="absolute inset-0 size-full">
        <circle cx="175" cy="170" r="150" fill="#E2EFE8" opacity=".7" />
        <circle cx="175" cy="170" r="150" fill="none" stroke="#ACD0BF" strokeWidth="1" />
        <circle cx="175" cy="170" r="108" fill="none" stroke="#ACD0BF" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="175" cy="170" r="66" fill="none" stroke="#ACD0BF" strokeWidth="1" />
        <path
          d="M58 118 C 120 20, 240 30, 292 236"
          fill="none"
          stroke="#25473C"
          strokeWidth="2"
          strokeDasharray="2 8"
          strokeLinecap="round"
        />
        <circle cx="58" cy="118" r="7" fill="#111814" />
        <circle cx="58" cy="118" r="14" fill="none" stroke="#111814" strokeWidth="1.5" opacity=".35" />
        <circle cx="292" cy="236" r="7" fill="#25473C" />
        <circle cx="292" cy="236" r="16" fill="none" stroke="#25473C" strokeWidth="1.5" opacity=".35" />
        <path d={sparkle(300, 70, 10)} fill="#111814" />
        <path d={sparkle(42, 250, 8)} fill="#478B79" />
        <path d={sparkle(250, 28, 6)} fill="#25473C" />
        <path d={sparkle(120, 300, 6)} fill="#111814" opacity=".6" />
      </svg>

      <span
        className="absolute flex aspect-square items-center justify-center rounded-full bg-surface shadow-[0_12px_28px_rgba(37,71,60,.18)]"
        style={{ left: px(150, 350), top: px(34, 330), width: px(64, 350), transform: 'rotate(-8deg)' }}
      >
        <UsdcIcon size={48} />
      </span>

      <span
        className="absolute flex h-[30px] items-center rounded-full bg-surface px-3 text-xs font-bold shadow-soft"
        style={{ left: px(14, 350), top: px(140, 330) }}
      >
        {t('hongKong')}
      </span>
      <span
        className="absolute flex h-[30px] items-center rounded-full bg-ink px-3 text-xs font-bold text-white"
        style={{ left: px(252, 350), top: px(262, 330) }}
      >
        {t('indonesia')}
      </span>

      <div
        className="absolute rounded-card bg-surface p-1.5 shadow-[0_18px_40px_rgba(37,71,60,.18)]"
        style={{ left: px(70, 350), top: px(150, 330), width: px(196, 350), transform: 'rotate(-6deg)' }}
      >
        <div className="relative overflow-hidden rounded-[19px] bg-yel px-4 pt-3.5 pb-4">
          <AccentRings opacity={0.18} />
          <div className="relative">
            <span className="text-xs font-semibold text-yel-ink">{failed ? t('fromHkd') : t('momReceives')}</span>
            <span className="num mt-0.5 block h-9 text-[24px] font-bold tracking-[-0.04em]" aria-live="polite">
              {loading ? <Skeleton w={130} h={26} className="mt-1" /> : failed ? t('rupiah') : formatRp(quote.idr)}
            </span>
            <span className="mt-2 flex items-center gap-1.5 text-xs font-bold">
              <Icon name="check" size={14} stroke={2.6} />
              {t('arrived')}
            </span>
          </div>
        </div>
      </div>
    </figure>
  )
}
