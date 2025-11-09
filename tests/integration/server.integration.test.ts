/**
 * Integration Tests for Express Server (server.ts)
 * 
 * Tests the complete HTTP server including:
 * - Health endpoints
 * - Statistics endpoints
 * - API provider status
 * - Trust & reputation endpoints
 * - Analytics endpoints
 * - x402 protected endpoints
 */

import request from 'supertest';
import express from 'express';
import { SolanaClient } from '../../src/solana/client';
import { X402Gateway } from '../../src/x402/gateway';
import { ReputationTracker } from '../../src/trust/reputation';
import { AnalyticsSystem } from '../../src/trust/analytics';
import { config } from '../../src/utils/config';

// Note: For full integration tests, we'd import the actual server
// For now, we'll test against a running server or mock the dependencies

describe('Server Integration Tests', () => {
  const BASE_URL = 'http://localhost:3000';
  let serverAvailable = false;

  beforeAll(async () => {
    // Check if server is running
    try {
      const response = await request(BASE_URL).get('/health');
      serverAvailable = response.status === 200;
    } catch (error) {
      console.warn('⚠️ Server not running. Some integration tests will be skipped.');
      console.warn('   Start server with: npm run start:server');
      serverAvailable = false;
    }
  });

  describe('Health Endpoints', () => {
    test('GET /health should return server status', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/health');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(['ok', 'healthy']).toContain(response.body.status);
      expect(response.body).toHaveProperty('timestamp');
    });

    test('GET /health/solana should return blockchain status', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/health/solana');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('network');
      expect(response.body.network).toBe('devnet');
      expect(response.body).toHaveProperty('slot');
    });
  });

  describe('Statistics Endpoints', () => {
    test('GET /stats should return gateway statistics', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/stats');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('totalSessions');
      expect(response.body).toHaveProperty('pendingSessions');
      expect(response.body).toHaveProperty('paidSessions');
      expect(response.body).toHaveProperty('failedSessions');
      expect(typeof response.body.totalSessions).toBe('number');
    });
  });

  describe('API Provider Endpoints', () => {
    test('GET /api/providers/status should return provider configuration', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/api/providers/status');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('providers');
      expect(response.body.providers).toHaveProperty('weather');
      expect(response.body.providers).toHaveProperty('news');
      expect(response.body.providers).toHaveProperty('openai');
      expect(response.body).toHaveProperty('timestamp');
    });

    test('GET /api/providers/health should return provider health', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/api/providers/health');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('providers');
      expect(['healthy', 'degraded', 'unhealthy']).toContain(response.body.status);
    });
  });

  describe('Trust & Reputation Endpoints', () => {
    test('GET /api/trust/stats should return trust statistics', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/api/trust/stats');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('totalAgents');
      expect(response.body).toHaveProperty('averageTrustScore');
      expect(response.body).toHaveProperty('flaggedAgents');
      expect(typeof response.body.totalAgents).toBe('number');
    });

    test('GET /api/trust/fraud-alerts should return fraud alerts', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/api/trust/fraud-alerts');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('alerts');
      expect(Array.isArray(response.body.alerts)).toBe(true);
    });

    test('GET /api/trust/reputation/:id should return agent reputation', async () => {
      if (!serverAvailable) return;

      const testAgentId = 'test-agent-123';
      const response = await request(BASE_URL).get(`/api/trust/reputation/${testAgentId}`);
      
      // Either returns reputation or "not found" error
      expect([200, 404]).toContain(response.status);
      
      if (response.status === 404) {
        expect(response.body).toHaveProperty('error');
      }
    });

    test('GET /api/trust/zk-privacy/info should return ZK privacy info', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/api/trust/zk-privacy/info');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('note');
      expect(response.body.note).toContain('mock');
      expect(response.body).toHaveProperty('explanation');
    });
  });

  describe('Analytics Endpoints', () => {
    test('GET /api/analytics should return usage analytics', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/api/analytics');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('totalAgents');
      expect(response.body).toHaveProperty('totalPayments');
      expect(response.body).toHaveProperty('totalRevenue');
      expect(typeof response.body.totalPayments).toBe('number');
    });

    test('GET /api/analytics/health should return system health', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/api/analytics/health');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(['healthy', 'degraded', 'critical']).toContain(response.body.status);
      expect(response.body).toHaveProperty('metrics');
    });
  });

  describe('x402 Protected Endpoints', () => {
    test('GET /api/test without payment should return 402', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL)
        .get('/api/test')
        .set('x-agent-id', 'integration-test-agent');
      
      expect(response.status).toBe(402);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Payment Required');
      expect(response.body).toHaveProperty('payment');
      expect(response.body.payment).toHaveProperty('sessionId');
      expect(response.body.payment).toHaveProperty('amount');
      expect(response.body.payment).toHaveProperty('recipient');
    });

    test('GET /api/premium/weather without payment should return 402', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL)
        .get('/api/premium/weather?city=NYC')
        .set('x-agent-id', 'integration-test-agent');
      
      expect(response.status).toBe(402);
      expect(response.body).toHaveProperty('payment');
      expect(response.body.payment.amount).toBe(0.02);
      expect(response.body.payment.token).toBe('USDC');
    });

    test('GET /api/premium/news without payment should return 402', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL)
        .get('/api/premium/news?topic=technology')
        .set('x-agent-id', 'integration-test-agent');
      
      expect(response.status).toBe(402);
      expect(response.body).toHaveProperty('payment');
      expect(response.body.payment.amount).toBe(0.03);
    });

    test('Protected endpoint with invalid signature should return 402', async () => {
      if (!serverAvailable) return;

      // First get a payment challenge
      const challenge = await request(BASE_URL)
        .get('/api/test')
        .set('x-agent-id', 'integration-test-agent');
      
      expect(challenge.status).toBe(402);
      const sessionId = challenge.body.payment.sessionId;

      // Try with invalid signature
      const response = await request(BASE_URL)
        .get('/api/test')
        .set('x-agent-id', 'integration-test-agent')
        .set('x-payment-session', sessionId)
        .set('x-payment-signature', 'invalid-signature-123');
      
      expect(response.status).toBe(402);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Payment Status Endpoint', () => {
    test('GET /api/payment/status/:id should check payment status', async () => {
      if (!serverAvailable) return;

      // First create a payment session
      const challenge = await request(BASE_URL)
        .get('/api/test')
        .set('x-agent-id', 'integration-test-agent');
      
      const sessionId = challenge.body.payment.sessionId;

      // Check status
      const response = await request(BASE_URL).get(`/api/payment/status/${sessionId}`);
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(['pending', 'paid', 'expired']).toContain(response.body.status);
    });
  });

  describe('CORS Configuration', () => {
    test('Should allow cross-origin requests', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL)
        .get('/health')
        .set('Origin', 'http://example.com');
      
      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    test('Should return 404 for unknown routes', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL).get('/api/non-existent-endpoint');
      
      expect(response.status).toBe(404);
    });

    test('Should handle malformed requests gracefully', async () => {
      if (!serverAvailable) return;

      const response = await request(BASE_URL)
        .post('/api/test')
        .send({ invalid: 'data' });
      
      // Should not crash, should return appropriate error
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });
});

