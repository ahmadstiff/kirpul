# Layar penerima

Penerima tidak butuh wallet, SOL, atau login. Cukup membuka link `/c/<pda>#k=<seed>&...` di HP. Seed dan pesan ada di fragment, jadi tidak pernah dikirim ke server. Semua kode di tab ini disalin dari repo `hackathon-longtail/kirpul` di project files (repo yang dibangun tiga thread kode pada 14 Des 2026), bukan dari kirpul-scaffold.

Dicek 14 Des 2026 malam di salinan repo itu: `bun install`, `bun run build`, `bun run test` (14 file, 82 tes lolos), `bun run test:api` (4 file, 79 tes lolos), `bun run typecheck:api`, `bunx oxlint` (0 error, 6 peringatan react only-export-components), dan `cargo check --tests` di `anchor/`. 16 tes program butuh hasil `anchor build` dan belum bisa dijalankan di sini. Belum dicek: deploy devnet, deploy Vercel, wallet asli, kamera, dan tampilan di perangkat.

## Route penerima

| Route | Layar | Isi |
| --- | --- | --- |
| /c/:pda | Claim | Kartu klaim: jumlah USDC atau USDT (dibaca dari mint transfer di chain), nilai rupiah, pengirim, pesan, dan tempat cair terbaik |
| /c/:pda/cashout | Where to cash out | Exchange featured (Indodax, Tokocrypto) dari `/api/cashout?scope=featured`, plus Reku yang tampil tanpa kurs karena tidak terdaftar di CoinGecko |
| /c/:pda/destination | Destination | Alamat deposit exchange atau wallet sendiri, tempel atau scan QR (`QrScanSheet`), lalu klaim gasless lewat `/api/claim/relay` |
| /c/:pda/success | Money arrived | Link Explorer dan ucapan terima kasih lewat WhatsApp |

Klaim menampilkan "Network fee paid by Kirpul". Transfer USDT diklaim dengan `claimIx({ mint: transfer.mint })`, dan relay menerimanya bila `USDT_MINT` diisi di server.

## Kamus penerima

### `src/i18n/claim.ts`

```
import { defineDict } from '../lib/i18n'

/** Halaman klaim penerima dan komponen bersama alur klaim (amplop, daftar exchange). */
export const claimDict = defineDict({
  en: {
    sentYou: '{name} sent you money',
    someone: 'Someone',
    from: 'from {origin}',
    forName: 'For {name}',
    forYou: 'For you',
    claimBefore: 'Claim before {date}',
    statusClaimed: 'Claimed',
    statusRefunded: 'Returned',
    statusExpired: 'Expired',
    rupiahNote: 'About {rp}',
    loading: 'Checking this transfer',
    bestToday: 'Best place to cash out today',
    perToken: '{rp} per {token}',
    cashOut: 'Cash out to rupiah',
    toWallet: 'Claim to my wallet',
    noFees: 'No sign up. No fees.',
    howTitle: 'How it works',
    how1: 'Pick an Indonesian exchange',
    how2: 'Paste its Solana deposit address',
    how3: 'Sell for rupiah and withdraw to your bank',
    invalidTitle: 'This link is incomplete',
    invalidBody: 'Part of the link is missing. Ask the sender to share the full link again.',
    notFoundTitle: 'Transfer not found',
    notFoundBody: 'We could not find this transfer on Solana. Check the link with the sender.',
    mismatchTitle: 'This link does not match',
    mismatchBody: 'The key in this link does not belong to this transfer. Ask the sender for the full link.',
    claimedTitle: 'Already claimed',
    claimedBody: 'This money has already been claimed. If it was not you, contact the sender.',
    refundedTitle: 'Returned to the sender',
    refundedBody: 'The sender took this money back. Ask them to send a new link.',
    expiredTitle: 'This link has expired',
    expiredBody: 'The claim window ended on {date}. The sender can take the money back and send it again.',
    loadFail: 'Could not load this transfer. Check your connection.',
    // Daftar exchange
    colExchange: 'Exchange',
    colPrice: 'Per {token}',
    colSpread: 'Spread',
    gets: '{name} gets',
    youGet: 'You get',
    noLiveRate: 'No live rate',
    notListed: '{name} is not on CoinGecko, so we cannot show its rate. You can still claim to your {name} Solana deposit address.',
    best: 'Best',
    trusted: 'Trusted on CoinGecko',
    checkFirst: 'Check first',
    lowTrust: 'Low trust',
    spread: '{pct} spread',
    choose: 'Choose {name}',
    loadingExchanges: 'Loading exchanges',
    noExchanges: 'No exchange prices right now',
    noExchangesBody: 'Try again in a few minutes.',
    exchangesFail: 'Could not load exchange prices.',
    whereTitle: 'Where to cash out?',
  },
  id: {
    sentYou: '{name} mengirim uang untukmu',
    someone: 'Seseorang',
    from: 'dari {origin}',
    forName: 'Untuk {name}',
    forYou: 'Untukmu',
    claimBefore: 'Klaim sebelum {date}',
    statusClaimed: 'Sudah diklaim',
    statusRefunded: 'Dikembalikan',
    statusExpired: 'Kedaluwarsa',
    rupiahNote: 'Sekitar {rp}',
    loading: 'Memeriksa kiriman',
    bestToday: 'Tempat cair paling untung hari ini',
    perToken: '{rp} per {token}',
    cashOut: 'Cairkan ke rupiah',
    toWallet: 'Klaim ke wallet saya',
    noFees: 'Tanpa daftar. Tanpa biaya.',
    howTitle: 'Cara kerjanya',
    how1: 'Pilih exchange Indonesia',
    how2: 'Tempel alamat deposit Solana dari exchange',
    how3: 'Jual ke rupiah lalu tarik ke rekening bank',
    invalidTitle: 'Link belum lengkap',
    invalidBody: 'Sebagian link hilang. Minta pengirim membagikan ulang link lengkapnya.',
    notFoundTitle: 'Kiriman tidak ditemukan',
    notFoundBody: 'Kiriman ini tidak ada di Solana. Cek lagi link dengan pengirim.',
    mismatchTitle: 'Link tidak cocok',
    mismatchBody: 'Kunci di link ini bukan milik kiriman ini. Minta link lengkap ke pengirim.',
    claimedTitle: 'Sudah diklaim',
    claimedBody: 'Uang ini sudah diklaim. Kalau bukan kamu, hubungi pengirim.',
    refundedTitle: 'Dikembalikan ke pengirim',
    refundedBody: 'Pengirim sudah menarik uang ini. Minta pengirim mengirim link baru.',
    expiredTitle: 'Link sudah kedaluwarsa',
    expiredBody: 'Masa klaim berakhir {date}. Pengirim bisa menarik uangnya lalu mengirim ulang.',
    loadFail: 'Kiriman gagal dimuat. Periksa koneksi internet.',
    colExchange: 'Exchange',
    colPrice: 'Per {token}',
    colSpread: 'Spread',
    gets: '{name} terima',
    youGet: 'Kamu terima',
    noLiveRate: 'Tanpa kurs live',
    notListed: '{name} tidak ada di CoinGecko, jadi kursnya tidak bisa ditampilkan. Kamu tetap bisa klaim ke alamat deposit Solana {name}.',
    best: 'Terbaik',
    trusted: 'Tepercaya di CoinGecko',
    checkFirst: 'Cek dulu',
    lowTrust: 'Kurang tepercaya',
    spread: 'spread {pct}',
    choose: 'Pilih {name}',
    loadingExchanges: 'Memuat daftar exchange',
    noExchanges: 'Belum ada harga exchange',
    noExchangesBody: 'Coba lagi beberapa menit lagi.',
    exchangesFail: 'Harga exchange gagal dimuat.',
    whereTitle: 'Cairkan di mana?',
  },
})
```

### `src/i18n/claimFlow.ts`

