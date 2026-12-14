import type { ReactNode } from 'react'
import { claimDict } from '../../i18n/claim'
import { formatRp, formatToken } from '../../lib/format'
import { useT } from '../../lib/i18n'
import type { TokenSymbol } from '../../lib/tokens'
import { AccentRings, TokenIcon } from '../Brand'
import { Frame, Skeleton } from '../ui'

type Props = {
  senderName: string
  origin: string
  recipientName: string
  message?: string
  amount: number
  symbol: TokenSymbol
  /** undefined = harga masih dimuat, null = harga tidak tersedia. */
  rupiah: number | null | undefined
  status?: ReactNode
}

/** Amplop kiriman: bingkai putih, kartu kuning, nominal rupiah besar. */
export function Envelope({ senderName, origin, recipientName, message, amount, symbol, rupiah, status }: Props) {
  const t = useT(claimDict)
  const sender = senderName.trim() || t('someone')
  return (
    <Frame>
      <div className="relative p-5">
        <svg
          width="100%"
          height="96"
          viewBox="0 0 320 96"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 opacity-[.18]"
        >
          <path d="M0 0 L160 80 L320 0" fill="none" stroke="#111814" strokeWidth="1.5" />
        </svg>
        <AccentRings opacity={0.16} />
        <div className="relative">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="inline-flex size-10 flex-none items-center justify-center rounded-full bg-ink text-[15px] font-bold text-yel"
            >
              {sender[0].toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[15px] font-bold break-words">{t('sentYou', { name: sender })}</span>
              {origin && <span className="text-[13px] text-yel-ink">{t('from', { origin })}</span>}
            </span>
          </div>
          <div className="mt-[34px]">
            <span className="block text-sm font-semibold text-yel-ink">
              {recipientName ? t('forName', { name: recipientName }) : t('forYou')}
            </span>
            <span aria-live="polite" className="mt-1 block">
              {rupiah === undefined ? (
                <Skeleton w={220} h={44} className="opacity-50" />
              ) : (
                <span className="num block text-[40px] leading-[1.15] font-bold tracking-[-0.04em]">
                  {rupiah === null ? formatToken(amount, symbol) : formatRp(rupiah)}
                </span>
              )}
            </span>
            <span className="mt-1.5 flex min-h-6 flex-wrap items-center justify-between gap-2">
              {rupiah !== null ? (
                <span className="num flex items-center gap-1.5 text-[13px] font-semibold text-yel-ink">
                  <TokenIcon token={symbol} size={16} />
                  {formatToken(amount, symbol)}
                </span>
              ) : (
                <span />
              )}
              {status}
            </span>
          </div>
          {message && (
            <p className="m-0 mt-4 rounded-2xl bg-white/60 px-3.5 py-3 text-sm leading-[1.45] break-words">{message}</p>
          )}
        </div>
      </div>
    </Frame>
  )
}

/** Amplop skeleton saat akun dimuat. */
export function EnvelopeSkeleton() {
  return (
    <Frame>
      <div className="p-5" aria-hidden="true">
        <div className="flex items-center gap-3">
          <Skeleton w={40} h={40} round className="opacity-50" />
          <span className="flex flex-1 flex-col gap-2">
            <Skeleton w="60%" h={14} className="opacity-50" />
            <Skeleton w="35%" h={11} className="opacity-50" />
          </span>
        </div>
        <Skeleton w={80} h={13} className="mt-[34px] opacity-50" />
        <Skeleton w={220} h={44} className="mt-2 opacity-50" />
        <Skeleton w={110} h={13} className="mt-2 opacity-50" />
      </div>
    </Frame>
  )
}
