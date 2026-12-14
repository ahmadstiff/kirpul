# Login email (opsional)

Status: belum diputuskan. Fitur ini berada di balik flag `VITE_ENABLE_EMAIL_LOGIN` (default `false`). Semua kode di bawah sudah diuji build di salinan repo terpisah, belum digabung ke scaffold.

Catatan 14 Des malam: repo `hackathon-longtail/kirpul` belum punya flag `VITE_ENABLE_EMAIL_LOGIN` dan belum punya kode login email. Tombol email di layar Connect selalu tampil "Soon". Kalau fitur ini dibangun, tambahkan flag itu ke `src/lib/env.ts`, `src/vite-env.d.ts`, dan `.env.example`, lalu ikuti file yang tercantum di bagian Kode di bawah. Potongan kode di tab ini ditulis untuk kerangka lama, jadi sesuaikan path dan isi file dengan repo kirpul sebelum dipakai.

### Aturan keputusan

Bangun fitur ini hanya bila escrow (create, refund) dan alur klaim (link `/c/<pda>`, klaim lewat relayer, cashout) sudah jalan end to end di devnet paling lambat **15 Des 15.00 WIB**. Batas ini sengaja dipasang setelah cut-off Plan B pukul 12.00, supaya keputusan Plan B selesai lebih dulu. Bila pada 15.00 WIB masih ada bug di alur inti, lewati fitur ini, biarkan flag `false`, dan pakai waktunya untuk demo dan polishing. Kerja fitur ini kira-kira 2 sampai 3 jam, jadi jangan mulai setelah 15.00 WIB.

### Perbandingan SDK (dicek 14 Des 2026)

| Kriteria | Privy | Web3Auth (MetaMask Embedded Wallets) | Dynamic | Phantom Connect |
| --- | --- | --- | --- | --- |
| Paket npm dan versi terbaru | `@privy-io/react-auth` 3.53.1 | `@web3auth/modal` 11.5.1 | `@dynamic-labs/sdk-react-core` + `@dynamic-labs/solana` 5.24.0 | `@phantom/react-sdk` 2.0.5 |
| Login email | Ya, OTP email (modal bawaan atau hook `useLoginWithEmail` untuk UI sendiri) | Ya | Ya (diaktifkan di Sign-in Methods) | Akses pihak ketiga ke Phantom Connect berakhir 5 Jan 2027 |
| Solana devnet | Ya. `config.solana.rpcs['solana:devnet']`; wallet standard Privy punya chain `solana:mainnet`, `solana:devnet`, `solana:testnet` | Ya, chain diatur di dashboard (v11); devnet dipakai untuk lokal | Ya lewat `SolanaWalletConnectors`; devnet tidak dibahas di halaman yang saya baca | Tidak relevan |
| Cocok dengan `@solana/wallet-adapter-react` | **Ya.** Privy mengekspos `PrivyStandardWallet` (Wallet Standard: `standard:connect`, `standard:events`, `solana:signAndSendTransaction`, `solana:signTransaction`, `solana:signMessage`). Setelah didaftarkan, wallet-adapter melihatnya sebagai wallet "Privy" dan `useWallet()` tetap jalan | Tidak ada jembatan resmi di docs; memakai hook sendiri (`useSolanaWallet`, `useSignAndSendTransaction`) dari `@web3auth/modal/react/solana` di atas `@solana/kit`. Kode `useWallet()` harus diubah | Tidak ada jembatan resmi di docs; memakai `primaryWallet` dari Dynamic. Kode `useWallet()` harus diubah | Tidak relevan |
| Free tier | Free: 0 sampai 499 MAU, $0. Core $299/bulan | Base: gratis 1.000 Monthly Active Wallets, lalu $0,05 per wallet | Sandbox gratis; live mode wajib plan berbayar ($249/bulan) | Tidak relevan |
| Dashboard dan app id | App ID wajib (publik). Allowed origins di Configuration > App settings > Domains | Client ID wajib dari dashboard Embedded Wallets | Environment ID wajib; Allowed Origins di Security | Tidak relevan |
| Origin localhost dan Vercel | `http://localhost:<port>` boleh (port wajib). Wildcard `*.vercel.app` **diblokir**; tambahkan domain production yang persis, misalnya `https://<nama-app>.vercel.app` | Sapphire Mainnet tidak menerima localhost, jadi pakai Sapphire Devnet | Origin persis termasuk port | Tidak relevan |
| Polyfill Vite | Butuh `Buffer` (sudah disediakan `vite-plugin-node-polyfills` di repo). Peer: `@solana/kit` dan `@solana-program/*` | Peer berat: `@solana/kit`, `@solana/react-hooks`, `@solana/client`, `viem`, `wagmi` | Docs menyarankan `define: { 'process.env': {}, global: 'globalThis' }` dan masih menyebut Vite 5 | Tidak relevan |
| Dampak bundle (diukur untuk Privy) | Flag mati: tidak ada perubahan (17 file aset, sama dengan baseline). Flag nyala: bundle awal tetap sekitar 277 KB gzip, chunk Privy sekitar 344 KB gzip dimuat belakangan | Tidak diukur | Tidak diukur | Tidak relevan |