```
import { defineDict } from '../lib/i18n'

/** Layar Cash out, Destination, dan Success di alur klaim. */
export const claimCashoutDict = defineDict({
  en: {
    title: 'Cash out',
    sortedFor: 'Sorted by the most rupiah for {name}.',
    sortedYou: 'Sorted by the most rupiah for you.',
    pair: '{token}/IDR',
    use: 'Use {name}',
    updated: 'Updated {ago}',
  },
  id: {
    title: 'Cairkan',
    sortedFor: 'Diurutkan dari rupiah terbanyak untuk {name}.',
    sortedYou: 'Diurutkan dari rupiah terbanyak untukmu.',
    pair: '{token}/IDR',
    use: 'Pakai {name}',
    updated: 'Diperbarui {ago}',
  },
})

export const claimDestDict = defineDict({
  en: {
    topTitle: 'Claim',
    title: 'Send it where?',
    modes: 'Destination',
    modeExchange: 'Exchange',
    modeWallet: 'My wallet',
    labelExchange: '{name} {token} deposit address',
    labelExchangeAny: 'Exchange {token} deposit address',
    labelWallet: 'Your Solana wallet address',
    placeholder: 'Enter or scan an address',
    scan: 'Scan QR code',
    invalid: 'This is not a valid Solana address.',
    findIn: 'Find it in {name}',
    findAny: 'Find it in your exchange',
    find1: 'Open Wallet, then Deposit',
    find2: 'Pick {token} on Solana',
    find3: 'Copy the address',
    pickExchange: 'Compare exchanges',
    useConnected: 'Use my connected wallet',
    connected: 'Connected: {addr}',
    noWallet: 'No wallet yet? Ask the sender, or cash out through an exchange.',
    connect: 'Connect wallet',
    networkWarn: 'Use the Solana network only. Other networks can lose the money.',
    networkWarnWallet: 'Use a Solana wallet address. Other networks can lose the money.',
    claim: 'Claim {amount}',
    fee: 'Network fee paid by Kirpul',
    notReady: 'This transfer can no longer be claimed.',
    backToClaim: 'Back to the claim',
    titleSuccess: 'Money claimed',
    seeResult: 'Continue',
  },
  id: {
    topTitle: 'Klaim',
    title: 'Kirim ke mana?',
    modes: 'Tujuan',
    modeExchange: 'Exchange',
    modeWallet: 'Wallet saya',
    labelExchange: 'Alamat deposit {token} di {name}',
    labelExchangeAny: 'Alamat deposit {token} di exchange',
    labelWallet: 'Alamat wallet Solana kamu',
    placeholder: 'Ketik atau pindai alamat',
    scan: 'Pindai kode QR',
    invalid: 'Ini bukan alamat Solana yang valid.',
    findIn: 'Cari di {name}',
    findAny: 'Cari di exchange kamu',
    find1: 'Buka Wallet, lalu Deposit',
    find2: 'Pilih {token} jaringan Solana',
    find3: 'Salin alamatnya',
    pickExchange: 'Bandingkan exchange',
    useConnected: 'Pakai wallet yang terhubung',
    connected: 'Terhubung: {addr}',
    noWallet: 'Belum punya wallet? Cairkan saja lewat exchange.',
    connect: 'Hubungkan wallet',
    networkWarn: 'Pakai jaringan Solana saja. Jaringan lain bisa membuat uang hilang.',
    networkWarnWallet: 'Pakai alamat wallet Solana. Jaringan lain bisa membuat uang hilang.',
    claim: 'Klaim {amount}',
    fee: 'Biaya jaringan dibayar Kirpul',
    notReady: 'Kiriman ini sudah tidak bisa diklaim.',
    backToClaim: 'Kembali ke halaman klaim',
    titleSuccess: 'Uang berhasil diklaim',
    seeResult: 'Lanjut',
  },
})

export const claimScanDict = defineDict({
  en: {
    title: 'Scan QR code',
    close: 'Close',
    flash: 'Flashlight',
    hint: 'Point the camera at a Solana address QR code',
    upload: 'Upload',
    starting: 'Starting the camera',
    denied: 'Camera access is blocked. Allow it in your browser, or upload a picture of the QR code.',
    noCamera: 'No camera found. Upload a picture of the QR code instead.',
    notFound: 'No QR code found in that picture.',
    notAddress: 'That QR code is not a Solana address.',
  },
  id: {
    title: 'Pindai kode QR',
    close: 'Tutup',
    flash: 'Senter',
    hint: 'Arahkan kamera ke kode QR alamat Solana',
    upload: 'Unggah',
    starting: 'Menyalakan kamera',
    denied: 'Akses kamera diblokir. Izinkan di browser, atau unggah foto kode QR.',
    noCamera: 'Kamera tidak ditemukan. Unggah foto kode QR saja.',
    notFound: 'Tidak ada kode QR di foto itu.',
    notAddress: 'Kode QR itu bukan alamat Solana.',
  },
})

export const claimSuccessDict = defineDict({
  en: {
    title: 'Money arrived',
    inExchange: '{amount} is now in {name}.',
    inWallet: '{amount} is now in {addr}.',
    worth: 'About {rp} at today’s price',
    explorer: 'View on Explorer',
    nextIn: 'Next, in {name}',
    nextWallet: 'Next',
    next1: 'Sell {token} for rupiah',
    next2: 'Withdraw to your bank',
    nextW1: 'Keep it in your wallet, or send it to an exchange',
    nextW2: 'Sell {token} for rupiah when you need it',
    open: 'Open {name}',
    thank: 'Thank {name}',
    thankAnyone: 'Say thank you',
    thankText: 'I got the money, thank you!',
    missingTitle: 'Claim details not found',
    missingBody: 'Open the claim link again to see this transfer.',
  },
  id: {
    title: 'Uang sudah masuk',
    inExchange: '{amount} sudah masuk ke {name}.',
    inWallet: '{amount} sudah masuk ke {addr}.',
    worth: 'Sekitar {rp} dengan harga hari ini',
    explorer: 'Lihat di Explorer',
    nextIn: 'Selanjutnya, di {name}',
    nextWallet: 'Selanjutnya',
    next1: 'Jual {token} ke rupiah',
    next2: 'Tarik ke rekening bank',
    nextW1: 'Simpan di wallet, atau kirim ke exchange',
    nextW2: 'Jual {token} ke rupiah saat perlu',
    open: 'Buka {name}',
    thank: 'Bilang makasih ke {name}',
    thankAnyone: 'Bilang makasih',
    thankText: 'Uangnya sudah sampai, makasih ya!',
    missingTitle: 'Detail klaim tidak ditemukan',
    missingBody: 'Buka lagi link klaim untuk melihat kiriman ini.',
  },
})
```

### `src/i18n/claimErrors.ts`

```
import { defineDict } from '../lib/i18n'

/** Pesan ramah untuk error klaim (kode relay dan error lokal). Kunci = ClaimErrorCode. */
export const claimErrorDict = defineDict({
  en: {
    INVALID_BODY: 'The claim request was incomplete',
    INVALID_TX: 'The claim request was not valid',
    WRONG_FEE_PAYER: 'Claim service mismatch. Reload the page',
    FORBIDDEN_INSTRUCTION: 'The claim request was not allowed',
    NOT_OPEN: 'Already claimed or returned',
    EXPIRED: 'The claim window has ended',
    SIMULATION_FAILED: 'Could not prepare the claim. Try again shortly',
    RPC_ERROR: 'Solana is busy right now. Try again',
    HTTP_ERROR: 'Something went wrong. Try again',
    RELAYER_NOT_CONFIGURED: 'Claiming is not set up on this site yet',
    SEED_MISMATCH: 'This link does not match the transfer',
    NETWORK: 'No connection. Check your internet and try again',
    TX_FAILED: 'Solana rejected the claim',
    TIMEOUT: 'The claim timed out',
  },
  id: {
    INVALID_BODY: 'Permintaan klaim tidak lengkap',
    INVALID_TX: 'Permintaan klaim tidak valid',
    WRONG_FEE_PAYER: 'Layanan klaim tidak cocok. Muat ulang halaman',
    FORBIDDEN_INSTRUCTION: 'Permintaan klaim tidak diizinkan',
    NOT_OPEN: 'Sudah diklaim atau dikembalikan',
    EXPIRED: 'Masa klaim sudah lewat',
    SIMULATION_FAILED: 'Klaim belum bisa disiapkan. Coba lagi sebentar',
    RPC_ERROR: 'Jaringan Solana sedang sibuk. Coba lagi',
    HTTP_ERROR: 'Ada yang salah. Coba lagi',
    RELAYER_NOT_CONFIGURED: 'Klaim belum disiapkan di situs ini',
    SEED_MISMATCH: 'Link ini tidak cocok dengan kiriman',
    NETWORK: 'Tidak ada koneksi. Periksa internet lalu coba lagi',
    TX_FAILED: 'Solana menolak klaim ini',
    TIMEOUT: 'Waktu klaim habis',
  },
})
```

## Komponen penerima

### `src/components/claim/ClaimLayout.tsx`

