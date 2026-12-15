import { common } from '../../i18n/common'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { AccentRings } from '../Brand'
import { Icon } from '../Icon'
import { LinkButton } from '../ui'

/** Pengganti kartu saldo saat belum ada wallet terhubung. */
export function ConnectPrompt() {
  const t = useT(home)
  const tc = useT(common)
  return (
    <div className="flex-none rounded-frame bg-surface p-2 shadow-soft lg:self-start">
      <div className="relative overflow-hidden rounded-card bg-yel px-5 pt-6 pb-5 text-center">
        <AccentRings opacity={0.22} />
        <div className="relative flex flex-col items-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-ink text-yel">
            <Icon name="wallet" size={22} />
          </span>
          <h2 className="m-0 mt-3 text-[20px] font-bold tracking-[-0.02em]">{t('connectTitle')}</h2>
          <p className="m-0 mt-1 max-w-72 text-sm text-yel-ink">{t('connectBody')}</p>
        </div>
      </div>
      <div className="px-1 pt-2">
        <LinkButton to="/connect?next=/" icon="wallet">
          {tc('connectWallet')}
        </LinkButton>
      </div>
    </div>
  )
}