### Rekomendasi: Privy

Alasannya:

1. Privy satu-satunya yang menyediakan wallet Solana berstandar Wallet Standard. Setelah wallet didaftarkan, wallet-adapter memperlakukannya seperti Phantom. `useTxMutation.ts` dan semua hook lain yang memakai `useWallet().sendTransaction` tidak perlu diubah.
2. Devnet didukung eksplisit lewat kunci `solana:devnet`.
3. Free tier 0 sampai 499 MAU cukup untuk hackathon, dan ada akun uji (test account) dengan batas rate yang lebih longgar.
4. Build sudah terbukti lulus di salinan scratch dengan React 19.3.1, Vite 8.4.2, TypeScript 7.0.2.

Web3Auth punya free tier lebih besar, tapi tidak ada jembatan ke wallet-adapter, jadi semua kode signing harus ditulis ulang. Dynamic tidak punya live mode gratis. Phantom Connect ditutup untuk pihak ketiga mulai 5 Jan 2027.

### Perintah install (versi dipin)

```
bun add --exact @privy-io/react-auth@3.53.1 @solana/kit@8.6.0 @solana-program/system@0.16.0 @solana-program/token@0.18.0 @solana-program/memo@0.16.0 @wallet-standard/app@1.1.1
```

Catatan:

- `@solana/kit` dan `@solana-program/*` adalah peer dependency opsional Privy untuk entry `@privy-io/react-auth/solana`. Versi `@solana-program/*` 0.16/0.18 meminta `@solana/kit` ^8.5.0, jadi kit dipin 8.6.0. `@solana/web3.js` 1.99.0 tetap dipakai app dan tidak terganggu.
- `@wallet-standard/app` dipakai untuk `getWallets().register()`. Paket ini sudah ada sebagai dependency Privy, tapi dipin langsung supaya impornya jelas.
- Bun memblokir satu postinstall (`@reown/appkit`, cek versi). Build tetap lulus tanpa menjalankannya, jadi tidak perlu `bun pm trust`.
- Kontrak v3 melarang agen layar menambah dependency. Perintah ini hanya dijalankan pemilik bila fitur ini diputuskan untuk dibangun.

### Setup dashboard Privy (dilakukan pemilik sendiri)

1. Buat akun dan app baru di Privy Dashboard. Salin **App ID**.
2. Login methods: nyalakan **Email** saja. Matikan wallet, SMS, dan social agar modal ringkas.
3. Embedded wallets: nyalakan wallet **Solana**. Wallet Ethereum tidak perlu (kode juga memaksa `ethereum.createOnLogin: 'off'`).
4. Configuration > App settings > Domains > Allowed origins (Web & mobile web), isi:
   - `http://localhost:5173` (vite dev)
   - `http://localhost:4173` (vite preview)
   - `https://<nama-app>.vercel.app` (domain production yang persis) Wildcard `*.vercel.app` ditolak Privy, jadi URL preview Vercel per commit tidak akan bisa login. Untuk demo, pakai domain production. Hapus origin localhost setelah hackathon.
5. Opsional: User management > Authentication > Advanced > **Enable test accounts**. Dashboard memberi email `test-XXXX@privy.io` dan OTP tetap. Batas rate akun uji: 10 request per 10 detik. Email biasa: 5 request per 5 menit.
6. Opsional: buat App Client bila ingin `clientId` terpisah untuk dev. Bila tidak, biarkan `VITE_PRIVY_CLIENT_ID` kosong.

