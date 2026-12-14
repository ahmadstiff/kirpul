import { useWallet } from '@solana/wallet-adapter-react'
import { useNavigate } from 'react-router'
import { TokenIcon } from '../components/Brand'
import { Icon } from '../components/Icon'
import { ConnectPrompt } from '../components/send/SendParts'
import { CoinGeckoFooter, cx, PageTitle, Skeleton, Sub, TopBar } from '../components/ui'
import { usePrices } from '../hooks/usePrices'
import { useTokenBalances } from '../hooks/useTokenBalances'
import { sendDict } from '../i18n/send'
import { formatAmount, formatRp } from '../lib/format'
import { useT } from '../lib/i18n'
import { TOKEN_LIST, type TokenSymbol } from '../lib/tokens'
import { useDraft } from '../stores/draft'

/** Langkah 1: pilih token. Cara kirim dipilih di layar berikutnya (tab Claim link / Wallet address). */
export default function SendToken() {
  const t = useT(sendDict)
  const navigate = useNavigate()
  const { publicKey } = useWallet()
  const { byToken } = useTokenBalances()
  const prices = usePrices('USD')
  const { token: current, mode, set } = useDraft()
  const rate = prices.data?.usdcInIdr

  const pick = (token: TokenSymbol) => {
    set({ token })
    navigate(mode === 'address' ? '/send/address' : '/send/recipient')
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar title={t('send')} back="/" />
      <PageTitle className="mt-4 text-[28px]">{t('chooseToken')}</PageTitle>
      <Sub>{t('chooseTokenSub')}</Sub>

      {!publicKey && <ConnectPrompt next="/send" />}

      <ul aria-label={t('tokenList')} className="m-0 mt-6 flex list-none flex-col gap-2.5 p-0">
        {TOKEN_LIST.map((tok) => {
          const b = byToken[tok.symbol]
          const disabled = !b.available || !publicKey
          return (
            <li key={tok.symbol}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => pick(tok.symbol)}
                aria-describedby={!b.available ? `${tok.symbol}-soon` : undefined}
                className={cx(
                  'flex w-full items-center gap-3.5 rounded-[20px] border-0 bg-surface px-4 py-3.5 text-left text-ink shadow-soft',
                  disabled ? 'opacity-55' : 'hover:bg-white/80',
                  current === tok.symbol && !disabled && 'outline-2 outline-mint',
                )}
              >
                <TokenIcon token={tok.symbol} size={42} />
                <span className="flex flex-1 flex-col gap-[3px]">
                  <span className="text-base font-bold">{tok.symbol}</span>
                  <span id={`${tok.symbol}-soon`} className="text-[13px] text-muted">
                    {b.available ? tok.name : t('notOnDevnet')}
                  </span>
                </span>
                {b.available && publicKey && (
                  <span className="flex flex-col items-end gap-[3px]">
                    {b.isLoading ? (
                      <>
                        <Skeleton w={64} h={16} />
                        <Skeleton w={92} h={12} />
                      </>
                    ) : (
                      <>
                        <span className="num text-base font-bold">{formatAmount(b.ui)}</span>
                        <span className="num text-[13px] text-muted">
                          {rate ? `≈ ${formatRp(b.ui * rate)}` : prices.isLoading ? <Skeleton w={92} h={12} /> : null}
                        </span>
                      </>
                    )}
                  </span>
                )}
                {!disabled && <Icon name="chev" size={18} className="text-muted" />}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="flex-1" />
      <CoinGeckoFooter />
    </div>
  )
}
