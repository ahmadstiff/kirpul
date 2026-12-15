import { useWallet } from '@solana/wallet-adapter-react'
import { useEffect } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { LogoMark } from '../components/Brand'
import { ConnectArt } from '../components/connect/ConnectArt'
import { useConnectWallet } from '../components/connect/useConnectWallet'
import { WalletRow } from '../components/connect/WalletRow'
import { isConnectable, isInstalled, safeNext, WALLET_OPTIONS, walletIcon } from '../components/connect/wallets'
import { Icon } from '../components/Icon'
import { LangSwitch, PageTitle, Sub, TopBar } from '../components/ui'
import { connect as dict } from '../i18n/connect'
import { useT } from '../lib/i18n'
import { useOnboarding } from '../stores/onboarding'

/** Pilih wallet (/connect). Setelah terhubung, kembali ke ?next= atau Home. */
export default function Connect() {
  const t = useT(dict)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const location = useLocation()
  const next = safeNext(params.get('next'))
  const { publicKey } = useWallet()
  const markSeen = useOnboarding((s) => s.markSeen)
  const { connectTo, entryOf, pending, error, connected } = useConnectWallet()

  // Fetch the Home chunk early so the redirect after connecting does not wait on a download.
  useEffect(() => {
    void import('./Home')
  }, [])

  useEffect(() => {
    if (connected && publicKey) {
      markSeen()
      navigate(next, { replace: true })
    }
  }, [connected, publicKey, markSeen, navigate, next])

  return (
    <div className="flex grow flex-col">
      {/* Dibuka langsung tanpa riwayat di app: kembali ke Welcome. */}
      <TopBar back={location.key === 'default' ? '/welcome' : true} right={<LangSwitch className="lg:hidden" />} />
      <ConnectArt mark={<LogoMark size={26} />} />
      <PageTitle className="mt-3 text-[28px]">{t('title')}</PageTitle>
      <Sub>{t('sub')}</Sub>

      <ul aria-label={t('wallets')} className="m-0 mt-6 flex list-none flex-col gap-2.5 p-0">
        {WALLET_OPTIONS.map((opt) => {
          const entry = entryOf(opt.name)
          const state = entry?.readyState
          return (
            <li key={opt.name}>
              <WalletRow
                opt={opt}
                icon={walletIcon(entry?.adapter)}
                installed={isInstalled(state)}
                connectable={isConnectable(state)}
                busy={pending === opt.name}
                disabled={!!pending}
                onConnect={() => connectTo(opt)}
              />
            </li>
          )
        })}
      </ul>

      <p role="alert" className="m-0 mt-3 min-h-5 text-[13px] text-neg">
        {error && (error.kind === 'rejected' ? t('rejected') : t('failed', { wallet: error.wallet }))}
      </p>

      <div className="my-3 flex flex-none items-center gap-3 text-xs font-semibold text-muted">
        <span className="h-px flex-1 bg-line" />
        {t('or')}
        <span className="h-px flex-1 bg-line" />
      </div>
      <button
        type="button"
        disabled
        aria-describedby="email-soon"
        className="flex h-14 w-full flex-none items-center justify-center gap-2.5 rounded-full border border-line bg-surface px-[22px] text-base font-bold text-ink opacity-55"
      >
        <Icon name="mail" size={20} stroke={2} />
        {t('email')}
      </button>
      <p id="email-soon" className="m-0 mt-2 text-center text-xs font-semibold text-muted">
        {t('soon')}
      </p>

      <div className="min-h-6 grow" />
      <p className="m-0 text-center text-xs text-muted">{t('footer')}</p>
    </div>
  )
}