### Env yang ditambahkan

Semua `VITE_*` ikut ke bundle browser dan bersifat publik. App ID Privy memang publik (dibatasi oleh allowed origins). **App Secret Privy tidak boleh masuk ke browser**, dan alur ini tidak membutuhkannya.

```
# .env.local dan Vercel env (Production)
VITE_ENABLE_EMAIL_LOGIN=false   # ubah ke true hanya bila fitur ini dibangun
VITE_PRIVY_APP_ID=              # App ID dari Privy Dashboard (publik)
VITE_PRIVY_CLIENT_ID=           # opsional, App Client ID (publik)
```

Tambahkan juga tiga baris itu ke `.env.example` dengan nilai kosong. Fitur hanya aktif bila `VITE_ENABLE_EMAIL_LOGIN=true` **dan** `VITE_PRIVY_APP_ID` terisi. Karena Vite mengganti `import.meta.env.VITE_*` saat build, mengubah flag di Vercel butuh redeploy.

### Cara kerja

1. `providers.tsx` memuat `src/lib/emailWallet.tsx` lewat `lazy(() => import(...))` hanya bila flag `true`. Kondisi ditulis langsung dengan `import.meta.env.VITE_ENABLE_EMAIL_LOGIN === 'true'`, sehingga saat flag mati Vite membuang `import()` itu dan Privy tidak ada di `dist` sama sekali. (Percobaan pertama memakai konstanta yang diekspor dari file lain; Vite tidak bisa membuangnya dan 325 chunk Privy ikut ter-build. Jadi kondisinya harus inline.)
2. `EmailWalletRoot` dirender sebagai saudara router di dalam `WalletProvider`, bukan pembungkus app. Router tidak menunggu Privy dimuat.
3. `PrivyBridge` mengisi store ringan `useEmailLogin` dengan fungsi `start()` (membuka modal OTP email Privy), mendaftarkan `PrivyStandardWallet` ke Wallet Standard, lalu memanggil `select('Privy')` setelah login. `autoConnect` di `WalletProvider` yang memanggil `connect()`.
4. Sejak itu `useWallet()` mengembalikan `publicKey` wallet Privy, dan `sendTransaction` jalan lewat `solana:signAndSendTransaction` Privy dengan chain `solana:devnet`.
5. Bila pengguna disconnect dari app, bridge juga memanggil `logout()` Privy.

### Kode

Semua file di bawah sama persis dengan salinan terpisah yang lulus `bun run build`.

#### `src/lib/emailLogin.ts` (baru, ringan, tanpa impor Privy)

```
import { create } from 'zustand'

/**
 * Jembatan ringan antara layar Connect dan modul Privy yang dimuat belakangan.
 * File ini TIDAK mengimpor Privy, jadi aman dipakai di bundle utama.
 */
type EmailLoginState = {
  /** Diisi oleh src/lib/emailWallet.tsx setelah Privy siap. null berarti belum tersedia. */
  start: (() => void) | null
  /** true selama modal Privy terbuka atau wallet sedang dibuat. */
  busy: boolean
  setStart: (start: (() => void) | null) => void
  setBusy: (busy: boolean) => void
}

export const useEmailLogin = create<EmailLoginState>((set) => ({
  start: null,
  busy: false,
  setStart: (start) => set({ start }),
  setBusy: (busy) => set({ busy }),
}))

/** Nama wallet Privy di Wallet Standard (dipakai wallet-adapter sebagai WalletName). */
export const PRIVY_WALLET_NAME = 'Privy'

/** Untuk komponen UI. Kondisi import() Privy di providers.tsx tetap ditulis inline agar Vite bisa membuangnya. */
export const EMAIL_LOGIN_FLAG = import.meta.env.VITE_ENABLE_EMAIL_LOGIN === 'true'
```

#### `src/lib/emailWallet.tsx` (baru, dimuat lazy)

