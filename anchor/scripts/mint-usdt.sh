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
