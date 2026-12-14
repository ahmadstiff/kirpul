# Kirpul: source of truth

Dec 14, 2026 · @danu

Kirpul (Kirim Pulang) mengirim USDC di Solana ke keluarga lewat link klaim, dengan nilai dalam rupiah dan pilihan exchange lokal paling untung untuk mencairkannya. Target submission ke track Consumer Apps di Long Tail, paling lambat Dec 16, 2026 pukul 06:59 WIB.

Dokumen ini punya tujuh tab. Tab ini berisi ringkasan, desain, stack, arsitektur, dan jadwal. Kode lengkap ada di Setup dan frontend (instalasi Bun, konfigurasi, design token, i18n, library, store, hooks, status transaksi), Layar pengirim, Layar penerima, Backend (Hono, CoinGecko, relayer klaim), Program escrow (Anchor 1.2.2, USDC dan USDT), dan Login email (opsional).

Semua kode di tab-tab itu disalin dari repo `hackathon-longtail/kirpul` di project files, hasil tiga thread kode (program, backend, frontend), bukan dari `kirpul-scaffold`. Dicek 14 Des 2026 malam: `bun run build`, `bun run test` (14 file, 82 tes), `bun run test:api` (4 file, 79 tes), `bun run typecheck:api`, `bunx oxlint` (0 error, 6 peringatan), dan `cargo check --tests`. 16 tes program lolos `anchor test` di thread program, tapi tidak bisa diulang di sini karena butuh hasil `anchor build`. Yang belum dicek: deploy devnet, deploy Vercel, wallet asli, kamera, dan tampilan di perangkat.

## Ringkasan

Kirpul adalah aplikasi web untuk pekerja dan pelajar Indonesia di luar negeri yang mengirim uang ke keluarga. Pengirim memasukkan jumlah dalam mata uang lokalnya, Kirpul menunjukkan berapa rupiah yang sampai, lalu mengirim USDC di Solana ke escrow. Keluarga menerima link klaim, melihat nilainya dalam rupiah, dan diberi tahu exchange lokal dengan kurs USDC ke IDR terbaik hari ini.

- **Pengguna:** pengirim (PMI di Hong Kong, Taiwan, Malaysia, Singapura, Korea, Arab Saudi) dan penerima (keluarga di Indonesia yang belum tentu paham kripto).
- **Track:** Consumer Apps. Satu proyek hanya boleh didaftarkan ke satu track.
- **Aturan wajib:** produk jalan sungguhan di Solana, bukan recipe Builder Kit yang diganti tampilan; tidak ada API key yang bocor; setiap layar berisi data CoinGecko memuat atribusi "Data by CoinGecko API".
- **Kriteria juri:** usefulness, data CoinGecko menggerakkan produk, eksekusi end to end, integrasi Solana, desain dan demo, serta bisa dipakai orang awam kripto tanpa dibantu.
- **Isi submission:** link app live, repo GitHub publik, video demo maksimal 3 menit, README dengan langkah setup, .env.example tanpa key asli, penjelasan pemakaian CoinGecko dan Solana, 2 sampai 4 screenshot.

## Scope MVP

MVP berjalan di devnet dengan USDC devnet dan harga dari CoinGecko mainnet. Hal ini ditulis jelas di README dan di footer aplikasi.

**Masuk MVP:**

1. **Dua token:** USDC dan USDT di devnet. Saldo, kurs, dan nilai rupiah tampil per token.
2. **Kalkulator kirim:** pilih token, masukkan jumlah, lalu tampil rupiah yang diterima keluarga dan kurs saat ini.
3. **Kirim lewat link (escrow):** hubungkan wallet (Phantom, Solflare, atau Backpack), isi nama penerima, pilih masa link 1, 3, 7, atau 30 hari, tanda tangan satu transaksi, lalu dapat link klaim dan QR.
4. **Kirim langsung ke wallet:** tempel alamat Solana atau scan QR, lalu kirim tanpa escrow.
5. **Status transaksi:** sheet progres dari tanda tangan sampai konfirmasi, dengan retry yang aman, plus skeleton saat data dimuat.
6. **Halaman klaim:** tanpa login dan tanpa install. Menampilkan nilai rupiah saat ini, pengirim, dan pesan. Klaim ke alamat Solana mana pun (bisa scan QR), fee SOL dibayar relayer.
7. **Rekomendasi cair:** daftar exchange dengan pasangan USDC/IDR atau USDT/IDR, diurutkan dari rupiah terbanyak, beserta spread, volume 24 jam, dan trust score.
8. **Activity, analytics, dan refund:** status tiap kiriman, grafik 30 hari USDC/IDR, dan refund untuk link yang tidak diklaim sampai batas waktu.
9. **Bahasa EN/ID dan atribusi:** pilihan bahasa di Profile, dan "Data by CoinGecko API" di setiap layar yang menampilkan harga.

**Tidak masuk MVP:**

- On-ramp dan off-ramp fiat, KYC, dan integrasi API exchange.
- Notifikasi otomatis lewat WhatsApp atau SMS. Pengirim membagikan link sendiri lewat tombol share.
- Token selain USDC dan USDT, mainnet, dan aplikasi mobile native.
- Login email. Kodenya sudah disiapkan di tab Login email (opsional), tapi hanya dipasang bila waktu cukup (keputusan 15 Des 15.00).
- Perbandingan biaya dengan layanan remitansi lain, karena datanya tidak live.

## Alur pengguna

Pengirim butuh wallet, penerima tidak. Penerima cukup membuka link di HP.

**Pengirim:**

1. Buka Kirpul dan hubungkan wallet. Home menampilkan total saldo (USD dan rupiah), aksi Send, Claim link (membuka link klaim yang diterima), dan Top up, kartu promo, kiriman yang menunggu diklaim, dan aktivitas terbaru.
2. Tekan Send, lalu pilih token USDC atau USDT (`/send`).
3. Pilih tujuan lewat tab di atas layar. Claim link untuk keluarga tanpa wallet (`/send/recipient`, isi nama penerima), atau Wallet address (`/send/address`: tempel alamat, scan QR di `/send/scan`, atau pilih alamat terakhir).
4. Masukkan jumlah dengan keypad (`/send/amount`). Nilai rupiah dan kurs ikut tampil.
5. Cek di layar Review (`/send/review`), pilih masa link (default 7 hari), lalu tanda tangan. Sheet progres menunjukkan tiap tahap.
6. Mode link: bagikan link klaim lewat tombol share atau QR (`/send/share/:pda`). Mode wallet: sheet progres menampilkan link Explorer, lalu app kembali ke Home. Tidak ada layar selesai terpisah.
7. Pantau status di Activity, dan refund kalau link tidak diklaim sampai batas waktu.

**Penerima:**

1. Buka link klaim di browser HP.
2. Lihat kartu klaim: jumlah USDC atau USDT, nilai rupiah saat ini, nama pengirim, dan pesannya.
3. Lihat tempat cair terbaik hari ini dan langkah singkat mencairkannya.
4. Pilih tujuan: alamat deposit Solana dari akun exchange atau wallet sendiri. Alamat bisa ditempel atau di-scan dari QR.
5. Tekan Klaim. Relayer membayar fee, dan token masuk ke alamat tujuan.
6. Lihat halaman sukses dengan link ke Explorer, lalu kirim ucapan terima kasih lewat WhatsApp.

## Desain

