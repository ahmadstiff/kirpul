import { useWallet } from '@solana/wallet-adapter-react'
import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { common } from '../../i18n/common'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { Button, copyText } from '../ui'
import { Sheet } from './Sheet'

/** Alamat wallet + QR untuk isi saldo devnet. */
export function TopUpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT(home)
  const tc = useT(common)
  const { publicKey } = useWallet()
  const address = publicKey?.toBase58() ?? ''
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (await copyText(address)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('topUpTitle')}>
      <p className="m-0 text-[15px] text-muted">{t('topUpBody')}</p>
      {address && (
        <>
          <div className="mt-5 flex justify-center">
            <div className="rounded-card bg-surface p-4 shadow-soft">
              <QRCodeSVG value={address} size={176} fgColor="#111814" bgColor="#FFFFFF" level="M" title={t('qrLabel')} />
            </div>
          </div>
          <p className="m-0 mt-5 text-[13px] font-bold text-ink-2">{t('yourAddress')}</p>
          <p className="m-0 mt-1.5 rounded-input bg-fog px-4 py-3 font-mono text-[13px] break-all text-ink">{address}</p>
          <Button kind="primary" icon={copied ? 'check' : 'copy'} className="mt-4" onClick={copy} aria-live="polite">
            {copied ? tc('copied') : t('copyAddress')}
          </Button>
        </>
      )}
      <a
        href="https://faucet.circle.com"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-surface text-[15px] font-bold text-ink no-underline"
      >
        {t('faucet')}
        <Icon name="ext" size={18} />
      </a>
      <p className="m-0 mt-2 text-center text-xs text-muted">{t('faucetNote')}</p>
    </Sheet>
  )
}
