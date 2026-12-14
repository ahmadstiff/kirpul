import { type FormEvent, useId, useState } from 'react'
import { useNavigate } from 'react-router'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { Button } from '../ui'
import { claimPathFromInput } from './claimInput'
import { Sheet } from './Sheet'

/** Lembar tempel link klaim. Dipakai Welcome dan tombol Claim link di Home. */
export function ClaimLinkSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT(home)
  const navigate = useNavigate()
  const inputId = useId()
  const errId = useId()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    setError(null)
    onClose()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const path = claimPathFromInput(value)
    if (!path) {
      setError(t('claimInvalid'))
      return
    }
    setValue('')
    setError(null)
    onClose()
    navigate(path)
  }

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setValue(text.trim())
      setError(null)
    } catch {
      setError(t('pasteFailed'))
    }
  }

  return (
    <Sheet open={open} onClose={close} title={t('claimTitle')}>
      <p className="m-0 text-[15px] text-muted">{t('claimBody')}</p>
      <form onSubmit={submit} className="mt-5" noValidate>
        <label htmlFor={inputId} className="text-[13px] font-bold text-ink-2">
          {t('claimLabel')}
        </label>
        <div className="mt-2 flex items-center gap-2 rounded-input border border-line bg-fog py-1.5 pr-1.5 pl-4 focus-within:border-green-m">
          <input
            id={inputId}
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              if (error) setError(null)
            }}
            placeholder={t('claimPlaceholder')}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? errId : undefined}
            className="h-10 min-w-0 flex-1 border-0 bg-transparent font-mono text-[13px] text-ink outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={paste}
            className="h-9 flex-none rounded-full border-0 bg-surface px-3.5 text-[13px] font-bold text-ink shadow-soft"
          >
            {t('paste')}
          </button>
        </div>
        <p id={errId} role="alert" className="m-0 mt-2 min-h-5 text-[13px] text-neg">
          {error}
        </p>
        <Button type="submit" icon="link" className="mt-3" disabled={!value.trim()}>
          {t('openLink')}
        </Button>
      </form>
    </Sheet>
  )
}