Desain final ada di [Desain Kirpul](https://claude.ai/artifact/NDCNqBepwe9rw8RmAsPBmP): 17 layar mobile (frame 390 x 844), 3 halaman desktop (1440), dan papan design system. Mobile first. Konten mobile dibatasi 480 px, desktop memakai sidebar 240 px dan konten maksimal 1200 px. Angka di desain adalah contoh; angka asli datang dari CoinGecko lewat `/api`. Referensi gaya: Nixtio Mobile Banking, Wise, TipLink.

### Design token

| Token | Nilai | Dipakai untuk |
| --- | --- | --- |
| `yellow` | #EBF441 | Aksen utama: kartu klaim, ikon di tombol Send, chip Best |
| `ink` | #111814 | Teks utama, tombol utama, tombol Send di navbar |
| `ink-2` | #3D4A44 | Teks kedua |
| `muted` | #66726C | Label, meta, footer |
| `green` | #25473C | Kartu saldo, latar gelap |
| `green-mid` | #478B79 | Grafik, fokus |
| `mint` | #ACD0BF | Ilustrasi, aksen lembut |
| `mint-soft` | #E2EFE8 | Chip Claimed, latar info |
| `mint-wash` | #DCEAE3 | Gradien latar halaman, theme-color |
| `ground` | #F6F7F7 | Latar halaman |
| `line` | #E4E9E7 | Garis dan border |
| `track` | #F0F3F2 | Track progres, skeleton |
| `positive` | #2B7A3B | Angka naik |
| `negative` | #B3261E, soft #FBE3E1 | Error, chip Expired |
| `warn-soft` | #FCEFD6, teks #7E4C00 | Chip Waiting, kotak peringatan |

Font Plus Jakarta Sans untuk semua teks dan JetBrains Mono untuk alamat dan kode. Semua angka memakai `tabular-nums`.

| Gaya | Ukuran / tebal | Dipakai untuk |
| --- | --- | --- |
| Saldo | 40 / 700 | "$1,284.50" |
| Judul layar | 30 / 700 | "Choose a token" |
| Judul bagian | 17 / 700 | "Latest activity" |
| Tombol | 16 / 700 | Tombol, nama |
| Body | 15 / 400 | Paragraf |
| Meta | 12 / 600 | Chip, label kecil |

Tombol, chip, dan navbar berbentuk pil. Radius baris 18 px, kartu 24 px, frame 30 px. Bayangan berwarna hijau tipis. Navbar mengambang: pil radius 28, tinggi 72 px, tombol Send di tengah berupa lingkaran ink 60 px dengan ikon kuning. Semua token ada sebagai blok `@theme` Tailwind v4 di tab Setup dan frontend (`src/index.css`).

Logo: rumah dengan panah masuk, tile ink dan rumah kuning. File ada di project files `hackathon-longtail/kirpul-brand/` dan sudah disalin ke `public/brand/` (logo dan mark), plus `public/favicon.svg`, `public/apple-touch-icon.png`, dan ikon PWA `kirpul-icon-192.png` dan `kirpul-icon-512.png`. Logo exchange Indodax, Tokocrypto, dan Reku sudah berupa PNG di `public/exchanges/`. Logo USDT ada di `public/tokens/usdt.png`.

Bahasa UI Inggris dengan pilihan EN/ID di Profile (dan di sidebar desktop). Modul i18n dibuat sendiri tanpa library; pilihan bahasa disimpan di perangkat. Teks "Data by CoinGecko API · Solana Devnet" wajib tampil di setiap layar yang menampilkan harga.

### Layar dan route

| No | Layar | Route | Catatan |
| --- | --- | --- | --- |
| 1 | Welcome | `/welcome` | Ilustrasi SVG, masuk, "I have a claim link" |
| 2 | Connect wallet | `/connect` | Phantom, Solflare, Backpack; tombol email selalu "Soon" (belum dibangun) |
| 3 | Home | `/` | Total saldo tanpa kurs, aksi Send, Claim link, Top up, kartu promo, menunggu diklaim, aktivitas terbaru |
| 4 | Choose token | `/send` | USDC dan USDT dengan saldo dan nilai rupiah |
| 5 | Send to: claim link | `/send/recipient` | Nama penerima, untuk keluarga tanpa wallet |
| 6 | Send to: wallet address | `/send/address` | Alamat Solana, alamat terakhir, menolak alamat sendiri |
| 7 | Scan QR | `/send/scan`, sheet di layar 16 | Kamera (jsqr), plus unggah gambar QR |
| 8 | Enter amount | `/send/amount` | Keypad, Max, nilai rupiah, kurs |
| 9 | Review | `/send/review` | Satu-satunya layar yang mengirim transaksi; masa link 1, 3, 7, 30 hari |
| 10 | Share claim link | `/send/share/:pda` | QR dan tombol bagikan |
| 11 | Activity | `/activity` | Filter All, Waiting, Claimed, Refunded (kirim ke wallet masuk Claimed); refund |
| 12 | Analytics | `/analytics` | Per bulan, kurs rata-rata, per penerima, hemat dibanding biaya bank 6,5% |
| 13 | Profile dan bahasa | `/profile` | Nama, asal, EN/ID, putuskan wallet |
| 14 | Claim | `/c/:pda` | Kartu klaim kuning, tempat cair terbaik, "Network fee paid by Kirpul" |
| 15 | Where to cash out | `/c/:pda/cashout` | Exchange diurutkan dari rupiah terbanyak |
| 16 | Destination | `/c/:pda/destination` | Alamat deposit exchange atau wallet, scan QR, klaim gasless |
| 17 | Money arrived | `/c/:pda/success` | Link Explorer, terima kasih lewat WhatsApp |
| - | Not found | `*` | Route lain |

Desktop: Home dengan grafik 30 hari, Analytics dengan grafik, Claim dan cairkan dengan tabel exchange di kolom kanan.

### Status transaksi dan loading

Setiap transaksi (kirim lewat link, kirim ke wallet, klaim, refund) menampilkan sheet progres (`TxProgress`): bottom sheet di mobile, dialog di desktop.

| Tahap (`TxStage`) | Teks EN | Teks ID |
| --- | --- | --- |
| `signing` | Confirm in your wallet. Approve the transaction in {wallet}. | Konfirmasi di wallet. Setujui transaksi di {wallet}. |
| `sending` | Sending to Solana. Your transaction is on its way. | Mengirim ke Solana. Transaksi sedang dikirim. |
| `confirming` | Confirming, dengan link View on Solana Explorer | Menunggu konfirmasi, dengan link Lihat di Solana Explorer |
| `success` | Done. Your transaction is confirmed. | Berhasil. Transaksi sudah terkonfirmasi. |
| `rejected` | You cancelled the request. Nothing was sent. Tombol Try again | Permintaan dibatalkan. Tidak ada yang terkirim. Tombol Coba lagi |
| `expired` | The request timed out. Nothing was sent. Try again. | Waktu permintaan habis. Tidak ada yang terkirim. Coba lagi. |
| `failed` | Something went wrong. The transaction did not go through. | Ada yang salah. Transaksi tidak berhasil. |

Saldo, daftar aktivitas, kartu dan grafik analitik, serta kartu klaim memakai skeleton saat data dimuat. Rincian per tahap ada di tab Setup dan frontend.

## Tech stack

Sebagian besar stack sama dengan yang kamu pakai sehari-hari. Yang baru hanya bagian Solana: Anchor menggantikan Foundry, web3.js menggantikan viem, dan wallet adapter menggantikan wagmi.

| Lapisan | Paket | Versi dipin | Catatan |
| --- | --- | --- | --- |
| Runtime dan package manager | Bun | 1.4.x (lokal 1.4.4) | `bun install`, `bun create vite`, `bun run`. Vercel: `"bunVersion": "1.4.x"` (Beta) |
| Build tool | vite, create-vite | 8.4.2, 9.4.0 | Template `react-ts` |
| UI | react, react-dom | 19.3.1 | Plugin `@vitejs/plugin-react` 6.3.1 |
| Bahasa | typescript | 7.0.2 | `tsc -b` di build |
| Styling | tailwindcss, @tailwindcss/vite | 4.3.5 | Token desain di blok `@theme` |
| Data server state | @tanstack/react-query (+ devtools) | 5.108.7 | Caching dan invalidasi setelah mutasi |
| State lokal | zustand | 5.1.0 | `persist` ke localStorage |
| Routing | react-router | 8.5.4 | Route di bagian Desain |
| Grafik | recharts | 3.11.3 | Analytics |
| QR | qrcode.react, jsqr | 4.2.0, 1.4.0 | qrcode.react untuk layar Bagikan link, jsqr untuk scan kamera dan unggah gambar |
| Solana | @solana/web3.js | 1.99.0 | Tag "latest" di npm adalah 3.2.1. Jangan dipakai: Anchor dan wallet-adapter masih butuh v1 |
| Token | @solana/spl-token | 0.4.15 | ATA, transferChecked |
| Klien program | @anchor-lang/core | 1.2.2 | Pengganti @coral-xyz/anchor di Anchor 1.x |
| Wallet | @solana/wallet-adapter-react / -react-ui / -base | 0.15.40 / 0.9.40 / 0.9.28 | Devnet. -react-ui terpasang tapi tidak dipakai, karena layar Connect dibuat sendiri |
| Wallet | -phantom / -solflare | 0.9.30 / 0.6.34 | Tidak memakai -wallets 0.19.40 karena menarik 36 adapter (845 MB) |
| Polyfill | vite-plugin-node-polyfills | 0.28.0 | Buffer, process, crypto untuk web3.js v1 |
| Encoding | bs58, tweetnacl | 6.0.0, 1.0.3 | Seed klaim dan tanda tangan |
| Backend | hono | 5.0.3 | `Bun.serve({ fetch: app.fetch })` |
| Validasi | zod, @hono/zod-validator | 4.6.7, 0.9.1 | Env dan query |
| Test JS | vitest | 5.1.2 | Frontend dan backend terpisah konfigurasinya |
| Lint | oxlint | 1.97.0 | `bun run lint`, aturan di `.oxlintrc.json` |
| Tipe | @types/node, @types/bun, @types/bn.js, @types/react, @types/react-dom | 26.6.12, 1.4.5, 5.2.0, 19.3.3, 19.3.0 | `@types/node` wajib dipin, kalau tidak terpasang versi 12 |
| Program | anchor-lang, anchor-spl (crate) | 1.2.2 | Feature `init-if-needed`; feature `mainnet` mengganti daftar mint |
| Program CLI | anchor-cli via avm | 1.2.2 | avm dari github.com/otter-sec/anchor |
| Solana CLI | Agave | 4.1.2 | Platform tools v1.57, output SBPF v3 |
| Rust | rustc | 1.89.0 | Dipin oleh `anchor/rust-toolchain.toml` |
| Test program | litesvm (dev-dependency) | 0.15.0 | 16 tes Rust lewat `anchor test`; `Cargo.lock` wajib di-commit |
| Data harga | CoinGecko Demo API | v3 | 100 panggilan per menit, 10.000 kredit per bulan |
| RPC | Helius devnet (server), RPC publik devnet (browser) |  | Kunci Helius hanya di server |
| Hosting | Vercel |  | Vite statis + satu fungsi Bun di `api/server.ts` |

Tambahan di v3:

| Bagian | Paket | Versi | Catatan |
| --- | --- | --- | --- |
| i18n | modul sendiri (`src/lib/i18n.ts`, `src/i18n/*`) | - | EN/ID, kamus bertipe |
| Scan dan decoder QR | jsqr | 1.4.0 | Dipakai `useQrScanner` untuk kamera dan unggah gambar QR; kamera butuh HTTPS |
| Login email (opsional) | @privy-io/react-auth | 3.53.1 | Tidak dipasang; lihat tab Login email (opsional) |

### Struktur repo

Satu repo. Root adalah app Vite yang dideploy ke Vercel. Repo yang dipakai tim ada di project files `hackathon-longtail/kirpul` (pembagian kerja di `COORDINATION.md`). Folder `anchor/.keys/` berisi kunci devnet (deployer, program, mint USDT uji), sudah di-gitignore, dan tidak boleh di-commit atau dibagikan.

```text
kirpul/
  .env.example  .gitignore  .oxlintrc.json  README.md  COORDINATION.md
  package.json  bun.lock  index.html  vite.config.ts  vercel.json
  tsconfig.json  tsconfig.app.json  tsconfig.node.json  tsconfig.server.json  vitest.server.config.ts
  public/            favicon.svg, apple-touch-icon.png, kirpul-icon-192/512.png, icons.svg,
                     brand/ (logo), exchanges/ (indodax, tokocrypto, reku), tokens/usdt.png
  src/
    main.tsx  providers.tsx  router.tsx  index.css  vite-env.d.ts
    i18n/            common, tokenSelect, welcome, connect, home, send, activity, analytics,
                     profile, claim, claimFlow, claimErrors
    lib/             api, env, format, i18n, link, program, queryKeys, tokens, txStage, useTxMutation (+ test)
    stores/          claim, draft, onboarding, sent (+ test)
    hooks/           useActivity, useAnalytics, useBalance, useCashout, useChart, useClaim, useClaimLink,
                     useCreateTransfer, useDirectTransfer, usePortfolio, usePrices, useProgram,
                     useQrScanner, useQuote, useRefund, useTokenBalances, useTransfer, useTransfers
    components/      AppShell, BottomNav, Brand, Icon, Sidebar, TokenSelect, TransferRow, TxProgress, ui
      home/ send/ activity/ analytics/ profile/ connect/ claim/
    routes/          Welcome, Connect, Home, SendToken, SendRecipient, SendAddress, SendScan, SendAmount,
                     SendReview, SendShare, Activity, Analytics, Profile, Claim, ClaimCashout,
                     ClaimDestination, ClaimSuccess, NotFound
    idl/             kirpul_escrow.json, kirpul_escrow.ts (dari bun run idl:copy)
  api/server.ts      satu Vercel Function (Bun)
  server/            app.ts, env.ts, dev.ts, vercel-path.ts, README.md
    lib/             chain, coingecko, rate-limit, relay
    routes/          prices, chart, cashout, chain (portfolio, analytics), relay, shared
    test/            chain, coingecko, relay, routes (+ fixtures/)
  anchor/            Anchor.toml, Cargo.toml, Cargo.lock, rust-toolchain.toml, .gitignore
    programs/kirpul_escrow/src/lib.rs, tests/test_kirpul_escrow.rs
    scripts/         deploy-devnet.sh, mint-usdt.sh
    .keys/           kunci devnet, gitignored, jangan di-commit
```

### Instalasi cepat dengan Bun

Urutan ringkas. Perintah lengkap ada di tab Setup dan frontend, Backend, dan Program escrow.

```bash
# 0. Toolchain (sekali)
curl -fsSL https://bun.sh/install | bash              # Bun 1.4.x
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
sh -c "$(curl -sSfL https://release.anza.xyz/v4.1.2/install)"
cargo install avm --git https://github.com/otter-sec/anchor --locked
avm install 1.2.2 && avm use 1.2.2

# 1. App: salin repo hackathon-longtail/kirpul dari project files, lalu
cd kirpul
bun install
# (dari nol, paket yang sama:)
# bun add --exact @anchor-lang/core@1.2.2 @hono/zod-validator@0.9.1 @solana/spl-token@0.4.15 \
#   @solana/wallet-adapter-base@0.9.28 @solana/wallet-adapter-phantom@0.9.30 @solana/wallet-adapter-react@0.15.40 \
#   @solana/wallet-adapter-react-ui@0.9.40 @solana/wallet-adapter-solflare@0.6.34 @solana/web3.js@1.99.0 \
#   @tanstack/react-query@5.108.7 bs58@6.0.0 hono@5.0.3 jsqr@1.4.0 qrcode.react@4.2.0 react@19.3.1 react-dom@19.3.1 \
#   react-router@8.5.4 recharts@3.11.3 tweetnacl@1.0.3 zod@4.6.7 zustand@5.1.0
# bun add -d --exact @tailwindcss/vite@4.3.5 @tanstack/react-query-devtools@5.108.7 @types/bn.js@5.2.0 @types/bun@1.4.5 \
#   @types/node@26.6.12 @types/react@19.3.3 @types/react-dom@19.3.0 @vitejs/plugin-react@6.3.1 oxlint@1.97.0 \
#   tailwindcss@4.3.5 typescript@7.0.2 vite@8.4.2 vite-plugin-node-polyfills@0.28.0 vitest@5.1.2

# 2. Env lokal (program id dan mint USDT uji sudah terisi)
cp .env.example .env.local

# 3. Jalan
bun run dev:all          # Vite :5173 + Hono :8787
bun run test && bun run test:api && bun run build && bun run lint

# 4. Program: build, tes, deploy devnet, buat mint USDT uji bila belum ada
cd anchor && bash scripts/deploy-devnet.sh
bash scripts/mint-usdt.sh <alamat_wallet_demo> 100
cd .. && bun run idl:copy
```

Daftar `bun add --exact` yang persis, termasuk paket QR, ada di tab Setup dan frontend. Kalau berbeda dengan blok di atas, ikuti tab itu.

### Env

| Variabel | Di mana | Contoh atau sumber | Rahasia? |
| --- | --- | --- | --- |
| `CG_DEMO_API_KEY` | Server | Dashboard CoinGecko, akun Demo | Ya |
| `RELAYER_SECRET_KEY` | Server | bs58 64 byte dari `solana-keygen new -o relayer.json` | Ya |
| `HELIUS_RPC_URL` | Server | `https://devnet.helius-rpc.com/?api-key=...` | Ya |
| `PROGRAM_ID` | Server | `GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN` (sudah di `.env.example`) | Tidak |
| `USDC_MINT` | Server | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` | Tidak |
| `USDT_MINT` | Server | `9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L` (opsional; kosong = hanya USDC) | Tidak |
| `VITE_SOLANA_RPC_URL` | Browser | `https://api.devnet.solana.com` | Tidak |
| `VITE_PROGRAM_ID` | Browser | sama dengan `PROGRAM_ID` | Tidak |
| `VITE_USDC_MINT` | Browser | sama dengan `USDC_MINT` | Tidak |
| `VITE_USDT_MINT` | Browser | sama dengan `USDT_MINT`; kosong = USDT tampil tidak aktif | Tidak |
| `VITE_RELAYER_PUBKEY` | Browser | `solana address -k relayer.json` | Tidak |

Env baru di v3:

| Nama | Dipakai di | Isi |
| --- | --- | --- |
| `VITE_USDT_MINT` | browser | `9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L`, mint USDT uji tim, sama dengan `USDT_MINT` di lib.rs |
| `USDT_MINT` | server | Sama dengan `VITE_USDT_MINT`; relay dan saldo hanya menerima USDC\_MINT, plus USDT\_MINT bila diisi |
| (tidak ada flag login email) | browser | Repo kirpul belum punya `VITE_ENABLE_EMAIL_LOGIN`. Tombol email di Connect selalu tampil "Soon". Flag ini baru ditambahkan kalau login email dibangun |

Semua `VITE_*` ikut masuk bundle, jadi tidak boleh berisi rahasia. File `.env.local`, `relayer.json`, dan `anchor/target/deploy/*-keypair.json` masuk `.gitignore`. Jalankan `gitleaks detect` sebelum repo dibuka publik.

### Pola TanStack Query

Semua data dari server dan chain lewat TanStack Query. Cache di klien diatur dengan `staleTime` per key, tanpa library cache lain.

| Query key | Isi | staleTime | Refetch |
| --- | --- | --- | --- |
| `['prices', currency]` | Harga USDC dan USDT dalam mata uang lokal dan IDR | 60 detik | Tiap 60 detik |
| `['chart', 'idr', 30]` | Grafik 30 hari | 1 jam | Tidak |
| `['cashout', asset]` | Daftar exchange IDR untuk `usdc` atau `usdt` | 5 menit | Tidak |
| `['balance', owner, mint]` | Saldo token wallet per mint | 0 | Saat tab kembali aktif |
| `['portfolio', owner]` | Saldo USDC dan USDT dalam IDR untuk kartu saldo Home (`/api/portfolio`) | 30 detik | Saat tab kembali aktif |
| `['transfers', sender]` | Daftar kiriman pengirim dari chain | 30 detik | Saat tab kembali aktif |
| `['transfer', pda]` | Status satu kiriman | 10 detik | Tiap 10 detik selama status Open |

Setiap mutasi transaksi memakai satu helper. Helper ini menunggu transaksi terkonfirmasi, lalu invalidate key yang terdampak. Tombol tetap loading sampai refetch selesai, jadi saldo di layar langsung benar setelah tombol kembali aktif.

| Mutasi | Key yang di-invalidate |
| --- | --- |
| createTransfer | `['balance', sender, mint]`, `['transfers', sender]`, `['portfolio', sender]` |
| directTransfer (kirim ke wallet) | `['balance', sender, mint]`, `['portfolio', sender]` |
| claim | `['transfer', pda]`, `['balance', recipient, mint]` |
| refund | `['transfer', pda]`, `['transfers', sender]`, `['balance', sender, mint]`, `['portfolio', sender]` |

`useTxMutation` (kode lengkap di tab Setup dan frontend) membangun transaksi, meminta tanda tangan wallet, mengirim, lalu menunggu `confirmTransaction` sampai `confirmed`. Selama itu ia melaporkan tahap dari `src/lib/txStage.ts` (`signing`, `sending`, `confirming`, lalu `success`, `rejected`, `expired`, atau `failed`) dan signature, yang dipakai `TxProgress`. Setelah sukses, key dari mutasi itu ditambah `['portfolio', wallet]` di-invalidate. Tombol Try again di `TxProgress` menjalankan mutasi dari awal dengan blockhash baru; klaim lewat relay punya jalur sendiri di `useClaim`.

Di sisi server, respons `/api` diberi header `Cache-Control: s-maxage` sesuai kolom staleTime. CDN Vercel lalu memberi satu respons ke banyak pengguna, jadi kuota key Demo CoinGecko tidak cepat habis. Ini hanya header, bukan library cache tambahan.

## Arsitektur

*Diagram: USDC ditahan di program Solana sampai link diklaim (arsitektur Kirpul · 5 komponen, tanpa database)*

createTransfer dan refund ditandatangani wallet pengirim langsung dari browser. Klaim ditandatangani claim key dari link, lalu relayer di `/api/claim/relay` ikut menandatangani sebagai fee payer, jadi penerima tidak perlu punya SOL. Tidak ada database dan indexer: data kiriman dibaca dari chain, sedangkan nama dan pesan ikut di link.

## Program Solana

Program Anchor bernama `kirpul_escrow` dengan tiga instruksi. Siapa pun yang memegang link klaim bisa mengklaim, jadi link diperlakukan seperti uang tunai: jumlah dibatasi dan pengirim bisa refund setelah kedaluwarsa.

### Account

| Account | Isi | Seeds |
| --- | --- | --- |
| `Transfer` (PDA) | sender, claim\_pubkey, mint, amount (u64), created\_at, expires\_at, status (Open, Claimed, Refunded), bump | `"transfer"`, claim\_pubkey |
| Vault | Token account USDC milik PDA `Transfer` | ATA dari mint dan PDA `Transfer` |

### Instruksi

1. **create\_transfer(amount, expires\_at):** ditandatangani wallet pengirim. Cek amount lebih dari 0 dan tidak melebihi batas demo 100 USDC, lalu cek expires\_at antara 1 sampai 30 hari dari sekarang. Program membuat PDA dan vault, lalu memindahkan USDC dari ATA pengirim ke vault.
2. **claim:** ditandatangani claim key dari link, dengan relayer sebagai fee payer. Penerima bebas: wallet sendiri atau alamat deposit Solana di exchange. ATA penerima dibuat dengan `init_if_needed` dan dibayar relayer. Program cek status Open dan belum kedaluwarsa, mengirim isi vault ke penerima, menutup vault (rent kembali ke pengirim), lalu mengubah status jadi Claimed.
3. **refund:** ditandatangani pengirim. Program cek status Open dan waktu sudah melewati expires\_at, mengembalikan USDC ke pengirim, menutup vault, lalu mengubah status jadi Refunded.

PDA `Transfer` tidak ditutup setelah klaim atau refund, supaya status tetap tercatat dan klaim ganda otomatis ditolak.

### Error

`InvalidAmount` (6000), `AmountTooLarge` (6001, lebih dari 100 USDC/USDT), `InvalidExpiry` (6002), `InvalidMint` (6003), `NotOpen` (6004), `Expired` (6005), `NotExpired` (6006), `Unauthorized` (6007), `MintNotAllowed` (6008).

### Test minimal

- Klaim sukses dan saldo penerima bertambah
- Klaim kedua ditolak dengan `NotOpen`
- Klaim setelah kedaluwarsa ditolak dengan `Expired`
- Refund sebelum kedaluwarsa ditolak dengan `NotExpired`
- Refund oleh selain pengirim ditolak

Untuk demo, expires\_at bisa diset beberapa menit supaya refund bisa ditunjukkan di video.

Kode lengkap, test, dan langkah deploy ada di tab Program escrow, dan tab itu yang berlaku. Perubahan dari ringkasan di atas: error `InvalidMint` (6003, mint bukan 6 desimal atau tidak cocok dengan transfer) dan `MintNotAllowed` (6008, mint di luar daftar) ditambahkan; `vault` di claim dan refund memakai `UncheckedAccount` dengan constraint alamat ATA, supaya klaim kedua gagal dengan `NotOpen`, bukan `AccountNotInitialized`; refund membuat ATA pengirim bila belum ada (`init_if_needed`), jadi create memakai 9 akun, claim 11 akun, dan refund 8 akun; claim dengan keypair yang salah gagal di cek seeds (`ConstraintSeeds`, 2006).

Token kedua. Program menerima tepat dua mint: USDC devnet Circle (`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`) dan mint USDT uji milik tim (`9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L`, 6 desimal, SPL Token klasik). Daftarnya konstanta `USDC_MINT` dan `USDT_MINT` di lib.rs, dan feature `mainnet` menggantinya dengan mint mainnet. Mint di luar daftar ditolak `MintNotAllowed` (6008); desimal selain 6 ditolak `InvalidMint` (6003). Program id `GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN` sudah dipasang di lib.rs dan `.env.example`, tapi program belum terdeploy ke devnet. Akun mint USDT uji dibuat oleh `anchor/scripts/deploy-devnet.sh` kalau belum ada, dan `mint-usdt.sh` mencetak USDT uji ke wallet demo. Seed PDA tidak berubah. Kirim langsung ke alamat wallet tidak memakai program: cukup buat ATA penerima (idempotent) lalu `transferChecked`.

## Integrasi CoinGecko

Semua panggilan lewat server (`/api`), dengan key di env `CG_DEMO_API_KEY` dan header `x-cg-demo-api-key`. Base URL Demo plan adalah `https://api.coingecko.com/api/v3`. Batas akun Demo menurut halaman pricing dan docs CoinGecko (dicek 14 Des 2026): 100 panggilan per menit dan 10.000 kredit per bulan, dengan atribusi wajib.

| Endpoint | Dipakai untuk | Layar | Cache |
| --- | --- | --- | --- |
| `/simple/price?ids=usd-coin,tether&vs_currencies=idr,hkd,twd,myr,sgd,krw,sar,usd` | Konversi mata uang lokal ke USDC atau USDT lalu ke rupiah, juga nilai saldo portfolio | Home, Kirim, Klaim | 60 detik |
| `/coins/{usd-coin,tether}/market_chart?vs_currency=idr&days=7,30,90` | Grafik kurs, dan kurs saat kirim di Analytics (90 hari) | Home, Analytics | 1 jam |
| `/coins/{usd-coin,tether}/tickers?exchange_ids=indodax` dan `toko_crypto` | Pasangan IDR di exchange featured, dengan harga, volume, dan trust score | Klaim | 5 menit |
| `/coins/{usd-coin,tether}/tickers?page=1,2` | Semua exchange (`scope=all`) | Klaim | 5 menit |

Harga USDT diambil di panggilan `/simple/price` yang sama (`ids=usd-coin,tether`), jadi tidak menambah kredit. Tempat cair untuk USDT memakai `/api/cashout?asset=usdt` (coin id `tether`). Bila CoinGecko tidak mengirim data tether, field USDT bernilai null dan kirim USDT dijeda di UI, sementara USDC tetap jalan.

### Rumus yang ditampilkan

- USDC dikirim = nominal lokal dibagi harga USDC dalam mata uang lokal
- Perkiraan rupiah diterima = USDC dikirim dikali harga USDC dalam IDR
- Posisi hari ini = selisih harga IDR sekarang terhadap rata-rata 30 hari, dalam persen

### Aturan tampilan

- Angka rupiah selalu diberi label "perkiraan", karena harga di exchange bisa berbeda dari harga CoinGecko.
- Layar Kirim tidak memberi saran "tunggu" atau prediksi. Cukup tulis "Hari ini 1 USDC sekitar Rp X, 0,8% di atas rata-rata 30 hari".
- Ticker disaring ke target IDR, diurutkan berdasarkan volume, dan yang trust score-nya bukan hijau ditandai.
- Tulisan "Data by CoinGecko API" dengan link ada di setiap layar yang menampilkan data.
- Kalau CoinGecko gagal, tampilkan nilai cache terakhir dengan waktu "terakhir diperbarui".

## Backend dan indexer

**Backend: perlu, tapi kecil dan tanpa database.** Tiga hal tidak boleh ada di browser:

1. Key CoinGecko. Di Vite, semua yang dipakai frontend ikut ter-bundle dan bisa dibaca siapa saja. API key yang bocor membuat proyek tidak dinilai.
2. Secret key relayer, yang membayar fee klaim supaya penerima tidak perlu punya SOL.
3. Pengecekan transaksi klaim sebelum relayer ikut menandatangani.

**Indexer: tidak perlu.** Semua yang dibaca aplikasi bisa diambil langsung dari RPC:

- Status satu kiriman: baca akun PDA `Transfer` dengan `program.account.transfer.fetch(pda)`.
- Riwayat pengirim: `program.account.transfer.all([{ memcmp: { offset: 8, bytes: sender.toBase58() } }])`. Offset 8 karena field sender ada tepat setelah discriminator Anchor.
- Saldo USDC: `getTokenAccountBalance`.

Indexer, misalnya webhook Helius ke database, baru berguna kalau satu pengirim punya ribuan kiriman atau aplikasi butuh statistik lintas pengguna. Untuk demo devnet dua hari, indexer hanya menambah kerjaan tanpa menambah nilai di mata juri.

**Database: tidak pakai.** Data yang tadinya disimpan di Postgres dipindah ke tempat lain:

| Data | Disimpan di |
| --- | --- |
| Jumlah USDC, pengirim, status, waktu kedaluwarsa | Akun PDA di chain |
| Nama penerima dan pesan | Fragment link klaim, bersama secret: `/c/<pda>#k=<seed>&n=<penerima>&s=<pengirim>&o=<asal>&m=<pesan>` |
| Mata uang asal, nominal lokal, perkiraan rupiah | localStorage pengirim lewat Zustand `persist` |

Akibatnya, kalau pengirim membuka riwayat dari perangkat lain, yang tampil hanya jumlah USDC dan status, tanpa nominal lokal. Itu cukup untuk MVP. Fragment tidak pernah dikirim browser ke server, jadi secret, nama, dan pesan tidak tercatat di log mana pun.

### Endpoint

Semua endpoint ada di satu app Hono, tanpa state.

| Method dan path | Fungsi | Cache-Control |
| --- | --- | --- |
| `GET /api/health` | Cek path setelah rewrite Vercel | no-store |
| `GET /api/prices?currency=HKD` | Harga USDC dan USDT dalam mata uang lokal dan IDR (HKD, TWD, MYR, SGD, KRW, SAR, USD) | 60 detik |
| `GET /api/chart?days=30&asset=usdc` | Data USDC atau USDT per IDR, 7, 30, atau 90 hari | 1 jam |
| `GET /api/cashout?asset=usdc&scope=featured` | Exchange IDR dari tickers: featured (Indodax, Tokocrypto) atau all; Reku di `notListed` | 5 menit |
| `GET /api/portfolio?owner=` | Saldo USDC dan USDT satu wallet dalam IDR | no-store |
| `GET /api/analytics?sender=&months=6&tz=420` | Ringkasan kiriman satu pengirim dari akun Transfer di chain | no-store |
| `POST /api/claim/relay` | Terima transaksi klaim yang sudah ditandatangani claim key (maks 4 KB), cek, tandatangani sebagai fee payer, lalu kirim | no-store |

Bentuk request dan respons tiap endpoint, contoh `curl`, kode Hono lengkap, dan 79 test ada di tab Backend. Semua respons berisi data CoinGecko membawa `source: "CoinGecko API"` dan atribusi "Data provided by CoinGecko" dengan link https://www.coingecko.com. Kode error 400: `INVALID_CURRENCY`, `INVALID_DAYS`, `INVALID_ASSET`, `INVALID_SCOPE`, `INVALID_OWNER`, `INVALID_SENDER`, `INVALID_MONTHS`, `INVALID_TZ`, `INVALID_BODY`, `INVALID_TX`, `WRONG_FEE_PAYER`, `FORBIDDEN_INSTRUCTION`, `NOT_OPEN`, `EXPIRED`; lalu `NOT_FOUND` (404), `SIMULATION_FAILED` (422), `RATE_LIMITED` (429), `SERVER_MISCONFIGURED` dan `INTERNAL_ERROR` (500), `UPSTREAM_ERROR` dan `RPC_ERROR` (502). Rate limit per IP per instance, bukan batas global: relay 10, portfolio 60, analytics 20 permintaan per menit. Relay hanya menerima instruksi ComputeBudget (dengan batas), satu ATA CreateIdempotent untuk penerima yang sama, dan tepat satu instruksi claim dengan 11 akun yang dicek.

### Pengecekan di relayer

1. Fee payer harus wallet relayer.
2. Instruksi hanya boleh: compute budget, create ATA idempotent, dan `claim` dari `kirpul_escrow`. Selain itu ditolak.
3. Status PDA di chain harus Open.
4. Simulasi dulu sebelum dikirim.

Tanpa database, rate limit per IP tidak bisa diandalkan di serverless. Itu tidak masalah untuk demo: relayer hanya mau membayar klaim yang sah dan masih Open, jadi kerugian terburuk hanya SOL devnet.

### Isi .env.example

- Server: `CG_DEMO_API_KEY`, `RELAYER_SECRET_KEY`, `HELIUS_RPC_URL`, `PROGRAM_ID`, `USDC_MINT`, `USDT_MINT`.
- Browser: `VITE_SOLANA_RPC_URL`, `VITE_PROGRAM_ID`, `VITE_USDC_MINT`, `VITE_USDT_MINT`, `VITE_RELAYER_PUBKEY`. Variabel berawalan `VITE_` ikut ter-bundle, jadi jangan pernah isi rahasia di sini.

## Rencana test

| Lapisan | Alat | Jumlah | Status 14 Des malam |
| --- | --- | --- | --- |
| Program | Rust LiteSVM 0.15.0 lewat `anchor test` | 16 (7 alur utama termasuk USDT, 9 negatif) | Lolos di thread program setelah `anchor build`; di sini hanya `cargo check --tests` yang bisa dijalankan |
| Backend | vitest, `bun run test:api` | 79 (4 file) | Lolos |
| Frontend | vitest, `bun run test` | 82 (14 file) | Lolos |
| Type-check dan lint | `bun run build`, `bun run typecheck:api`, `bun run lint` |  | Lolos; oxlint 0 error, 6 peringatan |
| Ujung ke ujung | Manual di devnet | 14 langkah di bawah | Belum |

Test program alur utama: create sukses; claim sukses (saldo penerima naik, vault tertutup); klaim kedua ditolak `NotOpen`; refund sebelum kedaluwarsa ditolak `NotExpired`; refund setelah kedaluwarsa sukses (waktu dimajukan dengan `set_sysvar(Clock)`); create dan claim dengan USDT; refund USDT. Test negatif: amount 0, amount di atas 100, expiry di luar 1 sampai 30 hari, mint bukan 6 desimal, claim dengan keypair salah (gagal di cek seeds), refund oleh bukan pengirim, claim setelah kedaluwarsa, refund setelah diklaim, mint 6 desimal di luar daftar (`MintNotAllowed`), dan claim dengan mint lain.

### Checklist ujung ke ujung (HP pengirim, HP penerima, laptop)

1. Buka app di HP pengirim. Kalkulator menampilkan perkiraan rupiah dan "Data by CoinGecko API".
2. Ganti mata uang HKD ke MYR. Angka berubah, tanpa reload.
3. Hubungkan Phantom (devnet). Saldo USDC tampil.
4. Isi penerima, pengirim, pesan, masa 1 hari. Tanda tangan. Explorer menunjukkan akun Transfer baru.
5. Saldo USDC pengirim turun tanpa refresh (invalidasi `balance`).
6. Salin link dan bagikan lewat WhatsApp. Link berbentuk `/c/<pda>#k=...`.
7. Buka link di HP penerima tanpa wallet. Nama pengirim, asal, pesan, dan perkiraan rupiah tampil.
8. Pilih "Wallet saya" atau tempel alamat deposit. Tekan Klaim. Berhasil tanpa SOL di sisi penerima.
9. Buka link yang sama lagi. Layar menunjukkan sudah diklaim dan tombol Klaim tidak aktif.
10. Riwayat pengirim menunjukkan chip Diklaim dalam 30 detik atau saat tab difokuskan.
11. Transfer kedua yang sudah kedaluwarsa menampilkan "Tarik kembali". Refund berhasil dan saldo naik.
12. Tab Tempat mencairkan menampilkan baris IDR dan waktu pembaruan.
13. Desktop 1440: grafik 30 hari dengan garis rata-rata, tabel riwayat, tabel exchange.
14. Network tab browser: tidak ada permintaan yang membawa `#k=` atau seed klaim.

## Deploy

### Program ke devnet

1. `solana config set --url devnet`. Wallet deploy ada di `anchor/.keys/deployer.json`. Skrip mencoba airdrop sampai saldonya 3 SOL; kalau airdrop gagal, isi lewat faucet.solana.com.
2. Di `anchor/`: `bash scripts/deploy-devnet.sh`. Skrip memakai keypair program dari `.keys/`, menjalankan `anchor build`, `anchor test --skip-build`, `anchor deploy --provider.cluster devnet`, `solana program show`, lalu membuat mint USDT uji bila belum ada. Kalau devnet menolak SBPF v3: `ANCHOR_BUILD_SBF_ARCH=v0 bash scripts/deploy-devnet.sh`.
3. `bash scripts/mint-usdt.sh <wallet_demo> 100` untuk tiap wallet pengirim demo.
4. Di root: `bun run idl:copy`. `PROGRAM_ID`, `VITE_PROGRAM_ID`, `USDT_MINT`, dan `VITE_USDT_MINT` sudah terisi di `.env.example`.
5. Buat relayer: `solana-keygen new -o relayer.json`, isi 1 sampai 2 SOL devnet, ubah ke bs58 untuk `RELAYER_SECRET_KEY`, pubkey ke `VITE_RELAYER_PUBKEY`.
6. Ambil USDC devnet di faucet.circle.com untuk wallet pengirim demo.

### App ke Vercel

1. Push repo ke GitHub (privat dulu), lalu Import Project di Vercel. Framework Vite, install `bun install`, build `bun run build`, output `dist`. Semua sudah tertulis di `vercel.json`.
2. Isi 11 env di Project Settings, Environment Variables. Env `VITE_*` harus ada sebelum build, karena ditanam ke bundle.
3. Deploy, lalu cek cepat:

```bash
curl -s https://<domain>/api/health            # path yang diterima fungsi harus /api/health
curl -s "https://<domain>/api/prices?currency=HKD"
curl -s "https://<domain>/api/chart?days=30&asset=usdc" | head -c 200
curl -s "https://<domain>/api/cashout?asset=usdc&scope=featured" | head -c 300
curl -s "https://<domain>/api/portfolio?owner=<wallet_demo>"
curl -s "https://<domain>/api/analytics?sender=<wallet_demo>&months=6&tz=420" | head -c 300
curl -sI https://<domain>/c/abc | head -1     # 200 dari fallback SPA
```

4. Kalau `/api/health` menunjukkan path `/api/server`, berarti rewrite mengganti path. `server/vercel-path.ts` sudah menangani ini lewat query `__path`. Kalau fungsi Bun gagal jalan sama sekali, hapus `bunVersion` dari `vercel.json` supaya fungsi jalan di Node, karena `api/server.ts` hanya memakai Web `fetch` handler. Langkah cadangan ini belum dicoba.

## Jadwal, risiko, dan checklist submission

Submission tutup 16 Des 2026 pukul 06.59 WIB. Targetnya submit 15 Des pukul 23.00 WIB, dengan batas perbaikan darurat 16 Des pukul 05.00 WIB.

### Jadwal per jam

Semua waktu WIB. Deadline resmi 16 Des 06.59 WIB (15 Des 23.59 UTC). Target kirim submission 15 Des 23.00. Jadwal ini sudah memasukkan pekerjaan tambahan v3: USDT, kirim langsung ke wallet, scan QR, status transaksi, dan EN/ID. Kode untuk semuanya sudah ada di repo `hackathon-longtail/kirpul`, jadi tambahan kerjanya kebanyakan deploy dan pengujian devnet, sekitar 2 jam.

| Waktu | Kerjaan | Selesai kalau |
| --- | --- | --- |
| Sen 14 Des 19.30 sampai 20.30 | Pasang toolchain (Rust, Agave 4.1.2, avm 1.2.2), salin `hackathon-longtail/kirpul`, `bun install`, daftar CoinGecko Demo dan Helius devnet | `bun run test`, `test:api`, `build` lolos di laptop |
| 20.30 sampai 21.30 | Di `anchor/`: `bash scripts/deploy-devnet.sh` (build, 16 tes LiteSVM, deploy, buat mint USDT uji). Kalau devnet menolak SBPF v3, ulangi dengan `ANCHOR_BUILD_SBF_ARCH=v0` | 16 tes hijau dan `solana program show` berhasil |
| 21.30 sampai 22.30 | `bash scripts/mint-usdt.sh` ke wallet demo, `bun run idl:copy`, buat relayer, ambil USDC faucet | Wallet demo punya USDT uji dan USDC devnet |
| 22.30 sampai 23.00 | Buat satu transfer demo masa 1 hari, supaya refund bisa didemokan besok malam | Transfer tampil di Explorer |
| Sel 15 Des 00.00 sampai 07.00 | Tidur |  |
| 07.00 sampai 08.00 | Deploy Vercel pertama, isi env, jalankan perintah curl cek cepat | `/api/prices` dan `/c/abc` jawab 200 |
| 08.00 sampai 10.00 | Alur kirim lewat link (USDC dan USDT) dan kirim ke wallet, tes di HP | Langkah kirim di checklist lolos |
| 10.00 sampai 11.30 | Alur klaim dan relay, scan QR di HP, refund | Langkah klaim dan refund lolos di dua HP |
| 11.30 sampai 12.00 | Perbaiki bug ujung ke ujung |  |
| **12.00** | **Batas keputusan Plan B.** Kalau claim atau refund belum jalan di devnet, pindah ke Plan B | Keputusan tertulis di dokumen ini |
| 12.00 sampai 13.00 | Istirahat |  |
| 13.00 sampai 15.00 | Desktop, state kosong, skeleton, error, EN/ID, sesuai desain | Langkah tampilan lolos |
| **15.00** | **Batas potong fitur.** USDT, kirim ke wallet, dan login email dipotong bila belum jalan di devnet (urutan di bawah) | Keputusan tertulis |
| 15.00 sampai 16.00 | Keamanan: `gitleaks detect`, cek env, saldo relayer, batas rate | Tidak ada temuan |
| 16.00 sampai 18.00 | README, naskah demo, rekam video 2 sampai 3 menit | Video jadi |
| 18.00 sampai 19.00 | Makan |  |
| 19.00 sampai 21.00 | Deck singkat, tulisan submission, screenshot mobile dan desktop. Demo refund transfer kemarin | Draft submission lengkap |
| 21.00 sampai 22.00 | Freeze kode, deploy final, buka semua link dari HP lain | Semua link jalan |
| 22.00 sampai 23.00 | Isi form submission (track Consumer Apps) dan kirim. Langkah ini dilakukan Danu sendiri | Konfirmasi submission diterima |
| Rab 16 Des 05.00 | Batas akhir perbaikan darurat, kalau ada |  |
| 06.59 | Submission ditutup |  |

### Plan B rinci

Plan B dipakai kalau pada 15 Des 12.00 WIB program escrow belum lolos test atau belum bisa dideploy. Tampilan dan alur pengguna tetap sama; yang berubah hanya cara dana ditahan.

1. **Cara kerja.** Pengirim membuat keypair sementara K di browser. Satu transaksi dari wallet pengirim: buat ATA USDC milik K (idempotent) lalu `transferChecked` USDC ke ATA itu. Link klaim membawa seed K di fragment, persis seperti seed klaim di Plan A: `/c/<pubkey K>#k=<seed>&n=...`.
2. **Klaim.** Klien membangun tx dengan fee payer relayer: buat ATA penerima (idempotent, dibayar relayer), `transferChecked` dari ATA K ke ATA penerima, lalu `closeAccount` ATA K dengan rent ke pengirim. K menandatangani di browser, relayer menandatangani di server.
3. **Tarik kembali.** Seed K tersimpan di store `kirpul-sent` di HP pengirim. Pengirim bisa menarik dana kapan saja dengan tx yang sama, tujuannya ATA pengirim sendiri. Tidak ada aturan kedaluwarsa on-chain; masa berlaku hanya ditampilkan di UI.
4. **Status dan riwayat.** Tidak ada akun program. Riwayat berasal dari store lokal. Status dihitung dari saldo ATA K: ada saldo berarti Menunggu, akun tertutup berarti selesai (Diklaim atau Dikembalikan, dibedakan dari tujuan transfer terakhir lewat `getSignaturesForAddress`).
5. **Perubahan kode.** `src/lib/program.ts` diganti dengan fungsi transfer SPL biasa. `server/lib/relay.ts` mengizinkan ComputeBudget, ATA CreateIdempotent, `transferChecked`, dan `closeAccount` saja, dengan syarat sumber adalah ATA milik penanda tangan K dan tujuan close adalah pengirim yang tercatat di transfer masuk pertama. `useTransfer` membaca saldo ATA, bukan akun program. Route, layar, dan query key lain tidak berubah.
6. **Yang hilang.** Tidak ada jaminan refund otomatis setelah kedaluwarsa, dan siapa pun yang memegang seed (pengirim atau penerima) bisa memindahkan dana. Ini dijelaskan jujur di README dan video.
7. **Waktu.** Sekitar 3 sampai 4 jam, jadi masih muat di slot 13.00 sampai 16.00 dengan memotong sebagian polish.

Urutan potong fitur bila waktu habis (keputusan 15 Des 15.00, terpisah dari Plan B):

1. **Login email:** tidak ada yang perlu dilakukan. Tombol email di Connect sudah selalu tampil "Soon" dan kode login email belum ada.
2. **Kirim ke wallet:** sembunyikan tab Wallet address di `src/components/send/SendParts.tsx` (tab mode di `/send/recipient` dan `/send/address`). Kirim lewat link tetap jalan.
3. **USDT:** kosongkan `VITE_USDT_MINT` dan `USDT_MINT`. `isTokenAvailable` di `src/lib/tokens.ts` lalu membuat USDT tampil tidak aktif di Choose token, dan relay serta saldo hanya memakai USDC. Program boleh tetap menerima USDT.

Plan B di atas ditulis untuk USDC saja. Kalau Plan B dipakai, potong USDT (langkah 3) dan kirim ke wallet (langkah 2) sekalian, supaya pengujian fokus ke satu alur dan satu token.

### Risiko

| Risiko | Penanganan |
| --- | --- |
| Program belum jalan | Plan B keypair sementara, dengan batas pukul 12.00 tanggal 15 |
| RPC devnet publik kena rate limit saat demo | Pakai Helius devnet gratis |
| Faucet USDC devnet dibatasi | Ambil saldo sejak hari pertama, simpan di dua wallet demo |
| Relayer kehabisan SOL devnet | Isi dari faucet di awal dan tampilkan saldo relayer di log |
| Link klaim bocor ke orang lain | Batas 100 USDC, refund setelah kedaluwarsa, peringatan di layar bagikan |
| API key CoinGecko bocor, yang berarti tidak dinilai | Key hanya di server, gitleaks di CI, cek riwayat commit sebelum repo dibuka publik |
| Juri menganggap klaim berlebihan | Jangan bandingkan biaya dengan layanan remitansi tanpa data. Sebut saja yang bisa dibuktikan: biaya transaksi Solana dan waktu klaim |

Risiko tambahan sejak SOT diperinci:

- **Bun di Vercel masih Beta.** Cadangan: hapus `bunVersion`, fungsi jalan di Node.
- **Program belum terdeploy.** `anchor build` dan 16 tes sudah lolos di thread program, tapi deploy belum dicoba karena jaringan agen tidak bisa mencapai RPC devnet. Devnet bisa menolak SBPF v3; cadangannya `ANCHOR_BUILD_SBF_ARCH=v0`. Kalau deploy masih gagal sampai 15 Des 12.00, pindah ke Plan B.
- **Path setelah rewrite Vercel belum pasti.** Sudah ditangani `server/vercel-path.ts` dan dicek dengan `/api/health`.
- **Kuota CoinGecko Demo 10.000 kredit per bulan.** Cache 60 detik, 5 menit, dan 1 jam cukup untuk masa penjurian.
- **Devnet tidak bisa dimajukan waktunya.** Transfer demo 1 hari dibuat 14 Des malam supaya refund bisa didemokan 15 Des malam.

Risiko baru di v3:

- **Mint USDT harus sama di semua tempat:** lib.rs, `.env.local`, dan env Vercel memakai `9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L`. Kalau berbeda, `create_transfer` USDT ditolak `MintNotAllowed` dan relay menolak dengan `INVALID_TX`.
- **Kunci devnet di `anchor/.keys/`:** sudah di-gitignore. Jangan di-commit atau dibagikan, dan cek dengan `gitleaks detect` sebelum repo publik.
- **Kamera butuh HTTPS:** scan QR tidak jalan di `http://` lewat IP LAN. Tes di URL Vercel, atau pakai unggah gambar QR.
- **Kirim ke wallet salah alamat:** tidak bisa dibatalkan. Layar Review menampilkan alamat lengkap dan layar alamat menolak alamat sendiri.

### Checklist submission

- [ ] Link aplikasi live di Vercel
- [ ] Repo GitHub publik
- [ ] Video demo maksimal 3 menit: kirim dari HKD, buka link di HP, klaim, tunjukkan daftar exchange, tunjukkan refund
- [ ] README berisi cara setup, penjelasan pemakaian CoinGecko, dan penjelasan pemakaian Solana
- [ ] `.env.example` tanpa nilai rahasia
- [ ] 2 sampai 4 screenshot
- [ ] Tulisan "Data by CoinGecko API" di layar data
- [ ] Didaftarkan di satu track saja, yaitu Consumer Apps
- [ ] Tidak ada API key di repo maupun di riwayat commit
- [ ] Form submission Superteam terisi

Tambahan untuk versi rinci:

- [ ] `bun run test`, `bun run test:api`, dan `bun run build` lolos di laptop Danu
- [ ] 16 test LiteSVM lolos lewat `anchor test`
- [ ] Program terdeploy di devnet dan IDL disalin dengan `bun run idl:copy`
- [ ] 7 perintah curl cek cepat Vercel lolos
- [ ] 14 langkah checklist ujung ke ujung lolos
- [ ] Transfer demo 1 hari dibuat 14 Des malam
- [ ] `gitleaks detect` bersih sebelum repo publik
- [ ] Submission terkirim 15 Des 23.00 WIB

Tambahan untuk v3:

- [ ] Kirim USDT lewat link, klaim ke wallet penerima, saldo USDT penerima bertambah
- [ ] Kirim USDC langsung ke alamat wallet, sheet progres menampilkan link Explorer lalu kembali ke Home
- [ ] Scan QR alamat wallet dan alamat deposit exchange di HP (HTTPS)
- [ ] Tolak di wallet menampilkan "You cancelled the request" dan tombol Try again
- [ ] Ganti bahasa ke ID di Profile, semua layar ikut berganti
- [ ] Mint di luar daftar ditolak program (`MintNotAllowed`) dan relay (`INVALID_TX`)
