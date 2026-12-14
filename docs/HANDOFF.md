# Kirpul: catatan serah terima untuk Claude Code

Status per 15 Des 2026, 03:30 WIB. Hackathon: Long Tail (CoinGecko API Hackathon on Solana, Superteam), track Consumer Apps.
Submission tutup 15 Des 2026 23:59 UTC (16 Des 06:59 WIB). Target submit: 15 Des 23:00 WIB.

## Isi zip
- `app/`: kode lengkap (frontend Vite, backend Hono di `server/` + `api/`, program Anchor di `anchor/`).
  Baca `app/COORDINATION.md` untuk kontrak API dan on-chain terbaru.
- `docs/sot/`: Source of Truth, 7 tab (ekspor markdown dari https://claude.ai/artifact/6VrzsHoN4JtDfdhY6x5jRU).
  Kalau ada beda antara SOT dan kode, kode + COORDINATION.md yang terbaru.
- `docs/design/screens/`: 21 layar desain v3 (file .dc.html) + `canvas.json` (urutan layar).
- `docs/design/brand/`: logo Kirpul (SVG, PNG), logo exchange (Indodax, Reku, Tokocrypto), USDT.

## Stack dan aturan
- Install dan jalankan semua pakai Bun (`bun install`, `bun add`, `bun run`). Jangan npm/yarn.
- Frontend: Vite terbaru, TanStack Query (mutation dengan auto invalidate saldo, caching), mobile first, EN/ID.
- Program: Anchor 1.2.2, Agave 4.1.2, platform-tools v1.57, Rust 1.89.0.

## Status yang sudah terverifikasi (di environment cloud)
- Program escrow: 16 tes lolos (USDC + USDT, allowlist mint, error 6008 MintNotAllowed).
- Backend: 79 tes lolos. Frontend: 82 tes lolos, build dan lint lolos.
- Belum dicoba: tampilan di browser, kamera scan QR, transaksi asli, koneksi live CoinGecko dan devnet.

## Yang masih harus dikerjakan
1. Deploy program ke devnet.
   - Program id di kode: `GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN`, USDT uji: `9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L`.
   - Keypair-nya (`anchor/.keys/`) TIDAK ikut zip ini. Pilih salah satu:
     a. Kalau Danu sudah punya folder `.keys` itu, taruh di `app/anchor/.keys/` lalu `cd app/anchor && bash scripts/deploy-devnet.sh`.
     b. Kalau tidak: buat key baru (`solana-keygen new -o .keys/deployer.json`, `.keys/kirpul_escrow-keypair.json`, `.keys/usdt-mint.json`),
        lalu ganti program id dan mint USDT di `anchor/programs/kirpul_escrow/src/lib.rs` (declare_id + allowlist USDT_MINT), `anchor/Anchor.toml`,
        `src/lib/program.ts`, `src/idl/*` (build ulang lalu `bun run idl:copy`), dan `.env.example`. Jalankan ulang tes, lalu skrip deploy.
   - Kalau devnet menolak SBPF v3: `ANCHOR_BUILD_SBF_ARCH=v0 bash scripts/deploy-devnet.sh`.
   - USDT uji ke wallet: `bash scripts/mint-usdt.sh <wallet> 100`.
2. Deploy ke Vercel pakai akun Danu (langkah di `app/server/README.md`). Isi env dari `.env.example`.
3. Tes end to end di devnet: kirim, klaim lewat link, refund, scan QR, kirim langsung ke wallet, USDT.
4. Logo wallet (Phantom, Solflare, Backpack) di layar Connect masih huruf placeholder.
5. Opsional: hapus `@solana/wallet-adapter-react-ui` dari package.json (sudah tidak dipakai).

## Keputusan yang masih terbuka
- Teks promo "Zero fees on your first 3 sends" menyesatkan karena semua kiriman gratis. Perlu diganti.
- Reku tidak terdaftar di CoinGecko, jadi tampil tanpa kurs live. Indodax dan Tokocrypto live.
- Potong fitur kalau waktu mepet, 15 Des 15:00 WIB, urutan: login email, kirim langsung, USDT.
- Login email (tab 07 SOT) belum ada di kode.
