import { connect as dict } from '../../i18n/connect'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { cx, Pill, Spinner } from '../ui'
import type { WalletOption } from './wallets'

const rowCls =
  'flex h-16 w-full flex-none items-center gap-3.5 rounded-row border-0 bg-surface px-3.5 text-left text-ink no-underline shadow-soft disabled:opacity-60'

function Tile({ opt, icon }: { opt: WalletOption; icon?: string }) {
  if (icon) return <img src={icon} alt="" aria-hidden="true" className="size-10 flex-none rounded-xl" />
  return (
    <span
      aria-hidden="true"
      className="flex size-10 flex-none items-center justify-center rounded-xl text-base font-bold"
      style={{ background: opt.tile, color: opt.ink }}
    >
      {opt.letter}
    </span>
  )
}

/** Satu baris wallet. Terpasang/bisa dimuat: tombol connect. Belum ada: link ke situs resmi. */
export function WalletRow({
  opt,
  icon,
  installed,
  connectable,
  busy,
  disabled,
  onConnect,
}: {
  opt: WalletOption
  icon?: string
  installed: boolean
  connectable: boolean
  busy: boolean
  disabled: boolean
  onConnect: () => void
}) {
  const t = useT(dict)
  if (!connectable) {
    return (
      <a href={opt.site} target="_blank" rel="noopener noreferrer" className={rowCls} aria-describedby={`site-${opt.name}`}>
        <Tile opt={opt} icon={icon} />
        <span className="flex-1 text-base font-bold">{opt.name}</span>
        <span id={`site-${opt.name}`} className="sr-only">
          {t('openSite', { site: opt.siteLabel })}
        </span>
        <span className="flex items-center gap-1 text-[13px] font-semibold text-muted">
          {t('install')}
          <Icon name="ext" size={16} />
        </span>
      </a>
    )
  }
  return (
    <button type="button" onClick={onConnect} disabled={disabled} aria-busy={busy || undefined} className={cx(rowCls)}>
      <Tile opt={opt} icon={icon} />
      <span className="flex-1 text-base font-bold">{opt.name}</span>
      {busy ? (
        <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
          <span className="sr-only">{t('connecting')}</span>
          <Spinner size={20} className="text-green" />
        </span>
      ) : installed ? (
        <Pill kind="ok">{t('detected')}</Pill>
      ) : (
        <span className="text-muted">
          <Icon name="chev" size={18} stroke={2} />
        </span>
      )}
    </button>
  )
}
