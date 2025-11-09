#!/bin/bash

# Quick USDC Balance Checker

WALLET="Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm"
USDC_MINT="Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  💰 USDC Balance Checker"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Wallet: $WALLET"
echo ""

echo "Checking USDC balance..."
BALANCE=$(spl-token balance $USDC_MINT --owner ./keypair.json 2>&1)

echo "USDC Balance: $BALANCE"
echo ""

if [ "$BALANCE" = "0" ]; then
    echo "❌ No USDC yet!"
    echo ""
    echo "📝 TO GET USDC:"
    echo "   1. Visit: https://spl-token-faucet.com/?token-name=USDC"
    echo "   2. Paste: $WALLET"
    echo "   3. Select: USDC + Devnet"
    echo "   4. Click: Request Airdrop"
    echo "   5. Wait 30-60 seconds"
    echo "   6. Run this script again: ./check-usdc.sh"
    echo ""
    echo "🔗 Check on Explorer:"
    echo "   https://explorer.solana.com/address/$WALLET?cluster=devnet"
    echo ""
else
    echo "✅ You have USDC! Ready to test payments!"
    echo ""
    echo "🚀 Next steps:"
    echo "   1. Start server: npm run start:server"
    echo "   2. Follow manual test: cat docs/MANUAL_TESTING.md"
    echo "   3. Run full test: npm run test:solana"
    echo ""
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

