import { useEffect, useId, useRef, useState } from 'react'
import { useTokenBalances } from '../hooks/useTokenBalances'
import { tokenSelectDict } from '../i18n/tokenSelect'
import { formatAmount } from '../lib/format'
import { useT } from '../lib/i18n'
import { TOKEN_LIST, TOKENS, type TokenSymbol } from '../lib/tokens'
import { TokenIcon } from './Brand'
import { Icon } from './Icon'
import { cx, Skeleton } from './ui'

/**
 * Pil token (ikon + simbol + panah) yang membuka menu listbox berisi saldo.
 * Token tanpa mint di devnet tampil nonaktif.
 */
export function TokenSelect({
  value,
  onChange,
  className,
  align = 'left',
}: {
  value: TokenSymbol
  onChange: (t: TokenSymbol) => void
  className?: string
  align?: 'left' | 'right'
}) {
  const t = useT(tokenSelectDict)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const listId = useId()
  const { byToken } = useTokenBalances()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className={cx('relative inline-block', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t('chooseToken')}: ${value}`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface pr-3.5 pl-1.5 text-[15px] font-bold text-ink"
      >
        <TokenIcon token={value} size={32} />
        {value}
        <Icon name="chevd" size={18} className={cx('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t('chooseToken')}
          className={cx(
            'absolute top-[calc(100%+8px)] z-30 m-0 w-64 animate-rise list-none rounded-[20px] bg-surface p-2 shadow-menu',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {TOKEN_LIST.map((tok) => {
            const b = byToken[tok.symbol]
            const selected = tok.symbol === value
            return (
              <li key={tok.symbol} role="option" aria-selected={selected} aria-disabled={!b.available}>
                <button
                  type="button"
                  disabled={!b.available}
                  onClick={() => {
                    onChange(tok.symbol)
                    setOpen(false)
                  }}
                  className={cx(
                    'flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2.5 text-left',
                    selected ? 'bg-fog' : 'hover:bg-fog',
                    !b.available && 'opacity-50',
                  )}
                >
                  <TokenIcon token={tok.symbol} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-ink">{tok.symbol}</span>
                    <span className="block text-[13px] text-muted">{b.available ? TOKENS[tok.symbol].name : t('soon')}</span>
                  </span>
                  <span className="text-right">
                    {b.isLoading ? (
                      <Skeleton w={56} h={14} />
                    ) : (
                      <span className="num block text-sm font-semibold text-ink">{formatAmount(b.ui)}</span>
                    )}
                  </span>
                  {selected && <Icon name="check" size={18} stroke={2.4} className="text-green" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
