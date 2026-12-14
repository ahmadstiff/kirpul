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
