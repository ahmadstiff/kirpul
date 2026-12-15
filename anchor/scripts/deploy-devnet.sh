#!/usr/bin/env bash
# Deploy kirpul_escrow ke DEVNET dan buat mint USDT uji. Jalankan dari folder anchor/:
#   bash scripts/deploy-devnet.sh
# Butuh: solana (Agave 4.1.x), anchor-cli 1.2.2, spl-token (ikut rilis Agave).
# Semua kunci di .keys/ (gitignored, khusus devnet):
#   deployer.json               wallet deploy, mint authority USDT uji
#   kirpul_escrow-keypair.json  program id FEg5M4YFSTv49ReEYcy2pRhg4KvEAPugkZ18wui5w8gV
#   usdt-mint.json              Kirpul test USDT mint 3htdmesY6qHBe129oo6NGvAPHdyVGg9GxkXJQKzSM8Na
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
