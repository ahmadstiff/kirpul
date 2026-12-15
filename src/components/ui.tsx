/**
 * Komponen dasar desain v3. Semua layar memakai ini supaya tampilan seragam.
 * Pola: tombol pil, kartu putih radius 24 dengan bayangan lembut, baris 18.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps, useNavigate } from 'react-router'
import { common } from '../i18n/common'
import { useLang, useT } from '../lib/i18n'
import { Icon, type IconName } from './Icon'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Tombol ---------- */
export type ButtonKind = 'primary' | 'yellow' | 'white' | 'ghost' | 'danger'
const KIND: Record<ButtonKind, string> = {
  primary: 'bg-ink text-white hover:bg-[#25302a] disabled:bg-[#9aa39e]',
  yellow: 'bg-yel text-ink hover:bg-[#dfe838] disabled:opacity-50',
  white: 'bg-surface text-ink border border-line hover:bg-fog disabled:opacity-50',
  ghost: 'bg-transparent text-ink hover:bg-white/60 disabled:opacity-50',
  danger: 'bg-neg text-white hover:bg-[#9a2019] disabled:opacity-50',
}
const SIZE = { lg: 'h-14 px-[22px] text-base', md: 'h-12 px-5 text-[15px]', sm: 'h-9 px-3.5 text-[13px]' }
const btnBase =
  'inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-bold no-underline transition-colors flex-none select-none'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: ButtonKind
  size?: keyof typeof SIZE
  block?: boolean
  icon?: IconName
  loading?: boolean
}
export function Button({ kind = 'primary', size = 'lg', block = true, icon, loading, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      className={cx(btnBase, KIND[kind], SIZE[size], block && 'w-full', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={18} /> : icon ? <Icon name={icon} size={20} stroke={2} /> : null}
      {children}
    </button>
  )
}

type LinkBtnProps = LinkProps & { kind?: ButtonKind; size?: keyof typeof SIZE; block?: boolean; icon?: IconName }
export function LinkButton({ kind = 'primary', size = 'lg', block = true, icon, className, children, ...rest }: LinkBtnProps) {
  return (
    <Link className={cx(btnBase, KIND[kind], SIZE[size], block && 'w-full', className)} {...rest}>
      {icon ? <Icon name={icon} size={20} stroke={2} /> : null}
      {children}
    </Link>
  )
}

/** Tombol ikon bulat 44px. Pakai `to` untuk link atau `onClick`. */
export function IconButton({
  name,
  label,
  to,
  onClick,
  dot,
  className,
}: {
  name: IconName
  label: string
  to?: string
  onClick?: () => void
  dot?: boolean
  className?: string
}) {
  const cls = cx(
    'relative inline-flex size-11 flex-none items-center justify-center rounded-full bg-white/85 text-ink shadow-soft no-underline',
    className,
  )
  const inner = (
    <>
      <Icon name={name} size={20} />
      {dot && <span className="absolute top-[9px] right-[10px] size-2 rounded-full border-2 border-white bg-neg" />}
    </>
  )
  return to ? (
    <Link to={to} aria-label={label} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" aria-label={label} onClick={onClick} className={cls}>
      {inner}
    </button>
  )
}

/** Header layar: tombol kembali, judul tengah, slot kanan. back = path, atau true untuk navigate(-1). */
export function TopBar({ title, back = true, right }: { title?: ReactNode; back?: string | boolean; right?: ReactNode }) {
  const t = useT(common)
  const navigate = useNavigate()
  return (
    <header className="flex h-[52px] flex-none items-center justify-between">
      {typeof back === 'string' ? (
        <IconButton name="back" label={t('back')} to={back} />
      ) : back ? (
        <IconButton name="back" label={t('back')} onClick={() => navigate(-1)} />
      ) : (
        <span className="w-11" />
      )}
      <span className="text-base font-bold">{title}</span>
      <span className="flex w-11 justify-end">{right}</span>
    </header>
  )
}

/* ---------- Kartu ---------- */
export function Card({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' }) {
  return <As className={cx('rounded-card bg-surface p-5 shadow-soft', className)}>{children}</As>
}

/** Bingkai putih radius 30 dengan isi kuning (kartu saldo, amplop). */
export function Frame({ children, className, footer }: { children: ReactNode; className?: string; footer?: ReactNode }) {
  return (
    <div className={cx('flex-none rounded-frame bg-surface p-2 shadow-soft', className)}>
      <div className="relative overflow-hidden rounded-card bg-yel">{children}</div>
      {footer}
    </div>
  )
}

/* ---------- Teks ---------- */
export function PageTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h1 className={cx('m-0 mt-5 text-[30px] leading-[1.12] font-bold tracking-[-0.035em]', className)}>{children}</h1>
}
export function Sub({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('m-0 mt-2 text-[15px] leading-normal text-muted', className)}>{children}</p>
}
export function SectionHead({ title, link, to, className }: { title: ReactNode; link?: ReactNode; to?: string; className?: string }) {
  return (
    <div className={cx('mt-7 mb-3 flex flex-none items-center justify-between', className)}>
      <h2 className="m-0 text-[17px] font-bold tracking-[-0.01em]">{title}</h2>
      {link && to && (
        <Link to={to} className="text-sm font-semibold text-green-m no-underline">
          {link}
        </Link>
      )}
    </div>
  )
}

/* ---------- Pil status dan chip ---------- */
export type PillKind = 'wait' | 'exp' | 'ok' | 'back' | 'best' | 'dark'
const PILL: Record<PillKind, string> = {
  wait: 'bg-amb-bg text-amb',
  exp: 'bg-neg-soft text-neg',
  ok: 'bg-mint-soft text-green',
  back: 'bg-fog text-ink-2',
  best: 'bg-yel text-ink',
  dark: 'bg-ink text-white',
}
export function Pill({ kind, children }: { kind: PillKind; children: ReactNode }) {
  return (
    <span className={cx('inline-flex h-6 flex-none items-center rounded-full px-2.5 text-xs font-bold whitespace-nowrap', PILL[kind])}>
      {children}
    </span>
  )
}

/** Deretan chip filter. */
export function Chips<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="-mx-1 flex flex-none gap-2 overflow-x-auto px-1 pb-1">
      {items.map((it) => {
        const on = it.value === value
        return (
          <button
            key={it.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(it.value)}
            className={cx(
              'h-9 flex-none rounded-full border-0 px-3.5 text-[13px] font-bold whitespace-nowrap',
              on ? 'bg-ink text-white' : 'bg-white/85 text-ink-2 shadow-soft',
            )}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

/** Segmented control dua/tiga opsi. */
export function Seg<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cx('flex flex-none gap-1 rounded-full bg-fog p-1', className)}>
      {items.map((it) => {
        const on = it.value === value
        return (
          <button
            key={it.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(it.value)}
            className={cx(
              'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border-0 text-sm font-bold',
              on ? 'bg-surface text-ink shadow-[0_1px_3px_rgba(37,71,60,.12)]' : 'bg-transparent text-muted',
            )}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

/* ---------- Avatar ---------- */
export function Avatar({ name, size = 44, tone = 'mint' }: { name: string; size?: number; tone?: 'mint' | 'ink' | 'yel' | 'fog' }) {
  const tones = { mint: 'bg-mint text-green', ink: 'bg-ink text-yel', yel: 'bg-yel text-ink', fog: 'bg-fog text-ink-2' }
  const init = (name.trim()[0] ?? '?').toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={cx('inline-flex flex-none items-center justify-center rounded-full font-bold', tones[tone])}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {init}
    </span>
  )
}

/* ---------- Loading ---------- */
export function Spinner({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={cx('animate-spin-slow flex-none', className)}>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

/** Kotak skeleton. w/h dalam px atau string Tailwind lewat className. */
export function Skeleton({ className, w, h, round }: { className?: string; w?: number | string; h?: number | string; round?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx('skeleton block', round && 'rounded-full!', className)}
      style={{ width: w, height: h }}
    />
  )
}

/** Baris skeleton bentuk baris transaksi (avatar + dua baris teks + nominal). */
export function SkeletonRow() {
  return (
    <div className="flex flex-none items-center gap-3 rounded-row bg-surface px-3.5 py-3 shadow-soft" aria-hidden="true">
      <Skeleton w={42} h={42} round />
      <span className="flex flex-1 flex-col gap-2">
        <Skeleton w="40%" h={14} />
        <Skeleton w="60%" h={11} />
      </span>
      <span className="flex flex-col items-end gap-2">
        <Skeleton w={84} h={14} />
        <Skeleton w={56} h={11} />
      </span>
    </div>
  )
}

/** Wadah daftar yang sedang dimuat, dibacakan sekali oleh pembaca layar. */
export function LoadingList({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-2.5">
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonRow key={i} />
      ))}
    </div>
  )
}

/* ---------- Kosong dan error ---------- */
export function EmptyState({ icon = 'clock', title, body, action }: { icon?: IconName; title: ReactNode; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-card bg-surface px-6 py-8 text-center shadow-soft">
      <span className="flex size-12 items-center justify-center rounded-full bg-mint-soft text-green">
        <Icon name={icon} size={22} />
      </span>
      <p className="m-0 mt-3 text-base font-bold">{title}</p>
      {body && <p className="m-0 mt-1 text-sm text-muted">{body}</p>}
      {action && <div className="mt-4 w-full max-w-60">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message?: ReactNode; onRetry?: () => void }) {
  const t = useT(common)
  return (
    <div role="alert" className="flex items-center gap-3 rounded-row bg-neg-soft px-4 py-3 text-sm text-neg">
      <Icon name="alert" size={20} />
      <span className="flex-1">{message ?? t('loadError')}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="h-9 rounded-full bg-white px-3 text-[13px] font-bold text-ink">
          {t('retry')}
        </button>
      )}
    </div>
  )
}

/* ---------- Footer data ---------- */
function BrandLogo({ name }: { name: 'coingecko' | 'solana' }) {
  return <img src={`/brand/${name}.png`} alt="" aria-hidden="true" width={14} height={14} decoding="async" className="size-3.5 flex-none rounded-full" />
}

export function CoinGeckoFooter({ extra = true, align = 'center', className }: { extra?: boolean; align?: 'center' | 'left'; className?: string }) {
  const t = useT(common)
  return (
    <p className={cx('m-0 mt-3 flex-none text-xs text-muted', align === 'center' ? 'text-center' : 'text-left', className)}>
      <a href="https://www.coingecko.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 align-middle text-muted">
        <BrandLogo name="coingecko" />
        {t('dataBy')}
      </a>
      {extra && (
        <>
          {' · '}
          <span className="inline-flex items-center gap-1 align-middle">
            <BrandLogo name="solana" />
            {t('devnet')}
          </span>
        </>
      )}
    </p>
  )
}

/* ---------- Bahasa ---------- */
export function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLang()
  const t = useT(common)
  const item = (v: 'en' | 'id') => (
    <button
      type="button"
      aria-pressed={lang === v}
      onClick={() => setLang(v)}
      className={cx(
        'h-7 min-w-9 rounded-full border-0 px-2 text-xs font-bold tracking-[.02em]',
        lang === v ? 'bg-ink text-white' : 'bg-transparent text-muted',
      )}
    >
      {v.toUpperCase()}
    </button>
  )
  return (
    <div
      role="group"
      aria-label={t('language')}
      className={cx('inline-flex h-9 items-center gap-1 rounded-full bg-white/85 py-1 pr-1 pl-2.5 text-ink-2 shadow-soft', className)}
    >
      <Icon name="globe" size={16} />
      {item('en')}
      {item('id')}
    </div>
  )
}

/* ---------- Salin ---------- */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
