import { createHash } from 'node:crypto'
import {
  ComputeBudgetInstruction,
  ComputeBudgetProgram,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  VersionedTransaction,
  type Connection,
} from '@solana/web3.js'
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from '@solana/spl-token'

// ---------- Discriminator Anchor ----------
// Anchor memakai 8 byte pertama sha256("<namespace>:<Nama>") sebagai discriminator.
// Dihitung saat modul dimuat, bukan ditulis sebagai angka.
export const anchorDiscriminator = (preimage: string): Buffer =>
  createHash('sha256').update(preimage).digest().subarray(0, 8)

/** sha256("account:Transfer")[0..8], prefix data akun Transfer. */
export const TRANSFER_ACCOUNT_DISCRIMINATOR = anchorDiscriminator('account:Transfer')
/** sha256("global:claim")[0..8], prefix data instruksi claim (claim tidak punya argumen). */
export const CLAIM_IX_DISCRIMINATOR = anchorDiscriminator('global:claim')

// ---------- Layout akun Transfer ----------
// discriminator 8 | sender 32 | claim_pubkey 32 | mint 32 | amount u64 LE | created_at i64 LE
// | expires_at i64 LE | status u8 | bump u8  => total 130 byte
export const TRANSFER_ACCOUNT_SIZE = 8 + 32 + 32 + 32 + 8 + 8 + 8 + 1 + 1
export const TransferStatus = { Open: 0, Claimed: 1, Refunded: 2 } as const

export interface TransferAccount {
  sender: PublicKey
  claimPubkey: PublicKey
  mint: PublicKey
  amount: bigint
  createdAt: bigint
  expiresAt: bigint
  status: number
  bump: number
}

export function decodeTransferAccount(data: Uint8Array): TransferAccount {
  const buf = Buffer.from(data)
  if (buf.length < TRANSFER_ACCOUNT_SIZE) throw new RelayError('INVALID_TX', 400, 'ukuran akun Transfer salah')
  if (!buf.subarray(0, 8).equals(TRANSFER_ACCOUNT_DISCRIMINATOR)) {
    throw new RelayError('INVALID_TX', 400, 'discriminator akun bukan Transfer')
  }
  let o = 8
  const key = () => {
    const k = new PublicKey(buf.subarray(o, o + 32))
    o += 32
    return k
  }
  const sender = key()
  const claimPubkey = key()
  const mint = key()
  const amount = buf.readBigUInt64LE(o)
  const createdAt = buf.readBigInt64LE(o + 8)
  const expiresAt = buf.readBigInt64LE(o + 16)
  const status = buf.readUInt8(o + 24)
  const bump = buf.readUInt8(o + 25)
  return { sender, claimPubkey, mint, amount, createdAt, expiresAt, status, bump }
}

/** Dipakai test dan skrip untuk membuat data akun Transfer tiruan. */
export function encodeTransferAccount(a: TransferAccount): Buffer {
  const buf = Buffer.alloc(TRANSFER_ACCOUNT_SIZE)
  TRANSFER_ACCOUNT_DISCRIMINATOR.copy(buf, 0)
  a.sender.toBuffer().copy(buf, 8)
  a.claimPubkey.toBuffer().copy(buf, 40)
  a.mint.toBuffer().copy(buf, 72)
  buf.writeBigUInt64LE(a.amount, 104)
  buf.writeBigInt64LE(a.createdAt, 112)
  buf.writeBigInt64LE(a.expiresAt, 120)
  buf.writeUInt8(a.status, 128)
  buf.writeUInt8(a.bump, 129)
  return buf
}

// ---------- Error ----------
export type RelayErrorCode =
  | 'INVALID_TX'
  | 'WRONG_FEE_PAYER'
  | 'FORBIDDEN_INSTRUCTION'
  | 'NOT_OPEN'
  | 'EXPIRED'
  | 'SIMULATION_FAILED'
  | 'RPC_ERROR'

export class RelayError extends Error {
  constructor(
    readonly code: RelayErrorCode,
    readonly status: 400 | 422 | 502,
    readonly detail?: string,
    readonly logs?: string[],
    readonly signature?: string,
  ) {
    super(`${code}${detail ? `: ${detail}` : ''}`)
  }
}

// ---------- Batas keamanan ----------
export const LIMITS = {
  /** Transaksi Solana maksimal 1232 byte, base64 sekitar 1644 karakter. */
  maxTxBase64Length: 1700,
  maxComputeUnitLimit: 400_000,
  /** Relayer yang membayar priority fee, jadi harga per CU dibatasi. */
  maxComputeUnitPriceMicroLamports: 50_000n,
  confirmTimeoutMs: 30_000,
  confirmPollMs: 1_000,
} as const