```
/**
 * Stretch: login email dengan embedded wallet Privy.
 * Modul ini hanya dimuat lewat import() dari providers.tsx bila VITE_ENABLE_EMAIL_LOGIN=true.
 *
 * Alur: tombol "Continue with email" memanggil login() Privy (modal OTP email).
 * Setelah login, Privy membuat wallet Solana (createOnLogin). Wallet Privy didaftarkan
 * ke Wallet Standard, lalu dipilih lewat useWallet().select(), sehingga semua kode
 * yang memakai useWallet() (sendTransaction, publicKey) tetap jalan tanpa diubah.
 */
import { PrivyProvider, useLogin, useLogout, usePrivy } from '@privy-io/react-auth'
import { useStandardWallets } from '@privy-io/react-auth/solana'
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit'
import type { WalletName } from '@solana/wallet-adapter-base'
import { useWallet } from '@solana/wallet-adapter-react'
import { getWallets } from '@wallet-standard/app'
import { useEffect, useRef } from 'react'
import { env } from './env'
import { PRIVY_WALLET_NAME, useEmailLogin } from './emailLogin'

const wsUrl = env.rpcUrl.replace(/^http/, 'ws')

const privyConfig = {
  loginMethods: ['email'] as ['email'],
  appearance: { walletChainType: 'solana-only' as const, theme: 'light' as const },
  embeddedWallets: {
    ethereum: { createOnLogin: 'off' as const },
    solana: { createOnLogin: 'all-users' as const },
  },
  solana: {
    rpcs: {
      'solana:devnet': {
        rpc: createSolanaRpc(env.rpcUrl),
        rpcSubscriptions: createSolanaRpcSubscriptions(wsUrl),
        blockExplorerUrl: 'https://explorer.solana.com/?cluster=devnet',
      },
    },
  },
}

function PrivyBridge() {
  const { ready, authenticated } = usePrivy()
  const { wallets: standardWallets } = useStandardWallets()
  const { wallet, connected, select } = useWallet()
  const setStart = useEmailLogin((s) => s.setStart)
  const setBusy = useEmailLogin((s) => s.setBusy)
  const { logout } = useLogout()
  const wasPrivyConnected = useRef(false)

  const { login } = useLogin({
    onComplete: () => setBusy(false),
    onError: () => setBusy(false),
  })

  // 1. Beri layar Connect fungsi start() setelah Privy siap.
  useEffect(() => {
    if (!ready) return
    setStart(() => {
      setBusy(true)
      login({ loginMethods: ['email'] })
    })
    return () => setStart(null)
  }, [ready, login, setStart, setBusy])

  // 2. Daftarkan wallet Privy ke Wallet Standard agar wallet-adapter melihatnya.
  const privyWallet = standardWallets.find((w) => w.name === PRIVY_WALLET_NAME && 'privy:' in w.features)
  useEffect(() => {
    if (!privyWallet) return
    const unregister = getWallets().register(privyWallet)
    return () => unregister()
  }, [privyWallet])

  // 3. Setelah login dan wallet punya akun, pilih Privy. autoConnect di WalletProvider
  //    lalu memanggil connect() sendiri.
  const hasAccount = (privyWallet?.accounts.length ?? 0) > 0
  useEffect(() => {
    if (!authenticated || !hasAccount) return
    if (wallet?.adapter.name === PRIVY_WALLET_NAME) return
    if (connected) return // pengguna sedang memakai Phantom/Solflare, jangan diganggu
    select(PRIVY_WALLET_NAME as WalletName)
    setBusy(false)
  }, [authenticated, hasAccount, wallet, connected, select, setBusy])

  // 4. Disconnect dari app (tombol Profile) juga logout dari Privy.
  useEffect(() => {
    const isPrivy = wallet?.adapter.name === PRIVY_WALLET_NAME
    if (isPrivy && connected) wasPrivyConnected.current = true
    if (wasPrivyConnected.current && !connected && authenticated) {
      wasPrivyConnected.current = false
      void logout()
    }
  }, [wallet, connected, authenticated, logout])

  return null
}

/** Dirender sebagai saudara router di dalam WalletProvider, bukan pembungkus app. */
export default function EmailWalletRoot() {
  return (
    <PrivyProvider appId={env.privyAppId} clientId={env.privyClientId} config={privyConfig}>
      <PrivyBridge />
    </PrivyProvider>
  )
}
```

#### `src/providers.tsx` (versi lengkap setelah diubah)

