import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { sendDict } from '../../i18n/send'
import { useT } from '../../lib/i18n'
import type { SendMode } from '../../stores/draft'
import { Icon } from '../Icon'
import { Card, cx, LinkButton } from '../ui'

/** Kelas input teks bersama (tinggi 56, radius 16, garis tipis). */
export const inputCls =
  'h-14 w-full min-w-0 rounded-input border border-line bg-surface px-[18px] text-base text-ink outline-none placeholder:text-muted focus-visible:border-green-m'

/** Label + isi + pesan bantuan/error di bawahnya. */
export function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string
  label: ReactNode
  optional?: boolean
  hint?: ReactNode
  error?: ReactNode
  children: ReactNode
}) {
  const t = useT(sendDict)
  return (
    <div className="flex flex-none flex-col gap-2">
      <label htmlFor={id} className="text-[13px] font-bold text-ink-2">
        {label}
        {optional && <span className="font-medium text-muted"> {t('optional')}</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} role="alert" className="m-0 text-[13px] text-neg">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="m-0 text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** Pilihan cara kirim di atas layar penerima: Claim link / Wallet address. */
export function ModeTabs({ value }: { value: SendMode }) {
  const t = useT(sendDict)
  const tab = (mode: SendMode, to: string, label: ReactNode) => {
    const on = mode === value
    return (
      <Link
        to={to}
        replace
        aria-current={on ? 'page' : undefined}
        className={cx(
          'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-bold no-underline',
          on ? 'bg-surface text-ink shadow-soft' : 'bg-transparent text-muted',
        )}
      >
        {label}
      </Link>
    )
  }
  return (
    <nav aria-label={t('modeLabel')} className="mt-3 flex flex-none rounded-full bg-white/60 p-1 shadow-soft">
      {tab(
        'link',
        '/send/recipient',
        <>
          {t('modeLink')}
          <span className="sr-only">, {t('recommended')}</span>
        </>,
      )}
      {tab('address', '/send/address', t('modeAddress'))}
    </nav>
  )
}

/** Kartu ajakan hubungkan wallet, kembali ke `next` setelah terhubung. */
export function ConnectPrompt({ next = '/send' }: { next?: string }) {
  const t = useT(sendDict)
  return (
    <Card className="mt-6 flex flex-col items-center px-6 py-7 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-mint-soft text-green">
        <Icon name="wallet" size={22} />
      </span>
      <p className="m-0 mt-3 text-base font-bold">{t('connectTitle')}</p>
      <p className="m-0 mt-1 max-w-72 text-sm text-muted">{t('connectBody')}</p>
      <LinkButton to={`/connect?next=${encodeURIComponent(next)}`} icon="wallet" className="mt-5" size="md">
        {t('connectTitle')}
      </LinkButton>
    </Card>
  )
}

/** Baris ringkasan label kiri, nilai kanan, dengan garis pemisah. */
export function SummaryRow({ label, children, last }: { label: ReactNode; children: ReactNode; last?: boolean }) {
  return (
    <div className={cx('flex items-center justify-between gap-4 py-[13px] text-sm', !last && 'border-b border-line')}>
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 inline-flex min-w-0 items-center gap-1.5 text-right font-bold">{children}</dd>
    </div>
  )
}

/** Tombol bulat kecil untuk orang terakhir (Recent). */
export function RecentPerson({ name, tone, onPick }: { name: string; tone: 'yel' | 'mint' | 'ink'; onPick: () => void }) {
  const tones = { yel: 'bg-yel text-ink', mint: 'bg-mint text-green', ink: 'bg-ink text-yel' }
  return (
    <button
      type="button"
      onClick={onPick}
      className="flex w-16 flex-none flex-col items-center gap-1.5 border-0 bg-transparent p-0 text-xs font-semibold text-ink-2"
    >
      <span
        aria-hidden="true"
        className={cx('inline-flex size-[52px] items-center justify-center rounded-full text-[19px] font-bold', tones[tone])}
      >
        {(name.trim()[0] ?? '?').toUpperCase()}
      </span>
      <span className="w-full truncate text-center">{name}</span>
    </button>
  )
}
