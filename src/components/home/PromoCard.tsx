import { useState } from 'react'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { AccentRings, LogoMark, UsdcIcon, UsdtIcon } from '../Brand'
import { Icon } from '../Icon'
import { cx, LinkButton } from '../ui'
import { Sheet } from './Sheet'

const coin = 'absolute flex overflow-hidden rounded-full shadow-[0_10px_18px_rgba(0,0,0,.45),inset_0_-3px_0_rgba(0,0,0,.18)]'

/** Tumpukan tiga koin di kanan kartu promo. */
function CoinStack() {
  return (
    <span aria-hidden="true" className="absolute -right-3.5 top-0 h-[124px] w-[150px]">
      <span className={coin} style={{ left: 70, top: 6, transform: 'rotate(14deg)' }}>
        <UsdtIcon size={58} />
      </span>
      <span className={cx(coin, 'size-16 items-center justify-center bg-yel')} style={{ left: 6, top: 32, transform: 'rotate(-12deg)' }}>
        <LogoMark size={34} />
      </span>
      <span className={coin} style={{ left: 80, top: 62, transform: 'rotate(-8deg)' }}>
        <UsdcIcon size={56} />
      </span>
    </span>
  )
}

/** Kartu promo gelap + titik carousel. "See offer" membuka penjelasan singkat. */
export function PromoCard({ className }: { className?: string }) {
  const t = useT(home)
  const [open, setOpen] = useState(false)
  return (
    <div className={cx('flex-none', className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative block min-h-[124px] w-full overflow-hidden rounded-[26px] border-0 bg-ink py-[18px] pr-[150px] pl-5 text-left text-white"
      >
        <AccentRings opacity={0.16} color="#ACD0BF" />
        <span className="relative block text-lg leading-[1.25] font-extrabold tracking-[-0.02em]">{t('promoTitle')}</span>
        <span className="relative mt-3.5 inline-flex h-8 items-center gap-1 rounded-full bg-surface px-3.5 text-[13px] font-bold text-ink">
          {t('seeOffer')}
          <Icon name="chev" size={14} stroke={2} />
        </span>
        <CoinStack />
      </button>
      <div aria-hidden="true" className="mt-2.5 flex justify-center gap-[5px]">
        <span className="h-[5px] w-4 rounded-full bg-ink" />
        <span className="size-[5px] rounded-full bg-mint" />
        <span className="size-[5px] rounded-full bg-mint" />
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('promoSheetTitle')}>
        <div className="flex flex-col gap-3 text-[15px] text-ink-2">
          <p className="m-0">{t('promoSheet1')}</p>
          <p className="m-0">{t('promoSheet2')}</p>
        </div>
        <LinkButton to="/send" icon="send" className="mt-6">
          {t('promoCta')}
        </LinkButton>
      </Sheet>
    </div>
  )
}
