# Layar pengirim

Alur pengirim mengikuti desain v3. Semua kode di tab ini disalin dari repo `hackathon-longtail/kirpul` di project files (repo yang dibangun tiga thread kode pada 14 Des 2026), bukan dari kirpul-scaffold.

Dicek 14 Des 2026 malam di salinan repo itu: `bun install`, `bun run build`, `bun run test` (14 file, 82 tes lolos), `bun run test:api` (4 file, 79 tes lolos), `bun run typecheck:api`, `bunx oxlint` (0 error, 6 peringatan react only-export-components), dan `cargo check --tests` di `anchor/`. 16 tes program butuh hasil `anchor build` dan belum bisa dijalankan di sini. Belum dicek: deploy devnet, deploy Vercel, wallet asli, kamera, dan tampilan di perangkat.

## Route pengirim

| Route | Layar | Isi |
| --- | --- | --- |
| /welcome | Welcome | Ilustrasi, tombol masuk, dan "I have a claim link" |
| /connect | Connect | Phantom, Solflare, Backpack lewat Wallet Standard. Tombol email nonaktif dengan teks "Soon" |
| / | Home | Total saldo USDC dan USDT dengan perkiraan rupiah (`/api/portfolio`), aksi Send, Claim link, Top up, kartu promo, kiriman yang menunggu diklaim, aktivitas terbaru. Desktop: kartu kurs USDC/IDR 30 hari |
| /send | Choose token | USDC dan USDT dengan saldo. USDT hanya aktif bila `VITE_USDT_MINT` terisi |
| /send/recipient | Send to | Pilih Claim link (isi nama penerima) atau Wallet address |
| /send/address | Wallet address | Tempel alamat, alamat terakhir, atau scan. Alamat sendiri ditolak |
| /send/scan | Scan QR | Kamera lewat jsqr, plus unggah gambar QR. Menerima alamat base58 atau `solana:<alamat>` |
| /send/amount | Enter amount | Keypad, Max, nilai rupiah, kurs. Batas 100 per kiriman |
| /send/review | Review | Satu-satunya layar yang mengirim transaksi. Mode link: masa berlaku 1, 3, 7, atau 30 hari (default 7). Mode wallet: setelah sukses kembali ke Home |
| /send/share/:pda | Share | Link klaim, QR, dan tombol bagikan |
| /activity | Activity | Filter All, Waiting, Claimed, Refunded. Kirim langsung ke wallet masuk Claimed. Detail dan refund di sheet |
| /analytics | Analytics | Total, kiriman per bulan, kurs rata-rata, per penerima (`/api/analytics`), perkiraan hemat dibanding biaya bank 6,5% |
| /profile | Profile | Nama, asal, penerima tersimpan, bahasa EN/ID, putuskan wallet |

Kartu promo di Home berjudul "Zero fees on your first 3 sends" dan membuka sheet yang menjelaskan bahwa Kirpul membayar biaya jaringan saat keluarga mengklaim.

## Kamus pengirim

### `src/i18n/welcome.ts`

```
import { defineDict } from '../lib/i18n'

export const welcome = defineDict({
  en: {
    hongKong: 'Hong Kong',
    indonesia: 'Indonesia',
    momReceives: 'Mom receives',
    fromHkd: 'From HKD 500',
    rupiah: 'Rupiah',
    arrived: 'Arrived in 4 sec',
    illustration: 'A transfer from Hong Kong arriving in Indonesia as rupiah',
    headline1: 'Send money home.',
    headline2: 'Rupiah in seconds.',
    sub: 'USDC on Solana. Your family claims with a link.',
    connect: 'Connect wallet',
    haveLink: 'I have a claim link',
  },
  id: {
    hongKong: 'Hong Kong',
    indonesia: 'Indonesia',
    momReceives: 'Ibu menerima',
    fromHkd: 'Dari HKD 500',
    rupiah: 'Rupiah',
    arrived: 'Sampai dalam 4 detik',
    illustration: 'Kiriman dari Hong Kong sampai di Indonesia dalam rupiah',
    headline1: 'Kirim uang ke rumah.',
    headline2: 'Jadi rupiah dalam hitungan detik.',
    sub: 'USDC di Solana. Keluarga klaim cukup lewat link.',
    connect: 'Hubungkan wallet',
    haveLink: 'Saya punya link klaim',
  },
})
```

### `src/i18n/connect.ts`

```
import { defineDict } from '../lib/i18n'

export const connect = defineDict({
  en: {
    title: 'Connect to continue',
    sub: 'Your keys stay in your wallet. We only ask you to sign in.',
    wallets: 'Wallets',
    detected: 'Detected',
    install: 'Install',
    connecting: 'Connecting',
    connected: 'Connected',
    openSite: 'Opens {site} in a new tab',
    rejected: 'You closed the request. Tap a wallet to try again.',
    failed: "Couldn't connect to {wallet}. Open the wallet, unlock it, then try again.",
    or: 'or',
    email: 'Continue with email',
    soon: 'Coming soon',
    footer: 'Solana Devnet',
  },
  id: {
    title: 'Hubungkan untuk lanjut',
    sub: 'Kunci tetap di wallet kamu. Kami hanya meminta kamu masuk.',
    wallets: 'Wallet',
    detected: 'Terdeteksi',
    install: 'Pasang',
    connecting: 'Menghubungkan',
    connected: 'Terhubung',
    openSite: 'Membuka {site} di tab baru',
    rejected: 'Permintaan ditutup. Ketuk wallet untuk mencoba lagi.',
    failed: 'Gagal terhubung ke {wallet}. Buka wallet, buka kuncinya, lalu coba lagi.',
    or: 'atau',
    email: 'Lanjut dengan email',
    soon: 'Segera hadir',
    footer: 'Solana Devnet',
  },
})
```

### `src/i18n/home.ts`

```
import { defineDict } from '../lib/i18n'

/** Teks Home, kartu saldo, dan lembar Claim link, Top up, promo. */
export const home = defineDict({
  en: {
    welcomeBack: 'Welcome back',
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    hi: 'Hi, {name}',
    hiThere: 'Hi there',
    analytics: 'Analytics',
    notifications: 'Notifications',
    totalBalance: 'Total balance',
    hideBalance: 'Hide balance',
    showBalance: 'Show balance',
    hidden: 'Balance hidden',
    balanceError: "Couldn't read your balance.",
    send: 'Send',
    claimLink: 'Claim link',
    topUp: 'Top up',
    connectTitle: 'Connect your wallet',
    connectBody: 'See your balance and send USDC home in a few taps.',
    promoTitle: 'Zero fees on your first 3 sends',
    seeOffer: 'See offer',
    promoSheetTitle: 'Your family gets the full amount',
    promoSheet1: 'When your family claims a link, Kirpul pays the Solana network fee for them. They do not need SOL or a wallet.',
    promoSheet2: 'You only sign one transaction to send. On devnet the network fee is a fraction of a cent.',
    promoCta: 'Start a send',
    waiting: 'Waiting to be claimed',
    latest: 'Latest activity',
    loadingList: 'Loading transfers',
    noWaiting: 'Nothing waiting',
    noWaitingBody: 'Links you send show up here until they are claimed.',
    noActivity: 'No activity yet',
    noActivityBody: 'Your first send will show up here.',
    sendFirst: 'Send money',
    linkBtn: 'Link',
    sentOn: 'Sent {date}',
    rateTitle: 'USDC / IDR',
    days30: '30 days',
    rateUp: 'Up {pct} in 30 days',
    rateDown: 'Down {pct} in 30 days',
    rateChart: 'USDC to rupiah over the last 30 days',
    claimTitle: 'Open a claim link',
    claimBody: 'Paste the link someone sent you. It starts with the Kirpul address and has /c/ in it.',
    claimLabel: 'Claim link',
    claimPlaceholder: 'https://…/c/…#k=…',
    paste: 'Paste',
    openLink: 'Open link',
    claimInvalid: "That doesn't look like a Kirpul claim link. Check that you copied all of it, including the part after #.",
    pasteFailed: "Couldn't read the clipboard. Paste the link into the box instead.",
    topUpTitle: 'Top up your wallet',
    topUpBody: 'Send devnet USDC or USDT to this address. Only use Solana Devnet.',
    yourAddress: 'Your wallet address',
    qrLabel: 'QR code of your wallet address',
    copyAddress: 'Copy address',
    faucet: 'Get free devnet USDC',
    faucetNote: 'Pick Solana Devnet on the faucet and paste your address.',
  },
  id: {
    welcomeBack: 'Selamat datang lagi',
    morning: 'Selamat pagi',
    afternoon: 'Selamat siang',
    evening: 'Selamat malam',
    hi: 'Hai, {name}',
    hiThere: 'Hai',
    analytics: 'Analitik',
    notifications: 'Notifikasi',
    totalBalance: 'Total saldo',
    hideBalance: 'Sembunyikan saldo',
    showBalance: 'Tampilkan saldo',
    hidden: 'Saldo disembunyikan',
    balanceError: 'Saldo gagal dibaca.',
    send: 'Kirim',
    claimLink: 'Link klaim',
    topUp: 'Isi saldo',
    connectTitle: 'Hubungkan wallet',
    connectBody: 'Lihat saldo dan kirim USDC ke rumah dalam beberapa ketukan.',
    promoTitle: 'Gratis biaya untuk 3 kiriman pertama',
    seeOffer: 'Lihat promo',
    promoSheetTitle: 'Keluarga menerima jumlah penuh',
    promoSheet1: 'Saat keluarga mengklaim link, Kirpul membayar biaya jaringan Solana untuk mereka. Mereka tidak perlu SOL atau wallet.',
    promoSheet2: 'Kamu cukup menandatangani satu transaksi untuk mengirim. Di devnet biaya jaringannya kurang dari satu sen.',
    promoCta: 'Mulai kirim',
    waiting: 'Menunggu diklaim',
    latest: 'Aktivitas terbaru',
    loadingList: 'Memuat kiriman',
    noWaiting: 'Tidak ada yang menunggu',
    noWaitingBody: 'Link yang kamu kirim tampil di sini sampai diklaim.',
    noActivity: 'Belum ada aktivitas',
    noActivityBody: 'Kiriman pertamamu akan tampil di sini.',
    sendFirst: 'Kirim uang',
    linkBtn: 'Link',
    sentOn: 'Dikirim {date}',
    rateTitle: 'USDC / IDR',
    days30: '30 hari',
    rateUp: 'Naik {pct} dalam 30 hari',
    rateDown: 'Turun {pct} dalam 30 hari',
    rateChart: 'Kurs USDC ke rupiah dalam 30 hari terakhir',
    claimTitle: 'Buka link klaim',
    claimBody: 'Tempel link yang dikirim ke kamu. Link berisi alamat Kirpul dan ada /c/ di dalamnya.',
    claimLabel: 'Link klaim',
    claimPlaceholder: 'https://…/c/…#k=…',
    paste: 'Tempel',
    openLink: 'Buka link',
    claimInvalid: 'Ini bukan link klaim Kirpul. Pastikan link tersalin utuh, termasuk bagian setelah #.',
    pasteFailed: 'Clipboard tidak bisa dibaca. Tempel link langsung ke kotak.',
    topUpTitle: 'Isi saldo wallet',
    topUpBody: 'Kirim USDC atau USDT devnet ke alamat ini. Pakai Solana Devnet saja.',
    yourAddress: 'Alamat wallet kamu',
    qrLabel: 'Kode QR alamat wallet kamu',
    copyAddress: 'Salin alamat',
    faucet: 'Ambil USDC devnet gratis',
    faucetNote: 'Pilih Solana Devnet di faucet lalu tempel alamatmu.',
  },
})
```

### `src/i18n/send.ts`

```
import { defineDict } from '../lib/i18n'

/** Teks layar Send: token, penerima, alamat, scan. */
export const sendDict = defineDict({
  en: {
    send: 'Send',
    sendTo: 'Send to',
    chooseToken: 'Choose a token',
    chooseTokenSub: 'Pick what you want to send.',
    notOnDevnet: 'Not on devnet yet',
    tokenList: 'Tokens',
    connectTitle: 'Connect a wallet to send',
    connectBody: 'Your wallet signs each transfer. Kirpul never holds your keys.',
    modeLabel: 'How to send',
    modeLink: 'Claim link',
    modeAddress: 'Wallet address',
    recommended: 'Recommended',
    linkSub: 'Family claims with a link. No wallet needed.',
    addressSub: 'For family who already has a Solana wallet.',
    recipientName: 'Name',
    recipientPlaceholder: 'Who is it for? e.g. Mom',
    recipientRequired: 'Add a name so they know it is for them.',
    yourName: 'Your name',
    yourNamePlaceholder: 'Shown on the claim page',
    from: 'Sending from',
    fromHint: 'You pay in {cur}. The link says it is from {place}.',
    message: 'Message',
    optional: '(optional)',
    messagePlaceholder: 'e.g. For school fees',
    recent: 'Recent',
    recentAddresses: 'Recent addresses',
    solanaAddress: 'Solana address',
    addressPlaceholder: 'Enter or scan an address',
    scanQr: 'Scan QR code',
    addressInvalid: 'This is not a valid Solana address.',
    addressSelf: 'This is your own wallet. Enter your family member’s address.',
    addressLabel: 'Name',
    addressLabelPlaceholder: "e.g. Dad's wallet",
    onlySolana: 'Only send to Solana addresses.',
    scanTitle: 'Scan QR code',
    scanHint: 'Point the camera at a Solana address QR code',
    flash: 'Flash',
    upload: 'Upload',
    uploadImage: 'Upload a QR image',
    scanNotSolana: 'That QR code is not a Solana address. Try another one.',
    scanNoCode: 'No QR code found in that image.',
    scanDenied: 'Camera access is off. Allow it in your browser settings, or upload a photo of the QR code.',
    scanNoCamera: 'No camera found on this device. Upload a photo of the QR code instead.',
    scanError: 'The camera could not start. Upload a photo of the QR code instead.',
    scanStarting: 'Starting camera',
    cameraView: 'Camera view',
  },
  id: {
    send: 'Kirim',
    sendTo: 'Kirim ke',
    chooseToken: 'Pilih token',
    chooseTokenSub: 'Pilih yang mau kamu kirim.',
    notOnDevnet: 'Belum ada di devnet',
    tokenList: 'Token',
    connectTitle: 'Hubungkan wallet untuk mengirim',
    connectBody: 'Wallet kamu menandatangani setiap kiriman. Kirpul tidak pernah memegang kuncimu.',
    modeLabel: 'Cara kirim',
    modeLink: 'Link klaim',
    modeAddress: 'Alamat wallet',
    recommended: 'Disarankan',
    linkSub: 'Keluarga klaim lewat link. Tidak perlu wallet.',
    addressSub: 'Untuk keluarga yang sudah punya wallet Solana.',
    recipientName: 'Nama',
    recipientPlaceholder: 'Untuk siapa? mis. Ibu',
    recipientRequired: 'Isi nama supaya penerima tahu kiriman ini untuknya.',
    yourName: 'Nama kamu',
    yourNamePlaceholder: 'Tampil di halaman klaim',
    from: 'Kirim dari',
    fromHint: 'Kamu bayar dalam {cur}. Link menyebut kiriman dari {place}.',
    message: 'Pesan',
    optional: '(opsional)',
    messagePlaceholder: 'mis. Untuk uang sekolah',
    recent: 'Terakhir',
    recentAddresses: 'Alamat terakhir',
    solanaAddress: 'Alamat Solana',
    addressPlaceholder: 'Ketik atau scan alamat',
    scanQr: 'Scan kode QR',
    addressInvalid: 'Ini bukan alamat Solana yang valid.',
    addressSelf: 'Ini wallet kamu sendiri. Masukkan alamat anggota keluarga.',
    addressLabel: 'Nama',
    addressLabelPlaceholder: 'mis. Wallet Ayah',
    onlySolana: 'Kirim hanya ke alamat Solana.',
    scanTitle: 'Scan kode QR',
    scanHint: 'Arahkan kamera ke kode QR alamat Solana',
    flash: 'Lampu',
    upload: 'Unggah',
    uploadImage: 'Unggah gambar QR',
    scanNotSolana: 'Kode QR itu bukan alamat Solana. Coba yang lain.',
    scanNoCode: 'Tidak ada kode QR di gambar itu.',
    scanDenied: 'Akses kamera mati. Izinkan di pengaturan browser, atau unggah foto kode QR.',
    scanNoCamera: 'Kamera tidak ditemukan di perangkat ini. Unggah foto kode QR saja.',
    scanError: 'Kamera tidak bisa dibuka. Unggah foto kode QR saja.',
    scanStarting: 'Membuka kamera',
    cameraView: 'Tampilan kamera',
  },
})

/** Teks layar nominal, review, dan bagikan link. */
export const sendConfirmDict = defineDict({
  en: {
    enterAmount: 'Enter amount',
    amountIn: 'Amount in {cur}',
    amountToken: 'Amount in {token}',
    toName: 'To {name}',
    balance: 'Balance {n}',
    max: 'Max',
    receives: '{name} receives',
    rate: '1 {token} = {rp}',
    aboveAvg: '{pct} above 30-day average',
    belowAvg: '{pct} below 30-day average',
    atAvg: 'Same as 30-day average',
    youSend: 'You send {amount}',
    errInsufficient: 'Not enough {token}. Your balance is {n}.',
    errTooLarge: 'Demo limit is {n} per transfer.',
    errPrices: "Couldn't load the exchange rate.",
    review: 'Review',
    to: 'To',
    sendAs: 'Send as',
    token: 'Token',
    tokenOn: '{token} on Solana',
    youPay: 'You pay',
    rupiah: 'Rupiah estimate',
    rateRow: 'Rate',
    networkFee: 'Network fee',
    networkFeeValue: 'About 0.000005 SOL',
    kirpulFee: 'Kirpul fee',
    free: 'Free',
    claimFee: 'Claim fee',
    claimFeePaid: 'Paid by Kirpul',
    expiresIn: 'Link expires in',
    days: '{n} days',
    day: '1 day',
    expiryNote: 'If no one claims it, you can take it back after it expires.',
    sendCta: 'Send {amount}',
    demoLimit: 'Demo limit {n} · from {addr}',
    moneySent: 'Money sent',
    linkReady: 'Link ready',
    shareLink: 'Share the link',
    claimLink: 'Claim link',
    lockedReady: 'Locked in escrow. Ready to share.',
    claimedDone: 'Claimed. The money has arrived.',
    expiredState: 'Expired. You can take the money back from Activity.',
    refundedState: 'Refunded to your wallet.',
    notFoundState: 'Waiting for the network to show this transfer.',
    forName: 'For {name}',
    copied: 'Copied',
    copyFailed: "Couldn't copy. Select the link and copy it by hand.",
    warn: 'Anyone with this link can claim. Send it only to {name}.',
    shareWa: 'Share on WhatsApp',
    moreOptions: 'More options',
    showQr: 'Show QR code',
    hideQr: 'Hide QR code',
    qrLabel: 'QR code of the claim link',
    waText: 'Hi {name}, I sent you {rp} ({amount}) with Kirpul. Open this link to claim it, no app needed: {link}',
    shareTitle: 'Money from {sender}',
    missingTitle: 'The link is on another device',
    missingBody: 'For safety the claim link is saved only on the device that sent it. Open Kirpul there to share it.',
    seeActivity: 'See activity',
    daysLeftN: '{n} days',
    dayLeft1: '1 day',
    underDay: 'Under a day',
    backHome: 'Back to home',
  },
  id: {
    enterAmount: 'Masukkan nominal',
    amountIn: 'Nominal dalam {cur}',
    amountToken: 'Nominal dalam {token}',
    toName: 'Ke {name}',
    balance: 'Saldo {n}',
    max: 'Maks',
    receives: '{name} terima',
    rate: '1 {token} = {rp}',
    aboveAvg: '{pct} di atas rata-rata 30 hari',
    belowAvg: '{pct} di bawah rata-rata 30 hari',
    atAvg: 'Sama dengan rata-rata 30 hari',
    youSend: 'Kamu kirim {amount}',
    errInsufficient: '{token} tidak cukup. Saldomu {n}.',
    errTooLarge: 'Batas demo {n} per kiriman.',
    errPrices: 'Kurs belum bisa dimuat.',
    review: 'Periksa',
    to: 'Ke',
    sendAs: 'Kirim lewat',
    token: 'Token',
    tokenOn: '{token} di Solana',
    youPay: 'Kamu bayar',
    rupiah: 'Perkiraan rupiah',
    rateRow: 'Kurs',
    networkFee: 'Biaya jaringan',
    networkFeeValue: 'Sekitar 0,000005 SOL',
    kirpulFee: 'Biaya Kirpul',
    free: 'Gratis',
    claimFee: 'Biaya klaim',
    claimFeePaid: 'Ditanggung Kirpul',
    expiresIn: 'Link berlaku',
    days: '{n} hari',
    day: '1 hari',
    expiryNote: 'Kalau tidak diklaim, kamu bisa menarik uangnya setelah link habis.',
    sendCta: 'Kirim {amount}',
    demoLimit: 'Batas demo {n} · dari {addr}',
    moneySent: 'Uang terkirim',
    linkReady: 'Link siap',
    shareLink: 'Bagikan link',
    claimLink: 'Link klaim',
    lockedReady: 'Terkunci di escrow. Siap dibagikan.',
    claimedDone: 'Sudah diklaim. Uangnya sudah sampai.',
    expiredState: 'Kedaluwarsa. Tarik uangnya dari Aktivitas.',
    refundedState: 'Sudah kembali ke wallet kamu.',
    notFoundState: 'Menunggu jaringan menampilkan kiriman ini.',
    forName: 'Untuk {name}',
    copied: 'Tersalin',
    copyFailed: 'Gagal menyalin. Pilih link lalu salin manual.',
    warn: 'Siapa pun yang punya link ini bisa klaim. Kirim hanya ke {name}.',
    shareWa: 'Bagikan lewat WhatsApp',
    moreOptions: 'Opsi lain',
    showQr: 'Tampilkan kode QR',
    hideQr: 'Sembunyikan kode QR',
    qrLabel: 'Kode QR link klaim',
    waText: 'Hai {name}, aku kirim {rp} ({amount}) lewat Kirpul. Buka link ini untuk klaim, tidak perlu aplikasi: {link}',
    shareTitle: 'Kiriman dari {sender}',
    missingTitle: 'Link ada di perangkat lain',
    missingBody: 'Demi keamanan, link klaim hanya disimpan di perangkat pengirim. Buka Kirpul di sana untuk membagikannya.',
    seeActivity: 'Lihat aktivitas',
    daysLeftN: '{n} hari',
    dayLeft1: '1 hari',
    underDay: 'Kurang dari sehari',
    backHome: 'Kembali ke beranda',
  },
})
```

### `src/i18n/activity.ts`

