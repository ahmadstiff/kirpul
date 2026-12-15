use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token::{self, CloseAccount, Mint, Token, TokenAccount, TransferChecked},
};

declare_id!("FEg5M4YFSTv49ReEYcy2pRhg4KvEAPugkZ18wui5w8gV");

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
pub const USDT_MINT: Pubkey = pubkey!("3htdmesY6qHBe129oo6NGvAPHdyVGg9GxkXJQKzSM8Na"); // Kirpul test USDT (devnet)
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
