# Program escrow

Program Anchor `kirpul_escrow` (anchor-lang 1.2.2, Rust 1.89.0). Semua kode di tab ini disalin dari repo `hackathon-longtail/kirpul` di project files (repo yang dibangun tiga thread kode pada 14 Des 2026), bukan dari kirpul-scaffold.

## Ringkasan

- Program id devnet: `GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN`. Sudah ada di `declare_id!`, Anchor.toml, IDL, dan .env.example. Belum ter-deploy, karena jaringan sesi agent tidak bisa menjangkau RPC devnet.
- Tiga instruksi: `create_transfer` (9 akun), `claim` (11 akun, gasless lewat relayer), dan `refund` (8 akun, setelah kedaluwarsa). PDA Transfer `[b"transfer", claim_pubkey]`, vault = ATA(mint, PDA). Layout Transfer 130 byte, sender di offset 8.
- Mint dikunci on-chain (allowlist): USDC devnet Circle `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` dan USDT uji Kirpul `9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L` (6 desimal). Build dengan `--features mainnet` memakai alamat mainnet.
- Batas 100 token per kiriman (USDC dan USDT), masa berlaku 1 sampai 30 hari dengan toleransi 60 detik.
- Error: 6000 InvalidAmount, 6001 AmountTooLarge ("Jumlah melebihi batas 100 USDC/USDT"), 6002 InvalidExpiry, 6003 InvalidMint (desimal bukan 6 atau mint tidak sesuai transfer), 6004 NotOpen, 6005 Expired, 6006 NotExpired, 6007 Unauthorized, 6008 MintNotAllowed (mint di luar allowlist).
- Kunci devnet (deployer, keypair program, keypair mint USDT) ada di `anchor/.keys/`, di-gitignore, dan tidak pernah ditulis ke dokumen ini.

## Tes

16 tes LiteSVM di `tests/test_kirpul_escrow.rs`, dijalankan lewat `anchor test` (script `cargo test`): t1 sampai t7 (create, claim, klaim kedua ditolak, refund sebelum dan sesudah kedaluwarsa, create dan claim USDT, refund USDT) dan n1 sampai n9 (jumlah 0 dan di atas 100, masa di luar 1 sampai 30 hari, mint bukan 6 desimal, keypair salah, refund oleh bukan pengirim, claim setelah kedaluwarsa, refund setelah claim, mint 6 desimal di luar allowlist, claim dengan mint lain). Menurut thread program, ke-16 tes lolos setelah `anchor build`. Di salinan yang dicek di sini hanya `cargo check --tests` yang bisa jalan, karena `anchor build` butuh toolchain SBF.

## Toolchain

Anchor CLI 1.2.2, Agave 4.1.2 (sesuai quick install di anchor-lang.com; Agave 3.1.10 tidak bisa menjalankan anchor build 1.2.2 karena default platform-tools v1.57), platform-tools v1.57, SBPF v3, Rust 1.89.0. `anchor/Cargo.lock` wajib ikut di-commit.

## Deploy dan USDT uji

Mint USDT uji sudah dibuat sebagai keypair dan alamatnya sudah tertanam di `lib.rs` dan `.env.example`. Skrip deploy membuat akun mint itu di devnet bila belum ada, jadi tidak ada langkah tempel mint manual lagi.

```
cd anchor
bash scripts/deploy-devnet.sh            # airdrop SOL, anchor build, anchor test, anchor deploy, buat mint USDT uji
bash scripts/mint-usdt.sh <wallet> 100    # kirim 100 USDT uji ke wallet demo
cd .. && bun run idl:copy                 # hanya bila IDL berubah
```

Kalau devnet menolak SBPF v3, build ulang dengan `ANCHOR_BUILD_SBF_ARCH=v0 bash scripts/deploy-devnet.sh`. USDC devnet diambil dari faucet.circle.com.

## Kode lengkap

`Cargo.lock` tidak dicantumkan (116 KB); ambil dari repo di project files.

### `anchor/Anchor.toml`

```
skip_local_validator = true

[toolchain]
anchor_version = "1.2.2"

[features]
resolution = true
skip-lint = false

[programs.localnet]
kirpul_escrow = "GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN"

[programs.devnet]
kirpul_escrow = "GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN"

[provider]
cluster = "localnet"
wallet = ".keys/deployer.json"

[scripts]
test = "cargo test"

[hooks]
```

### `anchor/Cargo.toml`

```
[workspace]
members = [
    "programs/*"
]
resolver = "2"

[workspace.package]
edition = "2021"
rust-version = "1.89.0"

[profile.release]
overflow-checks = true
lto = "fat"
codegen-units = 1
[profile.release.build-override]
opt-level = 3
incremental = false
codegen-units = 1
```

### `anchor/rust-toolchain.toml`

```
[toolchain]
channel = "1.89.0"
components = ["rustfmt","clippy"]
profile = "minimal"
```

### `anchor/.gitignore`

```
.anchor
.DS_Store
target
**/*.rs.bk
node_modules
test-ledger
.yarn
.surfpool
.keys
```

### `anchor/scripts/deploy-devnet.sh`