```
import type { ReactNode } from 'react'
import { Logo } from '../Brand'
import { cx, LangSwitch } from '../ui'

/**
 * Kerangka layar klaim (shell bare, tanpa sidebar).
 * Mobile: satu kolom 480. Desktop (lg): header logo, dua kolom 440 + sisa, amplop di kiri.
 * logoOnMobile=false untuk layar yang memakai TopBar di mobile.
 */
export function ClaimLayout({
  aside,
  asideOnMobile = false,
  logoOnMobile = true,
  children,
}: {
  aside?: ReactNode
  asideOnMobile?: boolean
  logoOnMobile?: boolean
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-mobile flex-col px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] lg:max-w-desktop lg:px-10 lg:pt-0 lg:pb-16">
      <header
        className={cx(
          'h-[52px] flex-none items-center justify-between lg:flex lg:h-20',
          logoOnMobile ? 'flex' : 'hidden',
        )}
      >
        <Logo size={28} />
        <LangSwitch />
      </header>
      <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start lg:gap-14 lg:pt-10">
        {aside && (
          <aside className={cx('flex-col lg:sticky lg:top-6', asideOnMobile ? 'flex' : 'hidden lg:flex')}>{aside}</aside>
        )}
        <main className={cx('flex min-w-0 flex-1 flex-col', !aside && 'lg:col-span-2')}>{children}</main>
      </div>
    </div>
  )
}

/** Langkah bernomor kecil (cara kerja, cari alamat deposit, langkah berikutnya). */
export function StepList({ title, steps, className }: { title: ReactNode; steps: ReactNode[]; className?: string }) {
  return (
    <section className={cx('rounded-card bg-surface p-4 shadow-soft', className)}>
      <h2 className="m-0 mb-3 text-[13px] font-bold text-muted">{title}</h2>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="num flex size-[26px] flex-none items-center justify-center rounded-full bg-ink text-xs font-bold text-yel">
              {i + 1}
            </span>
            <span className="text-sm font-semibold">{s}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
```

### `src/components/claim/ClaimNotice.tsx`

```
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
```

### `src/components/claim/Envelope.tsx`

```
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
```

### `src/components/claim/ExchangeList.tsx`

```
import { claimDict } from '../../i18n/claim'
import type { NotListedExchange } from '../../lib/api'
import { formatPct, formatRp } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { ExchangeLogo } from '../Brand'
import { Icon } from '../Icon'
import { cx, EmptyState, ErrorState, LoadingList, Pill, Skeleton } from '../ui'
import { type RankedExchange, trustToneOf } from './claimLogic'

type Props = {
  rows: RankedExchange[] | undefined
  symbol: string
  recipientName: string
  isPending: boolean
  isError: boolean
  onRetry: () => void
  onChoose: (row: RankedExchange) => void
  /** Baris dengan bingkai hitam (pilihan aktif). Default: baris terbaik. */
  selectedId?: string
  /** Exchange tanpa kurs live (tidak ada di CoinGecko). Ditampilkan sebagai info, tanpa angka. */
  notListed?: NotListedExchange[]
}

/** Pil kepercayaan dari trust score CoinGecko. Hijau cukup ikon kecil supaya baris tetap lega. */
function Trust({ score }: { score: RankedExchange['trustScore'] }) {
  const t = useT(claimDict)
  const tone = trustToneOf(score)
  if (tone === 'trusted')
    return (
      <span className="inline-flex text-green-m" title={t('trusted')}>
        <Icon name="shield" size={16} aria-hidden="true" />
        <span className="sr-only">{t('trusted')}</span>
      </span>
    )
  if (tone === 'check') return <Pill kind="wait">{t('checkFirst')}</Pill>
  if (tone === 'low') return <Pill kind="exp">{t('lowTrust')}</Pill>
  return null
}

/**
 * Daftar exchange Indonesia, rupiah terbanyak di atas.
 * Mobile: baris kartu. Desktop (lg): tabel seperti Desktop-Claim.
 */
export function ExchangeList({ rows, symbol, recipientName, isPending, isError, onRetry, onChoose, selectedId, notListed }: Props) {
  const t = useT(claimDict)
  const getsLabel = recipientName ? t('gets', { name: recipientName }) : t('youGet')

  if (isPending) return <ExchangeSkeleton label={t('loadingExchanges')} />
  if (isError) return <ErrorState message={t('exchangesFail')} onRetry={onRetry} />
  if (!rows?.length) return <EmptyState icon="chart" title={t('noExchanges')} body={t('noExchangesBody')} />

  const active = selectedId ?? rows[0].exchangeId

  return (
    <>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 lg:hidden">
        {rows.map((r) => (
          <li key={r.exchangeId}>
            <button
              type="button"
              onClick={() => onChoose(r)}
              aria-label={t('choose', { name: r.exchangeName })}
              className={cx(
                'flex w-full items-center gap-3 rounded-[20px] border-2 bg-surface p-3.5 text-left text-ink shadow-soft',
                r.exchangeId === active ? 'border-ink' : 'border-transparent',
              )}
            >
              <ExchangeLogo id={r.exchangeId} name={r.exchangeName} size={40} />
              <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <span className="flex flex-wrap items-center gap-2 text-base font-bold">
                  {r.exchangeName}
                  {r.best && <Pill kind="best">{t('best')}</Pill>}
                  <Trust score={r.trustScore} />
                </span>
                <span className="num text-xs text-muted">
                  {t('perToken', { rp: formatRp(r.last), token: symbol })} · {r.spreadPct == null ? null : t('spread', { pct: formatPct(r.spreadPct) })}
                </span>
              </span>
              <span className="flex-none text-right">
                <span className="block text-[11px] text-muted">{getsLabel}</span>
                <span className="num block text-base font-bold">≈ {formatRp(r.gets)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-[20px] bg-surface shadow-soft lg:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line text-xs font-bold text-muted">
              <th scope="col" className="w-[32%] px-5 py-3.5 font-bold">
                {t('colExchange')}
              </th>
              <th scope="col" className="w-[20%] px-5 py-3.5 font-bold">
                {t('colPrice', { token: symbol })}
              </th>
              <th scope="col" className="w-[14%] px-5 py-3.5 font-bold">
                {t('colSpread')}
              </th>
              <th scope="col" className="w-[22%] px-5 py-3.5 font-bold">
                {getsLabel}
              </th>
              <th scope="col" className="w-[12%] px-5 py-3.5">
                <span className="sr-only">{t('best')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.exchangeId}
                onClick={() => onChoose(r)}
                className={cx(
                  'cursor-pointer border-b border-line last:border-b-0 hover:bg-fog',
                  r.best && 'bg-yel-soft hover:bg-yel-soft',
                )}
              >
                <th scope="row" className="px-5 py-[18px] text-left">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onChoose(r)
                    }}
                    aria-label={t('choose', { name: r.exchangeName })}
                    className="inline-flex items-center gap-3 rounded-lg border-0 bg-transparent p-0 text-[15px] font-bold text-ink"
                  >
                    <ExchangeLogo id={r.exchangeId} name={r.exchangeName} size={36} />
                    {r.exchangeName}
                  </button>
                </th>
                <td className="num px-5 py-[18px] text-[15px]">{formatRp(r.last)}</td>
                <td className="num px-5 py-[18px] text-[15px] text-ink-2">{r.spreadPct == null ? '-' : formatPct(r.spreadPct)}</td>
                <td className="num px-5 py-[18px] text-[15px] font-bold">≈ {formatRp(r.gets)}</td>
                <td className="px-5 py-[18px] text-right">
                  <span className="inline-flex items-center justify-end gap-2">
                    {r.best && <Pill kind="best">{t('best')}</Pill>}
                    <Trust score={r.trustScore} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {notListed?.map((x) => <NotListedRow key={x.id} ex={x} />)}
    </>
  )
}

/** Baris info untuk exchange tanpa kurs live. Tidak bisa dipilih di sini, alamatnya tetap bisa dipakai. */
function NotListedRow({ ex }: { ex: NotListedExchange }) {
  const t = useT(claimDict)
  return (
    <div className="mt-2.5 flex items-center gap-3 rounded-[20px] border border-dashed border-line bg-surface/60 p-3.5">
      <ExchangeLogo id={ex.id} name={ex.name} size={40} />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="text-base font-bold text-ink">{ex.name}</span>
        <span className="text-xs text-muted">{t('notListed', { name: ex.name })}</span>
      </span>
      <span className="flex-none text-right text-xs font-semibold text-muted">{t('noLiveRate')}</span>
    </div>
  )
}

function ExchangeSkeleton({ label }: { label: string }) {
  return (
    <>
      <div className="lg:hidden">
        <LoadingList rows={3} label={label} />
      </div>
      <div role="status" aria-label={label} className="hidden flex-col gap-4 rounded-[20px] bg-surface p-5 shadow-soft lg:flex">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex items-center gap-4" aria-hidden="true">
            <Skeleton w={36} h={36} />
            <Skeleton w="22%" h={14} />
            <Skeleton w="16%" h={14} className="ml-auto" />
            <Skeleton w="20%" h={14} />
          </div>
        ))}
      </div>
    </>
  )
}
```

### `src/components/claim/QrScanSheet.tsx`

