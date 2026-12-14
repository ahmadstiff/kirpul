import { type ReactNode, useEffect, useId, useRef } from 'react'
import { common } from '../../i18n/common'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'

/**
 * Lembar sederhana: dari bawah di mobile, dialog di tengah pada desktop.
 * Tutup lewat tombol X, klik latar, atau Escape. Fokus kembali ke elemen sebelumnya saat ditutup.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
}) {
  const t = useT(common)
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null
    ref.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      prev?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:items-center" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-mobile animate-rise overflow-y-auto rounded-t-[28px] bg-surface px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))] outline-none lg:rounded-[28px]"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="m-0 pt-2 text-[20px] leading-tight font-bold tracking-[-0.02em]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex size-10 flex-none items-center justify-center rounded-full border-0 bg-fog text-ink"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  )
}