```
import { defineDict } from '../lib/i18n'

export const activity = defineDict({
  en: {
    title: 'Activity',
    filterLabel: 'Filter activity',
    all: 'All',
    waiting: 'Waiting',
    claimed: 'Claimed',
    refunded: 'Refunded',
    today: 'Today',
    yesterday: 'Yesterday',
    loading: 'Loading activity',
    expiredBanner: '{name} did not claim by {date}.',
    refund: 'Refund',
    refundDone: 'Money is back',
    connectTitle: 'Connect your wallet',
    connectBody: 'Your transfers show up here once a wallet is connected.',
    emptyTitle: 'No transfers yet',
    emptyBody: 'Money you send shows up here.',
    emptyAction: 'Send money',
    emptyFilterTitle: 'Nothing here',
    emptyFilterBody: 'No transfers match this filter.',
    showAll: 'Show all',
    detailTitle: 'Transfer details',
    created: 'Sent on',
    expires: 'Claim by',
    expiredOn: 'Expired on',
    method: 'Method',
    methodLink: 'Claim link',
    methodDirect: 'Direct to wallet',
    toAddress: 'To wallet',
    explorer: 'View on Solana Explorer',
    refundHint: 'Not claimed in time. Refund to get the money back.',
  },
  id: {
    title: 'Aktivitas',
    filterLabel: 'Saring aktivitas',
    all: 'Semua',
    waiting: 'Menunggu',
    claimed: 'Diklaim',
    refunded: 'Ditarik',
    today: 'Hari ini',
    yesterday: 'Kemarin',
    loading: 'Memuat aktivitas',
    expiredBanner: '{name} tidak mengklaim sampai {date}.',
    refund: 'Tarik',
    refundDone: 'Uang sudah kembali',
    connectTitle: 'Hubungkan wallet',
    connectBody: 'Kiriman kamu tampil di sini setelah wallet terhubung.',
    emptyTitle: 'Belum ada kiriman',
    emptyBody: 'Uang yang kamu kirim akan tampil di sini.',
    emptyAction: 'Kirim uang',
    emptyFilterTitle: 'Belum ada',
    emptyFilterBody: 'Tidak ada kiriman untuk filter ini.',
    showAll: 'Lihat semua',
    detailTitle: 'Detail kiriman',
    created: 'Dikirim',
    expires: 'Batas klaim',
    expiredOn: 'Kedaluwarsa',
    method: 'Cara kirim',
    methodLink: 'Link klaim',
    methodDirect: 'Langsung ke wallet',
    toAddress: 'Ke wallet',
    explorer: 'Lihat di Solana Explorer',
    refundHint: 'Tidak diklaim tepat waktu. Tarik untuk mengambil uangnya kembali.',
  },
})
```

### `src/i18n/analytics.ts`

```
import { defineDict } from '../lib/i18n'

export const analytics = defineDict({
  en: {
    title: 'Analytics',
    periodLabel: 'Period',
    month: 'Month',
    year: 'Year',
    sentIn: 'Sent in {period}',
    sentThisMonth: 'Sent this month',
    sentThisYear: 'Sent this year',
    transfersLine: '≈ {rp} · {n} transfers',
    transfersLineOne: '≈ {rp} · 1 transfer',
    transfers: 'Transfers',
    statusBreakdown: '{claimed} claimed, {waiting} waiting',
    changeUp: '{pct} more than last {unit}',
    changeDown: '{pct} less than last {unit}',
    unitMonth: 'month',
    unitYear: 'year',
    avgRate: 'Avg rate you got',
    avgRateShort: 'Avg rate',
    perToken: 'per USDC',
    currentRateNote: 'current rate',
    saved: 'Saved vs bank fees',
    savedShort: 'Fees saved vs bank',
    savedSub: 'compared with a bank wire',
    estimate: 'estimate',
    feeInfo: 'Estimate assumes a typical bank remittance fee of {pct} of the amount. Solana network fees are close to zero.',
    perMonth: 'Sent per month',
    inUsdc: 'in USDC',
    barsLabel: 'USDC sent per month, {from} to {to}',
    byRecipient: 'By recipient',
    others: 'Others',
    noName: 'Recipient',
    rateTitle: 'USDC to rupiah, 30 days',
    rateNow: 'Now',
    rateAvg: '30-day avg',
    rateYours: 'Your avg',
    rateAbove: '{pct} above the 30-day average',
    rateBelow: '{pct} below the 30-day average',
    rateLegendMarket: 'Market',
    rateLegendAvg: '30-day average',
    rateLegendYours: 'You got',
    rateChartLabel: 'USDC to rupiah rate over the last 30 days. Now {now}, average {avg}.',
    loading: 'Loading analytics',
    rateLoading: 'Loading rate chart',
    rateError: "Couldn't load the rate chart.",
    connectTitle: 'Connect your wallet',
    connectBody: 'See how much you send and how much you save.',
    emptyTitle: 'No stats yet',
    emptyBody: 'Send your first transfer to see totals and savings here.',
    emptyAction: 'Send money',
  },
  id: {
    title: 'Analitik',
    periodLabel: 'Periode',
    month: 'Bulan',
    year: 'Tahun',
    sentIn: 'Terkirim di {period}',
    sentThisMonth: 'Terkirim bulan ini',
    sentThisYear: 'Terkirim tahun ini',
    transfersLine: '≈ {rp} · {n} kiriman',
    transfersLineOne: '≈ {rp} · 1 kiriman',
    transfers: 'Kiriman',
    statusBreakdown: '{claimed} diklaim, {waiting} menunggu',
    changeUp: '{pct} lebih banyak dari {unit} lalu',
    changeDown: '{pct} lebih sedikit dari {unit} lalu',
    unitMonth: 'bulan',
    unitYear: 'tahun',
    avgRate: 'Rata-rata kurs kamu',
    avgRateShort: 'Rata-rata kurs',
    perToken: 'per USDC',
    currentRateNote: 'kurs sekarang',
    saved: 'Hemat dari biaya bank',
    savedShort: 'Hemat dari biaya bank',
    savedSub: 'dibanding transfer bank',
    estimate: 'perkiraan',
    feeInfo: 'Perkiraan ini memakai biaya kirim uang lewat bank sekitar {pct} dari nominal. Biaya jaringan Solana hampir nol.',
    perMonth: 'Terkirim per bulan',
    inUsdc: 'dalam USDC',
    barsLabel: 'USDC terkirim per bulan, {from} sampai {to}',
    byRecipient: 'Per penerima',
    others: 'Lainnya',
    noName: 'Penerima',
    rateTitle: 'USDC ke rupiah, 30 hari',
    rateNow: 'Sekarang',
    rateAvg: 'Rata-rata 30 hari',
    rateYours: 'Rata-rata kamu',
    rateAbove: '{pct} di atas rata-rata 30 hari',
    rateBelow: '{pct} di bawah rata-rata 30 hari',
    rateLegendMarket: 'Pasar',
    rateLegendAvg: 'Rata-rata 30 hari',
    rateLegendYours: 'Kurs kamu',
    rateChartLabel: 'Kurs USDC ke rupiah 30 hari terakhir. Sekarang {now}, rata-rata {avg}.',
    loading: 'Memuat analitik',
    rateLoading: 'Memuat grafik kurs',
    rateError: 'Grafik kurs gagal dimuat.',
    connectTitle: 'Hubungkan wallet',
    connectBody: 'Lihat berapa yang kamu kirim dan berapa yang kamu hemat.',
    emptyTitle: 'Belum ada statistik',
    emptyBody: 'Kirim uang pertama kamu untuk melihat total dan penghematan di sini.',
    emptyAction: 'Kirim uang',
  },
})
```

### `src/i18n/profile.ts`

```
import { defineDict } from '../lib/i18n'

export const profile = defineDict({
  en: {
    title: 'Profile',
    notifications: 'Notifications',
    you: 'You',
    editName: 'Edit name',
    nameLabel: 'Display name',
    nameHint: 'Shown on your Home screen and kept on this device only.',
    namePlaceholder: 'e.g. Sari',
    save: 'Save',
    copyAddress: 'Copy address',
    copied: 'Address copied',
    notConnected: 'No wallet connected',
    connectHint: 'Connect a wallet to send and see your activity.',
    language: 'Language',
    languageSub: 'English or Bahasa Indonesia',
    saved: 'Saved recipients',
    savedEmpty: 'People you send to will show up here.',
    savedNote: 'Names come from your past sends on this device.',
    wallet: 'Connected wallet',
    none: 'None',
    network: 'Network',
    devnet: 'Devnet',
    notif: 'Notifications',
    on: 'On',
    security: 'Security and privacy',
    sec1: 'Your keys stay in your wallet. Kirpul never sees them and only asks you to sign.',
    sec2: 'A claim link holds the secret that unlocks the money. Share it privately, only with the person it is for.',
    sec3: 'Recipient names and links are kept on this device. They are not sent to our server.',
    disconnect: 'Disconnect',
    sends: '{n} sends',
    oneSend: '1 send',
  },
  id: {
    title: 'Profil',
    notifications: 'Notifikasi',
    you: 'Kamu',
    editName: 'Ubah nama',
    nameLabel: 'Nama tampilan',
    nameHint: 'Tampil di Beranda dan hanya disimpan di perangkat ini.',
    namePlaceholder: 'mis. Sari',
    save: 'Simpan',
    copyAddress: 'Salin alamat',
    copied: 'Alamat tersalin',
    notConnected: 'Belum ada wallet terhubung',
    connectHint: 'Hubungkan wallet untuk mengirim dan melihat aktivitas.',
    language: 'Bahasa',
    languageSub: 'English atau Bahasa Indonesia',
    saved: 'Penerima tersimpan',
    savedEmpty: 'Orang yang kamu kirimi akan tampil di sini.',
    savedNote: 'Nama diambil dari kiriman sebelumnya di perangkat ini.',
    wallet: 'Wallet terhubung',
    none: 'Belum ada',
    network: 'Jaringan',
    devnet: 'Devnet',
    notif: 'Notifikasi',
    on: 'Aktif',
    security: 'Keamanan dan privasi',
    sec1: 'Kunci tetap di wallet kamu. Kirpul tidak pernah melihatnya dan hanya meminta tanda tangan.',
    sec2: 'Link klaim menyimpan rahasia pembuka uangnya. Bagikan secara pribadi, hanya ke orang yang dituju.',
    sec3: 'Nama penerima dan link disimpan di perangkat ini, tidak dikirim ke server kami.',
    disconnect: 'Putuskan wallet',
    sends: '{n} kiriman',
    oneSend: '1 kiriman',
  },
})
```

## Komponen home

### `src/components/home/BalanceCard.tsx`

```
import { useState } from 'react'
import { Link } from 'react-router'
import { useTokenBalances } from '../../hooks/useTokenBalances'
import { home } from '../../i18n/home'
import { formatRp, formatUsd } from '../../lib/format'
import { usePortfolio } from '../../hooks/usePortfolio'
import { useT } from '../../lib/i18n'
import { useOnboarding } from '../../stores/onboarding'
import { AccentRings, TokenPair } from '../Brand'
import { Icon, type IconName } from '../Icon'
import { cx, Skeleton } from '../ui'
import { ClaimLinkSheet } from './ClaimLinkSheet'
import { TopUpSheet } from './TopUpSheet'

const actionCls = 'flex flex-1 flex-col items-center gap-1.5 border-0 bg-transparent text-ink-2 no-underline'

function ActionIcon({ name }: { name: IconName }) {
  return (
    <span className="flex size-10 items-center justify-center rounded-full border-[1.5px] border-line text-ink">
      <Icon name={name} size={20} />
    </span>
  )
}

const Divider = () => <span aria-hidden="true" className="h-9 w-px bg-line" />

/** Kartu saldo: bingkai putih, isi kuning, total USDC+USDT, dan tiga aksi. */
export function BalanceCard({ className }: { className?: string }) {
  const t = useT(home)
  const balances = useTokenBalances()
  const portfolio = usePortfolio()
  const totalIdr = portfolio.data?.totalIdr ?? null
  const hide = useOnboarding((s) => s.hideBalance)
  const toggle = useOnboarding((s) => s.toggleHideBalance)
  const [sheet, setSheet] = useState<'claim' | 'topup' | null>(null)

  return (
    <div className={cx('flex-none rounded-frame bg-surface px-2 pt-2 pb-2.5 shadow-soft', className)}>
      <div className="relative overflow-hidden rounded-card bg-yel px-5 pt-[18px] pb-6 text-center">
        <AccentRings opacity={0.22} />
        <div className="relative">
          <div className="flex items-center justify-center gap-2">
            <TokenPair size={20} />
            <span className="text-[15px] font-bold">{t('totalBalance')}</span>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={hide}
            aria-label={hide ? t('showBalance') : t('hideBalance')}
            className="absolute -top-0.5 right-0 flex size-8 items-center justify-center rounded-full border-0 bg-transparent text-ink"
          >
            <Icon name="eyeoff" size={20} />
          </button>
          <div className="mt-3 flex h-[53px] items-center justify-center" aria-live="polite">
            {hide ? (
              <span className="num text-[44px] leading-none font-bold tracking-[-0.04em]" aria-label={t('hidden')}>
                ••••••
              </span>
            ) : balances.isLoading ? (
              <Skeleton w={190} h={44} />
            ) : balances.isError ? (
              <button
                type="button"
                onClick={() => void balances.refetch()}
                className="flex items-center gap-1.5 border-0 bg-transparent text-sm font-semibold text-yel-ink"
              >
                <Icon name="refresh" size={16} />
                {t('balanceError')}
              </button>
            ) : (
              <span className="num text-[44px] leading-none font-bold tracking-[-0.04em]">
                {formatUsd(balances.totalUsd)}
              </span>
            )}
          </div>
          {!hide && totalIdr != null && !balances.isLoading && (
            <p className="num m-0 mt-1.5 text-sm font-semibold text-yel-ink">≈ {formatRp(totalIdr)}</p>
          )}
        </div>
      </div>
      <div className="flex items-center px-1.5 pt-4 pb-1.5">
        <Link to="/send" className={actionCls}>
          <ActionIcon name="send" />
          <span className="text-[13px] font-semibold">{t('send')}</span>
        </Link>
        <Divider />
        <button type="button" className={actionCls} onClick={() => setSheet('claim')}>
          <ActionIcon name="link" />
          <span className="text-[13px] font-semibold">{t('claimLink')}</span>
        </button>
        <Divider />
        <button type="button" className={actionCls} onClick={() => setSheet('topup')}>
          <ActionIcon name="plus" />
          <span className="text-[13px] font-semibold">{t('topUp')}</span>
        </button>
      </div>
      <ClaimLinkSheet open={sheet === 'claim'} onClose={() => setSheet(null)} />
      <TopUpSheet open={sheet === 'topup'} onClose={() => setSheet(null)} />
    </div>
  )
}
```

### `src/components/home/ClaimLinkSheet.tsx`

```
import { type FormEvent, useId, useState } from 'react'
import { useNavigate } from 'react-router'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { Button } from '../ui'
import { claimPathFromInput } from './claimInput'
import { Sheet } from './Sheet'

/** Lembar tempel link klaim. Dipakai Welcome dan tombol Claim link di Home. */
export function ClaimLinkSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT(home)
  const navigate = useNavigate()
  const inputId = useId()
  const errId = useId()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    setError(null)
    onClose()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const path = claimPathFromInput(value)
    if (!path) {
      setError(t('claimInvalid'))
      return
    }
    setValue('')
    setError(null)
    onClose()
    navigate(path)
  }

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setValue(text.trim())
      setError(null)
    } catch {
      setError(t('pasteFailed'))
    }
  }

  return (
    <Sheet open={open} onClose={close} title={t('claimTitle')}>
      <p className="m-0 text-[15px] text-muted">{t('claimBody')}</p>
      <form onSubmit={submit} className="mt-5" noValidate>
        <label htmlFor={inputId} className="text-[13px] font-bold text-ink-2">
          {t('claimLabel')}
        </label>
        <div className="mt-2 flex items-center gap-2 rounded-input border border-line bg-fog py-1.5 pr-1.5 pl-4 focus-within:border-green-m">
          <input
            id={inputId}
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              if (error) setError(null)
            }}
            placeholder={t('claimPlaceholder')}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? errId : undefined}
            className="h-10 min-w-0 flex-1 border-0 bg-transparent font-mono text-[13px] text-ink outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={paste}
            className="h-9 flex-none rounded-full border-0 bg-surface px-3.5 text-[13px] font-bold text-ink shadow-soft"
          >
            {t('paste')}
          </button>
        </div>
        <p id={errId} role="alert" className="m-0 mt-2 min-h-5 text-[13px] text-neg">
          {error}
        </p>
        <Button type="submit" icon="link" className="mt-3" disabled={!value.trim()}>
          {t('openLink')}
        </Button>
      </form>
    </Sheet>
  )
}
```

### `src/components/home/ConnectPrompt.tsx`

```
import { common } from '../../i18n/common'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { AccentRings } from '../Brand'
import { Icon } from '../Icon'
import { LinkButton } from '../ui'

/** Pengganti kartu saldo saat belum ada wallet terhubung. */
export function ConnectPrompt() {
  const t = useT(home)
  const tc = useT(common)
  return (
    <div className="flex-none rounded-frame bg-surface p-2 shadow-soft">
      <div className="relative overflow-hidden rounded-card bg-yel px-5 pt-6 pb-5 text-center">
        <AccentRings opacity={0.22} />
        <div className="relative flex flex-col items-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-ink text-yel">
            <Icon name="wallet" size={22} />
          </span>
          <h2 className="m-0 mt-3 text-[20px] font-bold tracking-[-0.02em]">{t('connectTitle')}</h2>
          <p className="m-0 mt-1 max-w-72 text-sm text-yel-ink">{t('connectBody')}</p>
        </div>
      </div>
      <div className="px-1 pt-2">
        <LinkButton to="/connect?next=/" icon="wallet">
          {tc('connectWallet')}
        </LinkButton>
      </div>
    </div>
  )
}
```

### `src/components/home/HomeHeader.tsx`

```
import { useState } from 'react'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { Avatar, IconButton } from '../ui'
import { greetingKey } from './sparkline'

/** Header Home: avatar, sapaan, tombol Analytics (mobile) dan notifikasi. */
export function HomeHeader({ name, dot }: { name: string | null; dot: boolean }) {
  const t = useT(home)
  const [hour] = useState(() => new Date().getHours())
  const greeting = t(greetingKey(hour))
  return (
    <header className="flex h-[52px] flex-none items-center justify-between lg:h-auto">
      <span className="flex items-center gap-2.5 lg:gap-3.5">
        <span className="lg:hidden">
          <Avatar name={name ?? 'K'} size={40} tone="ink" />
        </span>
        <span className="hidden lg:inline-flex">
          <Avatar name={name ?? 'K'} size={48} tone="ink" />
        </span>
        <span className="flex flex-col lg:gap-0.5">
          <span className="text-xs text-muted lg:hidden">{t('welcomeBack')}</span>
          <span className="hidden text-sm text-muted lg:inline">{greeting}</span>
          <h1 className="m-0 text-base leading-normal font-bold lg:text-[24px] lg:leading-tight lg:tracking-[-0.03em]">
            {name ? t('hi', { name }) : t('hiThere')}
          </h1>
        </span>
      </span>
      <span className="flex gap-2">
        <IconButton name="chart" label={t('analytics')} to="/analytics" className="lg:hidden" />
        <IconButton name="bell" label={t('notifications')} to="/activity" dot={dot} />
      </span>
    </header>
  )
}
```

### `src/components/home/HomeLists.tsx`

```
import { Link } from 'react-router'
import type { ActivityItem } from '../../hooks/useActivity'
import { useActivity } from '../../hooks/useActivity'
import { common } from '../../i18n/common'
import { home } from '../../i18n/home'
import { formatRp, formatShortDate, formatToken } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { TransferRow, useTimeLeft } from '../TransferRow'
import { Avatar, CoinGeckoFooter, EmptyState, ErrorState, LinkButton, LoadingList, Pill, SectionHead } from '../ui'

const sharePath = (item: ActivityItem) => `/send/share/${item.id}`

/** Kolom kanan baris menunggu: rupiah + sisa waktu. */
function WaitingRight({ item }: { item: ActivityItem }) {
  const timeLeft = useTimeLeft()
  return (
    <span className="flex flex-none flex-col items-end gap-1">
      <span className="num text-[15px] font-bold text-ink">{formatRp(item.idr)}</span>
      <Pill kind="wait">{timeLeft(item.expiresAt)}</Pill>
    </span>
  )
}

/** Kartu menunggu versi desktop, dengan tombol Link ke layar bagikan. */
function WaitingCard({ item }: { item: ActivityItem }) {
  const t = useT(home)
  const tc = useT(common)
  const timeLeft = useTimeLeft()
  const name = item.recipientName || tc('noName')
  return (
    <div className="flex items-center gap-3.5 rounded-card bg-surface px-[18px] py-4 shadow-soft">
      <Avatar name={name} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[15px] font-bold">{name}</span>
        <span className="num text-[13px] text-muted">{t('sentOn', { date: formatShortDate(item.createdAt) })}</span>
      </span>
      <span className="flex flex-col items-end gap-1.5">
        <span className="num text-base font-bold">{formatRp(item.idr)}</span>
        <Pill kind="wait">{timeLeft(item.expiresAt)}</Pill>
      </span>
      <Link
        to={sharePath(item)}
        className="ml-2 flex h-10 flex-none items-center gap-1.5 rounded-full bg-fog px-4 text-sm font-bold text-ink no-underline"
      >
        <Icon name="link" size={16} />
        {t('linkBtn')}
        <span className="sr-only">{name}</span>
      </Link>
    </div>
  )
}

/** Bagian "Waiting to be claimed" dan "Latest activity". */
export function HomeLists() {
  const t = useT(home)
  const tc = useT(common)
  const activity = useActivity()
  const waiting = activity.waiting.slice(0, 2)
  const latest = activity.items.filter((i) => i.status !== 'waiting').slice(0, 3)

  if (activity.isError) {
    return (
      <div className="mt-7">
        <ErrorState onRetry={() => void activity.refetch()} />
      </div>
    )
  }

  return (
    <>
      <SectionHead
        title={t('waiting')}
        link={activity.waiting.length > 0 ? tc('seeAll') : undefined}
        to="/activity?filter=waiting"
        className="lg:mt-10"
      />
      {activity.isLoading ? (
        <LoadingList rows={1} label={t('loadingList')} />
      ) : waiting.length === 0 ? (
        <EmptyState icon="link" title={t('noWaiting')} body={t('noWaitingBody')} />
      ) : (
        <>
          <div className="flex flex-col gap-2 lg:hidden">
            {waiting.map((item) => (
              <TransferRow
                key={item.id}
                item={item}
                to={sharePath(item)}
                subtitle={formatToken(item.amountUi, item.token)}
                right={<WaitingRight item={item} />}
              />
            ))}
          </div>
          <div className="hidden gap-4 lg:grid lg:grid-cols-2">
            {waiting.map((item) => (
              <WaitingCard key={item.id} item={item} />
            ))}
          </div>
        </>
      )}

      <SectionHead
        title={t('latest')}
        link={latest.length > 0 ? tc('seeAll') : undefined}
        to="/activity"
        className="lg:mt-10"
      />
      {activity.isLoading ? (
        <LoadingList rows={3} label={t('loadingList')} />
      ) : latest.length === 0 ? (
        <EmptyState
          title={t('noActivity')}
          body={t('noActivityBody')}
          action={
            activity.items.length === 0 ? (
              <LinkButton to="/send" size="md" icon="send">
                {t('sendFirst')}
              </LinkButton>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-2 lg:gap-2.5">
          {latest.map((item) => (
            <TransferRow key={item.id} item={item} to="/activity" />
          ))}
        </div>
      )}
      {(waiting.length > 0 || latest.length > 0) && <CoinGeckoFooter />}
    </>
  )
}
```

### `src/components/home/PromoCard.tsx`