```
import { useEffect, useRef, useState } from 'react'
import { useQrScanner } from '../../hooks/useQrScanner'
import { claimScanDict } from '../../i18n/claimFlow'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { Spinner } from '../ui'
import { parseSolanaAddress } from './claimLogic'

/**
 * Pemindai QR layar penuh (desain Scan) untuk alamat deposit.
 * Pasang hanya saat terbuka: kamera menyala saat mount dan mati saat unmount.
 * onResult menerima alamat base58 yang sudah valid.
 */
export function QrScanSheet({ onClose, onResult }: { onClose: () => void; onResult: (address: string) => void }) {
  const t = useT(claimScanDict)
  const [note, setNote] = useState<string | null>(null)
  const done = useRef(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const accept = (raw: string) => {
    if (done.current) return
    const key = parseSolanaAddress(raw)
    if (!key) {
      setNote(t('notAddress'))
      return
    }
    done.current = true
    onResult(key.toBase58())
  }

  const { videoRef, status, decodeFile, torchSupported, torchOn, toggleTorch } = useQrScanner(accept)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setNote(null)
    try {
      const raw = await decodeFile(file)
      if (raw) accept(raw)
      else setNote(t('notFound'))
    } catch {
      setNote(t('notFound'))
    }
  }

  const message =
    status === 'denied' ? t('denied') : status === 'nocamera' || status === 'error' ? t('noCamera') : note

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-scan-title"
      className="fixed inset-0 z-50 flex justify-center bg-[radial-gradient(120%_80%_at_50%_45%,#2A3A33_0%,#111814_70%)]"
    >
      <video
        ref={videoRef}
        muted
        playsInline
        aria-hidden="true"
        className="absolute inset-0 size-full object-cover opacity-60"
      />
      <div className="relative flex h-full w-full max-w-mobile flex-col px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))]">
        <header className="flex h-[52px] flex-none items-center justify-between">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="inline-flex size-11 items-center justify-center rounded-full border-0 bg-white/12 text-white"
          >
            <Icon name="x" size={20} />
          </button>
          <h2 id="claim-scan-title" className="m-0 text-base font-bold text-white">
            {t('title')}
          </h2>
          {torchSupported ? (
            <button
              type="button"
              onClick={toggleTorch}
              aria-pressed={torchOn}
              aria-label={t('flash')}
              className="inline-flex size-11 items-center justify-center rounded-full border-0 bg-white/12 text-white"
            >
              <Icon name="flash" size={20} />
            </button>
          ) : (
            <span className="w-11" />
          )}
        </header>
        <div className="flex-1" />
        <div className="relative mx-auto size-[250px] flex-none" aria-hidden="true">
          <span className="absolute top-0 left-0 size-10 rounded-tl-[22px] border-t-4 border-l-4 border-yel" />
          <span className="absolute top-0 right-0 size-10 rounded-tr-[22px] border-t-4 border-r-4 border-yel" />
          <span className="absolute bottom-0 left-0 size-10 rounded-bl-[22px] border-b-4 border-l-4 border-yel" />
          <span className="absolute right-0 bottom-0 size-10 rounded-br-[22px] border-r-4 border-b-4 border-yel" />
          <span className="absolute top-[46%] right-[22px] left-[22px] h-0.5 rounded-sm bg-yel shadow-[0_0_14px_#EBF441]" />
          {status === 'starting' && (
            <span className="absolute inset-0 flex items-center justify-center text-yel">
              <Spinner size={28} />
            </span>
          )}
        </div>
        <p className="m-0 mt-7 flex-none text-center text-[15px] leading-normal text-mint" aria-live="polite">
          {status === 'starting' ? t('starting') : (message ?? t('hint'))}
        </p>
        <div className="flex-1" />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-[52px] flex-none items-center justify-center gap-2 rounded-full border-0 bg-white/12 text-[15px] font-bold text-white"
        >
          <Icon name="image" size={20} />
          {t('upload')}
        </button>
      </div>
    </div>
  )
}
```

### `src/components/claim/SuccessArt.tsx`

```
import type { TokenSymbol } from '../../lib/tokens'
import { TokenIcon } from '../Brand'
import { Icon } from '../Icon'

/** Ilustrasi sukses (desain Success): lingkaran putus, bintang kecil, centang kuning, ikon token. */
export function SuccessArt({ token }: { token: TokenSymbol }) {
  return (
    <div className="relative mx-auto mt-[30px] h-[170px] w-[200px] flex-none" aria-hidden="true">
      <svg width="200" height="170" viewBox="0 0 200 170" className="absolute inset-0">
        <circle cx="100" cy="85" r="80" fill="none" stroke="#ACD0BF" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="100" cy="85" r="58" fill="#E2EFE8" />
        <path d="M30 21 C31.35 28.65 31.35 28.65 39 30 C31.35 31.35 31.35 31.35 30 39 C28.65 31.35 28.65 31.35 21 30 C28.65 28.65 28.65 28.65 30 21Z" fill="#111814" />
        <path d="M172 37 C173.05 42.95 173.05 42.95 179 44 C173.05 45.05 173.05 45.05 172 51 C170.95 45.05 170.95 45.05 165 44 C170.95 42.95 170.95 42.95 172 37Z" fill="#478B79" />
        <path d="M160 144 C160.9 149.1 160.9 149.1 166 150 C160.9 150.9 160.9 150.9 160 156 C159.1 150.9 159.1 150.9 154 150 C159.1 149.1 159.1 149.1 160 144Z" fill="#111814" opacity="0.6" />
      </svg>
      <span className="absolute top-[47px] left-[62px] flex size-[76px] items-center justify-center rounded-full border-[3px] border-ink bg-yel text-ink">
        <Icon name="check" size={36} stroke={2.6} />
      </span>
      <span className="absolute top-[104px] left-[128px] flex size-9 items-center justify-center rounded-full bg-surface shadow-soft">
        <TokenIcon token={token} size={26} />
      </span>
    </div>
  )
}
```

### `src/components/claim/claimLogic.test.ts`

```
import { Keypair } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import { ApiError, type CashoutRow } from '../../lib/api'
import {
  claimViewOf,
  classifyClaimError,
  destinationLabel,
  parseSolanaAddress,
  rankExchanges,
  trustToneOf,
  whatsappShareUrl,
} from './claimLogic'

const row = (id: string, last: number, trust: CashoutRow['trustScore'] = 'green'): CashoutRow => ({
  exchangeId: id,
  exchangeName: id,
  last,
  volume24h: 1000,
  spreadPct: 0.2,
  trustScore: trust,
  tradeUrl: null,
  lastTradedAt: '2026-12-14T00:00:00Z',
})

describe('claimViewOf', () => {
  const base = { linkOk: true, found: true, seedOk: true, status: 'open' as const, expiresAt: 2000, nowSec: 1000 }
  it('checks link, account and seed first', () => {
    expect(claimViewOf({ ...base, linkOk: false })).toBe('invalid')
    expect(claimViewOf({ ...base, found: false })).toBe('notfound')
    expect(claimViewOf({ ...base, seedOk: false })).toBe('mismatch')
  })
  it('maps on-chain status and expiry', () => {
    expect(claimViewOf(base)).toBe('waiting')
    expect(claimViewOf({ ...base, nowSec: 2000 })).toBe('expired')
    expect(claimViewOf({ ...base, status: 'claimed' })).toBe('claimed')
    expect(claimViewOf({ ...base, status: 'refunded', nowSec: 3000 })).toBe('refunded')
  })
})

describe('parseSolanaAddress', () => {
  const addr = Keypair.generate().publicKey.toBase58()
  it('accepts plain addresses with spaces', () => {
    expect(parseSolanaAddress(`  ${addr} `)?.toBase58()).toBe(addr)
  })
  it('accepts solana: URIs from QR codes', () => {
    expect(parseSolanaAddress(`solana:${addr}?amount=1&label=x`)?.toBase58()).toBe(addr)
  })
  it('rejects garbage and EVM addresses', () => {
    expect(parseSolanaAddress('')).toBeNull()
    expect(parseSolanaAddress('hello world')).toBeNull()
    expect(parseSolanaAddress('0x52908400098527886E0F7030069857D2E4169EE7')).toBeNull()
    expect(parseSolanaAddress(`${addr}0OIl`)).toBeNull()
  })
})

describe('rankExchanges', () => {
  it('sorts by best IDR price and computes what the recipient gets', () => {
    const out = rankExchanges([row('reku', 16090), row('indodax', 16180), row('toko', 16150), row('bad', 0)], 10)
    expect(out.map((r) => r.exchangeId)).toEqual(['indodax', 'toko', 'reku'])
    expect(out[0].best).toBe(true)
    expect(out[1].best).toBe(false)
    expect(out[0].gets).toBe(161800)
  })
  it('keeps server order on ties', () => {
    expect(rankExchanges([row('a', 1), row('b', 1)], 1).map((r) => r.exchangeId)).toEqual(['a', 'b'])
  })
})

describe('trustToneOf', () => {
  it('maps CoinGecko trust scores', () => {
    expect(trustToneOf('green')).toBe('trusted')
    expect(trustToneOf('yellow')).toBe('check')
    expect(trustToneOf('red')).toBe('low')
    expect(trustToneOf(null)).toBe('unknown')
  })
})

describe('classifyClaimError', () => {
  it('maps relay error codes', () => {
    expect(classifyClaimError(new ApiError(409, 'NOT_OPEN', null))).toEqual({ stage: 'failed', code: 'NOT_OPEN' })
    expect(classifyClaimError(new ApiError(500, 'WEIRD', null))).toEqual({ stage: 'failed', code: 'HTTP_ERROR' })
  })
  it('maps local errors', () => {
    expect(classifyClaimError(new Error('SEED_MISMATCH')).code).toBe('SEED_MISMATCH')
    expect(classifyClaimError(new Error('TX_FAILED: {}')).code).toBe('TX_FAILED')
    expect(classifyClaimError(new Error('block height exceeded'))).toEqual({ stage: 'expired', code: 'TIMEOUT' })
    expect(classifyClaimError(new TypeError('Failed to fetch')).code).toBe('NETWORK')
  })
})

describe('share and labels', () => {
  it('builds a WhatsApp share link without a phone number', () => {
    expect(whatsappShareUrl('Thanks & see you')).toBe('https://wa.me/?text=Thanks%20%26%20see%20you')
  })
  it('names the destination', () => {
    expect(destinationLabel('Indodax', 'whatever')).toBe('Indodax')
    expect(destinationLabel(null, '7xKpAAAAAAAAAAAA9f2A')).toBe('7xKp…9f2A')
  })
})
```