// Urutan akun instruksi claim. Harus sama dengan urutan field struct Claim di program
// (cocokkan dengan src/idl/kirpul_escrow.json setelah anchor build).
export const CLAIM_ACCOUNTS = {
  claim: 0,
  payer: 1,
  recipient: 2,
  transfer: 3,
  sender: 4,
  mint: 5,
  vault: 6,
  recipientToken: 7,
  tokenProgram: 8,
  associatedTokenProgram: 9,
  systemProgram: 10,
} as const
const CLAIM_ACCOUNT_COUNT = 11

/** Data instruksi CreateIdempotent milik Associated Token Program adalah satu byte bernilai 1. */
const ATA_CREATE_IDEMPOTENT = 1

export interface RelayConfig {
  relayer: PublicKey
  programId: PublicKey
  /** Mint yang boleh diklaim lewat relayer: USDC dan, bila diisi, USDT. */
  mints: PublicKey[]
}

export interface ClaimTxInfo {
  claim: PublicKey
  recipient: PublicKey
  transfer: PublicKey
  sender: PublicKey
  mint: PublicKey
}

export function decodeTxBase64(b64: string): Transaction {
  if (b64.length === 0 || b64.length > LIMITS.maxTxBase64Length || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
    throw new RelayError('INVALID_TX', 400, 'bukan base64 atau terlalu panjang')
  }
  const raw = Buffer.from(b64, 'base64')
  let version: ReturnType<typeof VersionedTransaction.deserialize>['version']
  try {
    version = VersionedTransaction.deserialize(raw).version
  } catch {
    throw new RelayError('INVALID_TX', 400, 'gagal decode transaksi')
  }
  if (version !== 'legacy') throw new RelayError('INVALID_TX', 400, 'hanya transaksi legacy yang diterima')
  try {
    return Transaction.from(raw)
  } catch {
    throw new RelayError('INVALID_TX', 400, 'gagal decode transaksi legacy')
  }
}

const eq = (a: PublicKey | undefined, b: PublicKey) => !!a && a.equals(b)

function checkComputeBudget(ix: TransactionInstruction, seen: Set<string>) {
  let type: string
  try {
    type = ComputeBudgetInstruction.decodeInstructionType(ix)
  } catch {
    throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'instruksi ComputeBudget tidak dikenal')
  }
  if (seen.has(type)) throw new RelayError('FORBIDDEN_INSTRUCTION', 400, `${type} ganda`)
  seen.add(type)
  if (type === 'SetComputeUnitLimit') {
    const { units } = ComputeBudgetInstruction.decodeSetComputeUnitLimit(ix)
    if (units > LIMITS.maxComputeUnitLimit) throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'compute unit limit terlalu besar')
  } else if (type === 'SetComputeUnitPrice') {
    const { microLamports } = ComputeBudgetInstruction.decodeSetComputeUnitPrice(ix)
    if (BigInt(microLamports) > LIMITS.maxComputeUnitPriceMicroLamports) {
      throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'priority fee terlalu besar')
    }
  } else {
    throw new RelayError('FORBIDDEN_INSTRUCTION', 400, `ComputeBudget ${type} tidak diizinkan`)
  }
}

/**
 * Pemeriksaan statis tanpa RPC: fee payer, daftar instruksi yang diizinkan, dan akun claim.
 * Program on-chain tetap menjadi penjaga utama; pemeriksaan ini mencegah relayer membayar fee
 * untuk transaksi yang bukan klaim Kirpul.
 */