```
import { useState } from 'react'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { AccentRings, LogoMark, UsdcIcon, UsdtIcon } from '../Brand'
import { Icon } from '../Icon'
import { cx, LinkButton } from '../ui'
import { Sheet } from './Sheet'

const coin = 'absolute flex overflow-hidden rounded-full shadow-[0_10px_18px_rgba(0,0,0,.45),inset_0_-3px_0_rgba(0,0,0,.18)]'

/** Tumpukan tiga koin di kanan kartu promo. */
function CoinStack() {
  return (
    <span aria-hidden="true" className="absolute -right-3.5 top-0 h-[124px] w-[150px]">
      <span className={coin} style={{ left: 70, top: 6, transform: 'rotate(14deg)' }}>
        <UsdtIcon size={58} />
      </span>
      <span className={cx(coin, 'size-16 items-center justify-center bg-yel')} style={{ left: 6, top: 32, transform: 'rotate(-12deg)' }}>
        <LogoMark size={34} />
      </span>
      <span className={coin} style={{ left: 80, top: 62, transform: 'rotate(-8deg)' }}>
        <UsdcIcon size={56} />
      </span>
    </span>
  )
}

/** Kartu promo gelap + titik carousel. "See offer" membuka penjelasan singkat. */
export function PromoCard({ className }: { className?: string }) {
  const t = useT(home)
  const [open, setOpen] = useState(false)
  return (
    <div className={cx('flex-none', className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative block min-h-[124px] w-full overflow-hidden rounded-[26px] border-0 bg-ink py-[18px] pr-[150px] pl-5 text-left text-white"
      >
        <AccentRings opacity={0.16} color="#ACD0BF" />
        <span className="relative block text-lg leading-[1.25] font-extrabold tracking-[-0.02em]">{t('promoTitle')}</span>
        <span className="relative mt-3.5 inline-flex h-8 items-center gap-1 rounded-full bg-surface px-3.5 text-[13px] font-bold text-ink">
          {t('seeOffer')}
          <Icon name="chev" size={14} stroke={2} />
        </span>
        <CoinStack />
      </button>
      <div aria-hidden="true" className="mt-2.5 flex justify-center gap-[5px]">
        <span className="h-[5px] w-4 rounded-full bg-ink" />
        <span className="size-[5px] rounded-full bg-mint" />
        <span className="size-[5px] rounded-full bg-mint" />
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('promoSheetTitle')}>
        <div className="flex flex-col gap-3 text-[15px] text-ink-2">
          <p className="m-0">{t('promoSheet1')}</p>
          <p className="m-0">{t('promoSheet2')}</p>
        </div>
        <LinkButton to="/send" icon="send" className="mt-6">
          {t('promoCta')}
        </LinkButton>
      </Sheet>
    </div>
  )
}
```

### `src/components/home/RateCard.tsx`

```
import { useChart } from '../../hooks/useChart'
import { home } from '../../i18n/home'
import { formatPct, formatRp } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { UsdcIcon } from '../Brand'
import { Icon } from '../Icon'
import { CoinGeckoFooter, cx, ErrorState, Skeleton } from '../ui'
import { sparkArea, sparkPoints } from './sparkline'

/** Kartu kurs USDC/IDR 30 hari (hanya desktop, sesuai Desktop-Home). */
export function RateCard({ enabled }: { enabled: boolean }) {
  const t = useT(home)
  const chart = useChart(enabled)
  const d = chart.data
  const points = d ? sparkPoints(d.points.map(([, v]) => v)) : ''
  const up = (d?.deltaPct ?? 0) >= 0

  return (
    <section aria-label={t('rateTitle')} className="flex flex-col rounded-card bg-surface px-6 py-[22px] shadow-soft">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[15px] font-bold">
          <UsdcIcon size={20} />
          {t('rateTitle')}
        </span>
        {d && (
          <span
            className={cx(
              'inline-flex h-[26px] items-center gap-1 rounded-full px-2.5 text-xs font-bold',
              up ? 'bg-mint-soft text-green' : 'bg-neg-soft text-neg',
            )}
            aria-label={up ? t('rateUp', { pct: formatPct(d.deltaPct) }) : t('rateDown', { pct: formatPct(d.deltaPct) })}
          >
            <Icon name="trend" size={14} stroke={2} className={up ? undefined : '-scale-y-100'} />
            {formatPct(d.deltaPct)}
          </span>
        )}
      </div>
      {chart.isError ? (
        <div className="mt-4">
          <ErrorState onRetry={() => void chart.refetch()} />
        </div>
      ) : (
        <>
          <span className="num mt-3.5 block h-11 text-[36px] leading-tight font-bold tracking-[-0.04em]" aria-live="polite">
            {d ? formatRp(d.latest) : <Skeleton w={180} h={38} />}
          </span>
          <span className="text-[13px] text-muted">{t('days30')}</span>
          <div className="min-h-6 grow" />
          {d ? (
            <svg width="100%" height="160" viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label={t('rateChart')}>
              <polygon points={sparkArea(points)} fill="#25473C" opacity=".10" />
              <polyline
                points={points}
                fill="none"
                stroke="#25473C"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          ) : (
            <Skeleton h={160} className="w-full" />
          )}
        </>
      )}
      <CoinGeckoFooter extra={false} align="left" />
    </section>
  )
}
```

### `src/components/home/Sheet.tsx`

```
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { common } from '../../i18n/common'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'

/**
 * Lembar sederhana: dari bawah di mobile, dialog di tengah pada desktop.
 * Tutup lewat tombol X, klik latar, atau Escape. Fokus kembali ke elemen sebelumnya saat ditutup.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
}) {
  const t = useT(common)
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null
    ref.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      prev?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:items-center" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-mobile animate-rise overflow-y-auto rounded-t-[28px] bg-surface px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))] outline-none lg:rounded-[28px]"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="m-0 pt-2 text-[20px] leading-tight font-bold tracking-[-0.02em]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex size-10 flex-none items-center justify-center rounded-full border-0 bg-fog text-ink"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  )
}
```

### `src/components/home/TopUpSheet.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { common } from '../../i18n/common'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { Button, copyText } from '../ui'
import { Sheet } from './Sheet'

/** Alamat wallet + QR untuk isi saldo devnet. */
export function TopUpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT(home)
  const tc = useT(common)
  const { publicKey } = useWallet()
  const address = publicKey?.toBase58() ?? ''
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (await copyText(address)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('topUpTitle')}>
      <p className="m-0 text-[15px] text-muted">{t('topUpBody')}</p>
      {address && (
        <>
          <div className="mt-5 flex justify-center">
            <div className="rounded-card bg-surface p-4 shadow-soft">
              <QRCodeSVG value={address} size={176} fgColor="#111814" bgColor="#FFFFFF" level="M" title={t('qrLabel')} />
            </div>
          </div>
          <p className="m-0 mt-5 text-[13px] font-bold text-ink-2">{t('yourAddress')}</p>
          <p className="m-0 mt-1.5 rounded-input bg-fog px-4 py-3 font-mono text-[13px] break-all text-ink">{address}</p>
          <Button kind="primary" icon={copied ? 'check' : 'copy'} className="mt-4" onClick={copy} aria-live="polite">
            {copied ? tc('copied') : t('copyAddress')}
          </Button>
        </>
      )}
      <a
        href="https://faucet.circle.com"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-surface text-[15px] font-bold text-ink no-underline"
      >
        {t('faucet')}
        <Icon name="ext" size={18} />
      </a>
      <p className="m-0 mt-2 text-center text-xs text-muted">{t('faucetNote')}</p>
    </Sheet>
  )
}
```

### `src/components/home/WelcomeArt.tsx`

```
import { useQuote } from '../../hooks/useQuote'
import { welcome } from '../../i18n/welcome'
import { formatRp } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { AccentRings, UsdcIcon } from '../Brand'
import { Icon } from '../Icon'
import { Skeleton } from '../ui'

/** Bintang empat sudut kecil dekoratif. */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r} C${x + r * 0.15} ${y - r * 0.15} ${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y} C${x + r * 0.15} ${y + r * 0.15} ${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r} C${x - r * 0.15} ${y + r * 0.15} ${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y} C${x - r * 0.15} ${y - r * 0.15} ${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}Z`

/** Persen dari kanvas 350 x 330 desain, supaya ilustrasi ikut menyusut di layar sempit. */
const px = (v: number, of: number) => `${(v / of) * 100}%`

/**
 * Ilustrasi Welcome: jalur Hong Kong ke Indonesia, koin USDC, dan kartu kuning
 * "Mom receives Rp ..." dari kurs live (HKD 500).
 */
export function WelcomeArt() {
  const t = useT(welcome)
  const quote = useQuote('HKD', '500')
  const loading = quote.prices.isLoading
  const failed = quote.prices.isError || (!loading && quote.idr <= 0)

  return (
    <figure className="relative m-0 mx-auto mt-2 aspect-[350/330] w-full max-w-[350px] flex-none">
      <figcaption className="sr-only">{t('illustration')}</figcaption>
      <svg viewBox="0 0 350 330" aria-hidden="true" className="absolute inset-0 size-full">
        <circle cx="175" cy="170" r="150" fill="#E2EFE8" opacity=".7" />
        <circle cx="175" cy="170" r="150" fill="none" stroke="#ACD0BF" strokeWidth="1" />
        <circle cx="175" cy="170" r="108" fill="none" stroke="#ACD0BF" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="175" cy="170" r="66" fill="none" stroke="#ACD0BF" strokeWidth="1" />
        <path
          d="M58 118 C 120 20, 240 30, 292 236"
          fill="none"
          stroke="#25473C"
          strokeWidth="2"
          strokeDasharray="2 8"
          strokeLinecap="round"
        />
        <circle cx="58" cy="118" r="7" fill="#111814" />
        <circle cx="58" cy="118" r="14" fill="none" stroke="#111814" strokeWidth="1.5" opacity=".35" />
        <circle cx="292" cy="236" r="7" fill="#25473C" />
        <circle cx="292" cy="236" r="16" fill="none" stroke="#25473C" strokeWidth="1.5" opacity=".35" />
        <path d={sparkle(300, 70, 10)} fill="#111814" />
        <path d={sparkle(42, 250, 8)} fill="#478B79" />
        <path d={sparkle(250, 28, 6)} fill="#25473C" />
        <path d={sparkle(120, 300, 6)} fill="#111814" opacity=".6" />
      </svg>

      <span
        className="absolute flex aspect-square items-center justify-center rounded-full bg-surface shadow-[0_12px_28px_rgba(37,71,60,.18)]"
        style={{ left: px(150, 350), top: px(34, 330), width: px(64, 350), transform: 'rotate(-8deg)' }}
      >
        <UsdcIcon size={48} />
      </span>

      <span
        className="absolute flex h-[30px] items-center rounded-full bg-surface px-3 text-xs font-bold shadow-soft"
        style={{ left: px(14, 350), top: px(140, 330) }}
      >
        {t('hongKong')}
      </span>
      <span
        className="absolute flex h-[30px] items-center rounded-full bg-ink px-3 text-xs font-bold text-white"
        style={{ left: px(252, 350), top: px(262, 330) }}
      >
        {t('indonesia')}
      </span>

      <div
        className="absolute rounded-card bg-surface p-1.5 shadow-[0_18px_40px_rgba(37,71,60,.18)]"
        style={{ left: px(70, 350), top: px(150, 330), width: px(196, 350), transform: 'rotate(-6deg)' }}
      >
        <div className="relative overflow-hidden rounded-[19px] bg-yel px-4 pt-3.5 pb-4">
          <AccentRings opacity={0.18} />
          <div className="relative">
            <span className="text-xs font-semibold text-yel-ink">{failed ? t('fromHkd') : t('momReceives')}</span>
            <span className="num mt-0.5 block h-9 text-[24px] font-bold tracking-[-0.04em]" aria-live="polite">
              {loading ? <Skeleton w={130} h={26} className="mt-1" /> : failed ? t('rupiah') : formatRp(quote.idr)}
            </span>
            <span className="mt-2 flex items-center gap-1.5 text-xs font-bold">
              <Icon name="check" size={14} stroke={2.6} />
              {t('arrived')}
            </span>
          </div>
        </div>
      </div>
    </figure>
  )
}
```

### `src/components/home/claimInput.test.ts`

```
import { Keypair } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import { buildClaimLink, newClaimSeed } from '../../lib/link'
import { claimPathFromInput } from './claimInput'

const pda = Keypair.generate().publicKey
const link = buildClaimLink({
  siteOrigin: 'https://kirpul.example',
  pda,
  seed: newClaimSeed(),
  recipientName: 'Ibu',
  senderName: 'Sari',
  origin: 'Hong Kong',
})
const hash = link.slice(link.indexOf('#'))

describe('claimPathFromInput', () => {
  it('URL penuh jadi path dengan hash', () => {
    expect(claimPathFromInput(link)).toBe(`/c/${pda.toBase58()}${hash}`)
  })
  it('menerima spasi di tepi dan URL tanpa https://', () => {
    expect(claimPathFromInput(`  ${link.replace('https://', '')} \n`)).toBe(`/c/${pda.toBase58()}${hash}`)
  })
  it('menerima path saja', () => {
    expect(claimPathFromInput(`/c/${pda.toBase58()}${hash}`)).toBe(`/c/${pda.toBase58()}${hash}`)
  })
  it('menolak link tanpa kunci klaim', () => {
    expect(claimPathFromInput(`https://kirpul.example/c/${pda.toBase58()}`)).toBeNull()
  })
  it('menolak teks acak dan teks kosong', () => {
    expect(claimPathFromInput('halo')).toBeNull()
    expect(claimPathFromInput('   ')).toBeNull()
  })
})
```

### `src/components/home/claimInput.ts`

```
import { parseClaimLink } from '../../lib/link'

const BASE = 'https://kirpul.local'

/**
 * Ubah teks yang ditempel pengguna jadi path klaim di app ("/c/<pda>#k=...").
 * Terima URL penuh, URL tanpa https://, atau path saja. null bila bukan link klaim yang sah.
 */
export function claimPathFromInput(raw: string): string | null {
  const s = raw.trim()
  if (!s) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s) || s.startsWith('/') ? s : `https://${s}`
  try {
    const url = new URL(withScheme, BASE)
    const link = parseClaimLink({ pathname: url.pathname, hash: url.hash })
    return `/c/${link.pda.toBase58()}${url.hash}`
  } catch {
    return null
  }
}
```

### `src/components/home/sparkline.test.ts`

```
import { describe, expect, it } from 'vitest'
import { greetingKey, sparkArea, sparkPoints } from './sparkline'

describe('sparkPoints', () => {
  it('nilai terendah di bawah, tertinggi di atas', () => {
    expect(sparkPoints([1, 3, 2], 100, 50, 0)).toBe('0,50 50,0 100,25')
  })
  it('deret datar ada di tengah', () => {
    expect(sparkPoints([5, 5], 100, 40)).toBe('0,20 100,20')
  })
  it('kosong menghasilkan string kosong', () => {
    expect(sparkPoints([])).toBe('')
    expect(sparkArea('')).toBe('')
  })
  it('area ditutup ke dasar', () => {
    expect(sparkArea('0,10 100,20', 100, 50)).toBe('0,50 0,10 100,20 100,50')
  })
})

describe('greetingKey', () => {
  it('pagi, siang, malam', () => {
    expect(greetingKey(8)).toBe('morning')
    expect(greetingKey(13)).toBe('afternoon')
    expect(greetingKey(21)).toBe('evening')
    expect(greetingKey(2)).toBe('evening')
  })
})
```

### `src/components/home/sparkline.ts`

Titik grafik garis kecil untuk kartu kurs desktop.

```
/**
 * Titik grafik garis kecil untuk kartu kurs desktop.
 * Nilai dipetakan ke kotak w x h (y terbalik, nilai tertinggi di atas) dengan jarak pad di atas dan bawah.
 */
export function sparkPoints(values: number[], w = 600, h = 160, pad = 8): string {
  if (values.length === 0) return ''
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const stepX = values.length > 1 ? w / (values.length - 1) : 0
  return values
    .map((v, i) => {
      const x = values.length > 1 ? i * stepX : w / 2
      const y = max === min ? h / 2 : pad + (1 - (v - min) / span) * (h - pad * 2)
      return `${round1(x)},${round1(y)}`
    })
    .join(' ')
}

