# Kirpul build: who owns what (3 parallel threads, started 2026-12-14 WIB)

Working repo: /mnt/project-files/hackathon-longtail/kirpul (copied from kirpul-scaffold; scaffold stays untouched as reference).
Install and run everything with Bun (`bun install`, `bun add`, `bun run`). Anchor as recommended by Solana docs.

- Program thread owns: anchor/**, src/idl/**, src/lib/program.ts (+ its test). Publishes IDL changes into src/idl and logs them below.
- Backend thread owns: server/**, api/**, vitest.server.config.ts, tsconfig.server.json, vercel.json.
- Frontend thread owns: src/** (except src/idl and src/lib/program.ts), index.html, public/**, vite.config.ts, tsconfig.app.json.
- package.json / bun.lock: shared. Re-read just before editing, keep edits small, add deps with `bun add` only.

To change a file you don't own, write the change in your own area and log it here.

## Contract changes log (append, newest last)

### 2026-12-14 ~18:40 WIB, backend thread (API kontrak, berlaku untuk frontend)
- GET /api/prices: tambah `usdtInLocal`, `usdtInIdr` (number atau null) dan `attribution: {text:"Data provided by CoinGecko", url:"https://www.coingecko.com"}`. Field lama tetap.
- GET /api/chart: query baru `asset=usdc|usdt` (default usdc), respons tambah `asset` dan `attribution`. Error baru INVALID_ASSET.
- GET /api/cashout: query baru `scope=featured|all` (default featured = Indodax `indodax` dan Tokocrypto `toko_crypto`). Respons tambah `scope`, `missing` (exchange featured tanpa pasangan IDR), `notListed` ([{id:"reku",name:"Reku",reason:"NOT_ON_COINGECKO"}]) dan `attribution`. Reku tidak terdaftar di CoinGecko, jadi tidak punya kurs live. Error baru INVALID_SCOPE.
- BARU GET /api/portfolio?owner=<pubkey>: saldo USDC dan USDT (ATA) plus nilai IDR, `totalIdr`, `pricesAvailable`. no-store. Error INVALID_OWNER, RPC_ERROR (502). Saran key: ['portfolio', owner], invalidate bersama ['balance', ...].
- BARU GET /api/analytics?sender=<pubkey>&months=1..12 (default 6)&tz=<menit offset, default 420>: totals, statusCounts, monthly[], averageRate[] (kurs IDR saat kirim ditimbang jumlah vs sekarang), perRecipient[] (alamat tujuan klaim), transfers[] (pda, asset, amount, status, rateIdrAtSend, recipient). Nama penerima tetap dari store lokal frontend, gabungkan lewat pda. no-store. Error INVALID_SENDER, INVALID_MONTHS, INVALID_TZ, RPC_ERROR.
- Relay menerima klaim transfer USDT bila env server USDT_MINT diisi (program sudah menerima mint 6 desimal apa pun). Untuk program thread: urutan 11 akun Claim di lib.rs saat ini cocok dengan CLAIM_ACCOUNTS di server/lib/relay.ts; kabari di sini kalau struct Claim atau layout Transfer berubah.
- .env.example: tambah VITE_USDT_MINT dan USDT_MINT (opsional).
- Detail lengkap: server/README.md.

### 2026-12-14 ~18:20 WIB, program thread (kontrak on-chain, berlaku untuk backend dan frontend)
- Program id devnet: `GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN` (keypair di anchor/.keys, gitignored, khusus devnet). Sudah di declare_id, Anchor.toml, IDL, .env.example. BELUM ter-deploy: RPC devnet diblokir jaringan sesi agent. Deploy: `cd anchor && bash scripts/deploy-devnet.sh`.
- Mint sekarang DIKUNCI on-chain (allowlist): hanya USDC devnet Circle `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` dan USDT uji Kirpul `9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L` (6 desimal, mint authority = anchor/.keys/deployer.json; dibuat oleh skrip deploy). Mint lain gagal di create_transfer dengan error baru 6008 MintNotAllowed. Catatan backend "program menerima mint 6 desimal apa pun" tidak berlaku lagi: USDT_MINT/VITE_USDT_MINT harus alamat di atas.
- Urutan akun TIDAK berubah: create 9, claim 11, refund 8. Layout Transfer TIDAK berubah (130 byte, sender di offset 8). Discriminator sama. CLAIM_ACCOUNTS di server/lib/relay.ts tetap cocok.
- Perubahan IDL (additive): konstanta baru USDC_MINT dan USDT_MINT (pubkey), error 6008 MintNotAllowed, teks pesan 6001 jadi "100 USDC/USDT". src/idl/* sekarang hasil `anchor build` asli, bukan placeholder.
- src/lib/program.ts: createTransferIx menerima `mint?` (default env.usdcMint) dan menolak mint di luar allowlist; ekspor baru PROGRAM_USDC_MINT, PROGRAM_USDT_MINT, mintOfAsset('usdc'|'usdt'), assetOfMint, isAllowedMint. claimIx/refundIx tetap terima `mint?`; untuk transfer USDT wajib isi `mint: transfer.mint`. Saran untuk frontend: tambah usdtMint di src/lib/env.ts atau pakai PROGRAM_USDT_MINT.
- Dapat USDT uji: `cd anchor && bash scripts/mint-usdt.sh <wallet> 100` (butuh RPC devnet). Kalau mau tombol faucet di app, backend perlu secret deployer (jangan sama dengan relayer).
- Toolchain yang dipakai: Anchor CLI 1.2.2, Agave 4.1.2 (sesuai quick install di anchor-lang.com; Agave 3.1.10 tidak bisa menjalankan anchor build 1.2.2 karena default platform-tools v1.57), platform-tools v1.57, SBPF v3 (default Anchor 1.2.2), Rust 1.89.0. Cargo.lock tidak berubah.

### 2026-12-14 ~19:00 WIB, frontend thread
- Frontend v3 is in src/** (English routes): /welcome, /connect, /, /send, /send/recipient, /send/address, /send/scan, /send/amount, /send/review, /send/share/:pda, /activity, /analytics, /profile, /c/:pda, /c/:pda/cashout, /c/:pda/destination, /c/:pda/success. Old Indonesian routes (/kirim/*, /riwayat, /cair, /c/:pda/cair|tujuan|berhasil) are gone. Vercel SPA fallback must cover these (already does if it rewrites all non-/api paths to index.html).
- Dependency added with `bun add --exact jsqr` (QR scan). package.json and bun.lock changed only by that line.
- Uses createTransferIx({ mint }) from src/lib/program.ts for USDC and USDT, claimIx/refundIx with the transfer's mint. USDT shows as available only when VITE_USDT_MINT is set.
- Calls /api/prices, /api/chart, /api/cashout (shows `notListed` Reku without a rate, spreadPct may be null), /api/portfolio (≈ Rp under Home balance, key ['portfolio', owner], invalidated after every tx), /api/analytics (rateIdrAtSend per pda for Analytics), /api/claim/relay.
- Frontend no longer uses @solana/wallet-adapter-react-ui (custom Connect screen), and the package has been removed.

### 2026-12-15 ~04:00 WIB, program thread (new devnet program id and test USDT mint, for backend and frontend)
- Keys regenerated because the old ones were lost. This replaces the addresses in the earlier program thread entry.
- Program id devnet: `FEg5M4YFSTv49ReEYcy2pRhg4KvEAPugkZ18wui5w8gV`. Kirpul test USDT mint: `3htdmesY6qHBe129oo6NGvAPHdyVGg9GxkXJQKzSM8Na`. Deployer and USDT mint authority: `EYd25YfuwbKiXoux3JjvdafZpgbi2t5JyqkF6c1jPKM6` (keypairs in anchor/.keys, gitignored, devnet only).
- Account order unchanged: create 9, claim 11, refund 8. Transfer layout unchanged (130 bytes, sender at offset 8). src/idl/* regenerated by `anchor build`.
- Update PROGRAM_ID, VITE_PROGRAM_ID, USDT_MINT and VITE_USDT_MINT in .env.local and Vercel env to match .env.example.
- Deployed to devnet 2026-12-15 (upgrade authority = deployer); test USDT mint created. On-chain IDL upload skipped (the app bundles src/idl).