export function validateClaimTx(tx: Transaction, cfg: RelayConfig): ClaimTxInfo {
  if (!eq(tx.feePayer, cfg.relayer)) throw new RelayError('WRONG_FEE_PAYER', 400)
  if (!tx.recentBlockhash) throw new RelayError('INVALID_TX', 400, 'recentBlockhash kosong')

  const claimIxs = tx.instructions.filter((ix) => ix.programId.equals(cfg.programId))
  if (claimIxs.length !== 1) throw new RelayError('INVALID_TX', 400, 'harus tepat satu instruksi claim')
  const claimIx = claimIxs[0]!
  if (!Buffer.from(claimIx.data).equals(CLAIM_IX_DISCRIMINATOR)) {
    throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'instruksi program bukan claim')
  }
  if (claimIx.keys.length !== CLAIM_ACCOUNT_COUNT) throw new RelayError('INVALID_TX', 400, 'jumlah akun claim salah')
  const k = (i: number) => claimIx.keys[i]!
  const A = CLAIM_ACCOUNTS
  const claim = k(A.claim).pubkey
  const recipient = k(A.recipient).pubkey
  const transfer = k(A.transfer).pubkey
  const sender = k(A.sender).pubkey
  const mint = k(A.mint).pubkey

  if (!k(A.claim).isSigner) throw new RelayError('INVALID_TX', 400, 'akun claim harus signer')
  if (!eq(k(A.payer).pubkey, cfg.relayer) || !k(A.payer).isSigner) {
    throw new RelayError('WRONG_FEE_PAYER', 400, 'payer claim harus relayer')
  }
  if (!cfg.mints.some((m) => m.equals(mint))) throw new RelayError('INVALID_TX', 400, 'mint tidak diizinkan')
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('transfer'), claim.toBuffer()], cfg.programId)
  if (!transfer.equals(pda)) throw new RelayError('INVALID_TX', 400, 'PDA transfer tidak cocok dengan claim')
  const vault = getAssociatedTokenAddressSync(mint, transfer, true)
  if (!k(A.vault).pubkey.equals(vault)) throw new RelayError('INVALID_TX', 400, 'vault salah')
  const recipientAta = getAssociatedTokenAddressSync(mint, recipient, true)
  if (!k(A.recipientToken).pubkey.equals(recipientAta)) throw new RelayError('INVALID_TX', 400, 'ATA penerima salah')
  if (
    !k(A.tokenProgram).pubkey.equals(TOKEN_PROGRAM_ID) ||
    !k(A.associatedTokenProgram).pubkey.equals(ASSOCIATED_TOKEN_PROGRAM_ID) ||
    !k(A.systemProgram).pubkey.equals(SystemProgram.programId)
  ) {
    throw new RelayError('INVALID_TX', 400, 'program token, ATA, atau system salah')
  }

  const budgetSeen = new Set<string>()
  let ataCount = 0
  for (const ix of tx.instructions) {
    if (ix === claimIx) continue
    if (ix.programId.equals(ComputeBudgetProgram.programId)) {
      checkComputeBudget(ix, budgetSeen)
      continue
    }
    if (ix.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID)) {
      // Hanya CreateIdempotent untuk ATA penerima yang sama dengan instruksi claim.
      const data = Buffer.from(ix.data)
      if (data.length !== 1 || data[0] !== ATA_CREATE_IDEMPOTENT || ix.keys.length !== 6 || ++ataCount > 1) {
        throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'instruksi ATA tidak diizinkan')
      }
      const [payer, ata, owner, ataMint, sys, tok] = ix.keys.map((m) => m.pubkey)
      if (
        !eq(payer, cfg.relayer) ||
        !eq(ata, recipientAta) ||
        !eq(owner, recipient) ||
        !eq(ataMint, mint) ||
        !eq(sys, SystemProgram.programId) ||
        !eq(tok, TOKEN_PROGRAM_ID)
      ) {
        throw new RelayError('FORBIDDEN_INSTRUCTION', 400, 'akun instruksi ATA tidak cocok')
      }
      continue
    }
    throw new RelayError('FORBIDDEN_INSTRUCTION', 400, `program ${ix.programId.toBase58()} tidak diizinkan`)
  }

  // Hanya dua penanda tangan: relayer (fee payer) dan kunci klaim.
  const signers = tx.signatures.map((s) => s.publicKey)
  if (signers.length !== 2 || !signers.some((s) => s.equals(claim))) {
    throw new RelayError('INVALID_TX', 400, 'penanda tangan harus relayer dan kunci klaim saja')
  }
  const claimSig = tx.signatures.find((s) => s.publicKey.equals(claim))
  if (!claimSig?.signature) throw new RelayError('INVALID_TX', 400, 'tanda tangan kunci klaim tidak ada')
  if (!tx.verifySignatures(false)) throw new RelayError('INVALID_TX', 400, 'tanda tangan tidak valid')

  return { claim, recipient, transfer, sender, mint }
}