```
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base'
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui'
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { lazy, type ReactNode, Suspense, useMemo } from 'react'
import { env } from './lib/env'

// Stretch: login email. Kondisi ditulis langsung dengan import.meta.env agar Vite bisa
// menggantinya jadi konstanta. Bila flag bukan 'true', import() ini dibuang saat build
// dan Privy tidak masuk ke dist sama sekali.
const EmailWalletRoot =
  import.meta.env.VITE_ENABLE_EMAIL_LOGIN === 'true' && env.emailLogin
    ? lazy(() => import('./lib/emailWallet'))
    : null

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // default; tiap hook menimpa sesuai kontrak
      gcTime: 10 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false, // dinyalakan per hook (balance, transfers)
    },
    mutations: { retry: 0 },
  },
})

export function Providers({ children }: { children: ReactNode }) {
  // Phantom dan Solflare juga mendukung Wallet Standard; adapter eksplisit membuat
  // keduanya tetap tampil di sheet walau belum terpasang.
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter({ network: WalletAdapterNetwork.Devnet })],
    [],
  )
  return (
    <QueryClientProvider client={queryClient}>
      <ConnectionProvider endpoint={env.rpcUrl} config={{ commitment: 'confirmed' }}>
        <WalletProvider wallets={wallets} autoConnect>
          <WalletModalProvider>
            {children}
            {EmailWalletRoot && (
              <Suspense fallback={null}>
                <EmailWalletRoot />
              </Suspense>
            )}
          </WalletModalProvider>
        </WalletProvider>
      </ConnectionProvider>
      {/* Otomatis kosong di build production (NODE_ENV=production). */}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="top-right" />
    </QueryClientProvider>
  )
}
```

#### `src/lib/env.ts` (tambahan)

```
@@ -13,4 +13,8 @@ const schema = z.object({
   VITE_USDC_MINT: z.string().default('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'),
   VITE_RELAYER_PUBKEY: z.string().optional().default(''),
+  // Stretch: login email (Privy). Default mati.
+  VITE_ENABLE_EMAIL_LOGIN: z.enum(['true', 'false']).default('false'),
+  VITE_PRIVY_APP_ID: z.string().optional().default(''),
+  VITE_PRIVY_CLIENT_ID: z.string().optional().default(''),
 })
 
@@ -20,4 +24,7 @@ const raw = schema.parse({
   VITE_USDC_MINT: import.meta.env.VITE_USDC_MINT || undefined,
   VITE_RELAYER_PUBKEY: import.meta.env.VITE_RELAYER_PUBKEY || undefined,
+  VITE_ENABLE_EMAIL_LOGIN: import.meta.env.VITE_ENABLE_EMAIL_LOGIN || undefined,
+  VITE_PRIVY_APP_ID: import.meta.env.VITE_PRIVY_APP_ID || undefined,
+  VITE_PRIVY_CLIENT_ID: import.meta.env.VITE_PRIVY_CLIENT_ID || undefined,
 })
 
@@ -42,4 +49,8 @@ export const env = {
   /** Batas demo, sama dengan program: 100 USDC. */
   maxAmountBase: 100_000_000n,
+  /** Stretch: true hanya bila flag nyala DAN app id Privy terisi. */
+  emailLogin: raw.VITE_ENABLE_EMAIL_LOGIN === 'true' && raw.VITE_PRIVY_APP_ID !== '',
+  privyAppId: raw.VITE_PRIVY_APP_ID,
+  privyClientId: raw.VITE_PRIVY_CLIENT_ID || undefined,
 } as const
```

#### `src/vite-env.d.ts` (tambahan)

```
@@ -6,4 +6,7 @@ interface ImportMetaEnv {
   readonly VITE_USDC_MINT: string
   readonly VITE_RELAYER_PUBKEY: string
+  readonly VITE_ENABLE_EMAIL_LOGIN?: string
+  readonly VITE_PRIVY_APP_ID?: string
+  readonly VITE_PRIVY_CLIENT_ID?: string
 }
```

#### `src/components/EmailLoginButton.tsx` (baru)