### `src/components/claim/claimLogic.ts`

Logika murni alur klaim penerima. Tanpa React, supaya mudah dites.

```
/**
 * Logika murni alur klaim penerima. Tanpa React, supaya mudah dites.
 */
import { PublicKey } from '@solana/web3.js'
import type { CashoutRow } from '../../lib/api'
import { ApiError } from '../../lib/api'
import { shortAddress } from '../../lib/format'
import { classifyTxError } from '../../lib/txStage'

/* ---------- Status halaman klaim ---------- */

export type ClaimView = 'invalid' | 'notfound' | 'mismatch' | 'waiting' | 'claimed' | 'refunded' | 'expired'

/**
 * Tentukan tampilan dari hasil parse link dan akun on-chain.
 * seedOk = Keypair.fromSeed(seed).publicKey sama dengan transfer.claimPubkey.
 */
export function claimViewOf(args: {
  linkOk: boolean
  found: boolean
  seedOk: boolean
  status: 'open' | 'claimed' | 'refunded'
  expiresAt: number
  nowSec?: number
}): ClaimView {
  if (!args.linkOk) return 'invalid'
  if (!args.found) return 'notfound'
  if (!args.seedOk) return 'mismatch'
  if (args.status === 'claimed') return 'claimed'
  if (args.status === 'refunded') return 'refunded'
  const now = args.nowSec ?? Date.now() / 1000
  return now >= args.expiresAt ? 'expired' : 'waiting'
}

/* ---------- Alamat tujuan ---------- */

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

/**
 * Ambil alamat Solana dari input atau isi QR.
 * Menerima alamat biasa dan URI "solana:<alamat>?amount=...". null bila tidak valid.
 */
export function parseSolanaAddress(input: string): PublicKey | null {
  let s = input.trim()
  if (!s) return null
  if (s.toLowerCase().startsWith('solana:')) s = s.slice(7)
  s = s.split(/[?#]/)[0].trim()
  if (!BASE58.test(s)) return null
  try {
    return new PublicKey(s)
  } catch {
    return null
  }
}

/* ---------- Daftar tempat cair ---------- */

export type RankedExchange = CashoutRow & { gets: number; best: boolean }

/** Urutkan harga IDR terbesar dulu, hitung perkiraan rupiah yang diterima. */
export function rankExchanges(rows: CashoutRow[], amount: number): RankedExchange[] {
  return rows
    .filter((r) => Number.isFinite(r.last) && r.last > 0)
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r.last - a.r.last || a.i - b.i)
    .map(({ r }, i) => ({ ...r, gets: amount * r.last, best: i === 0 }))
}

export type TrustTone = 'trusted' | 'check' | 'low' | 'unknown'
export function trustToneOf(score: CashoutRow['trustScore']): TrustTone {
  if (score === 'green') return 'trusted'
  if (score === 'yellow') return 'check'
  if (score === 'red') return 'low'
  return 'unknown'
}

/* ---------- Error klaim ---------- */

export type ClaimErrorCode =
  | 'INVALID_BODY'
  | 'INVALID_TX'
  | 'WRONG_FEE_PAYER'
  | 'FORBIDDEN_INSTRUCTION'
  | 'NOT_OPEN'
  | 'EXPIRED'
  | 'SIMULATION_FAILED'
  | 'RPC_ERROR'
  | 'HTTP_ERROR'
  | 'RELAYER_NOT_CONFIGURED'
  | 'SEED_MISMATCH'
  | 'NETWORK'
  | 'TX_FAILED'
  | 'TIMEOUT'

const API_CODES = new Set<string>([
  'INVALID_BODY',
  'INVALID_TX',
  'WRONG_FEE_PAYER',
  'FORBIDDEN_INSTRUCTION',
  'NOT_OPEN',
  'EXPIRED',
  'SIMULATION_FAILED',
  'RPC_ERROR',
])

/** Kode error yang tidak bisa diperbaiki dengan mencoba lagi. */
export const FINAL_CLAIM_ERRORS: ReadonlySet<ClaimErrorCode> = new Set<ClaimErrorCode>([
  'NOT_OPEN',
  'EXPIRED',
  'SEED_MISMATCH',
  'RELAYER_NOT_CONFIGURED',
])

/**
 * Kelompokkan error klaim ke tahap akhir TxProgress dan kode pesan.
 * Error relay (ApiError) selalu 'failed'. Error lain lewat classifyTxError.
 */
export function classifyClaimError(err: unknown): { stage: 'expired' | 'failed'; code: ClaimErrorCode } {
  if (err instanceof ApiError) {
    return { stage: 'failed', code: API_CODES.has(err.code) ? (err.code as ClaimErrorCode) : 'HTTP_ERROR' }
  }
  const msg = (err as { message?: string } | null)?.message ?? ''
  if (msg === 'RELAYER_NOT_CONFIGURED' || msg === 'SEED_MISMATCH') return { stage: 'failed', code: msg }
  if (msg.startsWith('TX_FAILED')) return { stage: 'failed', code: 'TX_FAILED' }
  const stage = classifyTxError(err)
  if (stage === 'expired') return { stage: 'expired', code: 'TIMEOUT' }
  if (err instanceof TypeError) return { stage: 'failed', code: 'NETWORK' }
  return { stage: 'failed', code: 'HTTP_ERROR' }
}

/* ---------- Bagikan ---------- */

/** Link bagikan WhatsApp tanpa nomor (pengguna memilih kontak sendiri). */
export const whatsappShareUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`

/** Tujuan klaim untuk teks sukses: nama exchange, atau alamat pendek. */
export function destinationLabel(exchangeName: string | null | undefined, recipient: string): string {
  if (exchangeName) return exchangeName
  return shortAddress(recipient)
}
```

### `src/components/claim/useClaimContext.ts`

```
import { useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useClaimLink } from '../../hooks/useClaimLink'
import { usePrices } from '../../hooks/usePrices'
import { useTransfer } from '../../hooks/useTransfer'
import { fromBase } from '../../lib/format'
import { seedMatches } from '../../lib/link'
import { statusOf } from '../../lib/program'
import { symbolOfMint, TOKENS } from '../../lib/tokens'
import { useClaimStore } from '../../stores/claim'
import { claimViewOf, type ClaimView } from './claimLogic'

export type ClaimContextView = ClaimView | 'loading' | 'error'

/**
 * Data bersama layar klaim: link dari URL, akun on-chain, status tampilan, nominal, harga rupiah.
 * Link wajib punya #k; tanpa itu tampilan 'invalid' dan akun tidak dimuat.
 */
