# Kirpul backend (Hono 5 di Bun)

Satu app Hono dengan `basePath('/api')`. Lokal: `bun run dev:api` (port 8787). Vercel: satu fungsi `api/server.ts` (Bun runtime).
Tanpa database dan tanpa indexer. Kunci CoinGecko dan kunci relayer hanya di env server.

## Endpoint

| Method | Path | Query / body | Cache-Control |
|---|---|---|---|
| GET | /api/health | - | no-store |
| GET | /api/prices | `currency` = HKD, TWD, MYR, SGD, KRW, SAR, USD | public, s-maxage=60, swr=60 |
| GET | /api/chart | `days` = 7, 30 (default), 90; `asset` = usdc (default), usdt | public, s-maxage=3600, swr=600 |
| GET | /api/cashout | `asset` = usdc (default), usdt; `scope` = featured (default), all | public, s-maxage=300, swr=300 |
| GET | /api/portfolio | `owner` = pubkey wallet | no-store |
| GET | /api/analytics | `sender` = pubkey; `months` 1..12 (default 6); `tz` offset menit (default 420 = WIB) | no-store |
| POST | /api/claim/relay | JSON `{"tx":"<base64>"}`, maks 4 KB | no-store |

Semua respons yang berisi data CoinGecko membawa `source: "CoinGecko API"` dan
`attribution: { text: "Data provided by CoinGecko", url: "https://www.coingecko.com" }`
(teks dan link dari panduan atribusi brand CoinGecko). Tampilkan dekat data.

### Kode error
- 400: INVALID_CURRENCY, INVALID_DAYS, INVALID_ASSET, INVALID_SCOPE, INVALID_OWNER, INVALID_SENDER, INVALID_MONTHS, INVALID_TZ, INVALID_BODY, INVALID_TX, WRONG_FEE_PAYER, FORBIDDEN_INSTRUCTION, NOT_OPEN, EXPIRED
- 404 NOT_FOUND, 422 SIMULATION_FAILED (+logs), 429 RATE_LIMITED, 500 SERVER_MISCONFIGURED / INTERNAL_ERROR
- 502 UPSTREAM_ERROR (CoinGecko), 502 RPC_ERROR (Solana RPC, relay bisa membawa `signature`)

### Catatan per endpoint
- **prices**: satu panggilan `/simple/price?ids=usd-coin,tether` untuk semua mata uang, cache 60 detik. `usdtInLocal` dan `usdtInIdr` null bila CoinGecko tidak mengirim harga tether.
- **cashout featured**: satu panggilan `/coins/{id}/tickers?exchange_ids=<id>` per exchange: Indodax (`indodax`) dan Tokocrypto (`toko_crypto`). `missing` berisi exchange featured yang saat itu tidak punya pasangan IDR aktif. Reku tidak terdaftar di CoinGecko (dicek di halaman exchange Indonesia CoinGecko, 14 Des 2026), jadi muncul di `notListed`, tanpa kurs live. `scope=all` memakai 2 halaman ticker global seperti sebelumnya.
- **portfolio**: satu `getMultipleAccountsInfo` untuk ATA USDC dan USDT, harga IDR dari cache `/simple/price`. Bila CoinGecko gagal, saldo tetap dikirim dengan `priceIdr`, `valueIdr`, `totalIdr` null dan `pricesAvailable: false`.
- **analytics**: `getProgramAccounts` (dataSize 130, discriminator Transfer, memcmp sender di offset 8). Kurs saat kirim = harga IDR per jam dari `/coins/{id}/market_chart?days=90` pada titik terakhir sebelum `created_at` (null bila lebih dari 90 hari). Alamat tujuan klaim dibaca dari transaksi klaim (`getSignaturesForAddress` + `getTransaction`, akun ke-3 instruksi claim), maksimal 25 transfer per permintaan, disimpan di memori karena tidak berubah. `perRecipient` dikelompokkan per alamat tujuan; nama penerima ada di store lokal frontend, gabungkan lewat `pda`. Rate limit 20 per menit per IP per instance.
- **relay**: aturan validasi seperti di SOT. Mint yang diizinkan: USDC_MINT, plus USDT_MINT bila diisi.

## Env server (Vercel Environment Variables, jangan pakai prefix VITE_)

| Nama | Wajib untuk | Catatan |
|---|---|---|
| CG_DEMO_API_KEY | prices, chart, cashout, IDR di portfolio/analytics | Kunci Demo CoinGecko, dikirim lewat header |
| HELIUS_RPC_URL | portfolio, analytics, relay | URL RPC devnet (berisi kunci Helius) |
| PROGRAM_ID | portfolio, analytics, relay | Program id kirpul_escrow setelah deploy |
| USDC_MINT | portfolio, analytics, relay | Default devnet USDC 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU |
| USDT_MINT | opsional | Mint USDT devnet buatan sendiri; kosong = hanya USDC |
| RELAYER_SECRET_KEY | relay | bs58 secret key 64 byte, wallet khusus relay dengan saldo devnet kecil |

Env dipisah per fitur: harga tetap jalan walau env chain atau relayer belum diisi.

## Tes

```
bun install
bun run test:api        # Vitest, 79 tes
bun run typecheck:api
bunx --bun vitest run -c vitest.server.config.ts   # sama, di runtime Bun
```

## Deploy ke Vercel (dilakukan Danu dengan akunnya sendiri)

1. Push repo ke GitHub, lalu di Vercel pilih Add New Project dan import repo itu. Framework terdeteksi Vite; `vercel.json` sudah mengatur `bunVersion` 1.4.x, install `bun install`, build `bun run build`, output `dist`, region `sin1`, dan `maxDuration` 60 detik untuk `api/server.ts` (relay menunggu konfirmasi sampai 30 detik).
2. Isi Environment Variables (Production dan Preview): semua env server di atas, plus env browser `VITE_SOLANA_RPC_URL`, `VITE_PROGRAM_ID`, `VITE_USDC_MINT`, `VITE_USDT_MINT`, `VITE_RELAYER_PUBKEY`.
3. Deploy, lalu cek (ganti `<domain>`):
   ```
   curl -s https://<domain>/api/health                       # path harus /api/health
   curl -si "https://<domain>/api/prices?currency=HKD" | grep -iE "^HTTP|cache-control|x-vercel-cache"
   curl -s "https://<domain>/api/cashout?asset=usdt" | head -c 400
   curl -s "https://<domain>/api/portfolio?owner=<wallet devnet>"
   curl -s "https://<domain>/api/analytics?sender=<wallet devnet>" | head -c 400
   curl -si https://<domain>/c/11111111111111111111111111111111 | grep -iE "^HTTP|content-type"   # SPA 200 HTML
   ```
4. Bila `/api/health` menunjukkan path `/api/server`, `server/vercel-path.ts` sudah memulihkannya lewat `__path`. Build Vercel menjalankan `bun run bundle:api`, yang menimpa `api/server.ts` dengan satu file hasil `bun build`. Tanpa itu fungsi gagal: file tracing Vercel mengikuti cabang CJS paket (`@noble/hashes`, `uuid`, `@solana/codecs`), sedangkan Bun memuat cabang ESM. Runtime Node juga gagal (`ERR_REQUIRE_ESM` dari `rpc-websockets`).
