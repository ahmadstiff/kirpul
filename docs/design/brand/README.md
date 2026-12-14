# Logo Kirpul

Tanda: rumah dengan panah masuk (uang sampai di rumah). Wordmark "kirpul" dari Plus Jakarta Sans ExtraBold, sudah diubah jadi path, jadi tidak butuh font.

| File | Pakai untuk |
|---|---|
| kirpul-logo-light.svg | Header di latar terang (tile hitam, rumah kuning, teks hitam) |
| kirpul-logo-dark.svg | Latar gelap atau hijau (tile kuning, rumah hitam, teks putih) |
| kirpul-mark.svg / kirpul-mark-dark.svg | Tanda saja, 48x48 |
| kirpul-wordmark.svg | Teks saja |
| kirpul-app-icon.svg | Ikon app / PWA 512 |
| kirpul-favicon.svg | Favicon (garis lebih tebal untuk 16-32 px) |
| png/kirpul-icon-512.png, -192.png | manifest PWA |
| png/kirpul-icon-180.png | apple-touch-icon |
| png/kirpul-favicon-32.png, -16.png | favicon cadangan |

Warna: #111814 (ink), #EBF441 (kuning), putih #FFFFFF. Jarak kosong di sekitar logo minimal setengah lebar tanda.

Di Vite: taruh file di `public/`, lalu di index.html:

```html
<link rel="icon" type="image/svg+xml" href="/kirpul-favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/png/kirpul-favicon-32.png" />
<link rel="apple-touch-icon" href="/png/kirpul-icon-180.png" />
```

## Logo exchange dan USDT (exchanges/)

Dari tautan yang Danu kirim 14 Des. indodax.png, reku.png, tokocrypto.png berukuran 256 px dengan sudut membulat (diambil dari tampilan halaman, Reku dan Tokocrypto aslinya kecil, jadi jangan dipakai lebih besar dari 64 px). usdt.png adalah file asli 2048 px dari Danu.