export function useClaimContext() {
  const params = useParams()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { link, hash } = useClaimLink()
  const pda = link?.pda.toBase58() ?? params.pda ?? ''
  const savedHash = useClaimStore((s) => (s.pda === pda ? s.hash : null))
  const rememberLink = useClaimStore((s) => s.rememberLink)
  // Kembali dari /connect: fragment hilang, pulihkan dari sessionStorage.
  const restoring = !link && !hash && !!savedHash

  useEffect(() => {
    if (link) rememberLink(pda, hash)
  }, [link, pda, hash, rememberLink])

  useEffect(() => {
    if (restoring && savedHash) navigate({ pathname, search, hash: savedHash }, { replace: true })
  }, [restoring, savedHash, pathname, search, navigate])
  const transfer = useTransfer(link ? pda : undefined)
  const prices = usePrices('USD')
  const account = transfer.data ?? null

  let view: ClaimContextView
  if (restoring) view = 'loading'
  else if (!link) view = 'invalid'
  else if (transfer.isPending) view = 'loading'
  else if (transfer.isError) view = 'error'
  else
    view = claimViewOf({
      linkOk: true,
      found: !!account,
      seedOk: !!account && seedMatches(link, account.claimPubkey),
      status: account ? statusOf(account) : 'open',
      expiresAt: account ? account.expiresAt.toNumber() : 0,
    })

  const symbol = symbolOfMint(account?.mint)
  const amount = account ? fromBase(account.amount.toString()) : 0
  const idrRate = prices.data?.usdcInIdr
  const rupiah = prices.isError ? null : idrRate === undefined ? undefined : amount * idrRate

  return {
    pda,
    base: `/c/${pda}`,
    hash,
    link,
    account,
    transfer,
    view,
    symbol,
    asset: TOKENS[symbol].cashoutAsset,
    amount,
    rupiah,
    expiresAt: account ? account.expiresAt.toNumber() : 0,
    recipientName: link?.recipientName.trim() ?? '',
  }
}
```

## Route penerima (kode)

### `src/routes/Claim.tsx`

```
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { ExchangeLogo } from '../components/Brand'
import { ClaimLayout, StepList } from '../components/claim/ClaimLayout'
import { ClaimClosed, ClaimLinkProblem, ClaimStatusPill } from '../components/claim/ClaimNotice'
import { type RankedExchange, rankExchanges } from '../components/claim/claimLogic'
import { Envelope, EnvelopeSkeleton } from '../components/claim/Envelope'
import { ExchangeList } from '../components/claim/ExchangeList'
import { useClaimContext } from '../components/claim/useClaimContext'
import { Icon } from '../components/Icon'
import { CoinGeckoFooter, LinkButton, Skeleton, Sub } from '../components/ui'
import { useCashout } from '../hooks/useCashout'
import { claimDict } from '../i18n/claim'
import { claimCashoutDict } from '../i18n/claimFlow'
import { formatRp } from '../lib/format'
import { useT } from '../lib/i18n'
import { useClaimStore } from '../stores/claim'

/** /c/:pda. Amplop kiriman untuk penerima, tanpa wallet. */
export default function Claim() {
  const c = useClaimContext()
  const t = useT(claimDict)
  const tc = useT(claimCashoutDict)
  const navigate = useNavigate()
  const choose = useClaimStore((s) => s.chooseExchange)
  const cashout = useCashout(c.asset)
  const rows = useMemo(
    () => (cashout.data ? rankExchanges(cashout.data.rows, c.amount) : undefined),
    [cashout.data, c.amount],
  )

  if (c.view === 'invalid' || c.view === 'notfound' || c.view === 'mismatch' || c.view === 'error') {
    return (
      <ClaimLayout>
        <div className="lg:max-w-[560px]">
          <ClaimLinkProblem view={c.view} onRetry={() => void c.transfer.refetch()} />
        </div>
      </ClaimLayout>
    )
  }

  if (c.view === 'loading' || !c.link) {
    return (
      <ClaimLayout aside={<EnvelopeSkeleton />} asideOnMobile>
        <div role="status" aria-label={t('loading')} className="mt-3 lg:mt-0">
          <Skeleton h={64} className="rounded-row!" />
          <Skeleton h={56} className="mt-6 rounded-full! lg:hidden" />
        </div>
      </ClaimLayout>
    )
  }

  const link = c.link
  const toCashout = { pathname: `${c.base}/cashout`, hash: c.hash }
  const toWallet = { pathname: `${c.base}/destination`, search: '?mode=wallet', hash: c.hash }
  const onChoose = (row: RankedExchange) => {
    choose(c.pda, row)
    navigate({ pathname: `${c.base}/destination`, hash: c.hash })
  }

  const envelope = (
    <Envelope
      senderName={link.senderName}
      origin={link.origin}
      recipientName={c.recipientName}
      message={link.message}
      amount={c.amount}
      symbol={c.symbol}
      rupiah={c.rupiah}
      status={<ClaimStatusPill view={c.view} expiresAt={c.expiresAt} />}
    />
  )

  const actions = (
    <div className="flex flex-col gap-2.5">
      <LinkButton to={toCashout}>{t('cashOut')}</LinkButton>
      <LinkButton to={toWallet} kind="white" icon="wallet">
        {t('toWallet')}
      </LinkButton>
      <p className="m-0 mt-1 text-center text-[13px] font-semibold text-ink-2">{t('noFees')}</p>
    </div>
  )

  const how = <StepList title={t('howTitle')} steps={[t('how1'), t('how2'), t('how3')]} />

  if (c.view !== 'waiting') {
    return (
      <ClaimLayout aside={envelope} asideOnMobile>
        <div className="mt-4 lg:mt-0">
          <ClaimClosed view={c.view} expiresAt={c.expiresAt} />
        </div>
        <div className="flex-1" />
        <CoinGeckoFooter className="lg:text-left" />
      </ClaimLayout>
    )
  }

  const best = rows?.[0]

  return (
    <ClaimLayout
      asideOnMobile
      aside={
        <>
          {envelope}
          <div className="mt-6 hidden lg:block">{actions}</div>
        </>
      }
    >
      {/* Mobile: kartu tempat cair terbaik, cara kerja, tombol. */}
      <div className="flex flex-1 flex-col lg:hidden">
        {cashout.isPending ? (
          <Skeleton h={64} className="mt-3 rounded-row!" />
        ) : best ? (
          <Link
            to={toCashout}
            className="mt-3 flex flex-none items-center gap-3 rounded-row bg-surface px-3.5 py-3 text-ink no-underline shadow-soft"
          >
            <ExchangeLogo id={best.exchangeId} name={best.exchangeName} size={40} />
            <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <span className="text-xs text-muted">{t('bestToday')}</span>
              <span className="num truncate text-[15px] font-bold">
                {best.exchangeName} · {t('perToken', { rp: formatRp(best.last), token: c.symbol })}
              </span>
            </span>
            <span className="text-muted">
              <Icon name="chev" size={20} />
            </span>
          </Link>
        ) : null}
        <div className="mt-3">{how}</div>
        <div className="min-h-6 flex-1" />
        {actions}
      </div>

      {/* Desktop: daftar exchange di kolom kanan. */}
      <section className="hidden lg:block">
        <h1 className="m-0 text-[32px] font-bold tracking-[-0.04em]">{t('whereTitle')}</h1>
        <Sub>{c.recipientName ? tc('sortedFor', { name: c.recipientName }) : tc('sortedYou')}</Sub>
        <p className="m-0 mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-fog px-3.5 text-sm font-bold">
          {tc('pair', { token: c.symbol })}
        </p>
        <div className="mt-4">
          <ExchangeList
            rows={rows}
            symbol={c.symbol}
            recipientName={c.recipientName}
            isPending={cashout.isPending}
            isError={cashout.isError}
            onRetry={() => void cashout.refetch()}
            onChoose={onChoose}
            notListed={cashout.data?.notListed}
          />
        </div>
        <div className="mt-6 max-w-[440px]">{how}</div>
      </section>

      <CoinGeckoFooter className="lg:text-left" />
    </ClaimLayout>
  )
}
```

### `src/routes/ClaimCashout.tsx`

```
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { ClaimLayout } from '../components/claim/ClaimLayout'
import { ClaimClosed, ClaimLinkProblem, ClaimStatusPill } from '../components/claim/ClaimNotice'
import { type RankedExchange, rankExchanges } from '../components/claim/claimLogic'
import { Envelope, EnvelopeSkeleton } from '../components/claim/Envelope'
import { ExchangeList } from '../components/claim/ExchangeList'
import { useClaimContext } from '../components/claim/useClaimContext'
import { Button, CoinGeckoFooter, Sub, TopBar } from '../components/ui'
import { useCashout } from '../hooks/useCashout'
import { claimDict } from '../i18n/claim'
import { claimCashoutDict } from '../i18n/claimFlow'
import { timeAgo } from '../lib/format'
import { useT } from '../lib/i18n'
import { useChosenExchange, useClaimStore } from '../stores/claim'

