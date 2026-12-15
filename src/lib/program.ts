/**
 * Klien program kirpul_escrow.
 *
 * src/idl/* is the output of `anchor build` (Anchor 1.2.2) for program
 * FEg5M4YFSTv49ReEYcy2pRhg4KvEAPugkZ18wui5w8gV. After changing the program, copy it again:
 *   bun run idl:copy
 * Program hanya menerima mint USDC_MINT dan USDT_MINT (konstanta di IDL); mint lain ditolak
 * MintNotAllowed (6008).
 * Kode di bawah memakai accountsPartial, jadi akun program (token, ATA, system) yang
 * punya address tetap di IDL ikut ter-resolve otomatis.
 */
import { AnchorProvider, BN, Program, type IdlAccounts } from '@anchor-lang/core'
import type { AnchorWallet } from '@solana/wallet-adapter-react'
import { getAssociatedTokenAddressSync } from '@solana/spl-token'
import { type Connection, PublicKey, type TransactionInstruction } from '@solana/web3.js'
import idlJson from '../idl/kirpul_escrow.json'
import type { KirpulEscrow } from '../idl/kirpul_escrow'
import { env } from './env'
import { transferPda } from './link'

export type TransferAccount = IdlAccounts<KirpulEscrow>['transfer']
export type TransferStatus = 'open' | 'claimed' | 'refunded'

const idl = { ...(idlJson as KirpulEscrow), address: env.programId.toBase58() } as KirpulEscrow

function idlConstant(name: string): string {
  const c = (idlJson as { constants?: { name: string; value: string }[] }).constants?.find(
    (x) => x.name === name,
  )
  if (!c) throw new Error(`Konstanta ${name} tidak ada di IDL`)
  return c.value
}

/** Mint yang diizinkan program (dari IDL, versi devnet). */
export const PROGRAM_USDC_MINT = new PublicKey(idlConstant('USDC_MINT'))
export const PROGRAM_USDT_MINT = new PublicKey(idlConstant('USDT_MINT'))
export type Asset = 'usdc' | 'usdt'
export const mintOfAsset = (asset: Asset): PublicKey =>
  asset === 'usdt' ? PROGRAM_USDT_MINT : PROGRAM_USDC_MINT
export const isAllowedMint = (mint: PublicKey): boolean =>
  mint.equals(PROGRAM_USDC_MINT) || mint.equals(PROGRAM_USDT_MINT)
export const assetOfMint = (mint: PublicKey): Asset | null =>
  mint.equals(PROGRAM_USDT_MINT) ? 'usdt' : mint.equals(PROGRAM_USDC_MINT) ? 'usdc' : null

/** Program baca saja (tanpa wallet). Cukup untuk fetch dan membangun instruksi. */
export function readonlyProgram(connection: Connection): Program<KirpulEscrow> {
  return new Program<KirpulEscrow>(idl, { connection })
}

/** Program dengan wallet (pengirim) untuk create_transfer dan refund. */
export function walletProgram(connection: Connection, wallet: AnchorWallet): Program<KirpulEscrow> {
  const provider = new AnchorProvider(connection, wallet, { commitment: 'confirmed' })
  return new Program<KirpulEscrow>(idl, provider)
}

export function statusOf(account: Pick<TransferAccount, 'status'>): TransferStatus {
  const s = account.status as Record<string, unknown>
  if ('claimed' in s) return 'claimed'
  if ('refunded' in s) return 'refunded'
  return 'open'
}

/** Status tampilan, termasuk kedaluwarsa yang belum ditarik. */
export type DisplayStatus = 'waiting' | 'claimed' | 'expired' | 'refunded'
export function displayStatusOf(account: TransferAccount, nowSec = Date.now() / 1000): DisplayStatus {
  const s = statusOf(account)
  if (s === 'claimed') return 'claimed'
  if (s === 'refunded') return 'refunded'
  return nowSec >= account.expiresAt.toNumber() ? 'expired' : 'waiting'
}

/** Vault = ATA(mint, owner = transfer PDA), allowOwnerOffCurve. */
export const vaultOf = (pda: PublicKey, mint = env.usdcMint) =>
  getAssociatedTokenAddressSync(mint, pda, true)

export const ataOf = (owner: PublicKey, mint = env.usdcMint) =>
  getAssociatedTokenAddressSync(mint, owner, true)

export async function createTransferIx(
  program: Program<KirpulEscrow>,
  args: {
    sender: PublicKey
    claimPubkey: PublicKey
    amountBase: bigint
    expiresAt: number
    /** USDC (default) atau USDT. Harus salah satu mint yang diizinkan program. */
    mint?: PublicKey
  },
): Promise<{ ix: TransactionInstruction; pda: PublicKey }> {
  const mint = args.mint ?? env.usdcMint
  if (!isAllowedMint(mint)) throw new Error(`Mint ${mint.toBase58()} tidak diizinkan program`)
  const pda = transferPda(args.claimPubkey, program.programId)
  const ix = await program.methods
    .createTransfer(new BN(args.amountBase.toString()), new BN(args.expiresAt))
    .accountsPartial({
      sender: args.sender,
      claim: args.claimPubkey,
      mint,
      senderToken: ataOf(args.sender, mint),
      transfer: pda,
      vault: vaultOf(pda, mint),
    })
    .instruction()
  return { ix, pda }
}

export async function claimIx(
  program: Program<KirpulEscrow>,
  args: {
    claimPubkey: PublicKey
    payer: PublicKey // relayer
    recipient: PublicKey // wallet penerima atau alamat deposit exchange
    pda: PublicKey
    sender: PublicKey // transfer.sender, menerima rent vault
    /** transfer.mint. Wajib diisi untuk transfer USDT. */
    mint?: PublicKey
  },
): Promise<TransactionInstruction> {
  const mint = args.mint ?? env.usdcMint
  return program.methods
    .claim()
    .accountsPartial({
      claim: args.claimPubkey,
      payer: args.payer,
      recipient: args.recipient,
      transfer: args.pda,
      sender: args.sender,
      mint,
      vault: vaultOf(args.pda, mint),
      recipientToken: ataOf(args.recipient, mint),
    })
    .instruction()
}

export async function refundIx(
  program: Program<KirpulEscrow>,
  args: { sender: PublicKey; pda: PublicKey; mint?: PublicKey },
): Promise<TransactionInstruction> {
  const mint = args.mint ?? env.usdcMint
  return program.methods
    .refund()
    .accountsPartial({
      sender: args.sender,
      transfer: args.pda,
      mint,
      vault: vaultOf(args.pda, mint),
      senderToken: ataOf(args.sender, mint),
    })
    .instruction()
}
