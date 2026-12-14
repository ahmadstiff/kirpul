import { claimDict } from '../../i18n/claim'
import { formatDate, formatShortDate } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { EmptyState, ErrorState, PageTitle, Pill } from '../ui'
import type { ClaimContextView } from './useClaimContext'

/** Pil status di pojok amplop. */
export function ClaimStatusPill({ view, expiresAt }: { view: ClaimContextView; expiresAt: number }) {
  const t = useT(claimDict)
  if (view === 'waiting') return <Pill kind="dark">{t('claimBefore', { date: formatShortDate(expiresAt) })}</Pill>
  if (view === 'claimed') return <Pill kind="ok">{t('statusClaimed')}</Pill>
  if (view === 'refunded') return <Pill kind="back">{t('statusRefunded')}</Pill>
  if (view === 'expired') return <Pill kind="exp">{t('statusExpired')}</Pill>
  return null
}

/** Link rusak, tidak cocok, atau akun tidak ada: judul + ErrorState yang menjelaskan. */
export function ClaimLinkProblem({ view, onRetry }: { view: ClaimContextView; onRetry?: () => void }) {
  const t = useT(claimDict)
  if (view === 'error') {
    return (
      <>
        <PageTitle>{t('notFoundTitle')}</PageTitle>
        <div className="mt-5">
          <ErrorState message={t('loadFail')} onRetry={onRetry} />
        </div>
      </>
    )
  }
  const [title, body] =
    view === 'notfound'
      ? [t('notFoundTitle'), t('notFoundBody')]
      : view === 'mismatch'
        ? [t('mismatchTitle'), t('mismatchBody')]
        : [t('invalidTitle'), t('invalidBody')]
  return (
    <>
      <PageTitle>{title}</PageTitle>
      <div className="mt-5">
        <ErrorState message={body} />
      </div>
    </>
  )
}

/** Kiriman sudah tidak bisa diklaim: diklaim, ditarik, atau kedaluwarsa. */
export function ClaimClosed({ view, expiresAt }: { view: 'claimed' | 'refunded' | 'expired'; expiresAt: number }) {
  const t = useT(claimDict)
  const copy = {
    claimed: { icon: 'check', title: t('claimedTitle'), body: t('claimedBody') },
    refunded: { icon: 'undo', title: t('refundedTitle'), body: t('refundedBody') },
    expired: { icon: 'clock', title: t('expiredTitle'), body: t('expiredBody', { date: formatDate(expiresAt) }) },
  } as const
  const c = copy[view]
  return (
    <div role="status">
      <EmptyState icon={c.icon} title={c.title} body={c.body} />
    </div>
  )
}
