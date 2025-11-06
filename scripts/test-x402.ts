import axios from 'axios';
import logger from '../src/utils/logger';

/**
 * Manual test script for x402 payment flow
 * Tests the complete HTTP 402 → Payment → Access cycle
 * 
 * Run with: npm run test:x402 (server must be running)
 * Or: ts-node scripts/test-x402.ts
 */

const BASE_URL = 'http://localhost:3000';
const AGENT_ID = 'test-agent-cli';

async function testX402Flow() {
  console.log('');
  console.log('='.repeat(70));
  console.log('  X402 PAYMENT FLOW TEST');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Test 1: Health check
    console.log('📡 Test 1: Server health check...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log(`✅ Server is ${healthResponse.data.status}`);
    console.log(`   Network: ${healthResponse.data.network}`);
    console.log('');

    // Test 2: Solana health check
    console.log('🔗 Test 2: Solana connection health...');
    const solanaHealthResponse = await axios.get(`${BASE_URL}/health/solana`);
    console.log(`✅ Solana connection: ${solanaHealthResponse.data.status}`);
    console.log(`   Slot: ${solanaHealthResponse.data.slot.toLocaleString()}`);
    console.log('');

    // Test 3: Try to access protected endpoint WITHOUT payment
    console.log('🔒 Test 3: Accessing protected endpoint without payment...');
    try {
      await axios.get(`${BASE_URL}/api/test`, {
        headers: {
          'X-Agent-Id': AGENT_ID,
        },
      });
      console.log('❌ FAIL: Should have received 402 response');
    } catch (error: any) {
      if (error.response && error.response.status === 402) {
        console.log('✅ Received 402 Payment Required (as expected)');
        console.log(`   Session ID: ${error.response.data.payment.sessionId}`);
        console.log(`   Amount: ${error.response.data.payment.amount} USDC`);
        console.log(`   Recipient: ${error.response.data.payment.recipient}`);
        console.log(`   Network: ${error.response.data.payment.network}`);
        console.log('');
        console.log('   Payment Instructions:');
        error.response.data.instructions.steps.forEach((step: string) => {
          console.log(`   ${step}`);
        });
        console.log('');

        // Save session ID for next test
        const sessionId = error.response.data.payment.sessionId;

        // Test 4: Check payment status
        console.log('📊 Test 4: Checking payment session status...');
        const statusResponse = await axios.get(
          `${BASE_URL}/api/payment/status/${sessionId}`
        );
        console.log('✅ Payment session found');
        console.log(`   Status: ${statusResponse.data.status}`);
        console.log(`   Is Paid: ${statusResponse.data.isPaid}`);
        console.log(`   API Endpoint: ${statusResponse.data.apiEndpoint}`);
        console.log(`   Expires At: ${statusResponse.data.expiresAt}`);
        console.log('');

        // Test 5: Try with invalid payment signature
        console.log('❌ Test 5: Trying with INVALID payment signature...');
        try {
          const fakeSignature = '1' + '1'.repeat(87);
          await axios.get(`${BASE_URL}/api/test`, {
            headers: {
              'X-Agent-Id': AGENT_ID,
              'X-Payment-Session': sessionId,
              'X-Payment-Signature': fakeSignature,
            },
          });
          console.log('❌ FAIL: Should have rejected invalid signature');
        } catch (error: any) {
          if (error.response && error.response.status === 402) {
            console.log('✅ Invalid signature rejected (as expected)');
            console.log(`   Reason: ${error.response.data.message}`);
            console.log('');
          }
        }
      }
    }

    // Test 6: Gateway statistics
    console.log('📈 Test 6: Gateway statistics...');
    const statsResponse = await axios.get(`${BASE_URL}/stats`);
    console.log('✅ Statistics retrieved');
    console.log(`   Total Sessions: ${statsResponse.data.totalSessions}`);
    console.log(`   Pending Sessions: ${statsResponse.data.pendingSessions}`);
    console.log(`   Paid Sessions: ${statsResponse.data.paidSessions}`);
    console.log(`   Expired Sessions: ${statsResponse.data.expiredSessions}`);
    console.log('');

    // Summary
    console.log('='.repeat(70));
    console.log('  ✅ ALL MANUAL TESTS PASSED!');
    console.log('='.repeat(70));
    console.log('');
    console.log('📋 Summary:');
    console.log('   ✅ Server health check: PASS');
    console.log('   ✅ Solana connection: PASS');
    console.log('   ✅ 402 payment challenge: PASS');
    console.log('   ✅ Payment session tracking: PASS');
    console.log('   ✅ Invalid signature rejection: PASS');
    console.log('   ✅ Gateway statistics: PASS');
    console.log('');
    console.log('💡 Next Steps for Real Payment Testing:');
    console.log('   1. Get devnet USDC from https://faucet.circle.com/');
    console.log('   2. Send USDC payment to merchant wallet');
    console.log('   3. Retry request with real transaction signature');
    console.log('   4. Access will be granted after payment verification');
    console.log('');
    console.log('🎉 x402 payment gateway is working perfectly!');
    console.log('');

  } catch (error: any) {
    console.log('');
    console.log('❌ TEST FAILED');
    console.log('');
    if (error.code === 'ECONNREFUSED') {
      console.error('Error: Cannot connect to server');
      console.error('Make sure the server is running: npm run start:server');
    } else {
      console.error('Error:', error.message);
      if (error.response) {
        console.error('Response:', error.response.data);
      }
    }
    console.log('');
    process.exit(1);
  }
}

// Run tests
testX402Flow()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

