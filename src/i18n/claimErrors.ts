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
