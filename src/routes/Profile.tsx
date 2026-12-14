import { useWallet } from '@solana/wallet-adapter-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Sheet } from '../components/home/Sheet'
import { Icon } from '../components/Icon'
import { NameSheet } from '../components/profile/NameSheet'
import { ProfileRow } from '../components/profile/ProfileRow'
import { savedRecipients } from '../components/profile/recipients'
import { Avatar, copyText, IconButton, LangSwitch, LinkButton } from '../components/ui'
import { common } from '../i18n/common'
import { profile } from '../i18n/profile'
import { shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { useOnboarding } from '../stores/onboarding'
import { useSentStore } from '../stores/sent'

type SheetName = 'name' | 'saved' | 'security' | null

const card = 'rounded-card bg-surface shadow-soft'

/** Profil (/profile): nama, alamat, bahasa, info wallet, keamanan, putuskan wallet. */
export default function Profile() {
  const t = useT(profile)
  const tc = useT(common)
  const navigate = useNavigate()
  const { publicKey, wallet, disconnect, disconnecting } = useWallet()
  const displayName = useOnboarding((s) => s.displayName)
  const byPda = useSentStore((s) => s.byPda)
  const recipients = useMemo(() => savedRecipients(byPda), [byPda])
  const [sheet, setSheet] = useState<SheetName>(null)
  const [copied, setCopied] = useState(false)

  const address = publicKey?.toBase58() ?? ''
  const name = displayName || (address ? shortAddress(address) : t('you'))
  const close = () => setSheet(null)

  const copy = async () => {
    if (await copyText(address)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  const onDisconnect = async () => {
    try {
      await disconnect()
    } finally {
      navigate('/welcome')
    }
  }

  return (
    <div className="flex flex-col lg:max-w-[560px]">
      <header className="flex h-[52px] flex-none items-center justify-between">
        <h1 className="m-0 text-[24px] font-bold tracking-[-0.03em]">{t('title')}</h1>
        <IconButton name="bell" label={t('notifications')} to="/activity" />
      </header>

      <section className={`${card} mt-3.5 p-4`}>
        <div className="flex items-center gap-3.5">
          <Avatar name={name} size={56} tone="ink" />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <button
              type="button"
              onClick={() => setSheet('name')}
              className="flex items-center gap-1.5 self-start border-0 bg-transparent p-0 text-left text-lg font-bold text-ink"
            >
              <span className="truncate">{name}</span>
              <span className="text-muted">
                <Icon name="chev" size={16} />
              </span>
              <span className="sr-only">{t('editName')}</span>
            </button>
            <span className="font-mono text-[13px] text-muted">
              {address ? shortAddress(address) : t('notConnected')}
            </span>
          </span>
          {address && (
            <button
              type="button"
              onClick={copy}
              aria-label={copied ? t('copied') : t('copyAddress')}
              className="flex size-10 flex-none items-center justify-center rounded-full border-0 bg-fog text-ink"
            >
              <Icon name={copied ? 'check' : 'copy'} size={18} />
            </button>
          )}
        </div>
        <span className="sr-only" aria-live="polite">
          {copied ? t('copied') : ''}
        </span>
        {!address && (
          <div className="mt-4">
            <p className="m-0 mb-3 text-sm text-muted">{t('connectHint')}</p>
            <LinkButton to="/connect?next=/profile" icon="wallet" size="md">
              {tc('connectWallet')}
            </LinkButton>
          </div>
        )}
      </section>

      <section className={`${card} mt-3 px-4 py-3.5`}>
        <div className="flex items-center gap-3">
          <span className="flex size-9 flex-none items-center justify-center rounded-xl bg-yel">
            <Icon name="globe" size={19} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-[15px] font-bold">{t('language')}</span>
            <span className="text-xs text-muted">{t('languageSub')}</span>
          </span>
          <LangSwitch />
        </div>
      </section>

      <section className={`${card} mt-3 px-4 py-0.5`}>
        <ProfileRow icon="users" label={t('saved')} value={recipients.length} onClick={() => setSheet('saved')} />
        <ProfileRow icon="wallet" label={t('wallet')} value={(publicKey && wallet?.adapter.name) || t('none')} />
        <ProfileRow icon="net" label={t('network')} value={t('devnet')} />
        <ProfileRow icon="bell" label={t('notif')} value={t('on')} />
        <ProfileRow icon="shield" label={t('security')} onClick={() => setSheet('security')} last />
      </section>

      {address && (
        <section className={`${card} mt-3 px-4 py-0.5`}>
          <ProfileRow
            icon="logout"
            label={t('disconnect')}
            onClick={disconnecting ? undefined : () => void onDisconnect()}
            danger
            last
          />
        </section>
      )}

      <NameSheet open={sheet === 'name'} onClose={close} />

      <Sheet open={sheet === 'saved'} onClose={close} title={t('saved')}>
        {recipients.length === 0 ? (
          <p className="m-0 text-[15px] text-muted">{t('savedEmpty')}</p>
        ) : (
          <>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {recipients.map((r) => (
                <li key={r.name} className="flex items-center gap-3 rounded-row bg-fog px-3.5 py-2.5">
                  <Avatar name={r.name} size={36} />
                  <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{r.name}</span>
                  <span className="text-[13px] text-muted">
                    {r.count === 1 ? t('oneSend') : t('sends', { n: r.count })}
                  </span>
                </li>
              ))}
            </ul>
            <p className="m-0 mt-3 text-xs text-muted">{t('savedNote')}</p>
          </>
        )}
      </Sheet>

      <Sheet open={sheet === 'security'} onClose={close} title={t('security')}>
        <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[15px] text-ink-2">
          {(['sec1', 'sec2', 'sec3'] as const).map((k) => (
            <li key={k} className="flex gap-3">
              <span className="mt-0.5 flex size-6 flex-none items-center justify-center rounded-full bg-mint-soft text-green">
                <Icon name="check" size={14} stroke={2.4} />
              </span>
              <span>{t(k)}</span>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}