```
#!/usr/bin/env bash
# Deploy kirpul_escrow ke DEVNET dan buat mint USDT uji. Jalankan dari folder anchor/:
#   bash scripts/deploy-devnet.sh
# Butuh: solana (Agave 4.1.x), anchor-cli 1.2.2, spl-token (ikut rilis Agave).
# Semua kunci di .keys/ (gitignored, khusus devnet):
#   deployer.json               wallet deploy, mint authority USDT uji
#   kirpul_escrow-keypair.json  program id GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN
#   usdt-mint.json              mint USDT uji 9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L
# Kalau devnet menolak SBPF v3, build ulang dengan: ANCHOR_BUILD_SBF_ARCH=v0 bash scripts/deploy-devnet.sh
set -euo pipefail
cd "$(dirname "$0")/.."
URL=https://api.devnet.solana.com
KEYS=.keys
DEPLOYER=$KEYS/deployer.json

for f in deployer.json kirpul_escrow-keypair.json usdt-mint.json; do
  [ -f "$KEYS/$f" ] || { echo "Tidak ada $KEYS/$f"; exit 1; }
done

PROGRAM_ID=$(solana-keygen pubkey $KEYS/kirpul_escrow-keypair.json)
USDT_MINT=$(solana-keygen pubkey $KEYS/usdt-mint.json)
DEPLOYER_PK=$(solana-keygen pubkey $DEPLOYER)
echo "Program : $PROGRAM_ID"
echo "USDT uji: $USDT_MINT"
echo "Deployer: $DEPLOYER_PK"

# 1. SOL devnet untuk deploy (program ~196 KB butuh sekitar 1,4 SOL rent + buffer sementara).
bal() { solana balance -u $URL "$DEPLOYER_PK" | awk '{print $1}'; }
for i in 1 2; do
  if awk "BEGIN{exit !($(bal) < 3)}"; then
    solana airdrop 2 "$DEPLOYER_PK" -u $URL || echo "Airdrop gagal. Isi lewat https://faucet.solana.com (Devnet) ke $DEPLOYER_PK lalu jalankan lagi."
    sleep 5
  fi
done
echo "Saldo deployer: $(bal) SOL"

# 2. Build dengan program id tetap, lalu tes LiteSVM.
mkdir -p target/deploy
cp $KEYS/kirpul_escrow-keypair.json target/deploy/kirpul_escrow-keypair.json
anchor build
anchor test --skip-build

# 3. Deploy (upgrade authority = deployer).
anchor deploy --provider.cluster devnet --provider.wallet $DEPLOYER
solana program show "$PROGRAM_ID" -u $URL

# 4. Mint USDT uji (6 desimal), sekali saja.
if solana account "$USDT_MINT" -u $URL >/dev/null 2>&1; then
  echo "Mint USDT uji sudah ada."
else
  spl-token create-token --decimals 6 -u $URL --fee-payer $DEPLOYER --mint-authority "$DEPLOYER_PK" $KEYS/usdt-mint.json
fi
echo "Selesai. Isi VITE_PROGRAM_ID/PROGRAM_ID=$PROGRAM_ID dan VITE_USDT_MINT/USDT_MINT=$USDT_MINT"
```

### `anchor/scripts/mint-usdt.sh`

```
#!/usr/bin/env bash
# Kirim USDT uji (devnet) ke sebuah wallet. Jalankan dari folder anchor/:
#   bash scripts/mint-usdt.sh <alamat_wallet> [jumlah, default 100]
set -euo pipefail
cd "$(dirname "$0")/.."
URL=https://api.devnet.solana.com
OWNER=${1:?alamat wallet tujuan}
AMOUNT=${2:-100}
USDT_MINT=$(solana-keygen pubkey .keys/usdt-mint.json)
spl-token create-account "$USDT_MINT" --owner "$OWNER" --fee-payer .keys/deployer.json -u $URL || true
spl-token mint "$USDT_MINT" "$AMOUNT" --recipient-owner "$OWNER" --fee-payer .keys/deployer.json \
  --mint-authority .keys/deployer.json -u $URL
```

### `anchor/programs/kirpul_escrow/Cargo.toml`

```
[package]
name = "kirpul_escrow"
version = "0.1.0"
description = "Kirpul: escrow USDC/USDT berbasis link klaim"
edition.workspace = true
rust-version.workspace = true

[lib]
crate-type = ["cdylib", "lib"]
name = "kirpul_escrow"

[features]
default = []
cpi = ["no-entrypoint"]
no-entrypoint = []
no-log-ix-name = []
idl-build = ["anchor-lang/idl-build", "anchor-spl/idl-build"]
anchor-debug = []
custom-heap = []
custom-panic = []
mainnet = []

[dependencies]
anchor-lang = { version = "1.2.2", features = ["init-if-needed"] }
anchor-spl = "1.2.2"

[dev-dependencies]
litesvm = "0.15.0"
solana-message = "4"
solana-transaction = "4"
solana-signer = "3"
solana-keypair = "3"
solana-account = "4"
solana-instruction-error = "2"
solana-transaction-error = "3"

[lints.rust]
unexpected_cfgs = { level = "warn", check-cfg = ['cfg(target_os, values("solana"))'] }
```

### `anchor/programs/kirpul_escrow/src/lib.rs`