```
import { EMAIL_LOGIN_FLAG, useEmailLogin } from '../lib/emailLogin'
import { env } from '../lib/env'
import { useT } from '../i18n'
import { Button } from './ui'

/**
 * Tombol "Continue with email" di layar Connect.
 * Tidak dirender sama sekali bila flag mati. Bila flag nyala tapi Privy belum siap,
 * tombol tampil dengan status loading.
 */
export function EmailLoginButton() {
  const { t } = useT()
  const start = useEmailLogin((s) => s.start)
  const busy = useEmailLogin((s) => s.busy)
  if (!EMAIL_LOGIN_FLAG || !env.emailLogin) return null
  return (
    <Button variant="secondary" loading={!start || busy} onClick={() => start?.()}>
      {t('common.continueWithEmail')}
    </Button>
  )
}
```

#### `src/i18n/common.ts` (tambahan kunci i18n EN dan ID)

```
@@ -15,4 +15,5 @@ const en = {
   'common.loading': 'Loading…',
   'common.processing': 'Processing…',
+  'common.continueWithEmail': 'Continue with email',
   'common.retry': 'Try again',
   'common.devnet': 'Devnet',
@@ -56,4 +57,5 @@ const id: Record<keyof typeof en, string> = {
   'common.loading': 'Memuat…',
   'common.processing': 'Memproses…',
+  'common.continueWithEmail': 'Lanjut dengan email',
   'common.retry': 'Coba lagi',
   'common.devnet': 'Devnet',
```

### Tampilan di layar Connect

Pemilik layar Connect cukup menaruh `<EmailLoginButton />` di bawah tombol wallet (Phantom, Solflare). Contoh penempatan (dipakai di scratch untuk uji build):

```
import { EmailLoginButton } from '../components/EmailLoginButton'

// di dalam JSX layar Connect, setelah tombol wallet:
<EmailLoginButton />
```

Perilakunya:

- Flag mati: komponen mengembalikan `null`. Layar Connect sama seperti sekarang.
- Flag nyala, Privy belum siap: tombol `secondary` tampil dengan teks "Processing…" dan nonaktif.
- Flag nyala, Privy siap: teks "Continue with email" (ID: "Lanjut dengan email"). Klik membuka modal Privy: isi email, isi kode OTP, Privy membuat wallet Solana. Setelah itu `useWallet().connected` menjadi `true` dan logika redirect yang sudah ada di Connect (misalnya ke `/`) jalan seperti biasa.
- Wallet "Privy" juga akan muncul di modal wallet-adapter sebagai wallet terpasang. Bila tidak diinginkan, filter `wallets` dengan `w.adapter.name !== 'Privy'` di daftar wallet layar Connect.

### Estimasi waktu

| Langkah | Waktu |
| --- | --- |
| Setup dashboard Privy, isi env lokal | 20 menit |
| `bun add` dan salin 4 file baru + 3 perubahan kecil | 20 menit |
| Pasang tombol di layar Connect | 15 menit |
| Uji di devnet: login email, airdrop SOL, isi USDC devnet, buat transfer, refund | 45 menit |
| Tambah env di Vercel, origin production, redeploy, uji ulang | 20 menit |
| Cadangan untuk masalah | 30 menit |
| **Total** | **sekitar 2,5 jam** |

### Risiko

1. **Wallet baru kosong.** Wallet email belum punya SOL untuk fee dan belum punya USDC devnet. Untuk demo, siapkan langkah airdrop SOL devnet dan faucet USDC devnet ke alamat itu, atau login dengan wallet email yang sudah diisi sebelum demo. Penerima tidak terdampak karena klaim lewat relayer.
2. **Pemilihan chain dari URL RPC.** wallet-adapter memilih chain dari `connection.rpcEndpoint` dengan regex `\bdevnet\b`. `https://api.devnet.solana.com` aman. Bila `VITE_SOLANA_RPC_URL` diganti ke RPC yang URL-nya tidak memuat kata `devnet`, adapter akan meminta `solana:mainnet` dan transaksi gagal. Pakai URL RPC yang memuat kata `devnet`.
3. **Batas rate OTP.** Email biasa: 5 request per 5 menit. Saat latihan demo berulang kali, pakai test account (10 request per 10 detik) agar tidak terkunci.
4. **Allowed origins.** `*.vercel.app` ditolak Privy. URL preview Vercel tidak bisa login. Demo harus di domain production yang sudah didaftarkan.
5. **Modal konfirmasi Privy.** Setiap transaksi memunculkan modal konfirmasi Privy (mengikuti setelan dashboard). Ini satu langkah tambahan dibanding Phantom. Bisa dimatikan dengan `embeddedWallets.showWalletUIs: false`, tapi pengguna lalu tidak melihat detail transaksi.
6. **Reload halaman.** wallet-adapter menyimpan nama wallet "Privy" di localStorage. Saat reload, wallet Privy baru terdaftar setelah chunk Privy dimuat dan sesi dipulihkan, jadi status connected muncul beberapa detik lebih lambat dibanding Phantom. `AppShell` yang mengarahkan ke `/welcome` saat tanpa wallet bisa terpicu lebih dulu. Uji alur ini.
7. **Ukuran bundle.** Chunk Privy sekitar 1,1 MB mentah (sekitar 344 KB gzip) dimuat setelah halaman tampil. Bundle awal tidak berubah.
8. **Kesesuaian versi.** Kombinasi ini lulus `tsc -b` dan `vite build`, tetapi alur login dan signing belum diuji di browser karena butuh App ID asli. Uji manual di devnet tetap wajib.
9. **Free tier.** 0 sampai 499 MAU. Cukup untuk juri dan demo. Bila mendekati batas, matikan flag.

