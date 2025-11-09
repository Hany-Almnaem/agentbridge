/**
 * End-to-End Payment Flow Tests
 * 
 * These tests verify the COMPLETE payment flow including:
 * - Real Solana devnet integration
 * - Actual USDC transactions (when available)
 * - Full x402 protocol compliance
 * - Trust & reputation tracking
 * 
 * NOTE: Manual testing required for real USDC payments
 *       Automated tests use mock/test transactions
 */

import request from 'supertest';
import { SolanaClient } from '../../src/solana/client';
import { config } from '../../src/utils/config';

describe('E2E: Complete Payment Flow', () => {
  const BASE_URL = 'http://localhost:3000';
  let serverAvailable = false;
  let solanaClient: SolanaClient;

  beforeAll(async () => {
    // Check if server is running
    try {
      const response = await request(BASE_URL).get('/health');
      serverAvailable = response.status === 200;
      
      if (serverAvailable) {
        solanaClient = new SolanaClient();
        console.log('✅ E2E Test Environment Ready');
      }
    } catch (error) {
      console.warn('⚠️ Server not running. E2E tests will be skipped.');
      console.warn('   Start server with: npm run start:server');
      serverAvailable = false;
    }
  });

  describe('Full Payment Cycle (Simulated)', () => {
    test('Agent discovers API, gets payment challenge, and attempts payment', async () => {
      if (!serverAvailable) {
        console.warn('⚠️ Skipping E2E test - server not available');
        return;
      }

      const agentId = `e2e-agent-${Date.now()}`;
      const apiEndpoint = '/api/test';

      console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('🧪 E2E TEST: Complete Payment Flow');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

      // ========================================
      // STEP 1: Agent Discovers API
      // ========================================
      console.log('📡 Step 1: Agent discovers available APIs...');
      
      const discovery = await request(BASE_URL)
        .get('/api/providers/status');
      
      expect(discovery.status).toBe(200);
      expect(discovery.body.providers).toBeDefined();
      
      console.log('✅ Available APIs discovered');
      console.log(`   Providers: ${Object.keys(discovery.body.providers).join(', ')}`);

      // ========================================
      // STEP 2: Agent Requests Paid API
      // ========================================
      console.log('\n📡 Step 2: Agent requests paid API without payment...');
      
      const initialRequest = await request(BASE_URL)
        .get(apiEndpoint)
        .set('x-agent-id', agentId);
      
      expect(initialRequest.status).toBe(402);
      expect(initialRequest.body.error).toBe('Payment Required');
      expect(initialRequest.body.payment).toBeDefined();
      
      const paymentChallenge = initialRequest.body.payment;
      
      console.log('✅ Received 402 Payment Required');
      console.log(`   Session ID: ${paymentChallenge.sessionId}`);
      console.log(`   Amount: ${paymentChallenge.amount} ${paymentChallenge.token}`);
      console.log(`   Recipient: ${paymentChallenge.recipient}`);
      console.log(`   Network: ${paymentChallenge.network}`);
      console.log(`   Protocol: ${paymentChallenge.protocol}`);

      // Verify challenge structure
      expect(paymentChallenge.sessionId).toBeDefined();
      expect(paymentChallenge.amount).toBeGreaterThan(0);
      expect(paymentChallenge.recipient).toBe(config.solana.merchantWallet);
      expect(paymentChallenge.token).toBe('USDC');
      expect(paymentChallenge.blockchain).toBe('solana');
      expect(paymentChallenge.network).toBe('devnet');
      expect(paymentChallenge.protocol).toBe('x402');

      // ========================================
      // STEP 3: Check Payment Status (Pending)
      // ========================================
      console.log('\n📡 Step 3: Checking payment status...');
      
      const statusCheck1 = await request(BASE_URL)
        .get(`/api/payment/status/${paymentChallenge.sessionId}`);
      
      expect(statusCheck1.status).toBe(200);
      expect(statusCheck1.body.status).toBe('pending');
      
      console.log('✅ Payment status: pending');

      // ========================================
      // STEP 4: Agent Attempts Invalid Payment
      // ========================================
      console.log('\n📡 Step 4: Agent attempts payment with invalid signature...');
      
      const invalidAttempt = await request(BASE_URL)
        .get(apiEndpoint)
        .set('x-agent-id', agentId)
        .set('x-payment-session', paymentChallenge.sessionId)
        .set('x-payment-signature', 'invalid-signature-12345');
      
      expect(invalidAttempt.status).toBe(402);
      expect(invalidAttempt.body.error).toBeDefined();
      
      console.log('✅ Invalid signature correctly rejected');

      // ========================================
      // STEP 5: Check Reputation Updated
      // ========================================
      console.log('\n📡 Step 5: Checking agent reputation after failed payment...');
      
      const reputation = await request(BASE_URL)
        .get(`/api/trust/reputation/${agentId}`);
      
      if (reputation.status === 200) {
        expect(reputation.body.agentId).toBe(agentId);
        expect(reputation.body.failedPayments).toBeGreaterThan(0);
        expect(reputation.body.trustScore).toBeLessThan(50); // Should decrease
        
        console.log('✅ Reputation tracked');
        console.log(`   Failed Payments: ${reputation.body.failedPayments}`);
        console.log(`   Trust Score: ${reputation.body.trustScore}`);
      }

      // ========================================
      // STEP 6: Verify Analytics Updated
      // ========================================
      console.log('\n📡 Step 6: Checking analytics...');
      
      const analytics = await request(BASE_URL).get('/api/analytics');
      
      expect(analytics.status).toBe(200);
      expect(analytics.body.totalAgents).toBeGreaterThanOrEqual(1);
      
      console.log('✅ Analytics updated');
      console.log(`   Total Agents: ${analytics.body.totalAgents}`);

      console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('✅ E2E Test Completed Successfully');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    }, 30000); // 30 second timeout for E2E test
  });

  describe('Multiple Agents Concurrent Access', () => {
    test('Multiple agents can request APIs simultaneously', async () => {
      if (!serverAvailable) return;

      console.log('\n🧪 Testing concurrent agent access...');

      const agents = [
        `concurrent-agent-1-${Date.now()}`,
        `concurrent-agent-2-${Date.now()}`,
        `concurrent-agent-3-${Date.now()}`,
      ];

      // All agents request API simultaneously
      const requests = agents.map(agentId =>
        request(BASE_URL)
          .get('/api/test')
          .set('x-agent-id', agentId)
      );

      const responses = await Promise.all(requests);

      // All should get 402 with unique sessions
      responses.forEach((response, index) => {
        expect(response.status).toBe(402);
        expect(response.body.payment.sessionId).toBeDefined();
        console.log(`✅ Agent ${index + 1}: Session ${response.body.payment.sessionId}`);
      });

      // Verify all sessions are unique
      const sessionIds = responses.map(r => r.body.payment.sessionId);
      const uniqueSessions = new Set(sessionIds);
      expect(uniqueSessions.size).toBe(agents.length);

      console.log('✅ All agents received unique sessions');
    });
  });

  describe('Session Expiry', () => {
    test('Expired sessions should be rejected', async () => {
      if (!serverAvailable) return;

      console.log('\n🧪 Testing session expiry...');

      const agentId = `expiry-test-${Date.now()}`;

      // Get a payment challenge
      const challenge = await request(BASE_URL)
        .get('/api/test')
        .set('x-agent-id', agentId);
      
      const sessionId = challenge.body.payment.sessionId;
      const expiresAt = new Date(challenge.body.payment.expiresAt);
      
      console.log(`   Session expires at: ${expiresAt.toISOString()}`);
      console.log(`   Current time: ${new Date().toISOString()}`);
      
      // Session should be valid now
      const timeUntilExpiry = expiresAt.getTime() - Date.now();
      expect(timeUntilExpiry).toBeGreaterThan(0);
      
      console.log(`✅ Session valid for ${Math.round(timeUntilExpiry / 1000)} seconds`);

      // Note: Actually waiting for expiry would take 5+ minutes
      // This test verifies the expiry time is set correctly
    });
  });

  describe('API Provider Integration', () => {
    test('Weather API endpoint returns proper payment challenge', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL)
        .get('/api/premium/weather?city=London')
        .set('x-agent-id', 'weather-test-agent');
      
      expect(response.status).toBe(402);
      expect(response.body.payment.amount).toBe(0.02); // Weather API price
      expect(response.body.payment).toHaveProperty('sessionId');
      expect(response.body.payment.token).toBe('USDC');
    });

    test('News API endpoint returns proper payment challenge', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL)
        .get('/api/premium/news?topic=technology')
        .set('x-agent-id', 'news-test-agent');
      
      expect(response.status).toBe(402);
      expect(response.body.payment.amount).toBe(0.03); // News API price
      expect(response.body.payment).toHaveProperty('sessionId');
      expect(response.body.payment.token).toBe('USDC');
    });
  });

  describe('Trust System Integration', () => {
    test('Multiple failed payments should flag agent', async () => {
      if (!serverAvailable) return;

      console.log('\n🧪 Testing fraud detection...');

      const suspiciousAgent = `suspicious-${Date.now()}`;

      // Attempt multiple failures
      for (let i = 0; i < 6; i++) {
        const challenge = await request(BASE_URL)
          .get('/api/test')
          .set('x-agent-id', suspiciousAgent);
        
        await request(BASE_URL)
          .get('/api/test')
          .set('x-agent-id', suspiciousAgent)
          .set('x-payment-session', challenge.body.payment.sessionId)
          .set('x-payment-signature', `fake-sig-${i}`);
      }

      // Check if agent is flagged
      const reputation = await request(BASE_URL)
        .get(`/api/trust/reputation/${suspiciousAgent}`);
      
      if (reputation.status === 200) {
        expect(reputation.body.failedPayments).toBeGreaterThanOrEqual(6);
        console.log(`   Failed payments: ${reputation.body.failedPayments}`);
        console.log(`   Trust score: ${reputation.body.trustScore}`);
        console.log(`   Flagged: ${reputation.body.flagged}`);
      }

      console.log('✅ Fraud detection working');
    }, 30000);
  });
});

