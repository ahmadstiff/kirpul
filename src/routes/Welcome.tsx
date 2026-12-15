import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Logo } from '../components/Brand'
import { ClaimLinkSheet } from '../components/home/ClaimLinkSheet'
import { WelcomeArt } from '../components/home/WelcomeArt'
import { Button, CoinGeckoFooter, LangSwitch } from '../components/ui'
import { welcome } from '../i18n/welcome'
import { useT } from '../lib/i18n'
import { useOnboarding } from '../stores/onboarding'

/** Layar pembuka (/welcome). Dua jalan: hubungkan wallet, atau buka link klaim. */
export default function Welcome() {
  const t = useT(welcome)
  const navigate = useNavigate()
  const markSeen = useOnboarding((s) => s.markSeen)
  const [claimOpen, setClaimOpen] = useState(false)

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-mobile flex-col px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] lg:max-w-[1080px] lg:justify-center lg:px-10 lg:py-10">
      <header className="flex h-[52px] flex-none items-center justify-between">
        <Logo size={30} />
        <LangSwitch />
      </header>

      <div className="flex grow flex-col lg:grid lg:grow-0 lg:grid-cols-2 lg:items-center lg:gap-14">
        <WelcomeArt />
        <div className="flex grow flex-col">
          <h1 className="m-0 mt-5 text-[32px] leading-[1.12] font-bold tracking-[-0.035em] lg:mt-0 lg:text-[44px]">
            {t('headline1')}
            <br />
            <span className="text-green-m">{t('headline2')}</span>
          </h1>
          <p className="m-0 mt-2.5 text-[15px] leading-normal text-muted">{t('sub')}</p>

          <div className="min-h-8 grow lg:max-h-10" />

          <Button
            icon="wallet"
            onClick={() => {
              markSeen()
              navigate('/connect')
            }}
          >
            {t('connect')}
          </Button>
          <Button
            kind="white"
            icon="link"
            className="mt-2.5"
            onClick={() => {
              markSeen()
              setClaimOpen(true)
            }}
          >
            {t('haveLink')}
          </Button>
        </div>
      </div>
      <CoinGeckoFooter className="mt-4" />

      <ClaimLinkSheet open={claimOpen} onClose={() => setClaimOpen(false)} />
    </div>
  )
}