### Rollback

1. Set `VITE_ENABLE_EMAIL_LOGIN=false` (atau hapus) di Vercel dan `.env.local`, lalu redeploy. Vite membuang `import()` Privy, tombol email tidak dirender, dan `dist` kembali sama dengan baseline (sudah diuji: 17 file aset, sama dengan tanpa fitur).
2. Pengguna yang tersisa dengan `walletName = "Privy"` di localStorage akan gagal autoConnect satu kali lalu tampil tanpa wallet. Mereka cukup pilih Phantom atau Solflare.
3. Bila ingin bersih total: `bun remove @privy-io/react-auth @solana/kit @solana-program/system @solana-program/token @solana-program/memo @wallet-standard/app`, hapus `src/lib/emailWallet.tsx`, `src/lib/emailLogin.ts`, `src/components/EmailLoginButton.tsx`, dan kembalikan `providers.tsx`.

### Hasil verifikasi di salinan terpisah

- `bun run build` dengan flag mati: lulus. 17 file aset, bundle utama 916 KB (281 KB gzip), baseline 915 KB.
- `VITE_ENABLE_EMAIL_LOGIN=true VITE_PRIVY_APP_ID=placeholder-app-id bun run build`: lulus. 343 file aset; bundle awal sekitar 903 KB (277 KB gzip); chunk Privy yang dimuat lazy sekitar 1,1 MB (344 KB gzip).
- `bun run test`: 12 tes lulus (termasuk tes kelengkapan kunci i18n EN dan ID). `bun run lint`: hanya 2 peringatan lama yang sudah ada sebelumnya.

### Sumber yang dibaca

- Privy, Solana standard wallets: <https://docs.privy.io/recipes/solana/standard-wallets.md>
- Privy, getting started dengan Solana: <https://docs.privy.io/recipes/solana/getting-started-with-privy-and-solana.md>
- Privy, konfigurasi jaringan Solana: <https://docs.privy.io/basics/react/advanced/configuring-solana-networks.md>
- Privy, allowed domains: <https://docs.privy.io/recipes/dashboard/allowed-domains.md>
- Privy, login email: <https://docs.privy.io/authentication/user-authentication/login-methods/email.md>
- Privy, test accounts dan rate limit: <https://docs.privy.io/recipes/using-test-accounts.md>
- Privy, harga: <https://privy.io/pricing>
- Web3Auth (MetaMask Embedded Wallets), React SDK: <https://docs.metamask.com/embedded-wallets/sdk/react/>
- Web3Auth, Solana React: <https://docs.metamask.com/embedded-wallets/connect-blockchain/solana/react/>
- Web3Auth, harga: <https://metamask.com/developer/embedded-wallets>
- Dynamic, React quickstart: <https://www.dynamic.xyz/docs/react/reference/quickstart.md>
- Dynamic, embedded wallet setup: <https://www.dynamic.xyz/docs/react/wallets/embedded-wallets/mpc/setup.md>
- Dynamic, harga: <https://www.fireblocks.com/dynamic-pricing>
- Phantom Connect: <https://docs.phantom.com/phantom-connect.md>
- Versi npm: <https://registry.npmjs.org/>/latest (dicek 14 Des 2026)