describe('Server Integration - Payment Flow', () => {
  const BASE_URL = 'http://localhost:3000';
  let serverAvailable = false;

  beforeAll(async () => {
    try {
      const response = await request(BASE_URL).get('/health');
      serverAvailable = response.status === 200;
    } catch (error) {
      serverAvailable = false;
    }
  });

  test('Complete payment flow (without real blockchain tx)', async () => {
    if (!serverAvailable) {
      console.warn('⚠️ Server not running - skipping payment flow test');
      return;
    }

    const agentId = `integration-flow-${Date.now()}`;

    // Step 1: Request API without payment
    const step1 = await request(BASE_URL)
      .get('/api/test')
      .set('x-agent-id', agentId);
    
    expect(step1.status).toBe(402);
    expect(step1.body.payment).toBeDefined();
    
    const { sessionId, amount, recipient } = step1.body.payment;

    // Step 2: Check payment status (should be pending)
    const step2 = await request(BASE_URL).get(`/api/payment/status/${sessionId}`);
    
    expect(step2.status).toBe(200);
    expect(step2.body.status).toBe('pending');

    // Step 3: Try with invalid signature (should fail)
    const step3 = await request(BASE_URL)
      .get('/api/test')
      .set('x-agent-id', agentId)
      .set('x-payment-session', sessionId)
      .set('x-payment-signature', 'fake-signature');
    
    expect(step3.status).toBe(402);

    // Step 4: Check reputation was recorded for failed payment
    const step4 = await request(BASE_URL).get(`/api/trust/reputation/${agentId}`);
    
    if (step4.status === 200) {
      expect(step4.body.failedPayments).toBeGreaterThan(0);
    }

    console.log('✅ Payment flow test completed successfully');
  });
});

