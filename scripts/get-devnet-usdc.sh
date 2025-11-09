#!/bin/bash

# Get Devnet USDC for Testing
# This script helps you get USDC on Solana devnet for testing payments

set -e

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🪙  Get Devnet USDC for Testing"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# USDC Mint Address on Devnet
USDC_MINT="4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"

# Get wallet address
if [ -f "./keypair.json" ]; then
    WALLET=$(solana address -k ./keypair.json)
    echo "✅ Wallet: $WALLET"
else
    echo "❌ keypair.json not found!"
    echo "   Run: solana-keygen new -o keypair.json"
    exit 1
fi

echo ""
echo "Step 1: Creating USDC Token Account (if needed)..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Try to create token account (will fail if exists, that's OK)
if spl-token create-account $USDC_MINT 2>/dev/null; then
    echo "✅ USDC token account created"
else
    echo "ℹ️  USDC token account already exists (this is fine)"
fi

echo ""
echo "Step 2: Check Current USDC Balance..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

BALANCE=$(spl-token balance $USDC_MINT 2>/dev/null || echo "0")
echo "   Current balance: $BALANCE USDC"

echo ""
echo "Step 3: Get Devnet USDC..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "⚠️  There are a few ways to get devnet USDC:"
echo ""
echo "Option A: SPL Token Faucet (Web - Recommended)"
echo "   1. Visit: https://spl-token-faucet.com"
echo "   2. Select 'USDC' and 'Devnet'"
echo "   3. Enter your wallet: $WALLET"
echo "   4. Request airdrop"
echo ""
echo "Option B: Use Solana Faucet Airdrop"
echo "   Note: Not all faucets support USDC directly"
echo "   You might need to swap SOL → USDC"
echo ""
echo "Option C: Community Faucet (if available)"
echo "   Check Solana Discord for community faucets"
echo ""

# Check if we have enough SOL for testing
SOL_BALANCE=$(solana balance -k ./keypair.json | awk '{print $1}')
echo ""
echo "Your current SOL balance: $SOL_BALANCE SOL"

if (( $(echo "$SOL_BALANCE < 1" | bc -l) )); then
    echo "⚠️  You have less than 1 SOL. Get more SOL first:"
    echo "   solana airdrop 2 -k ./keypair.json"
fi

echo ""
echo "Step 4: Verify After Getting USDC"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "After getting USDC from the faucet, run:"
echo "   spl-token balance $USDC_MINT"
echo ""
echo "Or use our test script:"
echo "   npm run test:solana"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Quick Actions"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "# Check USDC balance"
echo "spl-token balance $USDC_MINT"
echo ""
echo "# Check SOL balance"
echo "solana balance -k ./keypair.json"
echo ""
echo "# Get more SOL if needed"
echo "solana airdrop 2 -k ./keypair.json"
echo ""
echo "# Test Solana integration"
echo "npm run test:solana"
echo ""
echo "# Make a test payment (after getting USDC)"
echo "# See: docs/MANUAL_TESTING.md"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📚 More Information"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Full manual testing guide:"
echo "   cat docs/MANUAL_TESTING.md"
echo ""
echo "SPL Token Faucet:"
echo "   https://spl-token-faucet.com"
echo ""
echo "Solana Explorer (check your wallet):"
echo "   https://explorer.solana.com/address/$WALLET?cluster=devnet"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Ready to test payments once you have USDC!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

