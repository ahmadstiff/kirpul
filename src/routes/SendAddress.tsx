import { useWallet } from '@solana/wallet-adapter-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Icon } from '../components/Icon'
import { isValidAddress, parseSolanaInput, TONES } from '../components/send/sendLogic'
import { Field, inputCls, ModeTabs } from '../components/send/SendParts'
import { Button, cx, SectionHead, Sub, TopBar } from '../components/ui'
import { common } from '../i18n/common'
import { sendDict } from '../i18n/send'
import { shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { useDraft } from '../stores/draft'
import { useSentStore } from '../stores/sent'

const AVATAR = { yel: 'bg-yel text-ink', mint: 'bg-mint text-green', ink: 'bg-ink text-yel' }

/** Langkah 2 (mode alamat): alamat Solana tujuan, scan QR, label opsional. */
export default function SendAddress() {
  const t = useT(sendDict)
  const tc = useT(common)
  const navigate = useNavigate()
  const { publicKey } = useWallet()
  const d = useDraft()
  const set = d.set
  const sent = useSentStore((s) => s.byPda)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    set({ mode: 'address' })
  }, [set])

  const recent = useMemo(() => {
    const out: { address: string; name: string }[] = []
    const entries = Object.values(sent)
      .filter((e) => e.kind === 'direct' && e.toAddress)
      .sort((a, b) => b.createdAt - a.createdAt)
    for (const e of entries) {
      if (out.some((x) => x.address === e.toAddress)) continue
      out.push({ address: e.toAddress!, name: e.recipientName })
      if (out.length >= 4) break
    }
    return out
  }, [sent])

  const value = d.address.trim()
  const valid = isValidAddress(value)
  const self = valid && !!publicKey && publicKey.toBase58() === value
  const error =
    (touched || value.length >= 44) && value && !valid
      ? t('addressInvalid')
      : self
        ? t('addressSelf')
        : touched && !value
          ? t('addressInvalid')
          : undefined

  const next = () => {
    setTouched(true)
    if (!valid || self) {
      document.getElementById('addr')?.focus()
      return
    }
    navigate('/send/amount')
  }

  return (
    <form
      className="flex flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        next()
      }}
    >
      <TopBar title={t('sendTo')} back="/send" />
      <ModeTabs value="address" />
      <Sub className="mt-3.5">{t('addressSub')}</Sub>

      <div className="mt-[22px] flex flex-col gap-[18px]">
        <Field id="addr" label={t('solanaAddress')} error={error}>
          <div className="flex items-center gap-2.5">
            <input
              id="addr"
              className={cx(inputCls, 'h-[60px] flex-1 rounded-[18px] font-mono text-[15px]', error && 'border-neg')}
              value={d.address}
              placeholder={t('addressPlaceholder')}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={!!error}
              aria-describedby={error ? 'addr-msg' : undefined}
              onChange={(e) => {
                // Tempelan URI solana:... langsung dibersihkan jadi alamat.
                const raw = e.target.value
                const parsed = raw.toLowerCase().startsWith('solana:') ? parseSolanaInput(raw) : null
                set({ address: parsed ?? raw.trim() })
              }}
              onBlur={() => value && setTouched(true)}
            />
            <Link
              to="/send/scan"
              aria-label={t('scanQr')}
              className="inline-flex size-[60px] flex-none items-center justify-center rounded-[18px] border border-line bg-surface text-ink no-underline"
            >
              <Icon name="scan" size={24} />
            </Link>
          </div>
        </Field>

        <Field id="addr-label" label={t('addressLabel')} optional>
          <input
            id="addr-label"
            className={inputCls}
            value={d.addressLabel}
            maxLength={40}
            autoComplete="off"
            placeholder={t('addressLabelPlaceholder')}
            onChange={(e) => set({ addressLabel: e.target.value })}
          />
        </Field>
      </div>

      {recent.length > 0 && (
        <>
          <SectionHead title={t('recentAddresses')} className="mt-[26px]" />
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {recent.map((r, i) => (
              <li key={r.address}>
                <button
                  type="button"
                  onClick={() => set({ address: r.address, addressLabel: r.name === shortAddress(r.address) ? '' : r.name })}
                  className="flex w-full items-center gap-3 rounded-row border-0 bg-surface px-3.5 py-3 text-left text-ink shadow-soft"
                >
                  <span
                    aria-hidden="true"
                    className={cx(
                      'inline-flex size-10 flex-none items-center justify-center rounded-full text-[15px] font-bold',
                      AVATAR[TONES[i % TONES.length]],
                    )}
                  >
                    {(r.name.trim()[0] ?? '?').toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <span className="truncate text-[15px] font-bold">{r.name}</span>
                    <span className="font-mono text-xs text-muted">{shortAddress(r.address)}</span>
                  </span>
                  <Icon name="chev" size={18} className="text-muted" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="min-h-8 flex-1" />
      <p className="m-0 mb-3 flex flex-none items-center justify-center gap-1.5 text-xs text-muted">
        <Icon name="info" size={14} />
        {t('onlySolana')}
      </p>
      <Button type="submit">{tc('continue')}</Button>
    </form>
  )
}
