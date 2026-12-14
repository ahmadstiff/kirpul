import { Keypair, PublicKey } from '@solana/web3.js'
import bs58 from 'bs58'

/**
 * Format link klaim (kontrak):
 * https://<domain>/c/<transferPda base58>#k=<claimSeed bs58, 32 byte>&n=<penerima>&s=<pengirim>&o=<asal>&m=<pesan>
 * n/s/o/m di-encodeURIComponent. Fragment (#...) tidak pernah dikirim ke server.
 */
export type ClaimMeta = {
  recipientName: string
  senderName: string
  origin: string
  message?: string
}

export type ClaimLink = ClaimMeta & {
  pda: PublicKey
  seed: Uint8Array
  claimKeypair: Keypair
}

export const TRANSFER_SEED = 'transfer'

/** Seed 32 byte acak untuk claim keypair. */
export function newClaimSeed(): Uint8Array {
  const seed = new Uint8Array(32)
  crypto.getRandomValues(seed)
  return seed
}

export function claimKeypairFromSeed(seed: Uint8Array): Keypair {
  if (seed.length !== 32) throw new Error('Seed klaim harus 32 byte')
  return Keypair.fromSeed(seed)
}

/** PDA Transfer = seeds [b"transfer", claim_pubkey]. */
export function transferPda(claimPubkey: PublicKey, programId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode(TRANSFER_SEED), claimPubkey.toBytes()],
    programId,
  )[0]
}

export function buildClaimLink(
  args: {
    /** Domain situs, mis. window.location.origin ("https://kirpul.vercel.app"). */
    siteOrigin: string
    pda: PublicKey
    seed: Uint8Array
  } & ClaimMeta,
): string {
  const parts = [
    `k=${bs58.encode(args.seed)}`,
    `n=${encodeURIComponent(args.recipientName)}`,
    `s=${encodeURIComponent(args.senderName)}`,
    `o=${encodeURIComponent(args.origin)}`, // asal pengirim, mis. Hong Kong
  ]
  if (args.message) parts.push(`m=${encodeURIComponent(args.message)}`)
  return `${trimSlash(args.siteOrigin)}/c/${args.pda.toBase58()}#${parts.join('&')}`
}

function trimSlash(s: string) {
  return s.endsWith('/') ? s.slice(0, -1) : s
}

export class ClaimLinkError extends Error {}

/** Parse dari pathname + hash, atau dari URL penuh. */
export function parseClaimLink(input: { pathname: string; hash: string } | string): ClaimLink {
  const { pathname, hash } =
    typeof input === 'string' ? new URL(input, 'https://kirpul.local') : input
  const m = pathname.match(/^\/c\/([1-9A-HJ-NP-Za-km-z]{32,44})(?:\/|$)/)
  if (!m) throw new ClaimLinkError('Alamat klaim tidak dikenali')
  let pda: PublicKey
  try {
    pda = new PublicKey(m[1])
  } catch {
    throw new ClaimLinkError('Alamat klaim tidak valid')
  }
  const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
  const k = params.get('k')
  if (!k) throw new ClaimLinkError('Kunci klaim tidak ada di link')
  let seed: Uint8Array
  try {
    seed = bs58.decode(k)
  } catch {
    throw new ClaimLinkError('Kunci klaim rusak')
  }
  if (seed.length !== 32) throw new ClaimLinkError('Kunci klaim harus 32 byte')
  // URLSearchParams sudah men-decode %XX. Nilai di-encodeURIComponent saat dibuat.
  return {
    pda,
    seed,
    claimKeypair: claimKeypairFromSeed(seed),
    recipientName: params.get('n') ?? '',
    senderName: params.get('s') ?? '',
    origin: params.get('o') ?? '',
    message: params.get('m') ?? undefined,
  }
}

/** Validasi wajib: Keypair.fromSeed(seed).publicKey == transfer.claim_pubkey. */
export function seedMatches(link: ClaimLink, claimPubkey: PublicKey): boolean {
  return link.claimKeypair.publicKey.equals(claimPubkey)
}

/** Tampilan link terpotong dengan k disamarkan, untuk layar "Link klaim siap". */
export function maskClaimLink(link: string): string {
  const [base, frag = ''] = link.split('#')
  const url = base.replace(/^https?:\/\//, '')
  const short = url.replace(/(\/c\/)(.{4}).+(.{4})$/, '$1$2…$3')
  const masked = frag.replace(/k=[^&]+/, 'k=••••••')
  return `${short}#${masked.split('&')[0]}`
}