/** Poligon area di bawah garis, ditutup ke dasar kotak. */
export function sparkArea(points: string, w = 600, h = 160): string {
  return points ? `0,${h} ${points} ${w},${h}` : ''
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** Kunci sapaan desktop sesuai jam lokal. */
export function greetingKey(hour: number): 'morning' | 'afternoon' | 'evening' {
  if (hour >= 4 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 18) return 'afternoon'
  return 'evening'
}
```

### `src/components/home/useMediaQuery.ts`

```
import { useSyncExternalStore } from 'react'

/** true bila media query cocok. Dipakai agar data khusus desktop (grafik) tidak diambil di mobile. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Breakpoint lg Tailwind (64rem). */
export const useIsDesktop = () => useMediaQuery('(min-width: 64rem)')
```

## Komponen send

### `src/components/send/SendParts.tsx`

```
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { sendDict } from '../../i18n/send'
import { useT } from '../../lib/i18n'
import type { SendMode } from '../../stores/draft'
import { Icon } from '../Icon'
import { Card, cx, LinkButton } from '../ui'

/** Kelas input teks bersama (tinggi 56, radius 16, garis tipis). */
export const inputCls =
  'h-14 w-full min-w-0 rounded-input border border-line bg-surface px-[18px] text-base text-ink outline-none placeholder:text-muted focus-visible:border-green-m'

/** Label + isi + pesan bantuan/error di bawahnya. */
export function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string
  label: ReactNode
  optional?: boolean
  hint?: ReactNode
  error?: ReactNode
  children: ReactNode
}) {
  const t = useT(sendDict)
  return (
    <div className="flex flex-none flex-col gap-2">
      <label htmlFor={id} className="text-[13px] font-bold text-ink-2">
        {label}
        {optional && <span className="font-medium text-muted"> {t('optional')}</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} role="alert" className="m-0 text-[13px] text-neg">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="m-0 text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** Pilihan cara kirim di atas layar penerima: Claim link / Wallet address. */
export function ModeTabs({ value }: { value: SendMode }) {
  const t = useT(sendDict)
  const tab = (mode: SendMode, to: string, label: ReactNode) => {
    const on = mode === value
    return (
      <Link
        to={to}
        replace
        aria-current={on ? 'page' : undefined}
        className={cx(
          'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-bold no-underline',
          on ? 'bg-surface text-ink shadow-soft' : 'bg-transparent text-muted',
        )}
      >
        {label}
      </Link>
    )
  }
  return (
    <nav aria-label={t('modeLabel')} className="mt-3 flex flex-none rounded-full bg-white/60 p-1 shadow-soft">
      {tab(
        'link',
        '/send/recipient',
        <>
          {t('modeLink')}
          <span className="sr-only">, {t('recommended')}</span>
        </>,
      )}
      {tab('address', '/send/address', t('modeAddress'))}
    </nav>
  )
}

/** Kartu ajakan hubungkan wallet, kembali ke `next` setelah terhubung. */
export function ConnectPrompt({ next = '/send' }: { next?: string }) {
  const t = useT(sendDict)
  return (
    <Card className="mt-6 flex flex-col items-center px-6 py-7 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-mint-soft text-green">
        <Icon name="wallet" size={22} />
      </span>
      <p className="m-0 mt-3 text-base font-bold">{t('connectTitle')}</p>
      <p className="m-0 mt-1 max-w-72 text-sm text-muted">{t('connectBody')}</p>
      <LinkButton to={`/connect?next=${encodeURIComponent(next)}`} icon="wallet" className="mt-5" size="md">
        {t('connectTitle')}
      </LinkButton>
    </Card>
  )
}

/** Baris ringkasan label kiri, nilai kanan, dengan garis pemisah. */
export function SummaryRow({ label, children, last }: { label: ReactNode; children: ReactNode; last?: boolean }) {
  return (
    <div className={cx('flex items-center justify-between gap-4 py-[13px] text-sm', !last && 'border-b border-line')}>
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 inline-flex min-w-0 items-center gap-1.5 text-right font-bold">{children}</dd>
    </div>
  )
}

/** Tombol bulat kecil untuk orang terakhir (Recent). */
export function RecentPerson({ name, tone, onPick }: { name: string; tone: 'yel' | 'mint' | 'ink'; onPick: () => void }) {
  const tones = { yel: 'bg-yel text-ink', mint: 'bg-mint text-green', ink: 'bg-ink text-yel' }
  return (
    <button
      type="button"
      onClick={onPick}
      className="flex w-16 flex-none flex-col items-center gap-1.5 border-0 bg-transparent p-0 text-xs font-semibold text-ink-2"
    >
      <span
        aria-hidden="true"
        className={cx('inline-flex size-[52px] items-center justify-center rounded-full text-[19px] font-bold', tones[tone])}
      >
        {(name.trim()[0] ?? '?').toUpperCase()}
      </span>
      <span className="w-full truncate text-center">{name}</span>
    </button>
  )
}
```

### `src/components/send/sendLogic.test.ts`

```
import { Keypair, PublicKey } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import {
  amountIssue,
  baseToInput,
  isValidAddress,
  maxLocalFor,
  parseSolanaInput,
  sanitizeAmountInput,
  toPublicKey,
} from './sendLogic'

const addr = Keypair.generate().publicKey.toBase58()
// PDA (off-curve) juga harus diterima.
const pda = PublicKey.findProgramAddressSync([new TextEncoder().encode('x')], Keypair.generate().publicKey)[0].toBase58()

describe('alamat Solana', () => {
  it('menerima alamat base58 dan alamat off-curve', () => {
    expect(isValidAddress(addr)).toBe(true)
    expect(isValidAddress(`  ${addr}\n`)).toBe(true)
    expect(isValidAddress(pda)).toBe(true)
  })

  it('menolak teks yang bukan alamat', () => {
    expect(toPublicKey('')).toBeNull()
    expect(toPublicKey('hello')).toBeNull()
    expect(toPublicKey('0x52908400098527886E0F7030069857D2E4169EE7')).toBeNull()
    expect(toPublicKey(`${addr}O`)).toBeNull()
  })
})

describe('parseSolanaInput', () => {
  it('alamat polos', () => {
    expect(parseSolanaInput(addr)).toBe(addr)
  })

  it('URI solana: dengan parameter', () => {
    expect(parseSolanaInput(`solana:${addr}?amount=1.5&spl-token=abc&label=Mom`)).toBe(addr)
    expect(parseSolanaInput(`SOLANA:${addr}`)).toBe(addr)
    expect(parseSolanaInput(`solana://${addr}`)).toBe(addr)
  })

  it('menolak QR lain', () => {
    expect(parseSolanaInput('https://example.com')).toBeNull()
    expect(parseSolanaInput('solana:https%3A%2F%2Fpay.example.com')).toBeNull()
    expect(parseSolanaInput('ethereum:0xabc')).toBeNull()
    expect(parseSolanaInput('   ')).toBeNull()
  })
})

describe('sanitizeAmountInput', () => {
  it('membuang karakter selain angka dan satu pemisah', () => {
    expect(sanitizeAmountInput('12a3.4.5')).toBe('123.45')
    expect(sanitizeAmountInput('1,5')).toBe('1,5')
    expect(sanitizeAmountInput('Rp 1000')).toBe('1000')
  })

  it('membatasi jumlah desimal', () => {
    expect(sanitizeAmountInput('1.23456')).toBe('1.23')
    expect(sanitizeAmountInput('1.1234567', 6)).toBe('1.123456')
    expect(sanitizeAmountInput('5.5', 0)).toBe('55')
  })

  it('merapikan nol di depan', () => {
    expect(sanitizeAmountInput('007')).toBe('7')
    expect(sanitizeAmountInput('.5')).toBe('0.5')
    expect(sanitizeAmountInput('00.5')).toBe('0.5')
    expect(sanitizeAmountInput('0')).toBe('0')
  })
})

describe('amountIssue', () => {
  const maxBase = 100_000_000n
  it('kosong, terlalu besar, saldo kurang, atau aman', () => {
    expect(amountIssue({ amountBase: 0n, balanceBase: 10n, maxBase })).toBe('empty')
    expect(amountIssue({ amountBase: 100_000_001n, balanceBase: 999_000_000n, maxBase })).toBe('tooLarge')
    expect(amountIssue({ amountBase: 5_000_000n, balanceBase: 4_999_999n, maxBase })).toBe('insufficient')
    expect(amountIssue({ amountBase: 5_000_000n, balanceBase: 5_000_000n, maxBase })).toBeNull()
  })
})

describe('baseToInput dan maxLocalFor', () => {
  it('base unit ke teks', () => {
    expect(baseToInput(1_500_000n)).toBe('1.5')
    expect(baseToInput(100_000_000n)).toBe('100')
    expect(baseToInput(1n)).toBe('0.000001')
    expect(baseToInput(0n)).toBe('0')
  })

  it('nominal lokal maksimum tidak melebihi saldo', () => {
    const rate = 7.8123
    const local = maxLocalFor(12.34, rate)
    expect(local / rate).toBeLessThanOrEqual(12.34)
    expect(maxLocalFor(0, rate)).toBe(0)
    expect(maxLocalFor(5, 0)).toBe(0)
  })
})
```

### `src/components/send/sendLogic.ts`

```
import { PublicKey } from '@solana/web3.js'

/**
 * Logika murni alur Send: baca alamat dari teks atau QR, cek nominal.
 * Tidak menyentuh DOM atau jaringan, supaya mudah dites.
 */

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

/** Public key Solana yang valid (on-curve tidak wajib), atau null. */
export function toPublicKey(input: string): PublicKey | null {
  const s = input.trim()
  if (!BASE58.test(s)) return null
  try {
    return new PublicKey(s)
  } catch {
    return null
  }
}

export const isValidAddress = (input: string) => toPublicKey(input) !== null

/**
 * Ambil alamat dari teks QR: alamat base58 polos, atau URI `solana:<alamat>?amount=...`.
 * Hasil berupa base58, atau null bila bukan alamat Solana.
 */
export function parseSolanaInput(raw: string): string | null {
  let s = raw.trim()
  if (!s) return null
  const m = s.match(/^solana:(?:\/\/)?([^?#]+)/i)
  if (m) {
    try {
      s = decodeURIComponent(m[1])
    } catch {
      return null
    }
  }
  const key = toPublicKey(s)
  return key ? key.toBase58() : null
}

/**
 * Rapikan ketikan nominal: hanya angka dan satu pemisah desimal (titik atau koma),
 * paling banyak `decimals` angka di belakang koma.
 */
export function sanitizeAmountInput(input: string, decimals = 2): string {
  let out = ''
  let sep = false
  let frac = 0
  for (const ch of input) {
    if (ch >= '0' && ch <= '9') {
      if (sep) {
        if (frac >= decimals) continue
        frac++
      }
      out += ch
    } else if ((ch === '.' || ch === ',') && !sep && decimals > 0) {
      sep = true
      out += out ? ch : `0${ch}`
    }
  }
  // Nol di depan yang berlebih: "007" jadi "7", "0.5" tetap.
  return out.replace(/^0+(?=\d)/, '')
}

export type AmountIssue = 'empty' | 'tooLarge' | 'insufficient' | null

/** Cek nominal (base unit) terhadap saldo dan batas demo. */
export function amountIssue(args: { amountBase: bigint; balanceBase: bigint; maxBase: bigint }): AmountIssue {
  if (args.amountBase <= 0n) return 'empty'
  if (args.amountBase > args.maxBase) return 'tooLarge'
  if (args.amountBase > args.balanceBase) return 'insufficient'
  return null
}

/** Base unit ke string ketikan tanpa nol di belakang: 1500000n -> "1.5". */
export function baseToInput(base: bigint, decimals = 6): string {
  const neg = base < 0n
  const abs = neg ? -base : base
  const unit = 10n ** BigInt(decimals)
  const whole = abs / unit
  const frac = (abs % unit).toString().padStart(decimals, '0').replace(/0+$/, '')
  return `${neg ? '-' : ''}${whole}${frac ? `.${frac}` : ''}`
}

/**
 * Nominal lokal terbesar yang tetap muat di saldo token, dibulatkan ke bawah 2 desimal.
 * usdcInLocal = harga 1 USDC dalam mata uang lokal.
 */
export function maxLocalFor(tokenUi: number, usdcInLocal: number): number {
  if (!(tokenUi > 0) || !(usdcInLocal > 0)) return 0
  return Math.floor(tokenUi * usdcInLocal * 100) / 100
}

/** Lebar input nominal dalam satuan ch, supaya angka besar tetap di tengah. */
export const amountWidthCh = (value: string, placeholder = '0') => Math.max(1, (value || placeholder).length) + 0.2

/** Urutan warna avatar untuk daftar orang dan alamat terakhir. */
export const TONES = ['yel', 'mint', 'ink'] as const
```

### `src/components/send/useSendAmount.ts`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useQuote } from '../../hooks/useQuote'
import { useTokenBalances } from '../../hooks/useTokenBalances'
import { env } from '../../lib/env'
import { fromBase, parseLocalNumber, toBase } from '../../lib/format'
import { useDraft } from '../../stores/draft'
import { amountIssue, isValidAddress } from './sendLogic'

/**
 * Nominal kiriman dari draft, dipakai layar Amount dan Review.
 * Mode link: ketikan dalam mata uang lokal, dikonversi lokal -> USDC/USDT (1:1) -> IDR.
 * Mode alamat: ketikan langsung dalam token, perkiraan IDR dari harga USDC.
 */
export function useSendAmount() {
  const d = useDraft()
  const { publicKey } = useWallet()
  const { byToken } = useTokenBalances()
  const balance = byToken[d.token]
  const isLink = d.mode === 'link'
  const quote = useQuote(isLink ? d.currency : 'USD', isLink ? d.localInput : '')

  const tokenUi = isLink ? quote.usdc : Math.floor(parseLocalNumber(d.tokenInput) * 100) / 100
  const amountBase = isLink ? quote.amountBase : toBase(tokenUi)
  const rateIdr = quote.rateIdr
  const idr = tokenUi * rateIdr
  const issue = amountIssue({ amountBase, balanceBase: balance.base, maxBase: env.maxAmountBase })

  /** Penerima sudah diisi untuk mode yang dipilih. */
  const hasRecipient = isLink ? d.recipientName.trim().length > 0 : isValidAddress(d.address)

  return {
    draft: d,
    isLink,
    publicKey,
    balance,
    quote,
    prices: quote.prices,
    tokenUi,
    amountBase,
    rateIdr,
    idr,
    localAmount: isLink ? quote.local : tokenUi,
    issue,
    hasRecipient,
    maxUi: fromBase(env.maxAmountBase),
    /** Nama yang tampil sebagai penerima. */
    recipientLabel: isLink ? d.recipientName.trim() : d.addressLabel.trim(),
  }
}
```

## Komponen activity

### `src/components/activity/ActivityDetailSheet.tsx`

```
import { useEffect, useRef, type ReactNode } from 'react'
import type { ActivityItem } from '../../hooks/useActivity'
import { activity } from '../../i18n/activity'
import { common } from '../../i18n/common'
import { explorerAddress, explorerTx } from '../../lib/env'
import { formatDate, formatRp, formatToken, shortAddress } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { STATUS_PILL } from '../TransferRow'
import { Avatar, Button, IconButton, Pill } from '../ui'
import { displayName } from './activityLogic'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="m-0 text-right text-sm font-semibold text-ink">{children}</dd>
    </div>
  )
}

/**
 * Lembar detail satu kiriman. Mobile: sheet dari bawah. Desktop: dialog di tengah.
 * Tombol Refund hanya untuk kiriman kedaluwarsa.
 */
export function ActivityDetailSheet({
  item,
  onClose,
  onRefund,
  refundBusy,
}: {
  item: ActivityItem
  onClose: () => void
  onRefund: (item: ActivityItem) => void
  refundBusy?: boolean
}) {
  const t = useT(activity)
  const tc = useT(common)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const name = displayName(item, tc('noName'), shortAddress)
  const statusText = {
    waiting: tc('statusWaiting'),
    expired: tc('statusExpired'),
    claimed: tc('statusClaimed'),
    refunded: tc('statusRefunded'),
    sent: tc('statusSent'),
  }[item.status]
  const explorer = item.kind === 'link' ? explorerAddress(item.id) : explorerTx(item.signature ?? item.id)

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 lg:items-center" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-mobile animate-rise overflow-y-auto rounded-t-[28px] bg-surface px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))] outline-none lg:rounded-[28px]"
      >
        <div className="flex items-center justify-between">
          <h2 id="detail-title" className="m-0 text-base font-bold">
            {t('detailTitle')}
          </h2>
          <IconButton name="x" label={tc('close')} onClick={onClose} className="bg-fog shadow-none" />
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <Avatar name={name} size={56} tone={item.status === 'waiting' ? 'yel' : 'mint'} />
          <p className="m-0 mt-3 text-[17px] font-bold">{name}</p>
          <div className="mt-2">
            <Pill kind={STATUS_PILL[item.status]}>{statusText}</Pill>
          </div>
          <p className="num m-0 mt-4 text-[34px] leading-none font-bold tracking-[-0.04em]">
            {formatToken(item.amountUi, item.token)}
          </p>
          <p className="num m-0 mt-2 text-sm font-semibold text-ink-2">≈ {formatRp(item.idr)}</p>
        </div>

        <dl className="m-0 mt-5 divide-y divide-line rounded-row bg-fog/60 px-4">
          <Row label={t('method')}>{item.kind === 'link' ? t('methodLink') : t('methodDirect')}</Row>
          <Row label={t('created')}>{formatDate(item.createdAt)}</Row>
          {item.expiresAt !== null && (
            <Row label={item.status === 'expired' ? t('expiredOn') : t('expires')}>{formatDate(item.expiresAt)}</Row>
          )}
          {item.toAddress && (
            <Row label={t('toAddress')}>
              <span className="font-mono text-[13px]">{shortAddress(item.toAddress, 6, 6)}</span>
            </Row>
          )}
        </dl>

        {item.status === 'expired' && <p className="m-0 mt-4 text-center text-sm text-amb">{t('refundHint')}</p>}

        <div className="mt-5 flex flex-col gap-2.5">
          {item.status === 'expired' && (
            <Button icon="undo" onClick={() => onRefund(item)} loading={refundBusy}>
              {t('refund')}
            </Button>
          )}
          <a
            href={explorer}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-fog text-sm font-semibold text-ink-2 no-underline"
          >
            {t('explorer')}
            <Icon name="ext" size={16} />
          </a>
        </div>
      </div>
    </div>
  )
}
```

### `src/components/activity/ExpiredBanner.tsx`

```
import type { ActivityItem } from '../../hooks/useActivity'
import { activity } from '../../i18n/activity'
import { common } from '../../i18n/common'
import { formatRp, formatShortDate, shortAddress } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { Spinner } from '../ui'
import { displayName } from './activityLogic'

/** Kartu kuning-amber: kiriman kedaluwarsa yang bisa ditarik kembali. */
export function ExpiredBanner({
  item,
  onRefund,
  busy,
  disabled,
}: {
  item: ActivityItem
  onRefund: (item: ActivityItem) => void
  busy?: boolean
  disabled?: boolean
}) {
  const t = useT(activity)
  const tc = useT(common)
  const name = displayName(item, tc('noName'), shortAddress)
  const date = item.expiresAt ? formatShortDate(item.expiresAt) : ''
  const [before, after] = t('expiredBanner', { name: '\u0000', date }).split('\u0000')
  return (
    <div className="flex flex-none items-center gap-3 rounded-[20px] bg-amb-bg px-4 py-3.5">
      <p className="m-0 flex-1 text-sm leading-[1.45] text-amb">
        {before}
        <b>{name}</b>
        {after} <span className="num">{formatRp(item.idr)}</span>
      </p>
      <button
        type="button"
        onClick={() => onRefund(item)}
        disabled={disabled || busy}
        aria-busy={busy || undefined}
        className="flex h-9 flex-none items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-bold text-white disabled:opacity-60"
      >
        {busy ? <Spinner size={16} /> : <Icon name="undo" size={16} stroke={2} />}
        {t('refund')}
      </button>
    </div>
  )
}
```

### `src/components/activity/activityLogic.test.ts`

```
import { describe, expect, it } from 'vitest'
import { groupByDay, matchesFilter, parseFilter } from './activityLogic'

const sec = (d: Date) => Math.floor(d.getTime() / 1000)

describe('parseFilter', () => {
  it('reads known values, case insensitive', () => {
    expect(parseFilter('waiting')).toBe('waiting')
    expect(parseFilter('Claimed')).toBe('claimed')
    expect(parseFilter('refunded')).toBe('refunded')
  })
  it('falls back to all', () => {
    expect(parseFilter(null)).toBe('all')
    expect(parseFilter('expired')).toBe('all')
    expect(parseFilter('')).toBe('all')
  })
})

describe('matchesFilter', () => {
  it('puts expired under waiting', () => {
    expect(matchesFilter({ status: 'expired' }, 'waiting')).toBe(true)
    expect(matchesFilter({ status: 'waiting' }, 'waiting')).toBe(true)
    expect(matchesFilter({ status: 'claimed' }, 'waiting')).toBe(false)
  })
  it('puts direct sends under claimed', () => {
    expect(matchesFilter({ status: 'sent' }, 'claimed')).toBe(true)
    expect(matchesFilter({ status: 'refunded' }, 'claimed')).toBe(false)
  })
  it('all matches everything', () => {
    for (const s of ['waiting', 'expired', 'claimed', 'refunded', 'sent'] as const) {
      expect(matchesFilter({ status: s }, 'all')).toBe(true)
    }
  })
})

describe('groupByDay', () => {
  const now = new Date(2026, 11, 14, 15, 0, 0)
  it('labels today, yesterday and older days', () => {
    const items = [
      { id: 'a', createdAt: sec(new Date(2026, 11, 14, 9, 0)) },
      { id: 'b', createdAt: sec(new Date(2026, 11, 14, 1, 0)) },
      { id: 'c', createdAt: sec(new Date(2026, 11, 13, 23, 59)) },
      { id: 'd', createdAt: sec(new Date(2026, 11, 10, 12, 0)) },
    ]
    const groups = groupByDay(items, now.getTime())
    expect(groups.map((g) => g.kind)).toEqual(['today', 'yesterday', 'date'])
    expect(groups[0].items.map((i) => i.id)).toEqual(['a', 'b'])
    expect(groups[1].items.map((i) => i.id)).toEqual(['c'])
    expect(groups[2].day).toBe(sec(new Date(2026, 11, 10)))
  })
  it('handles yesterday across a month boundary', () => {
    const groups = groupByDay([{ createdAt: sec(new Date(2026, 10, 30, 8)) }], new Date(2026, 11, 1, 8).getTime())
    expect(groups[0].kind).toBe('yesterday')
  })
  it('returns nothing for no items', () => {
    expect(groupByDay([], now.getTime())).toEqual([])
  })
})
```

### `src/components/activity/activityLogic.ts`

```
import type { ActivityItem } from '../../hooks/useActivity'

/** Logika murni layar Activity: filter chip dan pengelompokan per hari. */

export type ActivityFilter = 'all' | 'waiting' | 'claimed' | 'refunded'
export const ACTIVITY_FILTERS: ActivityFilter[] = ['all', 'waiting', 'claimed', 'refunded']

/** Nilai `?filter=` yang tidak dikenal kembali ke 'all'. */
export function parseFilter(value: string | null | undefined): ActivityFilter {
  const v = (value ?? '').toLowerCase()
  return (ACTIVITY_FILTERS as string[]).includes(v) ? (v as ActivityFilter) : 'all'
}

/**
 * Waiting juga memuat kiriman kedaluwarsa (uangnya masih di escrow, tinggal ditarik).
 * Claimed juga memuat kirim langsung ke wallet, karena uangnya sudah sampai.
 */
export function matchesFilter(item: Pick<ActivityItem, 'status'>, filter: ActivityFilter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'waiting':
      return item.status === 'waiting' || item.status === 'expired'
    case 'claimed':
      return item.status === 'claimed' || item.status === 'sent'
    case 'refunded':
      return item.status === 'refunded'
  }
}

/** Awal hari lokal (detik unix) untuk waktu tertentu. */
export function startOfDay(unixSeconds: number): number {
  const d = new Date(unixSeconds * 1000)
  d.setHours(0, 0, 0, 0)
  return Math.floor(d.getTime() / 1000)
}

export type DayGroup<T> = {
  /** Awal hari lokal, detik unix. */
  day: number
  kind: 'today' | 'yesterday' | 'date'
  items: T[]
}

/** Kelompokkan item (urutan dipertahankan) per hari lokal. */
export function groupByDay<T extends { createdAt: number }>(items: T[], nowMs = Date.now()): DayGroup<T>[] {
  const today = startOfDay(Math.floor(nowMs / 1000))
  const yesterdayDate = new Date(today * 1000)
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const yesterday = Math.floor(yesterdayDate.getTime() / 1000)

  const groups: DayGroup<T>[] = []
  const byDay = new Map<number, DayGroup<T>>()
  for (const item of items) {
    const day = startOfDay(item.createdAt)
    let g = byDay.get(day)
    if (!g) {
      g = { day, kind: day === today ? 'today' : day === yesterday ? 'yesterday' : 'date', items: [] }
      byDay.set(day, g)
      groups.push(g)
    }
    g.items.push(item)
  }
  return groups
}

/** Nama yang tampil: nama penerima, alamat pendek, atau teks cadangan. */
export function displayName(
  item: Pick<ActivityItem, 'recipientName' | 'toAddress'>,
  fallback: string,
  shorten: (addr: string) => string,
): string {
  const name = item.recipientName.trim()
  if (name) return name
  if (item.toAddress) return shorten(item.toAddress)
  return fallback
}
```

### `src/components/activity/useRefundFlow.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useCallback, useState } from 'react'
import type { ActivityItem } from '../../hooks/useActivity'
import { type RefundVars, useRefund } from '../../hooks/useRefund'
import { activity } from '../../i18n/activity'
import { useT } from '../../lib/i18n'
import { TOKENS } from '../../lib/tokens'
import { isTxBusy } from '../../lib/txStage'
import { TxProgress } from '../TxProgress'

/**
 * Alur tarik dana untuk kiriman kedaluwarsa. Dipakai banner dan lembar detail.
 * Kembalikan `start(item)` dan `sheet` (TxProgress) untuk dirender sekali di halaman.
 */
export function useRefundFlow(onDone?: () => void) {
  const t = useT(activity)
  const { wallet } = useWallet()
  const refund = useRefund()
  const [last, setLast] = useState<RefundVars | null>(null)

  const run = useCallback(
    (vars: RefundVars) => {
      setLast(vars)
      refund.mutate(vars)
    },
    [refund],
  )

  const start = useCallback(
    (item: ActivityItem) => run({ pda: item.id, mint: item.mint ?? TOKENS[item.token].mint?.toBase58() }),
    [run],
  )

  const { tx, resetTx } = refund
  const onClose = useCallback(() => {
    const ok = tx.stage === 'success'
    resetTx()
    if (ok) onDone?.()
  }, [tx.stage, resetTx, onDone])

  const sheet = (
    <TxProgress
      tx={tx}
      walletName={wallet?.adapter.name}
      onRetry={() => last && run(last)}
      onClose={onClose}
      titles={{ success: t('refundDone') }}
    />
  )

  return {
    start,
    sheet,
    busy: isTxBusy(tx.stage),
    /** PDA yang sedang diproses, untuk status loading di tombol. */
    pendingId: tx.stage === 'idle' ? null : (last?.pda ?? null),
  }
}
```

## Komponen analytics

### `src/components/analytics/ChangePill.tsx`

```
import { analytics } from '../../i18n/analytics'
import { formatPct } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { cx } from '../ui'

/** Pil perubahan terhadap periode sebelumnya, mis. "+55%". */
export function ChangePill({ pct, unit }: { pct: number | null; unit: 'month' | 'year' }) {
  const t = useT(analytics)
  if (pct === null || !Number.isFinite(pct)) return null
  const up = pct >= 0
  const u = unit === 'month' ? t('unitMonth') : t('unitYear')
  return (
    <span
      className={cx(
        'inline-flex h-[26px] flex-none items-center gap-1 rounded-full px-2.5 text-xs font-bold',
        up ? 'bg-mint-soft text-green' : 'bg-neg-soft text-neg',
      )}
      aria-label={t(up ? 'changeUp' : 'changeDown', { pct: formatPct(pct), unit: u })}
    >
      <Icon name="trend" size={14} stroke={2.4} className={up ? undefined : '-scale-y-100'} />
      <span className="num" aria-hidden="true">
        {up ? '+' : '-'}
        {formatPct(pct).replace(/[.,]0%$/, '%')}
      </span>
    </span>
  )
}
```

### `src/components/analytics/MonthBars.tsx`

```
import type { MonthBucket } from '../../hooks/useAnalytics'
import { analytics } from '../../i18n/analytics'
import { formatUsd } from '../../lib/format'
import { currentLocale, useT } from '../../lib/i18n'
import { cx } from '../ui'
import { barRatios } from './spark'

const monthName = (unix: number) =>
  new Intl.DateTimeFormat(currentLocale(), { month: 'short' }).format(new Date(unix * 1000))

/**
 * Batang USDC terkirim per bulan. Bulan berjalan kuning dengan garis tepi tinta.
 * Nilai tiap batang tampil di desktop, di mobile lewat hover/fokus.
 */
export function MonthBars({ buckets }: { buckets: MonthBucket[] }) {
  const t = useT(analytics)
  const ratios = barRatios(buckets.map((b) => b.usd))
  const label =
    buckets.length > 0
      ? t('barsLabel', { from: monthName(buckets[0].start), to: monthName(buckets[buckets.length - 1].start) })
      : ''
  const dense = buckets.length > 6
  return (
    <ul aria-label={label} className={cx('m-0 flex list-none items-end p-0', dense ? 'gap-1.5 lg:gap-3' : 'gap-3 lg:gap-8')}>
      {buckets.map((b, i) => {
        const value = formatUsd(b.usd)
        const name = monthName(b.start)
        return (
          <li key={b.start} className="group flex min-w-0 flex-1 flex-col items-center">
            <span
              className={cx(
                'num mb-1.5 text-[11px] font-semibold whitespace-nowrap text-ink-2 lg:text-xs',
                dense ? 'hidden group-hover:block group-focus-within:block' : 'invisible group-hover:visible lg:visible',
              )}
            >
              {b.usd > 0 ? value : ''}
            </span>
            <span className="flex h-[106px] w-full items-end justify-center lg:h-[192px]" tabIndex={0} aria-label={`${name}: ${value}`}>
              <span
                className={cx(
                  'block w-full max-w-14 rounded-[9px] lg:rounded-xl',
                  b.current ? 'border-[1.5px] border-ink bg-yel' : 'bg-mint',
                )}
                style={{ height: `${Math.max(ratios[i] * 100, b.usd > 0 ? 6 : 3)}%` }}
              />
            </span>
            <span className={cx('mt-2 text-[11px] font-semibold lg:text-[13px]', b.current ? 'text-ink lg:font-bold' : 'text-muted lg:font-medium')}>
              {name}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
```

### `src/components/analytics/RateChartCard.tsx`

```
import { Area, AreaChart, ReferenceLine, Tooltip, type TooltipContentProps, XAxis, YAxis } from 'recharts'
import { useChart } from '../../hooks/useChart'
import { analytics } from '../../i18n/analytics'
import { formatDate, formatPct, formatRp, formatShortDate } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Card, ErrorState, Skeleton } from '../ui'

/** Warna token dari index.css (@theme). Atribut SVG recharts butuh nilai warna langsung. */
const C = { green: '#25473c', greenM: '#478b79', mint: '#acd0bf', muted: '#66726c', ink: '#111814' }

type Point = { t: number; v: number }

function RateTooltip({ active, payload }: TooltipContentProps) {
  const p = payload?.[0]?.payload as Point | undefined
  if (!active || !p) return null
  return (
    <div className="rounded-xl bg-surface px-3 py-2 text-left shadow-menu">
      <span className="block text-xs text-muted">{formatDate(Math.floor(p.t / 1000))}</span>
      <span className="num block text-sm font-bold text-ink">{formatRp(p.v)}</span>
    </div>
  )
}

function Legend({ color, dashed, children }: { color: string; dashed?: boolean; children: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="block w-4"
        style={dashed ? { borderTop: `2px dashed ${color}` } : { height: 3, borderRadius: 2, background: color }}
      />
      {children}
    </span>
  )
}

/**
 * Kartu kurs USDC/IDR 30 hari dari CoinGecko (lewat /api/chart).
 * Garis pasar, garis putus rata-rata 30 hari, dan rata-rata kurs pengguna bila ada.
 */
export function RateChartCard({ yourAvg, className }: { yourAvg?: number | null; className?: string }) {
  const t = useT(analytics)
  const chart = useChart()

  if (chart.isError) {
    return (
      <Card className={className}>
        <h2 className="m-0 text-[15px] font-bold lg:text-[17px]">{t('rateTitle')}</h2>
        <div className="mt-3">
          <ErrorState message={t('rateError')} onRetry={() => chart.refetch()} />
        </div>
      </Card>
    )
  }

  const d = chart.data
  if (!d) {
    return (
      <Card className={className}>
        <div role="status" aria-label={t('rateLoading')}>
          <Skeleton w="55%" h={16} />
          <Skeleton className="mt-3" w="35%" h={26} />
          <Skeleton className="mt-4 h-[160px] w-full lg:h-[200px]" />
        </div>
      </Card>
    )
  }

  const data: Point[] = d.points.map(([ts, v]) => ({ t: ts, v }))
  const values = data.map((p) => p.v)
  const showYours = !!yourAvg && yourAvg > 0
  const lo = Math.min(...values, d.average, showYours ? yourAvg : Infinity)
  const hi = Math.max(...values, d.average, showYours ? yourAvg : -Infinity)
  const pad = (hi - lo) * 0.15 || hi * 0.01 || 1
  const delta = d.deltaPct

  return (
    <Card className={className ?? ''}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="m-0 text-[15px] font-bold lg:text-[17px]">{t('rateTitle')}</h2>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <span>
              <span className="block text-xs text-muted">{t('rateNow')}</span>
              <span className="num text-[22px] font-bold tracking-[-0.03em]" aria-live="polite">
                {formatRp(d.latest)}
              </span>
            </span>
            <span>
              <span className="block text-xs text-muted">{t('rateAvg')}</span>
              <span className="num text-[15px] font-bold text-ink-2">{formatRp(d.average)}</span>
            </span>
            {showYours && (
              <span>
                <span className="block text-xs text-muted">{t('rateYours')}</span>
                <span className="num text-[15px] font-bold text-ink-2">{formatRp(yourAvg)}</span>
              </span>
            )}
          </div>
          {Number.isFinite(delta) && (
            <p className={`m-0 mt-1.5 text-[13px] font-semibold ${delta >= 0 ? 'text-pos' : 'text-neg'}`}>
              {t(delta >= 0 ? 'rateAbove' : 'rateBelow', { pct: formatPct(delta) })}
            </p>
          )}
        </div>
        <div className="flex gap-4 text-xs text-muted lg:text-[13px]">
          <Legend color={C.greenM}>{t('rateLegendMarket')}</Legend>
          <Legend color={C.mint} dashed>
            {t('rateLegendAvg')}
          </Legend>
          {showYours && <Legend color={C.green}>{t('rateLegendYours')}</Legend>}
        </div>
      </div>

      <div
        className="mt-4 h-[160px] w-full lg:h-[200px]"
        role="img"
        aria-label={t('rateChartLabel', { now: formatRp(d.latest), avg: formatRp(d.average) })}
      >
        <AreaChart responsive data={data} style={{ width: '100%', height: '100%' }} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id="rate-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.mint} stopOpacity={0.55} />
              <stop offset="100%" stopColor={C.mint} stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(v: number) => formatShortDate(Math.floor(v / 1000))}
            tickCount={4}
            tick={{ fontSize: 11, fill: C.muted }}
            axisLine={false}
            tickLine={false}
            minTickGap={40}
          />
          <YAxis hide domain={[lo - pad, hi + pad]} />
          <ReferenceLine y={d.average} stroke={C.mint} strokeWidth={2} strokeDasharray="5 5" ifOverflow="extendDomain" />
          {showYours && <ReferenceLine y={yourAvg} stroke={C.green} strokeWidth={1.5} ifOverflow="extendDomain" />}
          <Tooltip content={RateTooltip} cursor={{ stroke: C.ink, strokeOpacity: 0.25, strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="v"
            stroke={C.greenM}
            strokeWidth={2}
            fill="url(#rate-fill)"
            activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2, fill: C.green }}
            isAnimationActive={false}
          />
        </AreaChart>
      </div>
    </Card>
  )
}
```

### `src/components/analytics/RecipientsCard.tsx`

```
import type { RecipientStat } from '../../hooks/useAnalytics'
import { analytics } from '../../i18n/analytics'
import { formatCompact, shortAddress } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Avatar, Card } from '../ui'

/** Daftar per penerima: avatar, total rupiah ringkas, bar porsi dan persen. */
export function RecipientsCard({ rows }: { rows: RecipientStat[] }) {
  const t = useT(analytics)
  const label = (r: RecipientStat) =>
    r.others ? t('others') : r.name || (r.address ? shortAddress(r.address) : t('noName'))
  return (
    <Card className="px-[18px] py-4 lg:px-6 lg:py-[22px]">
      <h2 className="m-0 mb-3.5 text-[15px] font-bold lg:mb-6 lg:text-[17px]">{t('byRecipient')}</h2>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0 lg:gap-[22px]">
        {rows.map((r) => {
          const pct = Math.round(r.share * 100)
          const name = label(r)
          return (
            <li key={r.key} className="flex items-center gap-3">
              <Avatar name={r.others ? '+' : name} size={36} tone={r.others ? 'fog' : 'mint'} />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex justify-between gap-2 text-sm">
                  <b className={r.address && !r.name ? 'truncate font-mono text-[13px]' : 'truncate'}>{name}</b>
                  <span className="num flex-none text-ink-2">Rp {formatCompact(r.idr)}</span>
                </span>
                <span className="block h-1.5 w-full rounded-full bg-fog" aria-hidden="true">
                  <span className="block h-1.5 rounded-full bg-green-m" style={{ width: `${Math.max(pct, 2)}%` }} />
                </span>
              </span>
              <span className="num w-10 flex-none text-right text-[13px] font-bold lg:text-[15px]">{pct}%</span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
```

### `src/components/analytics/SentCard.tsx`

```
import type { AnalyticsSummary } from '../../hooks/useAnalytics'
import { analytics } from '../../i18n/analytics'
import { formatRp, formatUsd } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Card } from '../ui'
import { ChangePill } from './ChangePill'
import { MonthBars } from './MonthBars'
import { periodName } from './period'

/**
 * Mobile: total periode, rupiah, jumlah kiriman, pil perubahan, lalu batang per bulan.
 * Desktop: total pindah ke deretan stat, kartu ini hanya "Sent per month".
 */
export function SentCard({ s }: { s: AnalyticsSummary }) {
  const t = useT(analytics)
  return (
    <Card className="px-[18px] pt-[18px] pb-3 lg:px-6 lg:py-[22px]">
      <div className="flex items-start justify-between lg:hidden">
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] text-muted">{t('sentIn', { period: periodName(s) })}</span>
          <span className="num text-[30px] font-bold tracking-[-0.04em]" aria-live="polite">
            {formatUsd(s.totalUsd)}
          </span>
          <span className="num text-[13px] font-semibold text-ink-2">
            {s.count === 1
              ? t('transfersLineOne', { rp: formatRp(s.totalIdr) })
              : t('transfersLine', { rp: formatRp(s.totalIdr), n: s.count })}
          </span>
        </span>
        <ChangePill pct={s.changePct} unit={s.period} />
      </div>
      <div className="hidden items-center justify-between lg:flex">
        <h2 className="m-0 text-[17px] font-bold">{t('perMonth')}</h2>
        <span className="text-[13px] text-muted">{t('inUsdc')}</span>
      </div>
      <div className="mt-2.5 lg:mt-5">
        <MonthBars buckets={s.buckets} />
      </div>
    </Card>
  )
}
```

### `src/components/analytics/StatTiles.tsx`

```
import type { ReactNode } from 'react'
import type { AnalyticsSummary } from '../../hooks/useAnalytics'
import { analytics } from '../../i18n/analytics'
import { formatCompact, formatRp, formatUsd } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Card, cx } from '../ui'
import { ChangePill } from './ChangePill'
import { sparkPoints } from './spark'

function EstimatePill({ small }: { small?: boolean }) {
  const t = useT(analytics)
  return (
    <span
      className={cx(
        'inline-flex flex-none items-center rounded-full bg-fog font-bold whitespace-nowrap text-ink-2',
        small ? 'h-5 px-2 text-[11px]' : 'h-6 px-2.5 text-xs',
      )}
    >
      {t('estimate')}
    </span>
  )
}

function Tile({ label, value, sub }: { label: ReactNode; value: ReactNode; sub: ReactNode }) {
  return (
    <Card className="px-[22px] py-5">
      <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">{label}</span>
      <span className="num mt-2.5 block text-[28px] font-bold tracking-[-0.035em]" aria-live="polite">
        {value}
      </span>
      <span className="num mt-1 block text-[13px] text-muted">{sub}</span>
    </Card>
  )
}

/** Deretan empat stat untuk desktop (lg). */
export function StatRow({ s, className }: { s: AnalyticsSummary; className?: string }) {
  const t = useT(analytics)
  return (
    <div className={cx('grid-cols-4 gap-4', className)}>
      <Tile
        label={
          <>
            {s.period === 'month' ? t('sentThisMonth') : t('sentThisYear')}
            <ChangePill pct={s.changePct} unit={s.period} />
          </>
        }
        value={formatUsd(s.totalUsd)}
        sub={`≈ Rp ${formatCompact(s.totalIdr)}`}
      />
      <Tile
        label={t('transfers')}
        value={s.count}
        sub={t('statusBreakdown', { claimed: s.claimed, waiting: s.waiting })}
      />
      <Tile
        label={t('avgRateShort')}
        value={formatRp(s.avgRate)}
        sub={s.avgRateIsFallback ? `${t('perToken')} · ${t('currentRateNote')}` : t('perToken')}
      />
      <Tile
        label={
          <>
            {t('savedShort')}
            <EstimatePill small />
          </>
        }
        value={formatRp(s.savedIdr)}
        sub={t('savedSub')}
      />
    </div>
  )
}

/** Dua kartu kecil untuk mobile: rata-rata kurs (dengan sparkline) dan hemat biaya bank. */
export function MiniStats({ s, spark, className }: { s: AnalyticsSummary; spark: number[]; className?: string }) {
  const t = useT(analytics)
  const pts = sparkPoints(spark, 124, 30)
  return (
    <div className={cx('grid grid-cols-2 gap-3', className)}>
      <Card className="px-4 py-3.5">
        <span className="block text-xs text-muted">{t('avgRate')}</span>
        <span className="num mt-1 block text-lg font-bold">{formatRp(s.avgRate)}</span>
        {pts ? (
          <svg width="100%" height="30" viewBox="0 0 124 30" preserveAspectRatio="none" aria-hidden="true" className="mt-1.5 block">
            <polygon points={`0,30 ${pts} 124,30`} className="fill-green-m" opacity=".12" />
            <polyline
              points={pts}
              fill="none"
              className="stroke-green-m"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        ) : (
          <span className="mt-1.5 block text-xs text-muted">{t('perToken')}</span>
        )}
      </Card>
      <Card className="px-4 py-3.5">
        <span className="block text-xs text-muted">{t('saved')}</span>
        <span className="num mt-1 block text-lg font-bold">{formatRp(s.savedIdr)}</span>
        <span className="mt-2.5 block">
          <EstimatePill />
        </span>
      </Card>
    </div>
  )
}
```

### `src/components/analytics/period.ts`

```
import type { AnalyticsSummary } from '../../hooks/useAnalytics'
import { currentLocale } from '../../lib/i18n'

/** "December" untuk periode bulan, "2026" untuk periode tahun. */
export function periodName(s: Pick<AnalyticsSummary, 'period' | 'periodStart'>) {
  const d = new Date(s.periodStart * 1000)
  return s.period === 'month'
    ? new Intl.DateTimeFormat(currentLocale(), { month: 'long' }).format(d)
    : String(d.getFullYear())
}
```

### `src/components/analytics/spark.test.ts`

```
import { describe, expect, it } from 'vitest'
import { barRatios, sparkPoints } from './spark'

describe('sparkPoints', () => {
  it('maps min to the bottom and max to the top', () => {
    expect(sparkPoints([1, 3], 100, 30)).toBe('0.0,28.0 100.0,2.0')
  })
  it('handles flat and single values', () => {
    expect(sparkPoints([5, 5], 10, 10)).toBe('0.0,8.0 10.0,8.0')
    expect(sparkPoints([5], 10, 10)).toBe('5.0,8.0')
    expect(sparkPoints([], 10, 10)).toBe('')
  })
})

describe('barRatios', () => {
  it('scales to the largest value', () => {
    expect(barRatios([0, 50, 100])).toEqual([0, 0.5, 1])
  })
  it('returns zeros when nothing was sent', () => {
    expect(barRatios([0, 0])).toEqual([0, 0])
  })
})
```

### `src/components/analytics/spark.ts`

Titik polyline sparkline dari deret angka, skala ke kotak w x h (y terbalik, padding 2px).

```
/** Titik polyline sparkline dari deret angka, skala ke kotak w x h (y terbalik, padding 2px). */
export function sparkPoints(values: number[], w: number, h: number, pad = 2): string {
  if (values.length === 0) return ''
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const step = values.length > 1 ? w / (values.length - 1) : 0
  return values
    .map((v, i) => {
      const x = values.length > 1 ? i * step : w / 2
      const y = pad + (1 - (v - min) / span) * (h - pad * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

/** Bagi rapi untuk skala tinggi batang: 0..1 terhadap nilai terbesar. */
export function barRatios(values: number[]): number[] {
  const max = Math.max(0, ...values)
  return values.map((v) => (max > 0 ? Math.max(0, v) / max : 0))
}
```

## Komponen profile

### `src/components/profile/NameSheet.tsx`

```
import { type FormEvent, useId, useState } from 'react'
import { profile } from '../../i18n/profile'
import { useT } from '../../lib/i18n'
import { MAX_NAME, useOnboarding } from '../../stores/onboarding'
import { Sheet } from '../home/Sheet'
import { Button } from '../ui'

/** Ubah nama tampilan (disimpan di perangkat). */
export function NameSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT(profile)
  const id = useId()
  const hintId = useId()
  const current = useOnboarding((s) => s.displayName)
  const setDisplayName = useOnboarding((s) => s.setDisplayName)
  const [value, setValue] = useState(current)
  const [prevOpen, setPrevOpen] = useState(open)
  // Isi ulang dengan nama tersimpan setiap kali lembar dibuka.
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) setValue(current)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setDisplayName(value)
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('editName')}>
      <form onSubmit={submit}>
        <label htmlFor={id} className="text-[13px] font-bold text-ink-2">
          {t('nameLabel')}
        </label>
        <input
          id={id}
          value={value}
          maxLength={MAX_NAME}
          autoComplete="nickname"
          onChange={(e) => setValue(e.target.value)}
          placeholder={t('namePlaceholder')}
          aria-describedby={hintId}
          className="mt-2 h-14 w-full rounded-input border border-line bg-fog px-4 text-base text-ink outline-none focus:border-green-m"
        />
        <p id={hintId} className="m-0 mt-2 text-[13px] text-muted">
          {t('nameHint')}
        </p>
        <Button type="submit" className="mt-5">
          {t('save')}
        </Button>
      </form>
    </Sheet>
  )
}
```

### `src/components/profile/ProfileRow.tsx`

```
import type { ReactNode } from 'react'
import { Icon, type IconName } from '../Icon'
import { cx } from '../ui'

/** Baris menu profil: ikon kotak, label, nilai, panah. Tanpa onClick tampil sebagai info saja. */
export function ProfileRow({
  icon,
  label,
  value,
  onClick,
  danger,
  last,
}: {
  icon: IconName
  label: ReactNode
  value?: ReactNode
  onClick?: () => void
  danger?: boolean
  last?: boolean
}) {
  const cls = cx(
    'flex h-[54px] w-full items-center gap-3 border-0 bg-transparent p-0 text-left',
    !last && 'border-b border-solid border-line',
    danger ? 'text-neg' : 'text-ink',
  )
  const body = (
    <>
      <span className="flex size-9 flex-none items-center justify-center rounded-xl bg-fog">
        <Icon name={icon} size={19} />
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{label}</span>
      {value !== undefined && <span className="flex-none text-sm text-muted">{value}</span>}
      {onClick && (
        <span className="text-muted">
          <Icon name="chev" size={16} />
        </span>
      )}
    </>
  )
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}
```

### `src/components/profile/recipients.test.ts`

```
import { describe, expect, it } from 'vitest'
import type { SentEntry } from '../../stores/sent'
import { savedRecipients } from './recipients'

const entry = (recipientName: string, createdAt: number): SentEntry => ({
  link: '',
  currency: 'HKD',
  localAmount: 0,
  idrEstimate: 0,
  recipientName,
  createdAt,
})

describe('savedRecipients', () => {
  it('menggabungkan nama yang sama dan mengurutkan terbaru dulu', () => {
    const list = savedRecipients({
      a: entry('Mom', 1),
      b: entry('dad', 2),
      c: entry('mom ', 3),
      d: entry('', 4),
    })
    expect(list).toEqual([
      { name: 'mom', count: 2, lastAt: 3 },
      { name: 'dad', count: 1, lastAt: 2 },
    ])
  })
  it('kosong bila belum ada kiriman', () => {
    expect(savedRecipients({})).toEqual([])
  })
})
```

### `src/components/profile/recipients.ts`

```
import type { SentEntry } from '../../stores/sent'

export type SavedRecipient = { name: string; count: number; lastAt: number }

/** Penerima unik dari riwayat kirim di perangkat (nama sama tanpa beda huruf besar kecil digabung). Terbaru dulu. */
export function savedRecipients(byPda: Record<string, SentEntry>): SavedRecipient[] {
  const map = new Map<string, SavedRecipient>()
  for (const e of Object.values(byPda)) {
    const name = e.recipientName?.trim()
    if (!name) continue
    const key = name.toLowerCase()
    const cur = map.get(key)
    if (cur) {
      cur.count += 1
      if (e.createdAt > cur.lastAt) {
        cur.lastAt = e.createdAt
        cur.name = name
      }
    } else {
      map.set(key, { name, count: 1, lastAt: e.createdAt })
    }
  }
  return [...map.values()].sort((a, b) => b.lastAt - a.lastAt)
}
```

## Komponen connect

### `src/components/connect/ConnectArt.tsx`

```
import type { ReactNode } from 'react'
import { Icon } from '../Icon'

/** Ilustrasi kecil Connect: wallet, perisai, dan tanda Kirpul dihubungkan garis putus-putus. */
export function ConnectArt({ mark }: { mark: ReactNode }) {
  return (
    <div aria-hidden="true" className="relative mx-auto mt-1 aspect-[350/150] w-full max-w-[350px] flex-none">
      <svg viewBox="0 0 350 150" className="absolute inset-0 size-full">
        <circle cx="175" cy="75" r="70" fill="none" stroke="#ACD0BF" strokeWidth="1" />
        <circle cx="175" cy="75" r="46" fill="#E2EFE8" />
        <path d="M40 75 H120" stroke="#25473C" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path d="M230 75 H310" stroke="#25473C" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path
          d="M300 22 C301.2 28.8 301.2 28.8 308 30 C301.2 31.2 301.2 31.2 300 38 C298.8 31.2 298.8 31.2 292 30 C298.8 28.8 298.8 28.8 300 22Z"
          fill="#111814"
        />
        <path
          d="M56 118 C56.9 123.1 56.9 123.1 62 124 C56.9 124.9 56.9 124.9 56 130 C55.1 124.9 55.1 124.9 50 124 C55.1 123.1 55.1 123.1 56 118Z"
          fill="#478B79"
        />
      </svg>
      <span
        className="absolute flex aspect-square items-center justify-center rounded-[20px] bg-ink text-yel shadow-[0_12px_28px_rgba(17,24,20,.25)]"
        style={{ left: '40.86%', top: '28.67%', width: '18.29%' }}
      >
        <Icon name="shield" size={30} stroke={2} />
      </span>
      <span
        className="absolute flex aspect-square items-center justify-center rounded-[14px] bg-surface text-ink shadow-soft"
        style={{ left: '4%', top: '35.33%', width: '12.57%' }}
      >
        <Icon name="wallet" size={22} />
      </span>
      <span
        className="absolute flex aspect-square items-center justify-center rounded-[14px] bg-surface shadow-soft"
        style={{ left: '83.43%', top: '35.33%', width: '12.57%' }}
      >
        {mark}
      </span>
    </div>
  )
}
```

### `src/components/connect/WalletRow.tsx`

```
import { connect as dict } from '../../i18n/connect'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { cx, Pill, Spinner } from '../ui'
import type { WalletOption } from './wallets'

const rowCls =
  'flex h-16 w-full flex-none items-center gap-3.5 rounded-row border-0 bg-surface px-3.5 text-left text-ink no-underline shadow-soft disabled:opacity-60'

function Tile({ opt }: { opt: WalletOption }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-10 flex-none items-center justify-center rounded-xl text-base font-bold"
      style={{ background: opt.tile, color: opt.ink }}
    >
      {opt.letter}
    </span>
  )
}

/** Satu baris wallet. Terpasang/bisa dimuat: tombol connect. Belum ada: link ke situs resmi. */
export function WalletRow({
  opt,
  installed,
  connectable,
  busy,
  disabled,
  onConnect,
}: {
  opt: WalletOption
  installed: boolean
  connectable: boolean
  busy: boolean
  disabled: boolean
  onConnect: () => void
}) {
  const t = useT(dict)
  if (!connectable) {
    return (
      <a href={opt.site} target="_blank" rel="noopener noreferrer" className={rowCls} aria-describedby={`site-${opt.name}`}>
        <Tile opt={opt} />
        <span className="flex-1 text-base font-bold">{opt.name}</span>
        <span id={`site-${opt.name}`} className="sr-only">
          {t('openSite', { site: opt.siteLabel })}
        </span>
        <span className="flex items-center gap-1 text-[13px] font-semibold text-muted">
          {t('install')}
          <Icon name="ext" size={16} />
        </span>
      </a>
    )
  }
  return (
    <button type="button" onClick={onConnect} disabled={disabled} aria-busy={busy || undefined} className={cx(rowCls)}>
      <Tile opt={opt} />
      <span className="flex-1 text-base font-bold">{opt.name}</span>
      {busy ? (
        <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
          <span className="sr-only">{t('connecting')}</span>
          <Spinner size={20} className="text-green" />
        </span>
      ) : installed ? (
        <Pill kind="ok">{t('detected')}</Pill>
      ) : (
        <span className="text-muted">
          <Icon name="chev" size={18} stroke={2} />
        </span>
      )}
    </button>
  )
}
```

### `src/components/connect/useConnectWallet.ts`

```
import type { WalletName } from '@solana/wallet-adapter-base'
import { useWallet } from '@solana/wallet-adapter-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { classifyConnectError, isConnectable, type WalletOption } from './wallets'

export type ConnectError = { kind: 'rejected' | 'failed'; wallet: string }

/**
 * Pilih lalu hubungkan wallet. select() baru berlaku di render berikutnya,
 * jadi connect() dipanggil di effect setelah wallet terpilih (hindari WalletNotSelectedError).
 * Provider memakai autoConnect, jadi bisa saja provider yang memulai connect: kegagalannya dipantau lewat event 'error' adapter.
 */
export function useConnectWallet() {
  const { wallets, wallet, select, connect, connected } = useWallet()
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<ConnectError | null>(null)
  const attempted = useRef<string | null>(null)

  const entryOf = useCallback((name: string) => wallets.find((w) => w.adapter.name === name), [wallets])

  const fail = useCallback((name: string, e: unknown) => {
    setError({ kind: classifyConnectError(e), wallet: name })
    setPending(null)
    attempted.current = null
  }, [])

  // Setelah wallet terpilih: hubungkan sekali.
  useEffect(() => {
    if (!pending || connected || wallet?.adapter.name !== pending || attempted.current === pending) return
    attempted.current = pending
    const name = pending
    connect().catch((e: unknown) => fail(name, e))
  }, [pending, wallet, connected, connect, fail])

  /** true bila wallet bisa dihubungkan. false berarti buka situs resminya. */
  const connectTo = useCallback(
    (opt: WalletOption) => {
      const entry = entryOf(opt.name)
      if (!entry || !isConnectable(entry.readyState)) return false
      setError(null)
      attempted.current = null
      // Gagal connect (juga yang dimulai autoConnect provider) selalu memancarkan 'error' dari adapter.
      const adapter = entry.adapter
      const onError = (e: unknown) => fail(opt.name, e)
      adapter.once('error', onError)
      adapter.once('connect', () => adapter.off('error', onError))
      setPending(opt.name)
      select(opt.name as WalletName)
      return true
    },
    [entryOf, select, fail],
  )

  return { connectTo, entryOf, pending: connected ? null : pending, error, connected }
}
```

### `src/components/connect/wallets.test.ts`

```
import { WalletReadyState } from '@solana/wallet-adapter-base'
import { describe, expect, it } from 'vitest'
import { classifyConnectError, isConnectable, isInstalled, safeNext } from './wallets'

describe('status wallet', () => {
  it('Installed terdeteksi, Loadable bisa dihubungkan tapi tidak dianggap terpasang', () => {
    expect(isInstalled(WalletReadyState.Installed)).toBe(true)
    expect(isInstalled(WalletReadyState.Loadable)).toBe(false)
    expect(isConnectable(WalletReadyState.Loadable)).toBe(true)
    expect(isConnectable(WalletReadyState.NotDetected)).toBe(false)
    expect(isConnectable(undefined)).toBe(false)
  })
})

describe('classifyConnectError', () => {
  it('penolakan pengguna', () => {
    expect(classifyConnectError(new Error('User rejected the request.'))).toBe('rejected')
    const closed = new Error('')
    closed.name = 'WalletWindowClosedError'
    expect(classifyConnectError(closed)).toBe('rejected')
    const wrapped = Object.assign(new Error('Unexpected error'), { error: { code: 4001 } })
    expect(classifyConnectError(wrapped)).toBe('rejected')
  })
  it('error lain', () => {
    expect(classifyConnectError(new Error('Wallet locked'))).toBe('failed')
    expect(classifyConnectError('boom')).toBe('failed')
  })
})

describe('safeNext', () => {
  it('hanya path internal', () => {
    expect(safeNext('/send')).toBe('/send')
    expect(safeNext('/c/abc#k=1')).toBe('/c/abc#k=1')
    expect(safeNext(null)).toBe('/')
    expect(safeNext('https://evil.example')).toBe('/')
    expect(safeNext('//evil.example')).toBe('/')
    expect(safeNext('/connect?next=/x')).toBe('/')
  })
})
```

### `src/components/connect/wallets.ts`

```
import { WalletReadyState } from '@solana/wallet-adapter-base'

/** Wallet yang ditawarkan di layar Connect. Logo huruf sesuai desain. */
export type WalletOption = {
  name: 'Phantom' | 'Solflare' | 'Backpack'
  letter: string
  tile: string
  ink: string
  site: string
  siteLabel: string
}

export const WALLET_OPTIONS: WalletOption[] = [
  { name: 'Phantom', letter: 'P', tile: '#AB9FF2', ink: '#111814', site: 'https://phantom.com', siteLabel: 'phantom.com' },
  { name: 'Solflare', letter: 'S', tile: '#FFD9A0', ink: '#111814', site: 'https://solflare.com', siteLabel: 'solflare.com' },
  { name: 'Backpack', letter: 'B', tile: '#E33E3F', ink: '#FFFFFF', site: 'https://backpack.app', siteLabel: 'backpack.app' },
]

/** Ekstensi terpasang di browser ini. */
export const isInstalled = (s: WalletReadyState | undefined) => s === WalletReadyState.Installed

/** Bisa dihubungkan sekarang (terpasang, atau bisa dimuat lewat web seperti Solflare). */
export const isConnectable = (s: WalletReadyState | undefined) =>
  s === WalletReadyState.Installed || s === WalletReadyState.Loadable

/** Jenis gagal connect: pengguna menolak/menutup, atau masalah lain. */
export function classifyConnectError(e: unknown): 'rejected' | 'failed' {
  if (!(e instanceof Error)) return 'failed'
  if (e.name === 'WalletWindowClosedError') return 'rejected'
  const inner = (e as Error & { error?: unknown }).error
  const code = typeof inner === 'object' && inner && 'code' in inner ? (inner as { code: unknown }).code : undefined
  if (code === 4001) return 'rejected'
  const text = `${e.message} ${inner instanceof Error ? inner.message : ''}`
  return /reject|denied|cancel|closed|declined/i.test(text) ? 'rejected' : 'failed'
}

/** Path tujuan setelah connect. Hanya path internal, cegah redirect ke situs lain. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  if (next.startsWith('/connect') || next.startsWith('/welcome')) return '/'
  return next
}
```

## Route pengirim (kode)

### `src/routes/Welcome.tsx`

```
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Logo } from '../components/Brand'
import { ClaimLinkSheet } from '../components/home/ClaimLinkSheet'
import { WelcomeArt } from '../components/home/WelcomeArt'
import { Button, CoinGeckoFooter, LangSwitch } from '../components/ui'
import { welcome } from '../i18n/welcome'
import { useT } from '../lib/i18n'
import { useOnboarding } from '../stores/onboarding'

/** Layar pembuka (/welcome). Dua jalan: hubungkan wallet, atau buka link klaim. */
export default function Welcome() {
  const t = useT(welcome)
  const navigate = useNavigate()
  const markSeen = useOnboarding((s) => s.markSeen)
  const [claimOpen, setClaimOpen] = useState(false)

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-mobile flex-col px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] lg:justify-center lg:py-10">
      <header className="flex h-[52px] flex-none items-center justify-between">
        <Logo size={30} />
        <LangSwitch />
      </header>

      <WelcomeArt />

      <h1 className="m-0 mt-5 text-[32px] leading-[1.12] font-bold tracking-[-0.035em]">
        {t('headline1')}
        <br />
        <span className="text-green-m">{t('headline2')}</span>
      </h1>
      <p className="m-0 mt-2.5 text-[15px] leading-normal text-muted">{t('sub')}</p>

      <div className="min-h-8 grow lg:max-h-10" />

      <Button
        icon="wallet"
        onClick={() => {
          markSeen()
          navigate('/connect')
        }}
      >
        {t('connect')}
      </Button>
      <Button
        kind="white"
        icon="link"
        className="mt-2.5"
        onClick={() => {
          markSeen()
          setClaimOpen(true)
        }}
      >
        {t('haveLink')}
      </Button>
      <CoinGeckoFooter className="mt-4" />

      <ClaimLinkSheet open={claimOpen} onClose={() => setClaimOpen(false)} />
    </div>
  )
}
```

### `src/routes/Connect.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useEffect } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { LogoMark } from '../components/Brand'
import { ConnectArt } from '../components/connect/ConnectArt'
import { useConnectWallet } from '../components/connect/useConnectWallet'
import { WalletRow } from '../components/connect/WalletRow'
import { isConnectable, isInstalled, safeNext, WALLET_OPTIONS } from '../components/connect/wallets'
import { Icon } from '../components/Icon'
import { LangSwitch, PageTitle, Sub, TopBar } from '../components/ui'
import { connect as dict } from '../i18n/connect'
import { useT } from '../lib/i18n'
import { useOnboarding } from '../stores/onboarding'

/** Pilih wallet (/connect). Setelah terhubung, kembali ke ?next= atau Home. */
export default function Connect() {
  const t = useT(dict)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const location = useLocation()
  const next = safeNext(params.get('next'))
  const { publicKey } = useWallet()
  const markSeen = useOnboarding((s) => s.markSeen)
  const { connectTo, entryOf, pending, error, connected } = useConnectWallet()

  useEffect(() => {
    if (connected && publicKey) {
      markSeen()
      navigate(next, { replace: true })
    }
  }, [connected, publicKey, markSeen, navigate, next])

  return (
    <div className="flex grow flex-col">
      {/* Dibuka langsung tanpa riwayat di app: kembali ke Welcome. */}
      <TopBar back={location.key === 'default' ? '/welcome' : true} right={<LangSwitch />} />
      <ConnectArt mark={<LogoMark size={26} />} />
      <PageTitle className="mt-3 text-[28px]">{t('title')}</PageTitle>
      <Sub>{t('sub')}</Sub>

      <ul aria-label={t('wallets')} className="m-0 mt-6 flex list-none flex-col gap-2.5 p-0">
        {WALLET_OPTIONS.map((opt) => {
          const state = entryOf(opt.name)?.readyState
          return (
            <li key={opt.name}>
              <WalletRow
                opt={opt}
                installed={isInstalled(state)}
                connectable={isConnectable(state)}
                busy={pending === opt.name}
                disabled={!!pending}
                onConnect={() => connectTo(opt)}
              />
            </li>
          )
        })}
      </ul>

      <p role="alert" className="m-0 mt-3 min-h-5 text-[13px] text-neg">
        {error && (error.kind === 'rejected' ? t('rejected') : t('failed', { wallet: error.wallet }))}
      </p>

      <div className="my-3 flex flex-none items-center gap-3 text-xs font-semibold text-muted">
        <span className="h-px flex-1 bg-line" />
        {t('or')}
        <span className="h-px flex-1 bg-line" />
      </div>
      <button
        type="button"
        disabled
        aria-describedby="email-soon"
        className="flex h-14 w-full flex-none items-center justify-center gap-2.5 rounded-full border border-line bg-surface px-[22px] text-base font-bold text-ink opacity-55"
      >
        <Icon name="mail" size={20} stroke={2} />
        {t('email')}
      </button>
      <p id="email-soon" className="m-0 mt-2 text-center text-xs font-semibold text-muted">
        {t('soon')}
      </p>

      <div className="min-h-6 grow" />
      <p className="m-0 text-center text-xs text-muted">{t('footer')}</p>
    </div>
  )
}
```

### `src/routes/Home.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { BalanceCard } from '../components/home/BalanceCard'
import { ConnectPrompt } from '../components/home/ConnectPrompt'
import { HomeHeader } from '../components/home/HomeHeader'
import { HomeLists } from '../components/home/HomeLists'
import { PromoCard } from '../components/home/PromoCard'
import { RateCard } from '../components/home/RateCard'
import { useIsDesktop } from '../components/home/useMediaQuery'
import { useActivity } from '../hooks/useActivity'
import { shortAddress } from '../lib/format'
import { useOnboarding } from '../stores/onboarding'

/** Beranda (/). Mobile: saldo, promo, daftar. Desktop: saldo + kurs berdampingan, daftar di bawah. */
export default function Home() {
  const navigate = useNavigate()
  const { publicKey, wallet, connected } = useWallet()
  const seen = useOnboarding((s) => s.seen)
  const displayName = useOnboarding((s) => s.displayName)
  const isDesktop = useIsDesktop()
  const activity = useActivity()

  // Pertama kali buka app tanpa wallet: tampilkan Welcome. Wallet tersimpan = autoConnect sedang jalan.
  useEffect(() => {
    if (!seen && !connected && !wallet) navigate('/welcome', { replace: true })
  }, [seen, connected, wallet, navigate])

  const name = displayName || (publicKey ? shortAddress(publicKey.toBase58()) : null)

  return (
    <div className="flex flex-col">
      <HomeHeader name={name} dot={activity.waiting.length > 0} />
      <div className="mt-3.5 flex flex-col lg:mt-8 lg:grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-stretch lg:gap-6">
        {publicKey ? <BalanceCard /> : <ConnectPrompt />}
        <PromoCard className="mt-3.5 lg:hidden" />
        {isDesktop && <RateCard enabled={isDesktop} />}
      </div>
      {publicKey && <HomeLists />}
    </div>
  )
}
```

### `src/routes/SendToken.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useNavigate } from 'react-router'
import { TokenIcon } from '../components/Brand'
import { Icon } from '../components/Icon'
import { ConnectPrompt } from '../components/send/SendParts'
import { CoinGeckoFooter, cx, PageTitle, Skeleton, Sub, TopBar } from '../components/ui'
import { usePrices } from '../hooks/usePrices'
import { useTokenBalances } from '../hooks/useTokenBalances'
import { sendDict } from '../i18n/send'
import { formatAmount, formatRp } from '../lib/format'
import { useT } from '../lib/i18n'
import { TOKEN_LIST, type TokenSymbol } from '../lib/tokens'
import { useDraft } from '../stores/draft'

/** Langkah 1: pilih token. Cara kirim dipilih di layar berikutnya (tab Claim link / Wallet address). */
export default function SendToken() {
  const t = useT(sendDict)
  const navigate = useNavigate()
  const { publicKey } = useWallet()
  const { byToken } = useTokenBalances()
  const prices = usePrices('USD')
  const { token: current, mode, set } = useDraft()
  const rate = prices.data?.usdcInIdr

  const pick = (token: TokenSymbol) => {
    set({ token })
    navigate(mode === 'address' ? '/send/address' : '/send/recipient')
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar title={t('send')} back="/" />
      <PageTitle className="mt-4 text-[28px]">{t('chooseToken')}</PageTitle>
      <Sub>{t('chooseTokenSub')}</Sub>

      {!publicKey && <ConnectPrompt next="/send" />}

      <ul aria-label={t('tokenList')} className="m-0 mt-6 flex list-none flex-col gap-2.5 p-0">
        {TOKEN_LIST.map((tok) => {
          const b = byToken[tok.symbol]
          const disabled = !b.available || !publicKey
          return (
            <li key={tok.symbol}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => pick(tok.symbol)}
                aria-describedby={!b.available ? `${tok.symbol}-soon` : undefined}
                className={cx(
                  'flex w-full items-center gap-3.5 rounded-[20px] border-0 bg-surface px-4 py-3.5 text-left text-ink shadow-soft',
                  disabled ? 'opacity-55' : 'hover:bg-white/80',
                  current === tok.symbol && !disabled && 'outline-2 outline-mint',
                )}
              >
                <TokenIcon token={tok.symbol} size={42} />
                <span className="flex flex-1 flex-col gap-[3px]">
                  <span className="text-base font-bold">{tok.symbol}</span>
                  <span id={`${tok.symbol}-soon`} className="text-[13px] text-muted">
                    {b.available ? tok.name : t('notOnDevnet')}
                  </span>
                </span>
                {b.available && publicKey && (
                  <span className="flex flex-col items-end gap-[3px]">
                    {b.isLoading ? (
                      <>
                        <Skeleton w={64} h={16} />
                        <Skeleton w={92} h={12} />
                      </>
                    ) : (
                      <>
                        <span className="num text-base font-bold">{formatAmount(b.ui)}</span>
                        <span className="num text-[13px] text-muted">
                          {rate ? `≈ ${formatRp(b.ui * rate)}` : prices.isLoading ? <Skeleton w={92} h={12} /> : null}
                        </span>
                      </>
                    )}
                  </span>
                )}
                {!disabled && <Icon name="chev" size={18} className="text-muted" />}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="flex-1" />
      <CoinGeckoFooter />
    </div>
  )
}
```

### `src/routes/SendRecipient.tsx`

```
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { TONES } from '../components/send/sendLogic'
import { Field, inputCls, ModeTabs, RecentPerson } from '../components/send/SendParts'
import { Button, Chips, SectionHead, Sub, TopBar } from '../components/ui'
import { common } from '../i18n/common'
import { sendDict } from '../i18n/send'
import { useLang, useT } from '../lib/i18n'
import { CURRENCIES, originName, useDraft } from '../stores/draft'
import { useSentStore } from '../stores/sent'

/** Langkah 2 (mode link): nama penerima, nama pengirim, asal, pesan. */
export default function SendRecipient() {
  const t = useT(sendDict)
  const tc = useT(common)
  const lang = useLang((s) => s.lang)
  const navigate = useNavigate()
  const d = useDraft()
  const set = d.set
  const sent = useSentStore((s) => s.byPda)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    set({ mode: 'link' })
  }, [set])

  // Nama penerima terakhir (unik) dan nama pengirim terakhir dari kiriman lewat link.
  const { recent, lastSender } = useMemo(() => {
    const entries = Object.values(sent)
      .filter((e) => e.kind !== 'direct')
      .sort((a, b) => b.createdAt - a.createdAt)
    const names: string[] = []
    for (const e of entries) {
      const n = e.recipientName.trim()
      if (n && !names.some((x) => x.toLowerCase() === n.toLowerCase())) names.push(n)
      if (names.length >= 4) break
    }
    return { recent: names, lastSender: entries.find((e) => e.senderName)?.senderName ?? '' }
  }, [sent])

  useEffect(() => {
    if (!useDraft.getState().senderName && lastSender) set({ senderName: lastSender })
  }, [lastSender, set])

  const nameMissing = d.recipientName.trim().length === 0
  const next = () => {
    setTouched(true)
    if (nameMissing) {
      document.getElementById('rcp-name')?.focus()
      return
    }
    navigate('/send/amount')
  }

  return (
    <form
      className="flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        next()
      }}
      noValidate
    >
      <TopBar title={t('sendTo')} back="/send" />
      <ModeTabs value="link" />
      <Sub className="mt-3.5">{t('linkSub')}</Sub>

      <div className="mt-[22px] flex flex-col gap-[18px]">
        <Field id="rcp-name" label={t('recipientName')} error={touched && nameMissing ? t('recipientRequired') : undefined}>
          <input
            id="rcp-name"
            className={inputCls}
            value={d.recipientName}
            maxLength={40}
            autoComplete="off"
            placeholder={t('recipientPlaceholder')}
            aria-required="true"
            aria-invalid={touched && nameMissing}
            aria-describedby={touched && nameMissing ? 'rcp-name-msg' : undefined}
            onChange={(e) => set({ recipientName: e.target.value })}
          />
        </Field>

        <Field id="rcp-sender" label={t('yourName')} optional>
          <input
            id="rcp-sender"
            className={inputCls}
            value={d.senderName}
            maxLength={40}
            autoComplete="given-name"
            placeholder={t('yourNamePlaceholder')}
            onChange={(e) => set({ senderName: e.target.value })}
          />
        </Field>

        <div className="flex flex-col gap-2">
          <span id="rcp-from" className="text-[13px] font-bold text-ink-2">
            {t('from')}
          </span>
          <Chips
            label={t('from')}
            value={d.currency}
            onChange={(currency) => set({ currency, localInput: '' })}
            items={CURRENCIES.map((c) => ({ value: c, label: c }))}
          />
          <p className="m-0 text-[13px] text-muted">
            {t('fromHint', { cur: d.currency, place: originName(d.currency, lang) })}
          </p>
        </div>

        <Field id="rcp-msg" label={t('message')} optional>
          <input
            id="rcp-msg"
            className={inputCls}
            value={d.message}
            maxLength={120}
            autoComplete="off"
            placeholder={t('messagePlaceholder')}
            onChange={(e) => set({ message: e.target.value })}
          />
        </Field>
      </div>

      {recent.length > 0 && (
        <>
          <SectionHead title={t('recent')} className="mt-[26px]" />
          <div className="flex flex-none gap-3 overflow-x-auto">
            {recent.map((name, i) => (
              <RecentPerson key={name} name={name} tone={TONES[i % TONES.length]} onPick={() => set({ recipientName: name })} />
            ))}
          </div>
        </>
      )}

      <div className="min-h-8 flex-1" />
      <Button type="submit">{tc('continue')}</Button>
    </form>
  )
}
```

### `src/routes/SendAddress.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Icon } from '../components/Icon'
import { isValidAddress, parseSolanaInput, TONES } from '../components/send/sendLogic'
import { Field, inputCls, ModeTabs } from '../components/send/SendParts'
import { Button, cx, SectionHead, Sub, TopBar } from '../components/ui'
import { common } from '../i18n/common'
import { sendDict } from '../i18n/send'
import { shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { useDraft } from '../stores/draft'
import { useSentStore } from '../stores/sent'

const AVATAR = { yel: 'bg-yel text-ink', mint: 'bg-mint text-green', ink: 'bg-ink text-yel' }

/** Langkah 2 (mode alamat): alamat Solana tujuan, scan QR, label opsional. */
export default function SendAddress() {
  const t = useT(sendDict)
  const tc = useT(common)
  const navigate = useNavigate()
  const { publicKey } = useWallet()
  const d = useDraft()
  const set = d.set
  const sent = useSentStore((s) => s.byPda)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    set({ mode: 'address' })
  }, [set])

  const recent = useMemo(() => {
    const out: { address: string; name: string }[] = []
    const entries = Object.values(sent)
      .filter((e) => e.kind === 'direct' && e.toAddress)
      .sort((a, b) => b.createdAt - a.createdAt)
    for (const e of entries) {
      if (out.some((x) => x.address === e.toAddress)) continue
      out.push({ address: e.toAddress!, name: e.recipientName })
      if (out.length >= 4) break
    }
    return out
  }, [sent])

  const value = d.address.trim()
  const valid = isValidAddress(value)
  const self = valid && !!publicKey && publicKey.toBase58() === value
  const error =
    (touched || value.length >= 44) && value && !valid
      ? t('addressInvalid')
      : self
        ? t('addressSelf')
        : touched && !value
          ? t('addressInvalid')
          : undefined

  const next = () => {
    setTouched(true)
    if (!valid || self) {
      document.getElementById('addr')?.focus()
      return
    }
    navigate('/send/amount')
  }

  return (
    <form
      className="flex flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        next()
      }}
    >
      <TopBar title={t('sendTo')} back="/send" />
      <ModeTabs value="address" />
      <Sub className="mt-3.5">{t('addressSub')}</Sub>

      <div className="mt-[22px] flex flex-col gap-[18px]">
        <Field id="addr" label={t('solanaAddress')} error={error}>
          <div className="flex items-center gap-2.5">
            <input
              id="addr"
              className={cx(inputCls, 'h-[60px] flex-1 rounded-[18px] font-mono text-[15px]', error && 'border-neg')}
              value={d.address}
              placeholder={t('addressPlaceholder')}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={!!error}
              aria-describedby={error ? 'addr-msg' : undefined}
              onChange={(e) => {
                // Tempelan URI solana:... langsung dibersihkan jadi alamat.
                const raw = e.target.value
                const parsed = raw.toLowerCase().startsWith('solana:') ? parseSolanaInput(raw) : null
                set({ address: parsed ?? raw.trim() })
              }}
              onBlur={() => value && setTouched(true)}
            />
            <Link
              to="/send/scan"
              aria-label={t('scanQr')}
              className="inline-flex size-[60px] flex-none items-center justify-center rounded-[18px] border border-line bg-surface text-ink no-underline"
            >
              <Icon name="scan" size={24} />
            </Link>
          </div>
        </Field>

        <Field id="addr-label" label={t('addressLabel')} optional>
          <input
            id="addr-label"
            className={inputCls}
            value={d.addressLabel}
            maxLength={40}
            autoComplete="off"
            placeholder={t('addressLabelPlaceholder')}
            onChange={(e) => set({ addressLabel: e.target.value })}
          />
        </Field>
      </div>

      {recent.length > 0 && (
        <>
          <SectionHead title={t('recentAddresses')} className="mt-[26px]" />
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {recent.map((r, i) => (
              <li key={r.address}>
                <button
                  type="button"
                  onClick={() => set({ address: r.address, addressLabel: r.name === shortAddress(r.address) ? '' : r.name })}
                  className="flex w-full items-center gap-3 rounded-row border-0 bg-surface px-3.5 py-3 text-left text-ink shadow-soft"
                >
                  <span
                    aria-hidden="true"
                    className={cx(
                      'inline-flex size-10 flex-none items-center justify-center rounded-full text-[15px] font-bold',
                      AVATAR[TONES[i % TONES.length]],
                    )}
                  >
                    {(r.name.trim()[0] ?? '?').toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <span className="truncate text-[15px] font-bold">{r.name}</span>
                    <span className="font-mono text-xs text-muted">{shortAddress(r.address)}</span>
                  </span>
                  <Icon name="chev" size={18} className="text-muted" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="min-h-8 flex-1" />
      <p className="m-0 mb-3 flex flex-none items-center justify-center gap-1.5 text-xs text-muted">
        <Icon name="info" size={14} />
        {t('onlySolana')}
      </p>
      <Button type="submit">{tc('continue')}</Button>
    </form>
  )
}
```

### `src/routes/SendScan.tsx`

```
import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Icon } from '../components/Icon'
import { parseSolanaInput } from '../components/send/sendLogic'
import { cx } from '../components/ui'
import { useQrScanner } from '../hooks/useQrScanner'
import { common } from '../i18n/common'
import { sendDict } from '../i18n/send'
import { useT } from '../lib/i18n'
import { useDraft } from '../stores/draft'

const corner = 'absolute size-10 border-yel'

/** Scan QR alamat Solana dengan kamera belakang, atau unggah gambar QR. */
export default function SendScan() {
  const t = useT(sendDict)
  const tc = useT(common)
  const navigate = useNavigate()
  const set = useDraft((s) => s.set)
  const fileRef = useRef<HTMLInputElement>(null)
  const lastBad = useRef('')
  const done = useRef(false)
  const [notice, setNotice] = useState<string | null>(null)

  const accept = useCallback(
    (raw: string) => {
      if (done.current) return
      const address = parseSolanaInput(raw)
      if (!address) {
        if (lastBad.current !== raw) {
          lastBad.current = raw
          setNotice(t('scanNotSolana'))
        }
        return
      }
      done.current = true
      set({ address, mode: 'address' })
      navigate('/send/address', { replace: true })
    },
    [navigate, set, t],
  )

  const { videoRef, status, decodeFile, retry, torchSupported, torchOn, toggleTorch } = useQrScanner(accept)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setNotice(null)
    try {
      const raw = await decodeFile(file)
      if (raw) accept(raw)
      else setNotice(t('scanNoCode'))
    } catch {
      setNotice(t('scanNoCode'))
    }
  }

  const failed = status === 'denied' || status === 'nocamera' || status === 'error'
  const failText = status === 'denied' ? t('scanDenied') : status === 'nocamera' ? t('scanNoCamera') : t('scanError')

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[radial-gradient(120%_80%_at_50%_45%,#2A3A33_0%,#111814_70%)] lg:relative lg:inset-auto lg:z-auto lg:min-h-[720px] lg:rounded-frame">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label={t('cameraView')}
        className={cx('absolute inset-0 size-full object-cover', status === 'scanning' ? 'opacity-100' : 'opacity-0')}
      />
      {/* Gelapkan tepi supaya bingkai terbaca. */}
      <div aria-hidden="true" className="absolute inset-0 bg-ink/35" />

      <div className="relative mx-auto flex w-full max-w-mobile flex-1 flex-col px-5 pt-[max(12px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
        <header className="flex h-[52px] flex-none items-center justify-between">
          <Link
            to="/send/address"
            replace
            aria-label={tc('close')}
            className="inline-flex size-11 items-center justify-center rounded-full bg-white/12 text-white"
          >
            <Icon name="x" size={20} />
          </Link>
          <h1 className="m-0 text-base font-bold text-white">{t('scanTitle')}</h1>
          {torchSupported ? (
            <button
              type="button"
              aria-label={t('flash')}
              aria-pressed={torchOn}
              onClick={toggleTorch}
              className={cx(
                'inline-flex size-11 items-center justify-center rounded-full border-0',
                torchOn ? 'bg-yel text-ink' : 'bg-white/12 text-white',
              )}
            >
              <Icon name="flash" size={20} />
            </button>
          ) : (
            <span className="w-11" />
          )}
        </header>

        <div className="flex-1" />

        {failed ? (
          <div role="alert" className="mx-auto max-w-80 rounded-card bg-surface p-6 text-center text-ink">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-neg-soft text-neg">
              <Icon name="camera" size={22} />
            </span>
            <p className="m-0 mt-3 text-[15px] leading-normal">{failText}</p>
            {status !== 'nocamera' && (
              <button
                type="button"
                onClick={retry}
                className="mt-4 h-10 rounded-full border border-line bg-surface px-4 text-sm font-bold text-ink"
              >
                {t('scanQr')}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="relative mx-auto size-[250px] flex-none" aria-hidden="true">
              <span className={cx(corner, 'top-0 left-0 rounded-tl-[22px] border-t-4 border-l-4')} />
              <span className={cx(corner, 'top-0 right-0 rounded-tr-[22px] border-t-4 border-r-4')} />
              <span className={cx(corner, 'bottom-0 left-0 rounded-bl-[22px] border-b-4 border-l-4')} />
              <span className={cx(corner, 'right-0 bottom-0 rounded-br-[22px] border-r-4 border-b-4')} />
              <span className="absolute top-[46%] right-[22px] left-[22px] h-0.5 rounded-full bg-yel shadow-[0_0_12px_rgba(235,244,65,.7)]" />
            </div>
            <p className="m-0 mx-auto mt-7 max-w-60 flex-none text-center text-[15px] leading-normal text-mint" aria-live="polite">
              {status === 'starting' ? t('scanStarting') : t('scanHint')}
            </p>
          </>
        )}

        {notice && (
          <p role="status" className="m-0 mx-auto mt-4 max-w-80 rounded-row bg-surface px-4 py-2.5 text-center text-sm text-ink">
            {notice}
          </p>
        )}

        <div className="flex-1" />

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label={t('uploadImage')}
          className={cx(
            'flex h-[52px] flex-none items-center justify-center gap-2 rounded-full border-0 text-[15px] font-bold',
            failed ? 'bg-yel text-ink' : 'bg-white/12 text-white',
          )}
        >
          <Icon name="image" size={20} />
          {t('upload')}
        </button>
      </div>
    </div>
  )
}
```

### `src/routes/SendAmount.tsx`

```
import { Navigate, useNavigate } from 'react-router'
import { Icon } from '../components/Icon'
import { amountWidthCh, baseToInput, maxLocalFor, sanitizeAmountInput } from '../components/send/sendLogic'
import { ConnectPrompt } from '../components/send/SendParts'
import { useSendAmount } from '../components/send/useSendAmount'
import { TokenSelect } from '../components/TokenSelect'
import { Button, CoinGeckoFooter, cx, ErrorState, Skeleton, TopBar } from '../components/ui'
import { common } from '../i18n/common'
import { sendConfirmDict, sendDict } from '../i18n/send'
import { formatAmount, formatPct, formatRp, formatToken, shortAddress } from '../lib/format'
import { env } from '../lib/env'
import { useT } from '../lib/i18n'

/** Langkah 3: nominal. Mode link dalam mata uang lokal, mode alamat langsung dalam token. */
export default function SendAmount() {
  const t = useT(sendConfirmDict)
  const ts = useT(sendDict)
  const tc = useT(common)
  const navigate = useNavigate()
  const a = useSendAmount()
  const { draft: d, isLink, balance, quote, prices } = a
  const back = isLink ? '/send/recipient' : '/send/address'

  if (!a.hasRecipient) return <Navigate to={back} replace />

  const name = a.recipientLabel || (isLink ? tc('noName') : shortAddress(d.address))
  const input = isLink ? d.localInput : d.tokenInput
  const unit = isLink ? d.currency : d.token
  const pricesReady = !!prices.data
  const delta = quote.deltaPct

  const setInput = (raw: string) => {
    const v = sanitizeAmountInput(raw, 2)
    d.set(isLink ? { localInput: v } : { tokenInput: v })
  }

  const setMax = () => {
    const capBase = balance.base < env.maxAmountBase ? balance.base : env.maxAmountBase
    // Bulatkan ke bawah 2 desimal (0.01 token = 10_000 base unit).
    const cap2 = (capBase / 10_000n) * 10_000n
    if (isLink) {
      const local = maxLocalFor(Number(cap2) / 1e6, prices.data?.usdcInLocal ?? 0)
      d.set({ localInput: local > 0 ? String(local) : '' })
    } else {
      d.set({ tokenInput: cap2 > 0n ? baseToInput(cap2) : '' })
    }
  }

  const error =
    a.issue === 'insufficient' && !balance.isLoading
      ? t('errInsufficient', { token: d.token, n: formatAmount(balance.ui) })
      : a.issue === 'tooLarge'
        ? t('errTooLarge', { n: formatToken(a.maxUi, d.token) })
        : null
  const canContinue = !!a.publicKey && (pricesReady || !isLink) && a.issue === null && !balance.isLoading

  return (
    <form
      className="flex flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (canContinue) navigate('/send/review')
      }}
    >
      <TopBar title={t('enterAmount')} back={back} />

      <button
        type="button"
        onClick={() => navigate(back)}
        className="mt-1.5 flex h-10 flex-none items-center gap-2 self-center rounded-full border-0 bg-ink py-0 pr-3 pl-1 text-white"
      >
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-yel text-xs font-bold text-ink" aria-hidden="true">
          {(name.trim()[0] ?? '?').toUpperCase()}
        </span>
        <span className="max-w-40 truncate text-sm font-bold">{t('toName', { name })}</span>
        <span className="text-xs text-mint">{isLink ? ts('modeLink') : ts('modeAddress')}</span>
      </button>

      {!a.publicKey && <ConnectPrompt next="/send/amount" />}

      <div className="mt-[22px] flex-none text-center">
        <label htmlFor="amount" className="sr-only">
          {isLink ? t('amountIn', { cur: d.currency }) : t('amountToken', { token: d.token })}
        </label>
        <div className="flex items-baseline justify-center gap-2">
          <input
            id="amount"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            placeholder="0"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-invalid={!!error}
            aria-describedby="amount-help"
            style={{ width: `${amountWidthCh(input)}ch` }}
            className="num max-w-[70vw] min-w-[1ch] border-0 bg-transparent p-0 text-center text-[56px] leading-[1.05] font-bold tracking-[-0.045em] text-ink outline-none placeholder:text-ink/25"
          />
          <span className="text-xl font-bold text-muted">{unit}</span>
        </div>

        <div id="amount-help" className="mt-2.5 flex flex-col items-center gap-2" aria-live="polite">
          {isLink && (
            <span className="num text-sm font-semibold text-ink-2">
              {pricesReady ? t('youSend', { amount: formatToken(a.tokenUi, d.token) }) : <Skeleton w={120} h={14} />}
            </span>
          )}
          <span className="flex items-center gap-2.5">
            <TokenSelect value={d.token} onChange={(token) => d.set({ token })} />
            {balance.isLoading ? (
              <Skeleton w={110} h={14} />
            ) : (
              <span className="num text-[13px] font-semibold text-muted">
                {t('balance', { n: `${formatAmount(balance.ui)} ${d.token}` })}
              </span>
            )}
            <button
              type="button"
              onClick={setMax}
              disabled={balance.isLoading || balance.base === 0n || (isLink && !pricesReady)}
              className="h-[26px] rounded-full border-0 bg-yel px-2.5 text-xs font-bold text-ink shadow-soft disabled:opacity-50"
            >
              {t('max')}
            </button>
          </span>
          {error && (
            <span role="alert" className="text-[13px] font-semibold text-neg">
              {error}
            </span>
          )}
        </div>
      </div>

      <div className="mt-[18px] flex flex-none items-center justify-between gap-3 rounded-[20px] bg-surface px-4 py-3.5 shadow-soft">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-xs text-muted">{t('receives', { name })}</span>
          {pricesReady ? (
            <span className="num text-xl font-bold tracking-[-0.02em]" aria-live="polite">
              {formatRp(a.idr)}
            </span>
          ) : (
            <Skeleton w={130} h={24} />
          )}
        </span>
        <span className="flex flex-col items-end gap-1.5">
          {pricesReady ? (
            <span className="num text-xs font-semibold text-ink-2">{t('rate', { token: d.token, rp: formatRp(a.rateIdr) })}</span>
          ) : (
            <Skeleton w={110} h={12} />
          )}
          {delta !== null && (
            <span
              className={cx(
                'inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-bold whitespace-nowrap',
                delta > 0 ? 'bg-mint-soft text-pos' : delta < 0 ? 'bg-amb-bg text-amb' : 'bg-fog text-ink-2',
              )}
            >
              <Icon name="trend" size={13} className={cx(delta < 0 && '-scale-y-100')} />
              {delta > 0
                ? t('aboveAvg', { pct: formatPct(delta) })
                : delta < 0
                  ? t('belowAvg', { pct: formatPct(delta) })
                  : t('atAvg')}
            </span>
          )}
        </span>
      </div>

      {prices.isError && (
        <div className="mt-3">
          <ErrorState message={t('errPrices')} onRetry={() => prices.refetch()} />
        </div>
      )}

      <div className="min-h-8 flex-1" />
      <Button type="submit" disabled={!canContinue}>
        {tc('continue')}
      </Button>
      <CoinGeckoFooter className="mt-2.5" />
    </form>
  )
}
```

### `src/routes/SendReview.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useMemo } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { TokenIcon } from '../components/Brand'
import { ConnectPrompt, SummaryRow } from '../components/send/SendParts'
import { useSendAmount } from '../components/send/useSendAmount'
import { TxProgress } from '../components/TxProgress'
import { Avatar, Button, Chips, CoinGeckoFooter, ErrorState, TopBar } from '../components/ui'
import { type CreateTransferVars, useCreateTransfer } from '../hooks/useCreateTransfer'
import { type DirectTransferVars, useDirectTransfer } from '../hooks/useDirectTransfer'
import { common } from '../i18n/common'
import { sendConfirmDict, sendDict } from '../i18n/send'
import { formatAmount, formatLocal, formatRp, formatToken, shortAddress } from '../lib/format'
import { useLang, useT } from '../lib/i18n'
import { EXPIRY_OPTIONS, originName, useDraft } from '../stores/draft'

/** Langkah 4: ringkasan lalu kirim. Mode link: create_transfer ke escrow. Mode alamat: transfer SPL langsung. */
export default function SendReview() {
  const t = useT(sendConfirmDict)
  const ts = useT(sendDict)
  const tc = useT(common)
  const lang = useLang((s) => s.lang)
  const navigate = useNavigate()
  const { wallet } = useWallet()
  const a = useSendAmount()
  const { draft: d, isLink, prices } = a
  const reset = useDraft((s) => s.reset)
  const link = useCreateTransfer()
  const direct = useDirectTransfer()
  const m = isLink ? link : direct

  const linkVars: CreateTransferVars = useMemo(
    () => ({
      token: d.token,
      amountBase: a.amountBase,
      expiresInDays: d.expiresInDays,
      currency: d.currency,
      localAmount: a.localAmount,
      idrEstimate: a.idr,
      recipientName: d.recipientName.trim(),
      senderName: d.senderName.trim(),
      origin: originName(d.currency, lang),
      message: d.message.trim() || undefined,
    }),
    [d.token, a.amountBase, d.expiresInDays, d.currency, a.localAmount, a.idr, d.recipientName, d.senderName, lang, d.message],
  )
  const directVars: DirectTransferVars = useMemo(
    () => ({
      token: d.token,
      recipient: d.address.trim(),
      amountBase: a.amountBase,
      idrEstimate: a.idr,
      recipientName: d.addressLabel.trim() || undefined,
    }),
    [d.token, d.address, a.amountBase, a.idr, d.addressLabel],
  )

  const busy = m.tx.stage !== 'idle'
  // Jangan alihkan saat lembar transaksi terbuka (draft bisa berubah setelah sukses).
  if (!busy && !a.hasRecipient) return <Navigate to={isLink ? '/send/recipient' : '/send/address'} replace />
  if (!busy && a.amountBase <= 0n) return <Navigate to="/send/amount" replace />

  const send = () => (isLink ? link.mutate(linkVars) : direct.mutate(directVars))
  const name = a.recipientLabel || (isLink ? tc('noName') : shortAddress(d.address))
  const amountText = formatToken(a.tokenUi, d.token)
  // Mode alamat tidak butuh kurs untuk mengirim, hanya untuk perkiraan rupiah.
  const blocked = !a.publicKey || a.issue !== null || (isLink && !prices.data) || a.balance.isLoading
  const rp = (v: number) => (prices.data ? formatRp(v) : '-')
  const issueText =
    a.issue === 'insufficient' && !a.balance.isLoading
      ? t('errInsufficient', { token: d.token, n: formatAmount(a.balance.ui) })
      : a.issue === 'tooLarge'
        ? t('errTooLarge', { n: formatToken(a.maxUi, d.token) })
        : null

  const pda = link.data?.pda
  // Setelah sukses, selalu lanjut ke layar berikutnya supaya kiriman tidak terulang dari layar ini.
  const finish = () => {
    if (isLink) {
      if (pda) navigate(`/send/share/${pda}`)
    } else {
      navigate('/')
      reset()
    }
  }
  const onClose = () => (m.tx.stage === 'success' ? finish() : m.resetTx())
  const success = (
    <Button icon={isLink ? 'share' : undefined} onClick={finish}>
      {isLink ? t('shareLink') : tc('done')}
    </Button>
  )

  return (
    <div className="flex flex-1 flex-col">
      <TopBar title={t('review')} back="/send/amount" />

      <div className="mt-3.5 flex-none text-center">
        <div className="flex justify-center">
          <TokenIcon token={d.token} size={56} />
        </div>
        <span className="num mt-3 block text-[36px] font-bold tracking-[-0.04em]" aria-live="polite">
          {amountText}
        </span>
        <span className="num mt-1 block text-[15px] text-muted">
          {t('receives', { name })} {rp(a.idr)}
        </span>
      </div>

      {!a.publicKey && <ConnectPrompt next="/send/review" />}

      <dl className="m-0 mt-[22px] flex-none rounded-card bg-surface px-[18px] py-1 shadow-soft">
        <SummaryRow label={t('to')}>
          {isLink ? (
            <>
              <Avatar name={name} size={24} tone="yel" />
              <span className="truncate">{name}</span>
            </>
          ) : (
            <span className="flex min-w-0 flex-col items-end">
              {a.recipientLabel && <span className="truncate">{a.recipientLabel}</span>}
              <span className="font-mono text-xs font-medium text-muted">{shortAddress(d.address, 6, 6)}</span>
            </span>
          )}
        </SummaryRow>
        <SummaryRow label={t('sendAs')}>{isLink ? ts('modeLink') : ts('modeAddress')}</SummaryRow>
        <SummaryRow label={t('token')}>
          <TokenIcon token={d.token} size={18} />
          {t('tokenOn', { token: d.token })}
        </SummaryRow>
        {isLink && <SummaryRow label={t('youPay')}>{formatLocal(a.localAmount, d.currency)}</SummaryRow>}
        <SummaryRow label={t('rupiah')}>{rp(a.idr)}</SummaryRow>
        <SummaryRow label={t('rateRow')}>
          <span className="num">{t('rate', { token: d.token, rp: rp(a.rateIdr) })}</span>
        </SummaryRow>
        <SummaryRow label={t('networkFee')}>{t('networkFeeValue')}</SummaryRow>
        {isLink && (
          <SummaryRow label={t('claimFee')}>
            <span className="text-pos">{t('claimFeePaid')}</span>
          </SummaryRow>
        )}
        <SummaryRow label={t('kirpulFee')} last>
          <span className="text-pos">{t('free')}</span>
        </SummaryRow>
      </dl>

      {isLink && (
        <div className="mt-[22px] flex flex-none flex-col gap-2.5">
          <span className="text-[13px] font-bold text-ink-2">{t('expiresIn')}</span>
          <Chips
            label={t('expiresIn')}
            value={String(d.expiresInDays)}
            onChange={(v) => d.set({ expiresInDays: Number(v) as (typeof EXPIRY_OPTIONS)[number] })}
            items={EXPIRY_OPTIONS.map((n) => ({ value: String(n), label: n === 1 ? t('day') : t('days', { n }) }))}
          />
          <span className="text-xs text-muted">{t('expiryNote')}</span>
        </div>
      )}

      {issueText && (
        <div className="mt-4">
          <ErrorState message={issueText} />
        </div>
      )}
      {prices.isError && (
        <div className="mt-4">
          <ErrorState message={t('errPrices')} onRetry={() => prices.refetch()} />
        </div>
      )}

      <div className="min-h-8 flex-1" />
      <Button icon="send" onClick={send} disabled={blocked} loading={busy && m.tx.stage !== 'success'}>
        {t('sendCta', { amount: amountText })}
      </Button>
      <p className="m-0 mt-3 flex-none text-center text-xs text-muted">
        {t('demoLimit', {
          n: formatToken(a.maxUi, d.token),
          addr: a.publicKey ? shortAddress(a.publicKey.toBase58()) : '…',
        })}
      </p>
      <CoinGeckoFooter className="mt-1.5" />

      <TxProgress
        tx={m.tx}
        walletName={wallet?.adapter.name}
        onRetry={send}
        onClose={onClose}
        success={success}
        titles={{ success: isLink ? t('linkReady') : t('moneySent') }}
      />
    </div>
  )
}
```

### `src/routes/SendShare.tsx`

```
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { AccentRings, Logo, TokenIcon } from '../components/Brand'
import { Icon, type IconName } from '../components/Icon'
import { Button, Card, copyText, cx, EmptyState, Frame, LinkButton, Skeleton, TopBar } from '../components/ui'
import { useTransfer } from '../hooks/useTransfer'
import { common } from '../i18n/common'
import { sendConfirmDict } from '../i18n/send'
import { formatRp, formatToken } from '../lib/format'
import { useT } from '../lib/i18n'
import { maskClaimLink, parseClaimLink } from '../lib/link'
import { displayStatusOf } from '../lib/program'
import { symbolOfMint } from '../lib/tokens'
import { useDraft } from '../stores/draft'
import { useSentEntry } from '../stores/sent'

/** Langkah 5: bagikan link klaim (WhatsApp, salin, share bawaan, QR) dan pantau status. */
export default function SendShare() {
  const t = useT(sendConfirmDict)
  const tc = useT(common)
  const { pda } = useParams()
  const entry = useSentEntry(pda)
  const transfer = useTransfer(pda)
  const resetDraft = useDraft((s) => s.reset)
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null)
  const [qr, setQr] = useState(false)
  const [now] = useState(() => Date.now())
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  // Alur selesai: draft dikosongkan supaya kiriman berikutnya mulai bersih.
  useEffect(() => resetDraft(), [resetDraft])

  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(null), 2000)
    return () => clearTimeout(id)
  }, [copied])

  const entryLink = entry?.link
  const message = useMemo(() => {
    if (!entryLink) return undefined
    try {
      return parseClaimLink(entryLink).message
    } catch {
      return undefined
    }
  }, [entryLink])

  const acc = transfer.data
  const token = entry?.token ?? (acc ? symbolOfMint(acc.mint) : 'USDC')
  const amountUi = entry?.amountUi ?? (acc ? acc.amount.toNumber() / 1e6 : 0)
  const name = entry?.recipientName || tc('noName')
  const status = acc ? displayStatusOf(acc, now / 1000) : null
  const expiresAt = acc ? acc.expiresAt.toNumber() : entry?.expiresAt
  const left = expiresAt ? expiresAt - now / 1000 : null
  const leftText =
    left === null ? null : left < 86_400 ? t('underDay') : left < 2 * 86_400 ? t('dayLeft1') : t('daysLeftN', { n: Math.floor(left / 86_400) })

  const statusLine: { icon: IconName; text: string; tone: string } | null = transfer.isLoading
    ? null
    : status === 'claimed'
      ? { icon: 'check', text: t('claimedDone'), tone: 'bg-yel text-ink' }
      : status === 'expired'
        ? { icon: 'clock', text: t('expiredState'), tone: 'bg-amb-bg text-amb' }
        : status === 'refunded'
          ? { icon: 'undo', text: t('refundedState'), tone: 'bg-fog text-ink-2' }
          : status === 'waiting'
            ? { icon: 'lock', text: t('lockedReady'), tone: 'bg-mint-soft text-green' }
            : { icon: 'clock', text: t('notFoundState'), tone: 'bg-fog text-ink-2' }

  const link = entry?.link
  const amountText = formatToken(amountUi, token)
  const rpText = formatRp(entry?.idrEstimate ?? 0)
  const shareText = link ? t('waText', { name, rp: rpText, amount: amountText, link }) : ''
  const open = status === 'waiting' || status === null

  const copy = async () => {
    if (!link) return
    setCopied((await copyText(link)) ? 'ok' : 'fail')
  }
  const nativeShare = async () => {
    if (!link) return
    try {
      await navigator.share({
        title: t('shareTitle', { sender: entry?.senderName || 'Kirpul' }),
        text: t('waText', { name, rp: rpText, amount: amountText, link: '' }).trim(),
        url: link,
      })
    } catch {
      // Pengguna menutup lembar share.
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar title={t('claimLink')} back="/" />

      <div className="mt-2.5 flex min-h-7 flex-none items-center gap-2" aria-live="polite">
        {statusLine ? (
          <>
            <span className={cx('flex size-7 flex-none items-center justify-center rounded-full', statusLine.tone)}>
              <Icon name={statusLine.icon} size={15} stroke={2.2} />
            </span>
            <span className="text-[15px] font-bold">{statusLine.text}</span>
          </>
        ) : (
          <Skeleton w={220} h={18} />
        )}
      </div>

      {!entry ? (
        <div className="mt-5">
          <EmptyState
            icon="lock"
            title={t('missingTitle')}
            body={t('missingBody')}
            action={
              <LinkButton to="/activity" size="md">
                {t('seeActivity')}
              </LinkButton>
            }
          />
        </div>
      ) : (
        <>
          <Frame
            className="mt-[18px]"
            footer={
              <div className="mt-2.5 flex items-center justify-between gap-2.5 rounded-full bg-fog py-2 pr-2 pl-4">
                <span className="min-w-0 truncate font-mono text-[13px] text-ink-2">{link ? maskClaimLink(link) : ''}</span>
                <button
                  type="button"
                  onClick={copy}
                  className="flex h-9 flex-none items-center gap-1.5 rounded-full border-0 bg-ink px-3.5 text-[13px] font-bold text-white"
                >
                  <Icon name={copied === 'ok' ? 'check' : 'copy'} size={16} />
                  <span aria-live="polite">{copied === 'ok' ? t('copied') : tc('copy')}</span>
                </button>
              </div>
            }
          >
            <AccentRings />
            <div className="relative p-5">
              <div className="flex items-center justify-between">
                <Logo size={22} />
                {leftText && open && (
                  <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-ink/8 px-2.5 text-xs font-bold">
                    <Icon name="clock" size={14} />
                    {leftText}
                  </span>
                )}
              </div>
              <div className="mt-[34px]">
                <span className="block truncate text-sm font-semibold text-yel-ink">{t('forName', { name })}</span>
                <span className="num mt-1 block text-[40px] leading-tight font-bold tracking-[-0.04em]">{rpText}</span>
                <span className="num mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-yel-ink">
                  <TokenIcon token={token} size={16} />
                  {amountText}
                </span>
              </div>
              {message && <p className="m-0 mt-4 rounded-input bg-white/60 px-3.5 py-3 text-sm leading-[1.45]">{message}</p>}
            </div>
          </Frame>

          {copied === 'fail' && (
            <p role="alert" className="m-0 mt-2 text-center text-[13px] text-neg">
              {t('copyFailed')}
            </p>
          )}

          <p className="m-0 mx-1 mt-3.5 flex flex-none gap-2 text-[13px] leading-normal text-muted">
            <Icon name="shield" size={18} className="flex-none" />
            <span>{t('warn', { name })}</span>
          </p>

          {qr && link && (
            <Card className="mt-4 flex flex-col items-center">
              <QRCodeSVG value={link} size={196} level="M" marginSize={2} role="img" aria-label={t('qrLabel')} />
            </Card>
          )}

          <div className="min-h-8 flex-1" />
          {link && open && (
            <div className="flex flex-none flex-col gap-2.5">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-yel px-[22px] text-base font-bold text-ink no-underline hover:bg-[#dfe838]"
              >
                <Icon name="wa" size={20} stroke={2} />
                {t('shareWa')}
              </a>
              <div className="flex gap-2.5">
                <Button kind="white" icon="scan" onClick={() => setQr((v) => !v)} aria-expanded={qr} className="flex-1" block={false}>
                  {qr ? t('hideQr') : t('showQr')}
                </Button>
                {canShare && (
                  <Button kind="white" icon="share" onClick={nativeShare} className="flex-1" block={false}>
                    {t('moreOptions')}
                  </Button>
                )}
              </div>
            </div>
          )}
          {!open && (
            <LinkButton to="/" kind="white">
              {t('backHome')}
            </LinkButton>
          )}
        </>
      )}
    </div>
  )
}
```

### `src/routes/Activity.tsx`

```
import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { ActivityDetailSheet } from '../components/activity/ActivityDetailSheet'
import {
  ACTIVITY_FILTERS,
  type ActivityFilter,
  groupByDay,
  matchesFilter,
  parseFilter,
} from '../components/activity/activityLogic'
import { ExpiredBanner } from '../components/activity/ExpiredBanner'
import { useRefundFlow } from '../components/activity/useRefundFlow'
import { TransferRow } from '../components/TransferRow'
import { Button, Chips, EmptyState, ErrorState, LinkButton, LoadingList, Pill } from '../components/ui'
import { type ActivityItem, useActivity } from '../hooks/useActivity'
import { activity } from '../i18n/activity'
import { common } from '../i18n/common'
import { formatShortDate } from '../lib/format'
import { useT } from '../lib/i18n'

/** Banner kedaluwarsa paling banyak tiga, sisanya tetap terlihat di daftar. */
const MAX_BANNERS = 3

export default function Activity() {
  const t = useT(activity)
  const tc = useT(common)
  const [params, setParams] = useSearchParams()
  const filter = parseFilter(params.get('filter'))
  const detailId = params.get('detail')
  const { items, expired, isLoading, isError, refetch, connected } = useActivity()

  const setFilter = (f: ActivityFilter) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p)
        if (f === 'all') next.delete('filter')
        else next.set('filter', f)
        next.delete('detail')
        return next
      },
      { replace: true },
    )

  const closeDetail = useCallback(
    () =>
      setParams(
        (p) => {
          const next = new URLSearchParams(p)
          next.delete('detail')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  const refund = useRefundFlow(closeDetail)

  const groups = useMemo(() => groupByDay(items.filter((i) => matchesFilter(i, filter))), [items, filter])
  const detail = detailId ? items.find((i) => i.id === detailId) : undefined

  const rowTarget = (item: ActivityItem) => {
    if (item.kind === 'link' && item.status === 'waiting') return `/send/share/${item.id}`
    const next = new URLSearchParams(params)
    next.set('detail', item.id)
    return `/activity?${next.toString()}`
  }

  const dayLabel = (g: (typeof groups)[number]) =>
    g.kind === 'today' ? t('today') : g.kind === 'yesterday' ? t('yesterday') : formatShortDate(g.day)

  const showBanners = filter === 'all' || filter === 'waiting'

  return (
    <div className="flex flex-col lg:max-w-[760px]">
      <header className="flex h-[52px] flex-none items-center justify-between">
        <h1 className="m-0 text-2xl font-bold tracking-[-0.03em] lg:text-[32px] lg:tracking-[-0.04em]">{t('title')}</h1>
      </header>

      {!connected ? (
        <div className="mt-4">
          <EmptyState
            icon="wallet"
            title={t('connectTitle')}
            body={t('connectBody')}
            action={
              <LinkButton to="/connect" size="md">
                {tc('connectWallet')}
              </LinkButton>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-3">
            <Chips
              label={t('filterLabel')}
              value={filter}
              onChange={setFilter}
              items={ACTIVITY_FILTERS.map((f) => ({ value: f, label: t(f) }))}
            />
          </div>

          {showBanners && expired.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              {expired.slice(0, MAX_BANNERS).map((item) => (
                <ExpiredBanner
                  key={item.id}
                  item={item}
                  onRefund={refund.start}
                  busy={refund.busy && refund.pendingId === item.id}
                  disabled={refund.busy}
                />
              ))}
            </div>
          )}

          {isError ? (
            <div className="mt-5">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : isLoading ? (
            <div className="mt-5">
              <LoadingList rows={4} label={t('loading')} />
            </div>
          ) : items.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon="send"
                title={t('emptyTitle')}
                body={t('emptyBody')}
                action={
                  <LinkButton to="/send" size="md" icon="send">
                    {t('emptyAction')}
                  </LinkButton>
                }
              />
            </div>
          ) : groups.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon="activity"
                title={t('emptyFilterTitle')}
                body={t('emptyFilterBody')}
                action={
                  <Button size="md" kind="white" onClick={() => setFilter('all')}>
                    {t('showAll')}
                  </Button>
                }
              />
            </div>
          ) : (
            groups.map((g, i) => (
              <section key={g.day} aria-labelledby={`day-${g.day}`}>
                <h2
                  id={`day-${g.day}`}
                  className={i === 0 ? 'm-0 mt-5 mb-2 text-[13px] font-bold text-muted' : 'm-0 mt-[18px] mb-2 text-[13px] font-bold text-muted'}
                >
                  {dayLabel(g)}
                </h2>
                <div className="flex flex-col gap-2">
                  {g.items.map((item) => (
                    <TransferRow
                      key={item.id}
                      item={item}
                      to={rowTarget(item)}
                      subtitle={
                        item.status === 'expired' ? (
                          <span className="flex items-center gap-1.5">
                            <Pill kind="exp">{tc('statusExpired')}</Pill>
                            {item.expiresAt ? formatShortDate(item.expiresAt) : null}
                          </span>
                        ) : undefined
                      }
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </>
      )}

      {detail && (
        <ActivityDetailSheet
          item={detail}
          onClose={closeDetail}
          onRefund={refund.start}
          refundBusy={refund.busy && refund.pendingId === detail.id}
        />
      )}
      {refund.sheet}
    </div>
  )
}
```

### `src/routes/Analytics.tsx`

```
import { type ReactNode, useState } from 'react'
import { RateChartCard } from '../components/analytics/RateChartCard'
import { RecipientsCard } from '../components/analytics/RecipientsCard'
import { SentCard } from '../components/analytics/SentCard'
import { MiniStats, StatRow } from '../components/analytics/StatTiles'
import { Icon } from '../components/Icon'
import { Card, Chips, CoinGeckoFooter, EmptyState, ErrorState, LinkButton, Skeleton } from '../components/ui'
import { BANK_FEE_RATE, type Period, useAnalytics } from '../hooks/useAnalytics'
import { useChart } from '../hooks/useChart'
import { analytics } from '../i18n/analytics'
import { common } from '../i18n/common'
import { formatPct } from '../lib/format'
import { useT } from '../lib/i18n'

const PERIODS: Period[] = ['month', 'year']

function StatsSkeleton() {
  const t = useT(analytics)
  return (
    <div role="status" aria-label={t('loading')} className="mt-3.5 flex flex-col gap-3 lg:mt-7 lg:gap-6">
      <div className="hidden grid-cols-4 gap-4 lg:grid">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="px-[22px] py-5">
            <Skeleton w="60%" h={13} />
            <Skeleton className="mt-3" w="70%" h={26} />
            <Skeleton className="mt-2" w="45%" h={12} />
          </Card>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-6">
        <Card>
          <Skeleton w="40%" h={13} />
          <Skeleton className="mt-2 lg:hidden" w="50%" h={30} />
          <Skeleton className="mt-4 h-[120px] w-full lg:h-[220px]" />
        </Card>
        <Card>
          <Skeleton w="35%" h={15} />
          {[0, 1, 2].map((i) => (
            <div key={i} className="mt-4 flex items-center gap-3">
              <Skeleton w={36} h={36} round />
              <Skeleton className="flex-1" h={12} />
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}

export default function Analytics() {
  const t = useT(analytics)
  const tc = useT(common)
  const [period, setPeriod] = useState<Period>('month')
  const s = useAnalytics(period)
  const chart = useChart()
  const spark = (chart.data?.points ?? []).slice(-14).map(([, v]) => v)

  let personal: ReactNode
  if (!s.connected) {
    personal = (
      <div className="mt-3.5 lg:mt-7">
        <EmptyState
          icon="wallet"
          title={t('connectTitle')}
          body={t('connectBody')}
          action={
            <LinkButton to="/connect" size="md">
              {tc('connectWallet')}
            </LinkButton>
          }
        />
      </div>
    )
  } else if (s.isError) {
    personal = (
      <div className="mt-3.5 lg:mt-7">
        <ErrorState onRetry={() => s.refetch()} />
      </div>
    )
  } else if (s.isLoading) {
    personal = <StatsSkeleton />
  } else if (!s.hasHistory) {
    personal = (
      <div className="mt-3.5 lg:mt-7">
        <EmptyState
          icon="chart"
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={
            <LinkButton to="/send" size="md" icon="send">
              {t('emptyAction')}
            </LinkButton>
          }
        />
      </div>
    )
  } else {
    personal = (
      <>
        <StatRow s={s} className="mt-7 hidden lg:grid" />
        <div className="mt-3.5 grid gap-3 lg:mt-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <SentCard s={s} />
          <MiniStats s={s} spark={spark} className="lg:hidden" />
          {s.recipients.length > 0 && <RecipientsCard rows={s.recipients} />}
        </div>
        <p className="m-0 mt-3 flex items-start gap-1.5 text-xs leading-normal text-muted lg:mt-4">
          <Icon name="info" size={14} className="mt-px" />
          {t('feeInfo', { pct: formatPct(BANK_FEE_RATE * 100) })}
        </p>
      </>
    )
  }

  const showPersonal = s.connected && !s.isLoading && !s.isError && s.hasHistory

  return (
    <div className="flex flex-col">
      <header className="flex min-h-[52px] flex-none items-center justify-between gap-3">
        <h1 className="m-0 text-2xl font-bold tracking-[-0.03em] lg:text-[32px] lg:tracking-[-0.04em]">{t('title')}</h1>
        {showPersonal && (
          <Chips
            label={t('periodLabel')}
            value={period}
            onChange={setPeriod}
            items={PERIODS.map((p) => ({ value: p, label: t(p) }))}
          />
        )}
      </header>

      {personal}

      <RateChartCard
        yourAvg={showPersonal && !s.avgRateIsFallback ? s.avgRate : null}
        className="mt-3 lg:mt-6 lg:px-6 lg:py-[22px]"
      />

      <CoinGeckoFooter className="lg:text-left" align="center" />
    </div>
  )
}
```

### `src/routes/Profile.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Sheet } from '../components/home/Sheet'
import { Icon } from '../components/Icon'
import { NameSheet } from '../components/profile/NameSheet'
import { ProfileRow } from '../components/profile/ProfileRow'
import { savedRecipients } from '../components/profile/recipients'
import { Avatar, copyText, IconButton, LangSwitch, LinkButton } from '../components/ui'
import { common } from '../i18n/common'
import { profile } from '../i18n/profile'
import { shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { useOnboarding } from '../stores/onboarding'
import { useSentStore } from '../stores/sent'

type SheetName = 'name' | 'saved' | 'security' | null

const card = 'rounded-card bg-surface shadow-soft'

/** Profil (/profile): nama, alamat, bahasa, info wallet, keamanan, putuskan wallet. */
export default function Profile() {
  const t = useT(profile)
  const tc = useT(common)
  const navigate = useNavigate()
  const { publicKey, wallet, disconnect, disconnecting } = useWallet()
  const displayName = useOnboarding((s) => s.displayName)
  const byPda = useSentStore((s) => s.byPda)
  const recipients = useMemo(() => savedRecipients(byPda), [byPda])
  const [sheet, setSheet] = useState<SheetName>(null)
  const [copied, setCopied] = useState(false)

  const address = publicKey?.toBase58() ?? ''
  const name = displayName || (address ? shortAddress(address) : t('you'))
  const close = () => setSheet(null)

  const copy = async () => {
    if (await copyText(address)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  const onDisconnect = async () => {
    try {
      await disconnect()
    } finally {
      navigate('/welcome')
    }
  }

  return (
    <div className="flex flex-col lg:max-w-[560px]">
      <header className="flex h-[52px] flex-none items-center justify-between">
        <h1 className="m-0 text-[24px] font-bold tracking-[-0.03em]">{t('title')}</h1>
        <IconButton name="bell" label={t('notifications')} to="/activity" />
      </header>

      <section className={`${card} mt-3.5 p-4`}>
        <div className="flex items-center gap-3.5">
          <Avatar name={name} size={56} tone="ink" />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <button
              type="button"
              onClick={() => setSheet('name')}
              className="flex items-center gap-1.5 self-start border-0 bg-transparent p-0 text-left text-lg font-bold text-ink"
            >
              <span className="truncate">{name}</span>
              <span className="text-muted">
                <Icon name="chev" size={16} />
              </span>
              <span className="sr-only">{t('editName')}</span>
            </button>
            <span className="font-mono text-[13px] text-muted">
              {address ? shortAddress(address) : t('notConnected')}
            </span>
          </span>
          {address && (
            <button
              type="button"
              onClick={copy}
              aria-label={copied ? t('copied') : t('copyAddress')}
              className="flex size-10 flex-none items-center justify-center rounded-full border-0 bg-fog text-ink"
            >
              <Icon name={copied ? 'check' : 'copy'} size={18} />
            </button>
          )}
        </div>
        <span className="sr-only" aria-live="polite">
          {copied ? t('copied') : ''}
        </span>
        {!address && (
          <div className="mt-4">
            <p className="m-0 mb-3 text-sm text-muted">{t('connectHint')}</p>
            <LinkButton to="/connect?next=/profile" icon="wallet" size="md">
              {tc('connectWallet')}
            </LinkButton>
          </div>
        )}
      </section>

      <section className={`${card} mt-3 px-4 py-3.5`}>
        <div className="flex items-center gap-3">
          <span className="flex size-9 flex-none items-center justify-center rounded-xl bg-yel">
            <Icon name="globe" size={19} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-[15px] font-bold">{t('language')}</span>
            <span className="text-xs text-muted">{t('languageSub')}</span>
          </span>
          <LangSwitch />
        </div>
      </section>

      <section className={`${card} mt-3 px-4 py-0.5`}>
        <ProfileRow icon="users" label={t('saved')} value={recipients.length} onClick={() => setSheet('saved')} />
        <ProfileRow icon="wallet" label={t('wallet')} value={(publicKey && wallet?.adapter.name) || t('none')} />
        <ProfileRow icon="net" label={t('network')} value={t('devnet')} />
        <ProfileRow icon="bell" label={t('notif')} value={t('on')} />
        <ProfileRow icon="shield" label={t('security')} onClick={() => setSheet('security')} last />
      </section>

      {address && (
        <section className={`${card} mt-3 px-4 py-0.5`}>
          <ProfileRow
            icon="logout"
            label={t('disconnect')}
            onClick={disconnecting ? undefined : () => void onDisconnect()}
            danger
            last
          />
        </section>
      )}

      <NameSheet open={sheet === 'name'} onClose={close} />

      <Sheet open={sheet === 'saved'} onClose={close} title={t('saved')}>
        {recipients.length === 0 ? (
          <p className="m-0 text-[15px] text-muted">{t('savedEmpty')}</p>
        ) : (
          <>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {recipients.map((r) => (
                <li key={r.name} className="flex items-center gap-3 rounded-row bg-fog px-3.5 py-2.5">
                  <Avatar name={r.name} size={36} />
                  <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{r.name}</span>
                  <span className="text-[13px] text-muted">
                    {r.count === 1 ? t('oneSend') : t('sends', { n: r.count })}
                  </span>
                </li>
              ))}
            </ul>
            <p className="m-0 mt-3 text-xs text-muted">{t('savedNote')}</p>
          </>
        )}
      </Sheet>

      <Sheet open={sheet === 'security'} onClose={close} title={t('security')}>
        <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[15px] text-ink-2">
          {(['sec1', 'sec2', 'sec3'] as const).map((k) => (
            <li key={k} className="flex gap-3">
              <span className="mt-0.5 flex size-6 flex-none items-center justify-center rounded-full bg-mint-soft text-green">
                <Icon name="check" size={14} stroke={2.4} />
              </span>
              <span>{t(k)}</span>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}
```

### `src/routes/NotFound.tsx`

```
import { EmptyState, LinkButton } from '../components/ui'
import { defineDict, useT } from '../lib/i18n'

const dict = defineDict({
  en: { title: 'Page not found', body: 'The link may be wrong or incomplete.', home: 'Back to home' },
  id: { title: 'Halaman tidak ditemukan', body: 'Link mungkin salah atau tidak lengkap.', home: 'Kembali ke beranda' },
})

export default function NotFound() {
  const t = useT(dict)
  return (
    <div className="px-5 pt-16">
      <EmptyState
        icon="info"
        title={t('title')}
        body={t('body')}
        action={
          <LinkButton to="/" block={false} size="md">
            {t('home')}
          </LinkButton>
        }
      />
    </div>
  )
}
```
