import { useWallet } from '@solana/wallet-adapter-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { BalanceCard } from '../components/home/BalanceCard'
import { ConnectPrompt } from '../components/home/ConnectPrompt'
import { HomeHeader } from '../components/home/HomeHeader'
import { HomeLists } from '../components/home/HomeLists'
import { PromoCard } from '../components/home/PromoCard'
import { RateCard } from '../components/home/RateCard'
import { useIsDesktop } from '../components/home/useMediaQuery'
import { CoinGeckoFooter } from '../components/ui'
import { useActivity } from '../hooks/useActivity'
import { shortAddress } from '../lib/format'
import { useOnboarding } from '../stores/onboarding'

/** Beranda (/). Mobile: saldo, promo, daftar. Desktop: saldo + kurs berdampingan, daftar di bawah. */
export default function Home() {
  const navigate = useNavigate()
  const { publicKey, wallet, connected } = useWallet()
  const seen = useOnboarding((s) => s.seen)
  const displayName = useOnboarding((s) => s.displayName)
  const isDesktop = useIsDesktop()
  const activity = useActivity()

  // Pertama kali buka app tanpa wallet: tampilkan Welcome. Wallet tersimpan = autoConnect sedang jalan.
  useEffect(() => {
    if (!seen && !connected && !wallet) navigate('/welcome', { replace: true })
  }, [seen, connected, wallet, navigate])

  const name = displayName || (publicKey ? shortAddress(publicKey.toBase58()) : null)

  return (
    <div className="flex flex-col">
      <HomeHeader name={name} dot={activity.waiting.length > 0} />
      <div className="mt-3.5 flex flex-col lg:mt-8 lg:grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-stretch lg:gap-6">
        {publicKey ? <BalanceCard /> : <ConnectPrompt />}
        <PromoCard className="mt-3.5 lg:hidden" />
        {isDesktop && <RateCard enabled={isDesktop} />}
      </div>
      {publicKey && (
        <>
          <HomeLists />
          <CoinGeckoFooter />
        </>
      )}
    </div>
  )
}