/** /c/:pda/cashout. Pilih exchange Indonesia dengan rupiah terbanyak. */
export default function ClaimCashout() {
  const c = useClaimContext()
  const t = useT(claimCashoutDict)
  const tc = useT(claimDict)
  const navigate = useNavigate()
  const choose = useClaimStore((s) => s.chooseExchange)
  const chosen = useChosenExchange(c.pda)
  const cashout = useCashout(c.asset)
  const rows = useMemo(
    () => (cashout.data ? rankExchanges(cashout.data.rows, c.amount) : undefined),
    [cashout.data, c.amount],
  )

  const onChoose = (row: RankedExchange) => {
    choose(c.pda, row)
    navigate({ pathname: `${c.base}/destination`, hash: c.hash })
  }

  const top = <TopBar title={t('title')} back={`${c.base}${c.hash}`} />

  if (c.view === 'invalid' || c.view === 'notfound' || c.view === 'mismatch' || c.view === 'error') {
    return (
      <ClaimLayout logoOnMobile={false}>
        <div className="lg:max-w-[560px]">
          {top}
          <ClaimLinkProblem view={c.view} onRetry={() => void c.transfer.refetch()} />
        </div>
      </ClaimLayout>
    )
  }

  const aside =
    c.view === 'loading' || !c.link ? (
      <EnvelopeSkeleton />
    ) : (
      <Envelope
        senderName={c.link.senderName}
        origin={c.link.origin}
        recipientName={c.recipientName}
        message={c.link.message}
        amount={c.amount}
        symbol={c.symbol}
        rupiah={c.rupiah}
        status={<ClaimStatusPill view={c.view} expiresAt={c.expiresAt} />}
      />
    )

  const closed = c.view === 'claimed' || c.view === 'refunded' || c.view === 'expired' ? c.view : null
  const selected = rows?.find((r) => r.exchangeId === chosen?.exchangeId) ?? rows?.[0]

  return (
    <ClaimLayout aside={aside} logoOnMobile={false}>
      {top}
      <h1 className="m-0 mt-3.5 text-[28px] leading-[1.12] font-bold tracking-[-0.035em] lg:text-[32px]">{tc('whereTitle')}</h1>
      <Sub>{c.recipientName ? t('sortedFor', { name: c.recipientName }) : t('sortedYou')}</Sub>

      {closed ? (
        <div className="mt-5">
          <ClaimClosed view={closed} expiresAt={c.expiresAt} />
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-none items-center justify-between gap-3">
            <span className="inline-flex h-9 items-center rounded-full bg-fog px-3.5 text-sm font-bold">
              {t('pair', { token: c.symbol })}
            </span>
            {cashout.data && (
              <span className="text-xs text-muted" aria-live="polite">
                {t('updated', { ago: timeAgo(cashout.data.updatedAt) })}
              </span>
            )}
          </div>
          <div className="mt-4">
            <ExchangeList
              rows={c.view === 'loading' ? undefined : rows}
              symbol={c.symbol}
              recipientName={c.recipientName}
              isPending={cashout.isPending || c.view === 'loading'}
              isError={cashout.isError}
              onRetry={() => void cashout.refetch()}
              onChoose={onChoose}
              notListed={cashout.data?.notListed}
              selectedId={selected?.exchangeId}
            />
          </div>
        </>
      )}

      <div className="min-h-6 flex-1 lg:hidden" />
      {!closed && selected && (
        <Button className="lg:hidden" onClick={() => onChoose(selected)}>
          {t('use', { name: selected.exchangeName })}
        </Button>
      )}
      <CoinGeckoFooter className="lg:text-left" />
    </ClaimLayout>
  )
}
```

### `src/routes/ClaimDestination.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useCallback, useId, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { TokenIcon } from '../components/Brand'
import { ClaimLayout, StepList } from '../components/claim/ClaimLayout'
import { ClaimClosed, ClaimLinkProblem, ClaimStatusPill } from '../components/claim/ClaimNotice'
import { FINAL_CLAIM_ERRORS, parseSolanaAddress } from '../components/claim/claimLogic'
import { Envelope, EnvelopeSkeleton } from '../components/claim/Envelope'
import { QrScanSheet } from '../components/claim/QrScanSheet'
import { useClaimContext } from '../components/claim/useClaimContext'
import { Icon } from '../components/Icon'
import { TxProgress } from '../components/TxProgress'
import { Button, cx, LinkButton, Seg, Skeleton, TopBar } from '../components/ui'
import { useClaim } from '../hooks/useClaim'
import { claimDestDict } from '../i18n/claimFlow'
import { claimErrorDict } from '../i18n/claimErrors'
import { formatToken, shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { useChosenExchange, useClaimStore } from '../stores/claim'

type Mode = 'exchange' | 'wallet'

/** /c/:pda/destination. Alamat deposit exchange atau wallet sendiri, lalu klaim lewat relayer. */
export default function ClaimDestination() {
  const c = useClaimContext()
  const t = useT(claimDestDict)
  const te = useT(claimErrorDict)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const mode: Mode = params.get('mode') === 'wallet' ? 'wallet' : 'exchange'
  const exchange = useChosenExchange(c.pda)
  const setResult = useClaimStore((s) => s.setResult)
  const { publicKey } = useWallet()
  const claim = useClaim()
  const [address, setAddress] = useState('')
  const [touched, setTouched] = useState(false)
  const [scanning, setScanning] = useState(false)
  const inputId = useId()
  const errId = useId()

  const recipient = parseSolanaAddress(address)
  const showInvalid = touched && address.trim() !== '' && !recipient

  const setMode = (m: Mode) =>
    navigate({ pathname, search: m === 'wallet' ? '?mode=wallet' : '', hash: c.hash }, { replace: true })

  const closeScan = useCallback(() => setScanning(false), [])
  const onScan = useCallback((addr: string) => {
    setAddress(addr)
    setTouched(true)
    setScanning(false)
  }, [])

  const successPath = `${c.base}/success`
  const goSuccess = () => navigate(successPath)

  const submit = () => {
    if (!recipient || !c.link || !c.account || c.view !== 'waiting') return
    claim.mutate(
      { link: c.link, transfer: c.account, recipient },
      {
        onSuccess: (out) =>
          setResult(c.pda, {
            signature: out.signature,
            recipient: out.recipient,
            amount: c.amount,
            symbol: c.symbol,
            exchange:
              mode === 'exchange' && exchange
                ? {
                    exchangeId: exchange.exchangeId,
                    exchangeName: exchange.exchangeName,
                    tradeUrl: exchange.tradeUrl,
                    last: exchange.last,
                  }
                : null,
          }),
      },
    )
  }

  const backTo = mode === 'exchange' ? `${c.base}/cashout${c.hash}` : `${c.base}${c.hash}`
  const top = <TopBar title={t('topTitle')} back={backTo} />

  if (c.view === 'invalid' || c.view === 'notfound' || c.view === 'mismatch' || c.view === 'error') {
    return (
      <ClaimLayout logoOnMobile={false}>
        <div className="lg:max-w-[560px]">
          {top}
          <ClaimLinkProblem view={c.view} onRetry={() => void c.transfer.refetch()} />
        </div>
      </ClaimLayout>
    )
  }

  const link = c.link
  const loading = c.view === 'loading' || !link
  const aside = loading ? (
    <EnvelopeSkeleton />
  ) : (
    <Envelope
      senderName={link.senderName}
      origin={link.origin}
      recipientName={c.recipientName}
      message={link.message}
      amount={c.amount}
      symbol={c.symbol}
      rupiah={c.rupiah}
      status={<ClaimStatusPill view={c.view} expiresAt={c.expiresAt} />}
    />
  )

  // Setelah klaim sukses akun berubah jadi "claimed"; formulir tetap tampil di balik lembar sukses.
  const closed =
    claim.tx.stage === 'idle' && (c.view === 'claimed' || c.view === 'refunded' || c.view === 'expired')
      ? c.view
      : null

  const amountText = loading ? '' : formatToken(c.amount, c.symbol)
  const label =
    mode === 'wallet'
      ? t('labelWallet')
      : exchange
        ? t('labelExchange', { name: exchange.exchangeName, token: c.symbol })
        : t('labelExchangeAny', { token: c.symbol })

  const errorTitle = claim.errorCode ? te(claim.errorCode) : undefined
  const canRetry = !!claim.errorCode && !FINAL_CLAIM_ERRORS.has(claim.errorCode)

  return (
    <ClaimLayout aside={aside} logoOnMobile={false}>
      <div className="flex flex-1 flex-col lg:max-w-[480px]">
        {top}
        <h1 className="m-0 mt-3.5 text-[28px] leading-[1.12] font-bold tracking-[-0.035em] lg:text-[32px]">{t('title')}</h1>

        {closed ? (
          <div className="mt-5 flex flex-col gap-4">
            <ClaimClosed view={closed} expiresAt={c.expiresAt} />
            <LinkButton to={{ pathname: c.base, hash: c.hash }} kind="white">
              {t('backToClaim')}
            </LinkButton>
          </div>
        ) : (
          <>
            <Seg
              className="mt-[18px]"
              label={t('modes')}
              value={mode}
              onChange={setMode}
              items={[
                { value: 'exchange', label: t('modeExchange') },
                { value: 'wallet', label: t('modeWallet') },
              ]}
            />

            <div className="mt-[18px] flex flex-none flex-col gap-2">
              <label htmlFor={inputId} className="text-[13px] font-bold text-ink-2">
                {label}
              </label>
              <div className="flex items-center gap-2.5">
                <div
                  className={cx(
                    'flex h-[60px] min-w-0 flex-1 items-center rounded-row border bg-surface px-[18px] focus-within:border-ink',
                    showInvalid ? 'border-neg' : 'border-line',
                  )}
                >
                  <input
                    id={inputId}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    onBlur={() => setTouched(true)}
                    placeholder={t('placeholder')}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    inputMode="text"
                    aria-invalid={showInvalid || undefined}
                    aria-describedby={showInvalid ? errId : undefined}
                    className="h-full min-w-0 flex-1 border-0 bg-transparent font-mono text-sm text-ink outline-none placeholder:font-sans placeholder:text-muted"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setScanning(true)}
                  aria-label={t('scan')}
                  className="inline-flex size-[60px] flex-none items-center justify-center rounded-row border border-line bg-surface text-ink"
                >
                  <Icon name="scan" size={22} />
                </button>
              </div>
              {showInvalid && (
                <p id={errId} role="alert" className="m-0 text-[13px] text-neg">
                  {t('invalid')}
                </p>
              )}
            </div>

            {mode === 'exchange' ? (
              <>
                <StepList
                  className="mt-4"
                  title={exchange ? t('findIn', { name: exchange.exchangeName }) : t('findAny')}
                  steps={[t('find1'), t('find2', { token: c.symbol }), t('find3')]}
                />
                {!exchange && (
                  <Link
                    to={{ pathname: `${c.base}/cashout`, hash: c.hash }}
                    className="mt-3 self-start text-sm font-semibold text-green-m no-underline"
                  >
                    {t('pickExchange')}
                  </Link>
                )}
              </>
            ) : (
              <WalletHelper
                connected={publicKey?.toBase58() ?? null}
                onUse={(addr) => {
                  setAddress(addr)
                  setTouched(true)
                }}
                connectNext={`${c.base}/destination?mode=wallet`}
              />
            )}

            <p className="m-0 mt-3 flex-none rounded-2xl bg-amb-bg px-3.5 py-3 text-[13px] leading-[1.45] text-amb">
              {mode === 'exchange' ? t('networkWarn') : t('networkWarnWallet')}
            </p>

            <div className="min-h-6 flex-1" />
            {loading ? (
              <Skeleton h={56} className="rounded-full!" />
            ) : (
              <Button
                disabled={!recipient || c.view !== 'waiting'}
                loading={claim.isPending}
                onClick={() => {
                  setTouched(true)
                  submit()
                }}
              >
                {!claim.isPending && <TokenIcon token={c.symbol} size={20} />}
                {t('claim', { amount: amountText })}
              </Button>
            )}
            <p className="m-0 mt-3 text-center text-xs text-muted">{t('fee')}</p>
          </>
        )}
      </div>

      {scanning && <QrScanSheet onClose={closeScan} onResult={onScan} />}

      <TxProgress
        tx={claim.tx}
        noWallet
        titles={{
          success: t('titleSuccess'),
          ...(errorTitle ? { failed: errorTitle, expired: errorTitle } : {}),
        }}
        onRetry={canRetry ? submit : undefined}
        onClose={() => {
          if (claim.tx.stage === 'success') goSuccess()
          else claim.resetTx()
        }}
        success={<Button onClick={goSuccess}>{t('seeResult')}</Button>}
      />
    </ClaimLayout>
  )
}