export function checkTransferState(
  owner: PublicKey,
  data: Uint8Array,
  info: ClaimTxInfo,
  cfg: RelayConfig,
  nowSec: number,
): TransferAccount {
  if (!owner.equals(cfg.programId)) throw new RelayError('INVALID_TX', 400, 'akun Transfer bukan milik program')
  const t = decodeTransferAccount(data)
  if (!t.claimPubkey.equals(info.claim)) throw new RelayError('INVALID_TX', 400, 'claim_pubkey tidak cocok')
  if (!t.mint.equals(info.mint) || !cfg.mints.some((m) => m.equals(t.mint))) throw new RelayError('INVALID_TX', 400, 'mint akun tidak cocok')
  if (!t.sender.equals(info.sender)) throw new RelayError('INVALID_TX', 400, 'akun sender tidak cocok')
  if (t.status !== TransferStatus.Open) throw new RelayError('NOT_OPEN', 400)
  if (t.expiresAt <= BigInt(nowSec)) throw new RelayError('EXPIRED', 400)
  return t
}

// ---------- Alur lengkap ----------

/** Subset Connection yang dipakai, supaya mudah di-mock di test. */
export type RelayRpc = Pick<
  Connection,
  'getAccountInfo' | 'simulateTransaction' | 'sendRawTransaction' | 'getSignatureStatuses'
>

export interface RelayDeps {
  rpc: RelayRpc
  relayer: Keypair
  programId: PublicKey
  usdcMint: PublicKey
  /** Opsional. Bila ada, klaim transfer USDT juga diterima. */
  usdtMint?: PublicKey
  now?: () => number
  sleep?: (ms: number) => Promise<void>
}

// Kunci per transfer PDA yang sedang diproses di instance ini, mencegah klaim ganda bersamaan.
const inFlight = new Set<string>()

const rpcCall = async <T>(fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof RelayError) throw e
    throw new RelayError('RPC_ERROR', 502, (e as Error).message?.slice(0, 200))
  }
}

export async function relayClaim(txBase64: string, deps: RelayDeps): Promise<{ signature: string }> {
  const now = deps.now ?? Date.now
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  const cfg: RelayConfig = {
    relayer: deps.relayer.publicKey,
    programId: deps.programId,
    mints: deps.usdtMint ? [deps.usdcMint, deps.usdtMint] : [deps.usdcMint],
  }

  const tx = decodeTxBase64(txBase64)
  const originalMessage = tx.serializeMessage()
  const info = validateClaimTx(tx, cfg)

  const lockKey = info.transfer.toBase58()
  if (inFlight.has(lockKey)) throw new RelayError('NOT_OPEN', 400, 'klaim sedang diproses')
  inFlight.add(lockKey)
  try {
    const acc = await rpcCall(() => deps.rpc.getAccountInfo(info.transfer, 'confirmed'))
    if (!acc) throw new RelayError('INVALID_TX', 400, 'akun Transfer tidak ditemukan')
    checkTransferState(acc.owner, acc.data, info, cfg, Math.floor(now() / 1000))

    tx.partialSign(deps.relayer)
    // partialSign tidak boleh mengubah isi pesan yang sudah ditandatangani klien.
    if (!tx.serializeMessage().equals(originalMessage)) throw new RelayError('INVALID_TX', 400, 'pesan berubah saat ditandatangani')
    const raw = tx.serialize({ requireAllSignatures: true, verifySignatures: true })

    // Simulasi dengan sigVerify agar tanda tangan ikut dicek; blockhash klien tidak diganti.
    const sim = await rpcCall(() =>
      deps.rpc.simulateTransaction(VersionedTransaction.deserialize(raw), {
        sigVerify: true,
        replaceRecentBlockhash: false,
        commitment: 'confirmed',
      }),
    )
    if (sim.value.err) {
      throw new RelayError('SIMULATION_FAILED', 422, JSON.stringify(sim.value.err), (sim.value.logs ?? []).slice(-30))
    }

    const signature = await rpcCall(() => deps.rpc.sendRawTransaction(raw, { skipPreflight: true, maxRetries: 5 }))

    // Konfirmasi tingkat 'confirmed' dengan polling, batas waktu 30 detik.
    const maxPolls = Math.ceil(LIMITS.confirmTimeoutMs / LIMITS.confirmPollMs)
    for (let i = 0; i < maxPolls; i++) {
      const { value } = await rpcCall(() => deps.rpc.getSignatureStatuses([signature]))
      const st = value[0]
      if (st?.err) throw new RelayError('RPC_ERROR', 502, 'transaksi gagal on-chain', undefined, signature)
      if (st?.confirmationStatus === 'confirmed' || st?.confirmationStatus === 'finalized') return { signature }
      await sleep(LIMITS.confirmPollMs)
    }
    throw new RelayError('RPC_ERROR', 502, 'batas waktu konfirmasi', undefined, signature)
  } finally {
    inFlight.delete(lockKey)
  }
}
