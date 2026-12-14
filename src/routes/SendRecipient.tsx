import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { TONES } from '../components/send/sendLogic'
import { Field, inputCls, ModeTabs, RecentPerson } from '../components/send/SendParts'
import { Button, Chips, SectionHead, Sub, TopBar } from '../components/ui'
import { common } from '../i18n/common'
import { sendDict } from '../i18n/send'
import { useLang, useT } from '../lib/i18n'
import { CURRENCIES, originName, useDraft } from '../stores/draft'
import { useSentStore } from '../stores/sent'

/** Langkah 2 (mode link): nama penerima, nama pengirim, asal, pesan. */
export default function SendRecipient() {
  const t = useT(sendDict)
  const tc = useT(common)
  const lang = useLang((s) => s.lang)
  const navigate = useNavigate()
  const d = useDraft()
  const set = d.set
  const sent = useSentStore((s) => s.byPda)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    set({ mode: 'link' })
  }, [set])

  // Nama penerima terakhir (unik) dan nama pengirim terakhir dari kiriman lewat link.
  const { recent, lastSender } = useMemo(() => {
    const entries = Object.values(sent)
      .filter((e) => e.kind !== 'direct')
      .sort((a, b) => b.createdAt - a.createdAt)
    const names: string[] = []
    for (const e of entries) {
      const n = e.recipientName.trim()
      if (n && !names.some((x) => x.toLowerCase() === n.toLowerCase())) names.push(n)
      if (names.length >= 4) break
    }
    return { recent: names, lastSender: entries.find((e) => e.senderName)?.senderName ?? '' }
  }, [sent])

  useEffect(() => {
    if (!useDraft.getState().senderName && lastSender) set({ senderName: lastSender })
  }, [lastSender, set])

  const nameMissing = d.recipientName.trim().length === 0
  const next = () => {
    setTouched(true)
    if (nameMissing) {
      document.getElementById('rcp-name')?.focus()
      return
    }
    navigate('/send/amount')
  }

  return (
    <form
      className="flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        next()
      }}
      noValidate
    >
      <TopBar title={t('sendTo')} back="/send" />
      <ModeTabs value="link" />
      <Sub className="mt-3.5">{t('linkSub')}</Sub>

      <div className="mt-[22px] flex flex-col gap-[18px]">
        <Field id="rcp-name" label={t('recipientName')} error={touched && nameMissing ? t('recipientRequired') : undefined}>
          <input
            id="rcp-name"
            className={inputCls}
            value={d.recipientName}
            maxLength={40}
            autoComplete="off"
            placeholder={t('recipientPlaceholder')}
            aria-required="true"
            aria-invalid={touched && nameMissing}
            aria-describedby={touched && nameMissing ? 'rcp-name-msg' : undefined}
            onChange={(e) => set({ recipientName: e.target.value })}
          />
        </Field>

        <Field id="rcp-sender" label={t('yourName')} optional>
          <input
            id="rcp-sender"
            className={inputCls}
            value={d.senderName}
            maxLength={40}
            autoComplete="given-name"
            placeholder={t('yourNamePlaceholder')}
            onChange={(e) => set({ senderName: e.target.value })}
          />
        </Field>

        <div className="flex flex-col gap-2">
          <span id="rcp-from" className="text-[13px] font-bold text-ink-2">
            {t('from')}
          </span>
          <Chips
            label={t('from')}
            value={d.currency}
            onChange={(currency) => set({ currency, localInput: '' })}
            items={CURRENCIES.map((c) => ({ value: c, label: c }))}
          />
          <p className="m-0 text-[13px] text-muted">
            {t('fromHint', { cur: d.currency, place: originName(d.currency, lang) })}
          </p>
        </div>

        <Field id="rcp-msg" label={t('message')} optional>
          <input
            id="rcp-msg"
            className={inputCls}
            value={d.message}
            maxLength={120}
            autoComplete="off"
            placeholder={t('messagePlaceholder')}
            onChange={(e) => set({ message: e.target.value })}
          />
        </Field>
      </div>

      {recent.length > 0 && (
        <>
          <SectionHead title={t('recent')} className="mt-[26px]" />
          <div className="flex flex-none gap-3 overflow-x-auto">
            {recent.map((name, i) => (
              <RecentPerson key={name} name={name} tone={TONES[i % TONES.length]} onPick={() => set({ recipientName: name })} />
            ))}
          </div>
        </>
      )}

      <div className="min-h-8 flex-1" />
      <Button type="submit">{tc('continue')}</Button>
    </form>
  )
}