/** Mode wallet: isi dari wallet yang terhubung, atau ajakan menghubungkan wallet. */
function WalletHelper({
  connected,
  onUse,
  connectNext,
}: {
  connected: string | null
  onUse: (addr: string) => void
  connectNext: string
}) {
  const t = useT(claimDestDict)
  if (connected) {
    return (
      <div className="mt-4 flex flex-col gap-2">
        <Button kind="white" icon="wallet" onClick={() => onUse(connected)}>
          {t('useConnected')}
        </Button>
        <p className="m-0 text-center font-mono text-xs text-muted">
          {t('connected', { addr: shortAddress(connected) })}
        </p>
      </div>
    )
  }
  return (
    <div className="mt-4 flex flex-col gap-2">
      <LinkButton to={`/connect?next=${encodeURIComponent(connectNext)}`} kind="white" icon="wallet">
        {t('connect')}
      </LinkButton>
      <p className="m-0 text-center text-xs text-muted">{t('noWallet')}</p>
    </div>
  )
}
```

### `src/routes/ClaimSuccess.tsx`

```
import { useMemo } from 'react'
import { useParams } from 'react-router'
import { ClaimLayout, StepList } from '../components/claim/ClaimLayout'
import { destinationLabel, whatsappShareUrl } from '../components/claim/claimLogic'
import { SuccessArt } from '../components/claim/SuccessArt'
import { Icon } from '../components/Icon'
import { CoinGeckoFooter, EmptyState, Skeleton } from '../components/ui'
import { usePrices } from '../hooks/usePrices'
import { claimSuccessDict } from '../i18n/claimFlow'
import { explorerTx } from '../lib/env'
import { formatRp, formatToken } from '../lib/format'
import { useT } from '../lib/i18n'
import { parseClaimLink } from '../lib/link'
import type { TokenSymbol } from '../lib/tokens'
import { useClaimResult, useClaimStore } from '../stores/claim'

const btn =
  'inline-flex h-14 w-full flex-none items-center justify-center gap-2.5 rounded-full px-[22px] text-base font-bold whitespace-nowrap no-underline'

/** /c/:pda/success. Hasil klaim dari claim store (signature, tujuan, exchange). */
export default function ClaimSuccess() {
  const { pda = '' } = useParams()
  const t = useT(claimSuccessDict)
  const result = useClaimResult(pda)
  const savedHash = useClaimStore((s) => (s.pda === pda ? s.hash : null))
  const prices = usePrices('USD')

  // Nama pengirim dari link yang tersimpan (URL sukses tidak membawa fragment).
  const sender = useMemo(() => {
    if (!savedHash) return ''
    try {
      return parseClaimLink({ pathname: `/c/${pda}`, hash: savedHash }).senderName.trim()
    } catch {
      return ''
    }
  }, [pda, savedHash])

  if (!result) {
    return (
      <ClaimLayout>
        <div className="mt-6 lg:mx-auto lg:w-full lg:max-w-[480px]">
          <EmptyState icon="info" title={t('missingTitle')} body={t('missingBody')} />
        </div>
      </ClaimLayout>
    )
  }

  const symbol: TokenSymbol = result.symbol === 'USDT' ? 'USDT' : 'USDC'
  const amountText = formatToken(result.amount, symbol)
  const rate = result.exchange?.last ?? prices.data?.usdcInIdr
  const where = destinationLabel(result.exchange?.exchangeName, result.recipient)
  const ex = result.exchange

  return (
    <ClaimLayout>
      <div className="flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-[480px] lg:flex-none">
        <SuccessArt token={symbol} />
        <h1 className="m-0 mt-[22px] text-center text-[30px] font-bold tracking-[-0.035em]">{t('title')}</h1>
        <p className="m-0 mt-2 text-center text-[15px] text-muted">
          {ex ? t('inExchange', { amount: amountText, name: where }) : t('inWallet', { amount: amountText, addr: where })}
        </p>
        <p className="num m-0 mt-1 min-h-[22px] text-center text-[15px] font-bold" aria-live="polite">
          {rate ? (
            t('worth', { rp: formatRp(result.amount * rate) })
          ) : prices.isPending ? (
            <Skeleton w={180} h={16} className="mx-auto" />
          ) : null}
        </p>
        <a
          href={explorerTx(result.signature)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 flex items-center gap-1.5 self-center text-sm font-bold text-green-m no-underline"
        >
          {t('explorer')}
          <Icon name="ext" size={16} />
        </a>

        <StepList
          className="mt-[26px]"
          title={ex ? t('nextIn', { name: ex.exchangeName }) : t('nextWallet')}
          steps={ex ? [t('next1', { token: symbol }), t('next2')] : [t('nextW1'), t('nextW2', { token: symbol })]}
        />

        <div className="min-h-6 flex-1" />
        <div className="flex flex-col gap-2.5 lg:mt-8">
          {ex?.tradeUrl && (
            <a href={ex.tradeUrl} target="_blank" rel="noopener noreferrer" className={`${btn} bg-yel text-ink hover:bg-[#dfe838]`}>
              {t('open', { name: ex.exchangeName })}
              <Icon name="ext" size={18} />
            </a>
          )}
          <a
            href={whatsappShareUrl(t('thankText'))}
            target="_blank"
            rel="noopener noreferrer"
            className={`${btn} ${ex?.tradeUrl ? 'border border-line bg-surface hover:bg-fog' : 'bg-yel hover:bg-[#dfe838]'} text-ink`}
          >
            <Icon name="wa" size={20} stroke={2} />
            {sender ? t('thank', { name: sender }) : t('thankAnyone')}
          </a>
        </div>
        <CoinGeckoFooter />
      </div>
    </ClaimLayout>
  )
}
```
