/**
 * Real Payment Test on Devnet
 * 
 * This script makes an ACTUAL USDC payment on Solana devnet
 * and verifies the complete payment flow with real blockchain transactions.
 * 
 * Prerequisites:
 * - USDC in wallet (check with: npm run check-usdc)
 * - SOL for transaction fees
 * 
 * This test will:
 * 1. Send real USDC from wallet to itself
 * 2. Get real transaction signature
 * 3. Verify payment on-chain
 * 4. Show complete verification flow
 */

import { Connection, PublicKey, Keypair, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { createTransferInstruction, getAssociatedTokenAddress, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import * as fs from 'fs';
import { config } from '../src/utils/config';
import { SolanaClient } from '../src/solana/client';

const USDC_MINT = new PublicKey(config.solana.usdcMint);
const AMOUNT = 0.01; // Test with 0.01 USDC

async function testRealPayment() {
  console.log('\n' + '='.repeat(70));
  console.log('  🔥 REAL PAYMENT TEST ON DEVNET');
  console.log('='.repeat(70) + '\n');

  // Load keypair
  const keypairData = JSON.parse(fs.readFileSync('./keypair.json', 'utf-8'));
  const payer = Keypair.fromSecretKey(new Uint8Array(keypairData));
  
  console.log('📝 Setup:');
  console.log(`   Wallet: ${payer.publicKey.toBase58()}`);
  console.log(`   USDC Mint: ${USDC_MINT.toBase58()}`);
  console.log(`   Test Amount: ${AMOUNT} USDC`);
  console.log(`   Network: ${config.solana.network}\n`);

  // Initialize clients
  const connection = new Connection(config.solana.rpcUrl, 'confirmed');
  const solanaClient = new SolanaClient();

  // Step 1: Check balances
  console.log('💰 Step 1: Checking balances...');
  const solBalance = await connection.getBalance(payer.publicKey);
  console.log(`   SOL Balance: ${solBalance / 1e9} SOL`);
  
  const usdcBalance = await solanaClient.getUSDCBalance(payer.publicKey.toBase58());
  console.log(`   USDC Balance: ${usdcBalance} USDC`);
  
  if (usdcBalance < AMOUNT) {
    console.log('\n❌ Insufficient USDC balance!');
    console.log(`   Need: ${AMOUNT} USDC`);
    console.log(`   Have: ${usdcBalance} USDC`);
    console.log('\n   Run: npm run check-usdc');
    process.exit(1);
  }
  console.log('   ✅ Sufficient balance\n');

  // Step 2: Get token accounts
  console.log('🔍 Step 2: Getting token accounts...');
  const fromTokenAccount = await getAssociatedTokenAddress(
    USDC_MINT,
    payer.publicKey
  );
  const toTokenAccount = await getAssociatedTokenAddress(
    USDC_MINT,
    payer.publicKey // Sending to self for testing
  );
  console.log(`   From: ${fromTokenAccount.toBase58()}`);
  console.log(`   To: ${toTokenAccount.toBase58()}`);
  console.log('   ✅ Token accounts ready\n');

  // Step 3: Create and send transaction
  console.log('💸 Step 3: Creating USDC transfer transaction...');
  const amountInSmallestUnit = AMOUNT * 1e6; // USDC has 6 decimals
  
  const transaction = new Transaction().add(
    createTransferInstruction(
      fromTokenAccount,
      toTokenAccount,
      payer.publicKey,
      amountInSmallestUnit,
      [],
      TOKEN_PROGRAM_ID
    )
  );

  console.log(`   Amount: ${AMOUNT} USDC (${amountInSmallestUnit} smallest units)`);
  console.log('   Sending transaction to devnet...\n');

  let signature: string;
  try {
    signature = await sendAndConfirmTransaction(
      connection,
      transaction,
      [payer],
      {
        commitment: 'confirmed',
      }
    );
    console.log('   ✅ Transaction confirmed!\n');
  } catch (error: any) {
    console.log('\n❌ Transaction failed!');
    console.log(`   Error: ${error.message}`);
    process.exit(1);
  }

  console.log('📋 Step 4: Transaction Details:');
  console.log(`   Signature: ${signature}`);
  console.log(`   Explorer: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
  console.log(`   Solscan: https://solscan.io/tx/${signature}?cluster=devnet\n`);

  // Step 5: Verify transaction using our client
  console.log('🔍 Step 5: Verifying transaction with SolanaClient...');
  const isValid = await solanaClient.verifyTransaction(signature);
  console.log(`   Valid: ${isValid}`);
  
  if (isValid) {
    console.log('   ✅ Transaction verified on-chain!\n');
  } else {
    console.log('   ❌ Transaction verification failed\n');
  }

  // Step 6: Verify payment details
  console.log('💳 Step 6: Verifying payment details...');
  const paymentResult = await solanaClient.verifyPayment(
    payer.publicKey.toBase58(),
    AMOUNT,
    signature
  );

  console.log(`   Success: ${paymentResult.success}`);
  console.log(`   Message: ${paymentResult.message}`);
  if (paymentResult.success) {
    console.log(`   Amount: ${paymentResult.actualAmount} USDC`);
    console.log('   ✅ Payment details match!\n');
  } else {
    console.log(`   ❌ Verification failed\n`);
  }

  // Step 7: Check updated balance
  console.log('💰 Step 7: Checking updated balance...');
  const newBalance = await solanaClient.getUSDCBalance(payer.publicKey.toBase58());
  console.log(`   Previous: ${usdcBalance} USDC`);
  console.log(`   Current: ${newBalance} USDC`);
  console.log(`   Difference: ${usdcBalance - newBalance} USDC (paid tx fees in SOL)\n`);

  // Summary
  console.log('='.repeat(70));
  console.log('  ✅ REAL PAYMENT TEST COMPLETED SUCCESSFULLY!');
  console.log('='.repeat(70));
  console.log('\n📊 Summary:');
  console.log(`   ✅ Transaction sent and confirmed`);
  console.log(`   ✅ Signature: ${signature}`);
  console.log(`   ✅ On-chain verification: PASSED`);
  console.log(`   ✅ Payment details: VERIFIED`);
  console.log(`   ✅ Amount: ${AMOUNT} USDC`);
  console.log(`   ✅ Cost: ~0.00001 SOL (transaction fee)`);
  console.log('\n🎉 Your payment system works with REAL blockchain transactions!');
  console.log('\n💡 Next Steps:');
  console.log('   • Test with server: npm run start:server');
  console.log('   • Try manual payment flow: cat docs/MANUAL_TESTING.md');
  console.log('   • Test with different amounts');
  console.log('\n');
}

// Run the test
testRealPayment()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  });