```
use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token::{self, CloseAccount, Mint, Token, TokenAccount, TransferChecked},
};

declare_id!("GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN");

#[constant]
pub const TRANSFER_SEED: &[u8] = b"transfer";

/// Batas maksimum 100 token (USDC dan USDT sama-sama 6 desimal).
#[constant]
pub const MAX_AMOUNT: u64 = 100_000_000;

/// Desimal mint yang diterima (USDC dan USDT).
#[constant]
pub const USDC_DECIMALS: u8 = 6;

/// Mint yang boleh dipakai create_transfer. Default devnet; build dengan
/// `--features mainnet` untuk alamat mainnet.
#[cfg(not(feature = "mainnet"))]
#[constant]
pub const USDC_MINT: Pubkey = pubkey!("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"); // USDC devnet Circle
#[cfg(not(feature = "mainnet"))]
#[constant]
pub const USDT_MINT: Pubkey = pubkey!("9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L"); // USDT uji Kirpul (devnet)
#[cfg(feature = "mainnet")]
#[constant]
pub const USDC_MINT: Pubkey = pubkey!("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
#[cfg(feature = "mainnet")]
#[constant]
pub const USDT_MINT: Pubkey = pubkey!("Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB");

pub fn is_allowed_mint(mint: &Pubkey) -> bool {
    *mint == USDC_MINT || *mint == USDT_MINT
}

pub const DAY_SECONDS: i64 = 86_400;
/// Toleransi selisih jam antara klien dan cluster.
pub const EXPIRY_TOLERANCE_SECONDS: i64 = 60;
pub const MIN_EXPIRY_SECONDS: i64 = DAY_SECONDS - EXPIRY_TOLERANCE_SECONDS;
pub const MAX_EXPIRY_SECONDS: i64 = 30 * DAY_SECONDS + EXPIRY_TOLERANCE_SECONDS;

#[program]
pub mod kirpul_escrow {
    use super::*;

    /// Pengirim mengunci `amount` USDC atau USDT ke vault milik PDA Transfer.
    pub fn create_transfer<'info>(
        ctx: Context<'info, CreateTransfer<'info>>,
        amount: u64,
        expires_at: i64,
    ) -> Result<()> {
        require!(amount > 0, KirpulError::InvalidAmount);
        require!(amount <= MAX_AMOUNT, KirpulError::AmountTooLarge);

        let now = Clock::get()?.unix_timestamp;
        let delta = expires_at
            .checked_sub(now)
            .ok_or(error!(KirpulError::InvalidExpiry))?;
        require!(
            (MIN_EXPIRY_SECONDS..=MAX_EXPIRY_SECONDS).contains(&delta),
            KirpulError::InvalidExpiry
        );

        let transfer = &mut ctx.accounts.transfer;
        transfer.sender = ctx.accounts.sender.key();
        transfer.claim_pubkey = ctx.accounts.claim.key();
        transfer.mint = ctx.accounts.mint.key();
        transfer.amount = amount;
        transfer.created_at = now;
        transfer.expires_at = expires_at;
        transfer.status = TransferStatus::Open;
        transfer.bump = ctx.bumps.transfer;

        let cpi_accounts = TransferChecked {
            from: ctx.accounts.sender_token.to_account_info(),
            mint: ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.vault.to_account_info(),
            authority: ctx.accounts.sender.to_account_info(),
        };
        token::transfer_checked(
            CpiContext::new(Token::id(), cpi_accounts),
            amount,
            ctx.accounts.mint.decimals,
        )?;

        Ok(())
    }

    /// Penerima (pemegang claim keypair) menarik dana ke ATA `recipient`.
    /// `payer` (relayer) membayar fee dan rent ATA penerima bila perlu.
    pub fn claim<'info>(ctx: Context<'info, Claim<'info>>) -> Result<()> {
        let transfer = &ctx.accounts.transfer;
        require!(
            transfer.status == TransferStatus::Open,
            KirpulError::NotOpen
        );
        let now = Clock::get()?.unix_timestamp;
        require!(now < transfer.expires_at, KirpulError::Expired);

        let amount = transfer.amount;
        let claim_key = transfer.claim_pubkey;
        let bump = transfer.bump;
        let seeds: &[&[u8]] = &[TRANSFER_SEED, claim_key.as_ref(), &[bump]];
        let signer_seeds = &[seeds];

        token::transfer_checked(
            CpiContext::new_with_signer(
                Token::id(),
                TransferChecked {
                    from: ctx.accounts.vault.to_account_info(),
                    mint: ctx.accounts.mint.to_account_info(),
                    to: ctx.accounts.recipient_token.to_account_info(),
                    authority: ctx.accounts.transfer.to_account_info(),
                },
                signer_seeds,
            ),
            amount,
            ctx.accounts.mint.decimals,
        )?;

        token::close_account(CpiContext::new_with_signer(
            Token::id(),
            CloseAccount {
                account: ctx.accounts.vault.to_account_info(),
                destination: ctx.accounts.sender.to_account_info(),
                authority: ctx.accounts.transfer.to_account_info(),
            },
            signer_seeds,
        ))?;

        ctx.accounts.transfer.status = TransferStatus::Claimed;
        Ok(())
    }

    /// Pengirim menarik kembali dana setelah expiry bila belum diklaim.
    pub fn refund<'info>(ctx: Context<'info, Refund<'info>>) -> Result<()> {
        let transfer = &ctx.accounts.transfer;
        require!(
            transfer.status == TransferStatus::Open,
            KirpulError::NotOpen
        );
        let now = Clock::get()?.unix_timestamp;
        require!(now >= transfer.expires_at, KirpulError::NotExpired);

        let amount = transfer.amount;
        let claim_key = transfer.claim_pubkey;
        let bump = transfer.bump;
        let seeds: &[&[u8]] = &[TRANSFER_SEED, claim_key.as_ref(), &[bump]];
        let signer_seeds = &[seeds];

        token::transfer_checked(
            CpiContext::new_with_signer(
                Token::id(),
                TransferChecked {
                    from: ctx.accounts.vault.to_account_info(),
                    mint: ctx.accounts.mint.to_account_info(),
                    to: ctx.accounts.sender_token.to_account_info(),
                    authority: ctx.accounts.transfer.to_account_info(),
                },
                signer_seeds,
            ),
            amount,
            ctx.accounts.mint.decimals,
        )?;

        token::close_account(CpiContext::new_with_signer(
            Token::id(),
            CloseAccount {
                account: ctx.accounts.vault.to_account_info(),
                destination: ctx.accounts.sender.to_account_info(),
                authority: ctx.accounts.transfer.to_account_info(),
            },
            signer_seeds,
        ))?;

        ctx.accounts.transfer.status = TransferStatus::Refunded;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct CreateTransfer<'info> {
    #[account(mut)]
    pub sender: Signer<'info>,

    /// CHECK: hanya pubkey klaim (dari Keypair.fromSeed). Tidak dibaca dan tidak ditulis.
    pub claim: UncheckedAccount<'info>,

    #[account(
        constraint = is_allowed_mint(&mint.key()) @ KirpulError::MintNotAllowed,
        constraint = mint.decimals == USDC_DECIMALS @ KirpulError::InvalidMint,
    )]
    pub mint: Account<'info, Mint>,

    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = sender,
        associated_token::token_program = token_program,
    )]
    pub sender_token: Account<'info, TokenAccount>,

    #[account(
        init,
        payer = sender,
        space = 8 + Transfer::INIT_SPACE,
        seeds = [TRANSFER_SEED, claim.key().as_ref()],
        bump,
    )]
    pub transfer: Account<'info, Transfer>,

    #[account(
        init,
        payer = sender,
        associated_token::mint = mint,
        associated_token::authority = transfer,
        associated_token::token_program = token_program,
    )]
    pub vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Claim<'info> {
    pub claim: Signer<'info>,

    /// Relayer: fee payer transaksi dan payer rent ATA penerima.
    #[account(mut)]
    pub payer: Signer<'info>,

    /// CHECK: pubkey tujuan apa pun (wallet biasa atau alamat deposit exchange).
    /// Validasi kepemilikan dilakukan lewat constraint ATA pada `recipient_token`.
    pub recipient: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [TRANSFER_SEED, claim.key().as_ref()],
        bump = transfer.bump,
        constraint = transfer.claim_pubkey == claim.key() @ KirpulError::Unauthorized,
    )]
    pub transfer: Account<'info, Transfer>,

    /// CHECK: hanya menerima lamports rent vault; alamat dipaksa sama dengan transfer.sender.
    #[account(mut, address = transfer.sender @ KirpulError::Unauthorized)]
    pub sender: UncheckedAccount<'info>,

    #[account(address = transfer.mint @ KirpulError::InvalidMint)]
    pub mint: Account<'info, Mint>,

    /// CHECK: ATA(mint, transfer). Sengaja UncheckedAccount supaya klaim kedua (vault sudah
    /// ditutup) gagal dengan NotOpen, bukan AccountNotInitialized. Alamat dipaksa lewat
    /// constraint, isi divalidasi oleh SPL Token saat CPI.
    #[account(
        mut,
        address = anchor_spl::associated_token::get_associated_token_address(
            &transfer.key(),
            &mint.key(),
        ),
    )]
    pub vault: UncheckedAccount<'info>,

    #[account(
        init_if_needed,
        payer = payer,
        associated_token::mint = mint,
        associated_token::authority = recipient,
        associated_token::token_program = token_program,
    )]
    pub recipient_token: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Refund<'info> {
    #[account(mut)]
    pub sender: Signer<'info>,

    #[account(
        mut,
        has_one = sender @ KirpulError::Unauthorized,
        seeds = [TRANSFER_SEED, transfer.claim_pubkey.as_ref()],
        bump = transfer.bump,
    )]
    pub transfer: Account<'info, Transfer>,

    #[account(address = transfer.mint @ KirpulError::InvalidMint)]
    pub mint: Account<'info, Mint>,

    /// CHECK: ATA(mint, transfer). Lihat catatan pada `Claim::vault`.
    #[account(
        mut,
        address = anchor_spl::associated_token::get_associated_token_address(
            &transfer.key(),
            &mint.key(),
        ),
    )]
    pub vault: UncheckedAccount<'info>,

    #[account(
        init_if_needed,
        payer = sender,
        associated_token::mint = mint,
        associated_token::authority = sender,
        associated_token::token_program = token_program,
    )]
    pub sender_token: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Transfer {
    /// Offset 8, tepat setelah discriminator. Dipakai memcmp riwayat pengirim.
    pub sender: Pubkey,
    pub claim_pubkey: Pubkey,
    pub mint: Pubkey,
    pub amount: u64,
    pub created_at: i64,
    pub expires_at: i64,
    pub status: TransferStatus,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum TransferStatus {
    Open,
    Claimed,
    Refunded,
}

#[error_code]
pub enum KirpulError {
    #[msg("Jumlah harus lebih dari 0")]
    InvalidAmount,
    #[msg("Jumlah melebihi batas 100 USDC/USDT")]
    AmountTooLarge,
    #[msg("Masa berlaku harus antara 1 dan 30 hari")]
    InvalidExpiry,
    #[msg("Mint tidak valid (harus 6 desimal dan sesuai transfer)")]
    InvalidMint,
    #[msg("Transfer sudah tidak berstatus Open")]
    NotOpen,
    #[msg("Transfer sudah kedaluwarsa")]
    Expired,
    #[msg("Transfer belum kedaluwarsa")]
    NotExpired,
    #[msg("Penandatangan tidak berhak")]
    Unauthorized,
    #[msg("Mint tidak diizinkan (hanya USDC atau USDT)")]
    MintNotAllowed,
}
```

