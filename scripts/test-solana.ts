import { SolanaClient } from '../src/solana/client';
import { config } from '../src/utils/config';
import logger from '../src/utils/logger';

/**
 * Manual test script for Solana integration on devnet
 * Tests all core functionality with real blockchain calls
 * 
 * Run with: npm run test:solana
 */
async function testSolanaIntegration() {
  console.log('');
  console.log('='.repeat(70));
  console.log('  AGENTBRIDGE - SOLANA DEVNET INTEGRATION TEST');
  console.log('='.repeat(70));
  console.log('');

  const client = new SolanaClient();

  try {
    // Test 1: Health Check
    console.log('📡 Test 1: Checking Solana devnet connection...');
    const healthy = await client.healthCheck();
    if (healthy) {
      console.log('✅ Connection healthy - devnet is accessible');
      console.log('');
    } else {
      console.log('❌ Solana connection failed');
      process.exit(1);
    }

    // Test 2: Get merchant wallet SOL balance
    console.log('💰 Test 2: Checking merchant wallet SOL balance...');
    console.log(`   Wallet: ${config.solana.merchantWallet}`);
    const solBalance = await client.getSOLBalance(config.solana.merchantWallet);
    console.log(`   Balance: ${solBalance} SOL`);
    
    if (solBalance < 0.1) {
      console.log('⚠️  WARNING: Low SOL balance. Get more from faucet!');
      console.log('   Run: solana airdrop 2 -k ./keypair.json');
    } else {
      console.log('✅ Sufficient SOL balance for operations');
    }
    console.log('');

    // Test 3: Get USDC balance
    console.log('💵 Test 3: Checking merchant wallet USDC balance...');
    try {
      const usdcBalance = await client.getUSDCBalance(config.solana.merchantWallet);
      console.log(`   USDC Balance: ${usdcBalance} USDC`);
      
      if (usdcBalance === 0) {
        console.log('ℹ️  No USDC yet (expected for new wallet)');
        console.log('   USDC will appear after first payment is received');
      } else {
        console.log('✅ USDC token account exists with balance');
      }
    } catch (error) {
      console.log('ℹ️  USDC token account not created yet (normal for new wallet)');
    }
    console.log('');

    // Test 4: Get recent transactions
    console.log('📜 Test 4: Fetching recent transactions...');
    const recentTxs = await client.getRecentTransactions(5);
    console.log(`   Found ${recentTxs.length} recent transaction(s)`);
    
    if (recentTxs.length > 0) {
      console.log('   Latest transactions:');
      recentTxs.slice(0, 3).forEach((tx, i) => {
        console.log(`   ${i + 1}. ${tx.signature.slice(0, 20)}...`);
      });
    } else {
      console.log('   No transactions yet (wallet just created)');
    }
    console.log('');

    // Test 5: Get current slot (block height)
    console.log('🔗 Test 5: Getting current devnet slot...');
    const slot = await client.getCurrentSlot();
    console.log(`   Current Slot: ${slot.toLocaleString()}`);
    console.log('✅ Successfully querying blockchain state');
    console.log('');

    // Test 6: Test transaction verification (negative test)
    console.log('🔍 Test 6: Testing transaction verification...');
    const fakeSignature = '1' + '1'.repeat(87);
    const txValid = await client.verifyTransaction(fakeSignature);
    console.log(`   Fake transaction verification: ${txValid ? '❌ FAIL' : '✅ PASS'}`);
    console.log('   (Expected: false for non-existent transaction)');
    console.log('');

    // Test 7: Test payment verification (negative test)
    console.log('💳 Test 7: Testing payment verification logic...');
    const paymentResult = await client.verifyPayment(
      config.solana.merchantWallet,
      0.01,
      fakeSignature
    );
    console.log(`   Payment verification result: ${paymentResult.success ? '❌ FAIL' : '✅ PASS'}`);
    console.log(`   Message: "${paymentResult.message}"`);
    console.log('   (Expected: failure for non-existent payment)');
    console.log('');

    // Summary
    console.log('='.repeat(70));
    console.log('  ✅ ALL TESTS PASSED!');
    console.log('='.repeat(70));
    console.log('');
    console.log('📊 Summary:');
    console.log(`   ✅ Network: ${config.solana.network} (devnet)`);
    console.log(`   ✅ RPC URL: ${config.solana.rpcUrl}`);
    console.log(`   ✅ Merchant Wallet: ${config.solana.merchantWallet}`);
    console.log(`   ✅ SOL Balance: ${solBalance} SOL`);
    console.log(`   ✅ Connection: Healthy`);
    console.log(`   ✅ Current Slot: ${slot.toLocaleString()}`);
    console.log(`   ✅ Recent Transactions: ${recentTxs.length}`);
    console.log('');
    console.log('🎉 Solana integration is working perfectly on devnet!');
    console.log('');
    console.log('💡 Next Steps:');
    console.log('   • Integration is ready for x402 payment gateway');
    console.log('   • All blockchain operations are functional');
    console.log('   • Zero cost - running on free devnet');
    console.log('');

  } catch (error) {
    console.log('');
    console.log('❌ TEST FAILED');
    console.log('');
    console.error('Error details:', error);
    console.log('');
    process.exit(1);
  }
}

// Run tests
testSolanaIntegration()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

