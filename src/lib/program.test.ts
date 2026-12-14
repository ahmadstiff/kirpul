import { Connection, Keypair } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import { BN } from '@anchor-lang/core'
import bs58 from 'bs58'
import {
  PROGRAM_USDC_MINT,
  PROGRAM_USDT_MINT,
  ataOf,
  claimIx,
  createTransferIx,
  isAllowedMint,
  readonlyProgram,
  refundIx,
  statusOf,
  vaultOf,
} from './program'
import { transferPda } from './link'

// Tidak ada panggilan jaringan: hanya membangun instruksi dan encode/decode akun.
const program = readonlyProgram(new Connection('http://127.0.0.1:8899'))

describe('program IDL hasil anchor build', () => {
  it('create_transfer: discriminator dan akun', async () => {
    const sender = Keypair.generate().publicKey
    const claim = Keypair.generate().publicKey
    const { ix, pda } = await createTransferIx(program, {
      sender,
      claimPubkey: claim,
      amountBase: 64_100_000n,
      expiresAt: 1_800_000_000,
    })
    expect([...ix.data.subarray(0, 8)]).toEqual([142, 232, 86, 212, 85, 158, 131, 190])
    expect(ix.data.readBigUInt64LE(8)).toBe(64_100_000n)
    expect(ix.data.readBigInt64LE(16)).toBe(1_800_000_000n)
    expect(pda.equals(transferPda(claim, program.programId))).toBe(true)
    const keys = ix.keys.map((k) => k.pubkey.toBase58())
    expect(keys[0]).toBe(sender.toBase58())
    expect(keys[1]).toBe(claim.toBase58())
    expect(keys[3]).toBe(ataOf(sender).toBase58())
    expect(keys[4]).toBe(pda.toBase58())
    expect(keys[5]).toBe(vaultOf(pda).toBase58())
    expect(ix.keys[0].isSigner && ix.keys[0].isWritable).toBe(true)
  })

  it('claim dan refund dapat dibangun', async () => {
    const pda = Keypair.generate().publicKey
    const sender = Keypair.generate().publicKey
    const c = await claimIx(program, {
      claimPubkey: Keypair.generate().publicKey,
      payer: Keypair.generate().publicKey,
      recipient: Keypair.generate().publicKey,
      pda,
      sender,
    })
    expect(c.keys).toHaveLength(11)
    expect(c.keys[0].isSigner && c.keys[1].isSigner).toBe(true)
    const r = await refundIx(program, { sender, pda })
    expect(r.keys).toHaveLength(8)
  })

  it('akun Transfer: sender ada di offset 8 (memcmp riwayat)', async () => {
    const sender = Keypair.generate().publicKey
    const data = await program.coder.accounts.encode('transfer', {
      sender,
      claimPubkey: Keypair.generate().publicKey,
      mint: Keypair.generate().publicKey,
      amount: new BN(1_000_000),
      createdAt: new BN(1),
      expiresAt: new BN(2),
      status: { open: {} },
      bump: 255,
    })
    expect(bs58.encode(data.subarray(8, 40))).toBe(sender.toBase58())
    const decoded = program.coder.accounts.decode('transfer', data)
    expect(statusOf(decoded)).toBe('open')
    expect(data.length).toBe(8 + 32 * 3 + 8 * 3 + 1 + 1)
  })

  it('USDT: create memakai mint USDT, mint lain ditolak di klien', async () => {
    expect(program.programId.toBase58()).toBe('GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN')
    expect(PROGRAM_USDC_MINT.toBase58()).toBe('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')
    expect(isAllowedMint(PROGRAM_USDT_MINT)).toBe(true)
    expect(isAllowedMint(Keypair.generate().publicKey)).toBe(false)
    const sender = Keypair.generate().publicKey
    const { ix, pda } = await createTransferIx(program, {
      sender,
      claimPubkey: Keypair.generate().publicKey,
      amountBase: 5_000_000n,
      expiresAt: 1_800_000_000,
      mint: PROGRAM_USDT_MINT,
    })
    expect(ix.keys[2].pubkey.equals(PROGRAM_USDT_MINT)).toBe(true)
    expect(ix.keys[3].pubkey.equals(ataOf(sender, PROGRAM_USDT_MINT))).toBe(true)
    expect(ix.keys[5].pubkey.equals(vaultOf(pda, PROGRAM_USDT_MINT))).toBe(true)
    await expect(
      createTransferIx(program, {
        sender,
        claimPubkey: Keypair.generate().publicKey,
        amountBase: 1n,
        expiresAt: 1_800_000_000,
        mint: Keypair.generate().publicKey,
      }),
    ).rejects.toThrow('tidak diizinkan')
  })
})