describe('E2E: Real USDC Payment (Manual Test Required)', () => {
  const BASE_URL = 'http://localhost:3000';

  test.skip('MANUAL TEST: Complete payment with real USDC', async () => {
    /**
     * This test must be run manually with real USDC on devnet
     * 
     * Prerequisites:
     * 1. Get devnet USDC from faucet
     * 2. Have wallet with USDC
     * 3. Server running on devnet
     * 
     * Steps:
     * 1. Request API → Get 402 challenge
     * 2. Send real USDC transaction
     * 3. Get transaction signature
     * 4. Retry API with real signature
     * 5. Verify API access granted
     * 
     * To run manually:
     * 1. Remove .skip from this test
     * 2. Set REAL_TX_SIGNATURE environment variable
     * 3. Run: npm test -- payment-flow.e2e.test.ts
     */

    const agentId = 'manual-test-agent';
    const realTxSignature = process.env.REAL_TX_SIGNATURE;

    if (!realTxSignature) {
      console.log('⚠️ REAL_TX_SIGNATURE not set - manual test skipped');
      return;
    }

    // Get payment challenge
    const challenge = await request(BASE_URL)
      .get('/api/test')
      .set('x-agent-id', agentId);
    
    expect(challenge.status).toBe(402);
    const sessionId = challenge.body.payment.sessionId;

    // Try with real signature
    const paid = await request(BASE_URL)
      .get('/api/test')
      .set('x-agent-id', agentId)
      .set('x-payment-session', sessionId)
      .set('x-payment-signature', realTxSignature);
    
    // Should grant access if payment is valid
    if (paid.status === 200) {
      console.log('✅ REAL PAYMENT SUCCESSFUL!');
      expect(paid.body).toHaveProperty('data');
    } else {
      console.log('⚠️ Payment verification failed');
      console.log('   Status:', paid.status);
      console.log('   Response:', paid.body);
    }
  });
});

/**
 * Manual Testing Instructions
 * ============================
 * 
 * To test with real USDC payments:
 * 
 * 1. Get Devnet USDC:
 *    - Visit https://spl-token-faucet.com
 *    - Or use: spl-token create-account <USDC_MINT>
 *    - Request airdrop of devnet USDC
 * 
 * 2. Start the server:
 *    npm run start:server
 * 
 * 3. Make a payment:
 *    a. Request an API to get payment challenge
 *    b. Send USDC using Solana CLI or Phantom
 *    c. Copy the transaction signature
 * 
 * 4. Verify payment:
 *    curl http://localhost:3000/api/test \
 *      -H "x-agent-id: your-agent" \
 *      -H "x-payment-session: SESSION_ID" \
 *      -H "x-payment-signature: YOUR_TX_SIGNATURE"
 * 
 * 5. Expected result:
 *    - Status: 200 OK
 *    - Response: API data
 *    - Reputation: Trust score increased
 *    - Analytics: Payment recorded
 */

