import type { ReactNode } from 'react'
import { Icon, type IconName } from '../Icon'
import { cx } from '../ui'

/** Baris menu profil: ikon kotak, label, nilai, panah. Tanpa onClick tampil sebagai info saja. */
export function ProfileRow({
  icon,
  label,
  value,
  onClick,
  danger,
  last,
}: {
  icon: IconName
  label: ReactNode
  value?: ReactNode
  onClick?: () => void
  danger?: boolean
  last?: boolean
}) {
  const cls = cx(
    'flex h-[54px] w-full items-center gap-3 border-0 bg-transparent p-0 text-left',
    !last && 'border-b border-solid border-line',
    danger ? 'text-neg' : 'text-ink',
  )
  const body = (
    <>
      <span className="flex size-9 flex-none items-center justify-center rounded-xl bg-fog">
        <Icon name={icon} size={19} />
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{label}</span>
      {value !== undefined && <span className="flex-none text-sm text-muted">{value}</span>}
      {onClick && (
        <span className="text-muted">
          <Icon name="chev" size={16} />
        </span>
      )}
    </>
  )
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}
