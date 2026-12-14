import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { AccentRings, Logo, TokenIcon } from '../components/Brand'
import { Icon, type IconName } from '../components/Icon'
import { Button, Card, CoinGeckoFooter, copyText, cx, EmptyState, Frame, LinkButton, Skeleton, TopBar } from '../components/ui'
import { useTransfer } from '../hooks/useTransfer'
import { common } from '../i18n/common'
import { sendConfirmDict } from '../i18n/send'
import { formatRp, formatToken } from '../lib/format'
import { useT } from '../lib/i18n'
import { maskClaimLink, parseClaimLink } from '../lib/link'
import { displayStatusOf } from '../lib/program'
import { symbolOfMint } from '../lib/tokens'
import { useDraft } from '../stores/draft'
import { useSentEntry } from '../stores/sent'

/** Langkah 5: bagikan link klaim (WhatsApp, salin, share bawaan, QR) dan pantau status. */
export default function SendShare() {
  const t = useT(sendConfirmDict)
  const tc = useT(common)
  const { pda } = useParams()
  const entry = useSentEntry(pda)
  const transfer = useTransfer(pda)
  const resetDraft = useDraft((s) => s.reset)
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null)
  const [qr, setQr] = useState(false)
  const [now] = useState(() => Date.now())
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  // Alur selesai: draft dikosongkan supaya kiriman berikutnya mulai bersih.
  useEffect(() => resetDraft(), [resetDraft])

  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(null), 2000)
    return () => clearTimeout(id)
  }, [copied])

  const entryLink = entry?.link
  const message = useMemo(() => {
    if (!entryLink) return undefined
    try {
      return parseClaimLink(entryLink).message
    } catch {
      return undefined
    }
  }, [entryLink])

  const acc = transfer.data
  const token = entry?.token ?? (acc ? symbolOfMint(acc.mint) : 'USDC')
  const amountUi = entry?.amountUi ?? (acc ? acc.amount.toNumber() / 1e6 : 0)
  const name = entry?.recipientName || tc('noName')
  const status = acc ? displayStatusOf(acc, now / 1000) : null
  const expiresAt = acc ? acc.expiresAt.toNumber() : entry?.expiresAt
  const left = expiresAt ? expiresAt - now / 1000 : null
  const leftText =
    left === null ? null : left < 86_400 ? t('underDay') : left < 2 * 86_400 ? t('dayLeft1') : t('daysLeftN', { n: Math.floor(left / 86_400) })

  const statusLine: { icon: IconName; text: string; tone: string } | null = transfer.isLoading
    ? null
    : status === 'claimed'
      ? { icon: 'check', text: t('claimedDone'), tone: 'bg-yel text-ink' }
      : status === 'expired'
        ? { icon: 'clock', text: t('expiredState'), tone: 'bg-amb-bg text-amb' }
        : status === 'refunded'
          ? { icon: 'undo', text: t('refundedState'), tone: 'bg-fog text-ink-2' }
          : status === 'waiting'
            ? { icon: 'lock', text: t('lockedReady'), tone: 'bg-mint-soft text-green' }
            : { icon: 'clock', text: t('notFoundState'), tone: 'bg-fog text-ink-2' }

  const link = entry?.link
  const amountText = formatToken(amountUi, token)
  const rpText = formatRp(entry?.idrEstimate ?? 0)
  const shareText = link ? t('waText', { name, rp: rpText, amount: amountText, link }) : ''
  const open = status === 'waiting' || status === null

  const copy = async () => {
    if (!link) return
    setCopied((await copyText(link)) ? 'ok' : 'fail')
  }
  const nativeShare = async () => {
    if (!link) return
    try {
      await navigator.share({
        title: t('shareTitle', { sender: entry?.senderName || 'Kirpul' }),
        text: t('waText', { name, rp: rpText, amount: amountText, link: '' }).trim(),
        url: link,
      })
    } catch {
      // Pengguna menutup lembar share.
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar title={t('claimLink')} back="/" />

      <div className="mt-2.5 flex min-h-7 flex-none items-center gap-2" aria-live="polite">
        {statusLine ? (
          <>
            <span className={cx('flex size-7 flex-none items-center justify-center rounded-full', statusLine.tone)}>
              <Icon name={statusLine.icon} size={15} stroke={2.2} />
            </span>
            <span className="text-[15px] font-bold">{statusLine.text}</span>
          </>
        ) : (
          <Skeleton w={220} h={18} />
        )}
      </div>

      {!entry ? (
        <div className="mt-5">
          <EmptyState
            icon="lock"
            title={t('missingTitle')}
            body={t('missingBody')}
            action={
              <LinkButton to="/activity" size="md">
                {t('seeActivity')}
              </LinkButton>
            }
          />
        </div>
      ) : (
        <>
          <Frame
            className="mt-[18px]"
            footer={
              <div className="mt-2.5 flex items-center justify-between gap-2.5 rounded-full bg-fog py-2 pr-2 pl-4">
                <span className="min-w-0 truncate font-mono text-[13px] text-ink-2">{link ? maskClaimLink(link) : ''}</span>
                <button
                  type="button"
                  onClick={copy}
                  className="flex h-9 flex-none items-center gap-1.5 rounded-full border-0 bg-ink px-3.5 text-[13px] font-bold text-white"
                >
                  <Icon name={copied === 'ok' ? 'check' : 'copy'} size={16} />
                  <span aria-live="polite">{copied === 'ok' ? t('copied') : tc('copy')}</span>
                </button>
              </div>
            }
          >
            <AccentRings />
            <div className="relative p-5">
              <div className="flex items-center justify-between">
                <Logo size={22} />
                {leftText && open && (
                  <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-ink/8 px-2.5 text-xs font-bold">
                    <Icon name="clock" size={14} />
                    {leftText}
                  </span>
                )}
              </div>
              <div className="mt-[34px]">
                <span className="block truncate text-sm font-semibold text-yel-ink">{t('forName', { name })}</span>
                <span className="num mt-1 block text-[40px] leading-tight font-bold tracking-[-0.04em]">{rpText}</span>
                <span className="num mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-yel-ink">
                  <TokenIcon token={token} size={16} />
                  {amountText}
                </span>
              </div>
              {message && <p className="m-0 mt-4 rounded-input bg-white/60 px-3.5 py-3 text-sm leading-[1.45]">{message}</p>}
            </div>
          </Frame>

          {copied === 'fail' && (
            <p role="alert" className="m-0 mt-2 text-center text-[13px] text-neg">
              {t('copyFailed')}
            </p>
          )}

          <p className="m-0 mx-1 mt-3.5 flex flex-none gap-2 text-[13px] leading-normal text-muted">
            <Icon name="shield" size={18} className="flex-none" />
            <span>{t('warn', { name })}</span>
          </p>

          {qr && link && (
            <Card className="mt-4 flex flex-col items-center">
              <QRCodeSVG value={link} size={196} level="M" marginSize={2} role="img" aria-label={t('qrLabel')} />
            </Card>
          )}

          <div className="min-h-8 flex-1" />
          {link && open && (
            <div className="flex flex-none flex-col gap-2.5">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-yel px-[22px] text-base font-bold text-ink no-underline hover:bg-[#dfe838]"
              >
                <Icon name="wa" size={20} stroke={2} />
                {t('shareWa')}
              </a>
              <div className="flex gap-2.5">
                <Button kind="white" icon="scan" onClick={() => setQr((v) => !v)} aria-expanded={qr} className="flex-1" block={false}>
                  {qr ? t('hideQr') : t('showQr')}
                </Button>
                {canShare && (
                  <Button kind="white" icon="share" onClick={nativeShare} className="flex-1" block={false}>
                    {t('moreOptions')}
                  </Button>
                )}
              </div>
            </div>
          )}
          {!open && (
            <LinkButton to="/" kind="white">
              {t('backHome')}
            </LinkButton>
          )}
          <CoinGeckoFooter />
        </>
      )}
    </div>
  )
}