### `anchor/programs/kirpul_escrow/tests/test_kirpul_escrow.rs`

```
#![allow(clippy::result_large_err)]
//! Test LiteSVM untuk kirpul_escrow. Dijalankan oleh `anchor test` (script test = "cargo test")
//! setelah `anchor build` menghasilkan target/deploy/kirpul_escrow.so.
use {
    anchor_lang::{
        prelude::{Clock, Pubkey},
        solana_program::{
            instruction::Instruction, program_option::COption, program_pack::Pack, system_program,
        },
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    anchor_spl::{
        associated_token::{self, get_associated_token_address},
        token::spl_token::{
            self,
            state::{Account as SplAccount, AccountState, Mint as SplMint},
        },
    },
    kirpul_escrow::{
        KirpulError, Transfer, TransferStatus, MAX_AMOUNT, TRANSFER_SEED, USDC_MINT, USDT_MINT,
    },
    litesvm::{types::TransactionResult, LiteSVM},
    solana_account::Account,
    solana_instruction_error::InstructionError,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
    solana_transaction_error::TransactionError,
};

const DAY: i64 = 86_400;
const USDC: u64 = 1_000_000;
const SENDER_START: u64 = 500 * USDC;

struct Env {
    svm: LiteSVM,
    program_id: Pubkey,
    sender: Keypair,
    relayer: Keypair,
    mint: Pubkey,
}

fn program_so() -> Vec<u8> {
    // Dibaca saat runtime (bukan include_bytes!) supaya `cargo check --tests` tetap jalan
    // walau .so belum dibangun.
    let path = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../target/deploy/kirpul_escrow.so"
    );
    std::fs::read(path).unwrap_or_else(|_| panic!("{path} belum ada, jalankan `anchor build`"))
}

/// Tanam akun mint SPL di alamat `mint` (tanpa mint authority asli).
fn put_mint_at(svm: &mut LiteSVM, mint: Pubkey, decimals: u8) -> Pubkey {
    let mut data = vec![0u8; SplMint::LEN];
    SplMint::pack(
        SplMint {
            mint_authority: COption::Some(Pubkey::new_unique()),
            supply: u64::MAX / 2,
            decimals,
            is_initialized: true,
            freeze_authority: COption::None,
        },
        &mut data,
    )
    .unwrap();
    svm.set_account(
        mint,
        Account {
            lamports: svm.minimum_balance_for_rent_exemption(SplMint::LEN),
            data,
            owner: spl_token::ID,
            executable: false,
            rent_epoch: 0,
        },
    )
    .unwrap();
    mint
}

fn put_token_account(svm: &mut LiteSVM, owner: &Pubkey, mint: &Pubkey, amount: u64) -> Pubkey {
    let ata = get_associated_token_address(owner, mint);
    let mut data = vec![0u8; SplAccount::LEN];
    SplAccount::pack(
        SplAccount {
            mint: *mint,
            owner: *owner,
            amount,
            delegate: COption::None,
            state: AccountState::Initialized,
            is_native: COption::None,
            delegated_amount: 0,
            close_authority: COption::None,
        },
        &mut data,
    )
    .unwrap();
    svm.set_account(
        ata,
        Account {
            lamports: svm.minimum_balance_for_rent_exemption(SplAccount::LEN),
            data,
            owner: spl_token::ID,
            executable: false,
            rent_epoch: 0,
        },
    )
    .unwrap();
    ata
}

fn put_mint(svm: &mut LiteSVM, decimals: u8) -> Pubkey {
    put_mint_at(svm, Pubkey::new_unique(), decimals)
}

fn setup() -> Env {
    setup_with(USDC_MINT)
}

/// Lingkungan dengan mint `mint_addr` (USDC atau USDT) dan saldo pengirim SENDER_START.
fn setup_with(mint_addr: Pubkey) -> Env {
    let program_id = kirpul_escrow::id();
    let mut svm = LiteSVM::new();
    svm.add_program(program_id, &program_so()).unwrap();

    let sender = Keypair::new();
    let relayer = Keypair::new();
    svm.airdrop(&sender.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&relayer.pubkey(), 2_000_000_000).unwrap();

    // Jam awal yang realistis (default LiteSVM bisa 0).
    let mut clock = svm.get_sysvar::<Clock>();
    clock.unix_timestamp = 1_765_700_000;
    svm.set_sysvar(&clock);

    let mint = put_mint_at(&mut svm, mint_addr, 6);
    put_token_account(&mut svm, &sender.pubkey(), &mint, SENDER_START);

    Env {
        svm,
        program_id,
        sender,
        relayer,
        mint,
    }
}

fn now(svm: &LiteSVM) -> i64 {
    svm.get_sysvar::<Clock>().unix_timestamp
}

/// Memajukan waktu on-chain. Clock::get() di program membaca sysvar ini.
fn warp_seconds(svm: &mut LiteSVM, seconds: i64) {
    let mut clock = svm.get_sysvar::<Clock>();
    clock.unix_timestamp += seconds;
    clock.slot += (seconds as u64) * 2;
    svm.set_sysvar(&clock);
}

fn transfer_pda(program_id: &Pubkey, claim: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[TRANSFER_SEED, claim.as_ref()], program_id).0
}

fn send(
    svm: &mut LiteSVM,
    ix: Instruction,
    fee_payer: &Keypair,
    signers: &[&Keypair],
) -> TransactionResult {
    // Blockhash baru tiap kirim supaya tx identik (mis. klaim kedua) tidak ditolak AlreadyProcessed.
    svm.expire_blockhash();
    let msg =
        Message::new_with_blockhash(&[ix], Some(&fee_payer.pubkey()), &svm.latest_blockhash());
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), signers).unwrap();
    svm.send_transaction(tx)
}

fn ix_create(
    env: &Env,
    claim: &Pubkey,
    mint: &Pubkey,
    amount: u64,
    expires_at: i64,
) -> Instruction {
    let transfer = transfer_pda(&env.program_id, claim);
    Instruction::new_with_bytes(
        env.program_id,
        &kirpul_escrow::instruction::CreateTransfer { amount, expires_at }.data(),
        kirpul_escrow::accounts::CreateTransfer {
            sender: env.sender.pubkey(),
            claim: *claim,
            mint: *mint,
            sender_token: get_associated_token_address(&env.sender.pubkey(), mint),
            transfer,
            vault: get_associated_token_address(&transfer, mint),
            token_program: spl_token::ID,
            associated_token_program: associated_token::ID,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

fn ix_claim(
    env: &Env,
    claim_signer: &Pubkey,
    transfer: &Pubkey,
    recipient: &Pubkey,
) -> Instruction {
    ix_claim_with_mint(env, claim_signer, transfer, recipient, &env.mint)
}

fn ix_claim_with_mint(
    env: &Env,
    claim_signer: &Pubkey,
    transfer: &Pubkey,
    recipient: &Pubkey,
    mint: &Pubkey,
) -> Instruction {
    Instruction::new_with_bytes(
        env.program_id,
        &kirpul_escrow::instruction::Claim {}.data(),
        kirpul_escrow::accounts::Claim {
            claim: *claim_signer,
            payer: env.relayer.pubkey(),
            recipient: *recipient,
            transfer: *transfer,
            sender: env.sender.pubkey(),
            mint: *mint,
            vault: get_associated_token_address(transfer, mint),
            recipient_token: get_associated_token_address(recipient, mint),
            token_program: spl_token::ID,
            associated_token_program: associated_token::ID,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

fn ix_refund(env: &Env, signer: &Pubkey, transfer: &Pubkey) -> Instruction {
    Instruction::new_with_bytes(
        env.program_id,
        &kirpul_escrow::instruction::Refund {}.data(),
        kirpul_escrow::accounts::Refund {
            sender: *signer,
            transfer: *transfer,
            mint: env.mint,
            vault: get_associated_token_address(transfer, &env.mint),
            sender_token: get_associated_token_address(signer, &env.mint),
            token_program: spl_token::ID,
            associated_token_program: associated_token::ID,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

fn token_balance(svm: &LiteSVM, addr: &Pubkey) -> u64 {
    let acc = svm.get_account(addr).expect("token account ada");
    SplAccount::unpack(&acc.data).unwrap().amount
}

fn account_closed(svm: &LiteSVM, addr: &Pubkey) -> bool {
    svm.get_account(addr)
        .map(|a| a.lamports == 0 && a.data.is_empty())
        .unwrap_or(true)
}

fn fetch_transfer(svm: &LiteSVM, addr: &Pubkey) -> Transfer {
    let acc = svm.get_account(addr).expect("transfer ada");
    Transfer::try_deserialize(&mut acc.data.as_slice()).unwrap()
}

fn assert_err(res: TransactionResult, code: u32) {
    match res {
        Ok(_) => panic!("seharusnya gagal dengan kode {code}"),
        Err(e) => assert_eq!(
            e.err,
            TransactionError::InstructionError(0, InstructionError::Custom(code)),
            "log: {:#?}",
            e.meta.logs
        ),
    }
}

fn code(e: KirpulError) -> u32 {
    e.into()
}

/// Buat satu transfer Open dan kembalikan (claim keypair, transfer PDA).
fn create_ok(env: &mut Env, amount: u64, ttl: i64) -> (Keypair, Pubkey) {
    let claim = Keypair::new();
    let expires_at = now(&env.svm) + ttl;
    let ix = ix_create(env, &claim.pubkey(), &env.mint.clone(), amount, expires_at);
    let sender = env.sender.insecure_clone();
    send(&mut env.svm, ix, &sender, &[&sender]).expect("create_transfer sukses");
    let pda = transfer_pda(&env.program_id, &claim.pubkey());
    (claim, pda)
}

// ---------- 5 test minimum ----------

#[test]
fn t1_create_sukses() {
    let mut env = setup();
    let (claim, pda) = create_ok(&mut env, 25 * USDC, 7 * DAY);

    let t = fetch_transfer(&env.svm, &pda);
    assert_eq!(t.sender, env.sender.pubkey());
    assert_eq!(t.claim_pubkey, claim.pubkey());
    assert_eq!(t.mint, env.mint);
    assert_eq!(t.amount, 25 * USDC);
    assert_eq!(t.expires_at - t.created_at, 7 * DAY);
    assert_eq!(t.status, TransferStatus::Open);

    let vault = get_associated_token_address(&pda, &env.mint);
    assert_eq!(token_balance(&env.svm, &vault), 25 * USDC);
    let sender_ata = get_associated_token_address(&env.sender.pubkey(), &env.mint);
    assert_eq!(
        token_balance(&env.svm, &sender_ata),
        SENDER_START - 25 * USDC
    );

    // Offset 8 = sender, dipakai memcmp riwayat di klien.
    let raw = env.svm.get_account(&pda).unwrap().data;
    assert_eq!(raw.len(), 130);
    assert_eq!(&raw[8..40], env.sender.pubkey().as_ref());
}

#[test]
fn t2_claim_sukses_saldo_bertambah_vault_tertutup() {
    let mut env = setup();
    let (claim, pda) = create_ok(&mut env, 40 * USDC, 3 * DAY);
    let recipient = Pubkey::new_unique(); // wallet baru, tanpa SOL dan tanpa ATA
    let vault = get_associated_token_address(&pda, &env.mint);
    let vault_rent = env.svm.get_account(&vault).unwrap().lamports;
    let sender_lamports_before = env.svm.get_account(&env.sender.pubkey()).unwrap().lamports;

    let relayer = env.relayer.insecure_clone();
    let ix = ix_claim(&env, &claim.pubkey(), &pda, &recipient);
    send(&mut env.svm, ix, &relayer, &[&relayer, &claim]).expect("claim sukses");

    let recipient_ata = get_associated_token_address(&recipient, &env.mint);
    assert_eq!(token_balance(&env.svm, &recipient_ata), 40 * USDC);
    assert!(account_closed(&env.svm, &vault), "vault harus tertutup");
    let sender_lamports_after = env.svm.get_account(&env.sender.pubkey()).unwrap().lamports;
    assert_eq!(sender_lamports_after, sender_lamports_before + vault_rent);
    assert_eq!(
        fetch_transfer(&env.svm, &pda).status,
        TransferStatus::Claimed
    );
}

#[test]
fn t3_klaim_kedua_ditolak_not_open() {
    let mut env = setup();
    let (claim, pda) = create_ok(&mut env, 10 * USDC, 3 * DAY);
    let recipient = Pubkey::new_unique();
    let relayer = env.relayer.insecure_clone();

    let ix = ix_claim(&env, &claim.pubkey(), &pda, &recipient);
    send(&mut env.svm, ix.clone(), &relayer, &[&relayer, &claim]).expect("klaim pertama");
    let res = send(&mut env.svm, ix, &relayer, &[&relayer, &claim]);
    assert_err(res, code(KirpulError::NotOpen));
}

#[test]
fn t4_refund_sebelum_expiry_ditolak_not_expired() {
    let mut env = setup();
    let (_claim, pda) = create_ok(&mut env, 10 * USDC, 2 * DAY);
    let sender = env.sender.insecure_clone();
    let ix = ix_refund(&env, &sender.pubkey(), &pda);
    let res = send(&mut env.svm, ix, &sender, &[&sender]);
    assert_err(res, code(KirpulError::NotExpired));
}

#[test]
fn t5_refund_setelah_expiry_sukses() {
    let mut env = setup();
    let (_claim, pda) = create_ok(&mut env, 10 * USDC, 2 * DAY);
    warp_seconds(&mut env.svm, 2 * DAY + 1);

    let sender = env.sender.insecure_clone();
    let ix = ix_refund(&env, &sender.pubkey(), &pda);
    send(&mut env.svm, ix, &sender, &[&sender]).expect("refund sukses");

    let sender_ata = get_associated_token_address(&sender.pubkey(), &env.mint);
    assert_eq!(token_balance(&env.svm, &sender_ata), SENDER_START);
    assert!(account_closed(
        &env.svm,
        &get_associated_token_address(&pda, &env.mint)
    ));
    assert_eq!(
        fetch_transfer(&env.svm, &pda).status,
        TransferStatus::Refunded
    );
}

// ---------- Negatif tambahan ----------

#[test]
fn n1_amount_nol_dan_lebih_dari_100_usdc_ditolak() {
    let mut env = setup();
    let sender = env.sender.insecure_clone();
    let exp = now(&env.svm) + 7 * DAY;

    let ix = ix_create(&env, &Pubkey::new_unique(), &env.mint.clone(), 0, exp);
    assert_err(
        send(&mut env.svm, ix, &sender, &[&sender]),
        code(KirpulError::InvalidAmount),
    );

    let ix = ix_create(
        &env,
        &Pubkey::new_unique(),
        &env.mint.clone(),
        MAX_AMOUNT + 1,
        exp,
    );
    assert_err(
        send(&mut env.svm, ix, &sender, &[&sender]),
        code(KirpulError::AmountTooLarge),
    );

    // Tepat 100 USDC masih boleh.
    let ix = ix_create(
        &env,
        &Pubkey::new_unique(),
        &env.mint.clone(),
        MAX_AMOUNT,
        exp,
    );
    send(&mut env.svm, ix, &sender, &[&sender]).expect("100 USDC boleh");
}

#[test]
fn n2_expiry_di_luar_1_sampai_30_hari_ditolak() {
    let mut env = setup();
    let sender = env.sender.insecure_clone();
    let t = now(&env.svm);
    for ttl in [0, 3_600, DAY - 61, 30 * DAY + 61, 31 * DAY, -DAY] {
        let ix = ix_create(
            &env,
            &Pubkey::new_unique(),
            &env.mint.clone(),
            USDC,
            t + ttl,
        );
        assert_err(
            send(&mut env.svm, ix, &sender, &[&sender]),
            code(KirpulError::InvalidExpiry),
        );
    }
    // Batas yang masih diterima (dengan toleransi 60 detik).
    for ttl in [DAY - 60, DAY, 30 * DAY, 30 * DAY + 60] {
        let ix = ix_create(
            &env,
            &Pubkey::new_unique(),
            &env.mint.clone(),
            USDC,
            t + ttl,
        );
        send(&mut env.svm, ix, &sender, &[&sender]).expect("batas expiry valid");
    }
}

#[test]
fn n3_mint_bukan_6_desimal_ditolak() {
    let mut env = setup();
    // Alamat USDT diizinkan, tapi akun mint-nya 9 desimal: lolos cek allowlist, gagal cek desimal.
    let bad_mint = put_mint_at(&mut env.svm, USDT_MINT, 9);
    put_token_account(&mut env.svm, &env.sender.pubkey(), &bad_mint, 1_000 * USDC);
    let sender = env.sender.insecure_clone();
    let ix = ix_create(
        &env,
        &Pubkey::new_unique(),
        &bad_mint,
        USDC,
        now(&env.svm) + 7 * DAY,
    );
    assert_err(
        send(&mut env.svm, ix, &sender, &[&sender]),
        code(KirpulError::InvalidMint),
    );
}

#[test]
fn n4_claim_oleh_keypair_salah_ditolak() {
    let mut env = setup();
    let (_claim, pda) = create_ok(&mut env, 10 * USDC, 3 * DAY);
    let attacker = Keypair::new();
    let relayer = env.relayer.insecure_clone();
    // Penyerang menandatangani sebagai `claim` tetapi menunjuk PDA milik klaim asli.
    // Constraint seeds dicek sebelum constraint raw, jadi errornya ConstraintSeeds (2006).
    let ix = ix_claim(&env, &attacker.pubkey(), &pda, &attacker.pubkey());
    let res = send(&mut env.svm, ix, &relayer, &[&relayer, &attacker]);
    assert_err(
        res,
        u32::from(anchor_lang::error::ErrorCode::ConstraintSeeds),
    );
    assert_eq!(fetch_transfer(&env.svm, &pda).status, TransferStatus::Open);
}

#[test]
fn n5_refund_oleh_bukan_sender_ditolak() {
    let mut env = setup();
    let (_claim, pda) = create_ok(&mut env, 10 * USDC, 2 * DAY);
    warp_seconds(&mut env.svm, 3 * DAY);
    let attacker = Keypair::new();
    env.svm.airdrop(&attacker.pubkey(), 1_000_000_000).unwrap();
    let ix = ix_refund(&env, &attacker.pubkey(), &pda);
    let res = send(&mut env.svm, ix, &attacker, &[&attacker]);
    assert_err(res, code(KirpulError::Unauthorized));
}

#[test]
fn n6_claim_setelah_expiry_ditolak_expired() {
    let mut env = setup();
    let (claim, pda) = create_ok(&mut env, 10 * USDC, DAY);
    warp_seconds(&mut env.svm, DAY);
    let relayer = env.relayer.insecure_clone();
    let ix = ix_claim(&env, &claim.pubkey(), &pda, &Pubkey::new_unique());
    assert_err(
        send(&mut env.svm, ix, &relayer, &[&relayer, &claim]),
        code(KirpulError::Expired),
    );
}

#[test]
fn n7_refund_setelah_claim_ditolak_not_open() {
    let mut env = setup();
    let (claim, pda) = create_ok(&mut env, 10 * USDC, DAY);
    let relayer = env.relayer.insecure_clone();
    let ix = ix_claim(&env, &claim.pubkey(), &pda, &Pubkey::new_unique());
    send(&mut env.svm, ix, &relayer, &[&relayer, &claim]).expect("claim");
    warp_seconds(&mut env.svm, 2 * DAY);
    let sender = env.sender.insecure_clone();
    let ix = ix_refund(&env, &sender.pubkey(), &pda);
    assert_err(
        send(&mut env.svm, ix, &sender, &[&sender]),
        code(KirpulError::NotOpen),
    );
}

// ---------- USDT dan allowlist mint ----------

#[test]
fn t6_usdt_create_claim_sukses() {
    let mut env = setup_with(USDT_MINT);
    let (claim, pda) = create_ok(&mut env, 15 * USDC, 3 * DAY);
    let t = fetch_transfer(&env.svm, &pda);
    assert_eq!(t.mint, USDT_MINT);
    let vault = get_associated_token_address(&pda, &USDT_MINT);
    assert_eq!(token_balance(&env.svm, &vault), 15 * USDC);

    let recipient = Pubkey::new_unique();
    let relayer = env.relayer.insecure_clone();
    let ix = ix_claim(&env, &claim.pubkey(), &pda, &recipient);
    send(&mut env.svm, ix, &relayer, &[&relayer, &claim]).expect("claim USDT sukses");
    let recipient_ata = get_associated_token_address(&recipient, &USDT_MINT);
    assert_eq!(token_balance(&env.svm, &recipient_ata), 15 * USDC);
    assert!(account_closed(&env.svm, &vault));
    assert_eq!(
        fetch_transfer(&env.svm, &pda).status,
        TransferStatus::Claimed
    );
}

#[test]
fn t7_usdt_refund_setelah_expiry_sukses() {
    let mut env = setup_with(USDT_MINT);
    let (_claim, pda) = create_ok(&mut env, 20 * USDC, DAY);
    warp_seconds(&mut env.svm, DAY);
    let sender = env.sender.insecure_clone();
    let ix = ix_refund(&env, &sender.pubkey(), &pda);
    send(&mut env.svm, ix, &sender, &[&sender]).expect("refund USDT sukses");
    let sender_ata = get_associated_token_address(&sender.pubkey(), &USDT_MINT);
    assert_eq!(token_balance(&env.svm, &sender_ata), SENDER_START);
    assert_eq!(
        fetch_transfer(&env.svm, &pda).status,
        TransferStatus::Refunded
    );
}

#[test]
fn n8_mint_6_desimal_di_luar_allowlist_ditolak() {
    let mut env = setup();
    let other = put_mint(&mut env.svm, 6);
    put_token_account(&mut env.svm, &env.sender.pubkey(), &other, 1_000 * USDC);
    let sender = env.sender.insecure_clone();
    let ix = ix_create(
        &env,
        &Pubkey::new_unique(),
        &other,
        USDC,
        now(&env.svm) + 7 * DAY,
    );
    assert_err(
        send(&mut env.svm, ix, &sender, &[&sender]),
        code(KirpulError::MintNotAllowed),
    );
}

#[test]
fn n9_claim_dengan_mint_lain_ditolak() {
    // Transfer USDC, lalu claim mencoba memakai mint USDT (vault USDT yang tidak ada).
    let mut env = setup();
    put_mint_at(&mut env.svm, USDT_MINT, 6);
    let (claim, pda) = create_ok(&mut env, 10 * USDC, 3 * DAY);
    let relayer = env.relayer.insecure_clone();
    let ix = ix_claim_with_mint(&env, &claim.pubkey(), &pda, &Pubkey::new_unique(), &USDT_MINT);
    assert_err(
        send(&mut env.svm, ix, &relayer, &[&relayer, &claim]),
        code(KirpulError::InvalidMint),
    );
    assert_eq!(fetch_transfer(&env.svm, &pda).status, TransferStatus::Open);
}
```
