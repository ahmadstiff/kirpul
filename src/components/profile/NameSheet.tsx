import { type FormEvent, useId, useState } from 'react'
import { profile } from '../../i18n/profile'
import { useT } from '../../lib/i18n'
import { MAX_NAME, useOnboarding } from '../../stores/onboarding'
import { Sheet } from '../home/Sheet'
import { Button } from '../ui'

/** Ubah nama tampilan (disimpan di perangkat). */
export function NameSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT(profile)
  const id = useId()
  const hintId = useId()
  const current = useOnboarding((s) => s.displayName)
  const setDisplayName = useOnboarding((s) => s.setDisplayName)
  const [value, setValue] = useState(current)
  const [prevOpen, setPrevOpen] = useState(open)
  // Isi ulang dengan nama tersimpan setiap kali lembar dibuka.
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) setValue(current)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setDisplayName(value)
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('editName')}>
      <form onSubmit={submit}>
        <label htmlFor={id} className="text-[13px] font-bold text-ink-2">
          {t('nameLabel')}
        </label>
        <input
          id={id}
          value={value}
          maxLength={MAX_NAME}
          autoComplete="nickname"
          onChange={(e) => setValue(e.target.value)}
          placeholder={t('namePlaceholder')}
          aria-describedby={hintId}
          className="mt-2 h-14 w-full rounded-input border border-line bg-fog px-4 text-base text-ink outline-none focus:border-green-m"
        />
        <p id={hintId} className="m-0 mt-2 text-[13px] text-muted">
          {t('nameHint')}
        </p>
        <Button type="submit" className="mt-5">
          {t('save')}
        </Button>
      </form>
    </Sheet>
  )
}
