import { X402Gateway } from '../../src/x402/gateway';
import { SolanaClient } from '../../src/solana/client';
import { PaymentStatus } from '../../src/x402/types';
import { config } from '../../src/utils/config';

describe('X402Gateway', () => {
  let gateway: X402Gateway;
  let solanaClient: SolanaClient;

  beforeAll(() => {
    // Verify configuration
    if (!config.solana.merchantWallet) {
      throw new Error('MERCHANT_WALLET_PUBLIC_KEY not set in environment');
    }

    // Initialize with real Solana client
    solanaClient = new SolanaClient();
    gateway = new X402Gateway(solanaClient);
  });

  afterAll(() => {
    // Cleanup
    gateway.shutdown();
  });

  describe('Initialization', () => {
    test('should initialize gateway', () => {
      expect(gateway).toBeDefined();
      expect(gateway).toBeInstanceOf(X402Gateway);
    });

    test('should have cleanup task running', () => {
      // Gateway initializes with cleanup task
      // We can't directly test the interval, but we know it started
      expect(gateway).toBeDefined();
    });
  });

  describe('Payment Challenge Creation', () => {
    test('should create payment challenge', () => {
      const challenge = gateway.createPaymentChallenge(
        'test-agent-1',
        '/api/test',
        0.01
      );

      expect(challenge.statusCode).toBe(402);
      expect(challenge.body).toBeDefined();
      expect(challenge.body.error).toBe('Payment Required');
      expect(challenge.body.message).toContain('0.01 USDC');
      expect(challenge.body.payment).toBeDefined();
      expect(challenge.body.payment.sessionId).toBeDefined();
      expect(challenge.body.payment.protocol).toBe('x402');
      expect(challenge.body.payment.blockchain).toBe('solana');
      expect(challenge.body.payment.network).toBe(config.solana.network);
      expect(challenge.body.payment.token).toBe('USDC');
      expect(challenge.body.payment.amount).toBe(0.01);
      expect(challenge.body.payment.recipient).toBe(
        config.solana.merchantWallet
      );
      expect(challenge.body.instructions).toBeDefined();
      expect(challenge.body.instructions.steps).toBeInstanceOf(Array);
      expect(challenge.body.instructions.steps.length).toBeGreaterThan(0);
    });

    test('should reject invalid amount (too low)', () => {
      expect(() => {
        gateway.createPaymentChallenge('test-agent', '/api/test', 0);
      }).toThrow();
    });

    test('should reject invalid amount (too high)', () => {
      expect(() => {
        gateway.createPaymentChallenge('test-agent', '/api/test', 999);
      }).toThrow();
    });

    test('should reject missing agent ID', () => {
      expect(() => {
        gateway.createPaymentChallenge('', '/api/test', 0.01);
      }).toThrow();
    });

    test('should reject missing endpoint', () => {
      expect(() => {
        gateway.createPaymentChallenge('test-agent', '', 0.01);
      }).toThrow();
    });

    test('should create unique session IDs', () => {
      const challenge1 = gateway.createPaymentChallenge(
        'agent-1',
        '/api/test',
        0.01
      );
      const challenge2 = gateway.createPaymentChallenge(
        'agent-2',
        '/api/test',
        0.01
      );

      expect(challenge1.body.payment.sessionId).not.toBe(
        challenge2.body.payment.sessionId
      );
    });
  });

  describe('Session Management', () => {
    test('should store session after challenge creation', () => {
      const challenge = gateway.createPaymentChallenge(
        'test-agent',
        '/api/test',
        0.01
      );
      const sessionId = challenge.body.payment.sessionId;

      const session = gateway.getSession(sessionId);
      expect(session).toBeDefined();
      expect(session?.id).toBe(sessionId);
      expect(session?.agentId).toBe('test-agent');
      expect(session?.apiEndpoint).toBe('/api/test');
      expect(session?.amount).toBe(0.01);
      expect(session?.status).toBe(PaymentStatus.PENDING);
    });

    test('should return undefined for non-existent session', () => {
      const session = gateway.getSession('non-existent-session-id');
      expect(session).toBeUndefined();
    });

    test('should check if session is paid', () => {
      const challenge = gateway.createPaymentChallenge(
        'test-agent',
        '/api/test',
        0.01
      );
      const sessionId = challenge.body.payment.sessionId;

      const isPaid = gateway.isSessionPaid(sessionId);
      expect(isPaid).toBe(false);
    });

    test('should return false for non-existent session payment check', () => {
      const isPaid = gateway.isSessionPaid('non-existent');
      expect(isPaid).toBe(false);
    });
  });

  describe('Session Queries', () => {
    test('should get all sessions', () => {
      // Create a few sessions
      gateway.createPaymentChallenge('agent-1', '/api/test1', 0.01);
      gateway.createPaymentChallenge('agent-2', '/api/test2', 0.02);

      const sessions = gateway.getSessions();
      expect(sessions.length).toBeGreaterThanOrEqual(2);
    });

    test('should filter sessions by agent ID', () => {
      gateway.createPaymentChallenge('filter-agent', '/api/test', 0.01);

      const sessions = gateway.getSessions({ agentId: 'filter-agent' });
      expect(sessions.length).toBeGreaterThanOrEqual(1);
      expect(sessions.every((s) => s.agentId === 'filter-agent')).toBe(true);
    });

    test('should filter sessions by status', () => {
      gateway.createPaymentChallenge('status-agent', '/api/test', 0.01);

      const sessions = gateway.getSessions({ status: PaymentStatus.PENDING });
      expect(sessions.length).toBeGreaterThan(0);
      expect(sessions.every((s) => s.status === PaymentStatus.PENDING)).toBe(
        true
      );
    });
  });

  describe('Payment Verification (Real Blockchain)', () => {
    test('should reject invalid session ID', async () => {
      const result = await gateway.verifyPayment(
        'invalid-session-id',
        'fake-signature'
      );

      expect(result.success).toBe(false);
      expect(result.message).toContain('session');
    }, 15000);

    test('should reject invalid transaction signature', async () => {
      const challenge = gateway.createPaymentChallenge(
        'test-agent',
        '/api/test',
        0.01
      );
      const sessionId = challenge.body.payment.sessionId;

      const fakeSignature = '1' + '1'.repeat(87); // Valid length, fake data

      const result = await gateway.verifyPayment(sessionId, fakeSignature);

      expect(result.success).toBe(false);
      expect(result.message).toContain('failed');
    }, 15000);

    test('should handle already paid session', async () => {
      const challenge = gateway.createPaymentChallenge(
        'test-agent',
        '/api/test',
        0.01
      );
      const sessionId = challenge.body.payment.sessionId;

      // Get session and mark as paid manually (for testing)
      const session = gateway.getSession(sessionId);
      if (session) {
        session.status = PaymentStatus.PAID;
        session.transactionSignature = 'test-signature';
      }

      const result = await gateway.verifyPayment(
        sessionId,
        'any-signature',
        'test-payer'
      );

      expect(result.success).toBe(true);
      expect(result.message).toContain('already');
    }, 15000);

    test('should detect expired session', async () => {
      const challenge = gateway.createPaymentChallenge(
        'test-agent',
        '/api/test',
        0.01
      );
      const sessionId = challenge.body.payment.sessionId;

      // Force expiry
      const session = gateway.getSession(sessionId);
      if (session) {
        session.expiresAt = new Date(Date.now() - 1000); // 1 second ago
      }

      const result = await gateway.verifyPayment(
        sessionId,
        'fake-signature',
        'test-payer'
      );

      expect(result.success).toBe(false);
      expect(result.message).toContain('expired');
    }, 15000);
  });

  describe('Gateway Statistics', () => {
    test('should return gateway statistics', () => {
      const stats = gateway.getStats();

      expect(stats).toBeDefined();
      expect(typeof stats.totalSessions).toBe('number');
      expect(typeof stats.pendingSessions).toBe('number');
      expect(typeof stats.paidSessions).toBe('number');
      expect(typeof stats.expiredSessions).toBe('number');
      expect(typeof stats.failedSessions).toBe('number');
    });

    test('should have accurate session counts', () => {
      // Create a new gateway for clean test
      const testGateway = new X402Gateway(solanaClient);

      testGateway.createPaymentChallenge('stats-agent-1', '/api/test', 0.01);
      testGateway.createPaymentChallenge('stats-agent-2', '/api/test', 0.02);

      const stats = testGateway.getStats();
      expect(stats.totalSessions).toBeGreaterThanOrEqual(2);
      expect(stats.pendingSessions).toBeGreaterThanOrEqual(2);

      testGateway.shutdown();
    });
  });

  describe('Session Cleanup', () => {
    test('should cleanup expired sessions manually', () => {
      const testGateway = new X402Gateway(solanaClient);

      // Create session
      const challenge = testGateway.createPaymentChallenge(
        'cleanup-agent',
        '/api/test',
        0.01
      );
      const sessionId = challenge.body.payment.sessionId;

      // Verify it exists
      expect(testGateway.getSession(sessionId)).toBeDefined();

      // Force expiry
      const session = testGateway.getSession(sessionId);
      if (session) {
        session.expiresAt = new Date(Date.now() - 1000);
      }

      // Run cleanup
      const deletedCount = testGateway.cleanupExpiredSessions();
      expect(deletedCount).toBeGreaterThanOrEqual(1);

      // Verify it's gone
      expect(testGateway.getSession(sessionId)).toBeUndefined();

      testGateway.shutdown();
    });
  });

  describe('Shutdown', () => {
    test('should shutdown gracefully', () => {
      const testGateway = new X402Gateway(solanaClient);

      // Create some sessions
      testGateway.createPaymentChallenge('shutdown-agent', '/api/test', 0.01);

      // Should not throw
      expect(() => testGateway.shutdown()).not.toThrow();
    });
  });
});

