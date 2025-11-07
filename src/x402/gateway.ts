import { v4 as uuidv4 } from 'uuid';
import { SolanaClient } from '../solana/client';
import { ReputationTracker } from '../trust/reputation';
import { ZKPrivacySystem } from '../trust/zk-privacy';
import { config } from '../utils/config';
import logger from '../utils/logger';
import {
  PaymentSession,
  PaymentStatus,
  PaymentChallenge,
  PaymentVerificationResult,
  SessionQueryOptions,
} from './types';

/**
 * X402 Payment Gateway for Solana
 * 
 * Implements HTTP 402 Payment Required protocol with Solana USDC payments.
 * Manages payment sessions, generates payment challenges, and verifies payments on-chain.
 * 
 * **Production-ready with real Solana devnet integration - NO MOCKS**
 */
export class X402Gateway {
  private sessions: Map<string, PaymentSession>;
  private solanaClient: SolanaClient;
  private merchantWallet: string;
  private cleanupInterval: NodeJS.Timeout | null;
  private reputationTracker: ReputationTracker;
  private zkPrivacy: ZKPrivacySystem;

  constructor(solanaClient: SolanaClient, reputationTracker?: ReputationTracker) {
    this.sessions = new Map();
    this.solanaClient = solanaClient;
    this.merchantWallet = config.solana.merchantWallet;
    this.reputationTracker = reputationTracker || new ReputationTracker();
    this.zkPrivacy = new ZKPrivacySystem();
    this.cleanupInterval = null;

    logger.info('X402 Gateway initialized', {
      merchantWallet: this.merchantWallet,
      network: config.solana.network,
      sessionExpiryMinutes: config.payment.sessionExpiryMinutes,
    });

    // Start automatic cleanup of expired sessions
    this.startCleanupTask();
  }

  /**
   * Create a payment challenge (402 response) for an API request
   * 
   * @param agentId - Identifier for the requesting agent
   * @param apiEndpoint - The API endpoint being requested
   * @param priceUSDC - Price in USDC for the API call
   * @returns HTTP 402 response with payment instructions
   */
  createPaymentChallenge(
    agentId: string,
    apiEndpoint: string,
    priceUSDC: number
  ): PaymentChallenge {
    // Validate inputs
    if (!agentId || !apiEndpoint) {
      throw new Error('agentId and apiEndpoint are required');
    }

    if (priceUSDC <= 0 || priceUSDC > config.payment.maxPaymentAmount) {
      throw new Error(
        `Invalid payment amount. Must be between 0 and ${config.payment.maxPaymentAmount} USDC`
      );
    }

    // Create new payment session
    const sessionId = uuidv4();
    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + config.payment.sessionExpiryMinutes * 60 * 1000
    );

    const session: PaymentSession = {
      id: sessionId,
      agentId,
      apiEndpoint,
      amount: priceUSDC,
      createdAt: now,
      expiresAt,
      status: PaymentStatus.PENDING,
    };

    this.sessions.set(sessionId, session);

    logger.info('Payment challenge created', {
      sessionId,
      agentId,
      apiEndpoint,
      amount: priceUSDC,
      expiresAt: expiresAt.toISOString(),
    });

    // Return HTTP 402 response
    return {
      statusCode: 402,
      body: {
        error: 'Payment Required',
        message: `This API requires payment of ${priceUSDC} USDC to access`,
        payment: {
          sessionId,
          protocol: 'x402',
          blockchain: 'solana',
          network: config.solana.network as 'devnet' | 'mainnet',
          token: 'USDC',
          amount: priceUSDC,
          recipient: this.merchantWallet,
          expiresAt: expiresAt.toISOString(),
          tokenMint: config.solana.usdcMint,
        },
        instructions: {
          description: `Send ${priceUSDC} USDC on Solana ${config.solana.network} to access this API`,
          steps: [
            '1. Connect your Solana wallet',
            `2. Send ${priceUSDC} USDC to: ${this.merchantWallet}`,
            '3. Retry this request with headers:',
            `   - X-Payment-Session: ${sessionId}`,
            `   - X-Payment-Signature: <your_transaction_signature>`,
          ],
          retry: 'Include the session ID and transaction signature in request headers',
        },
      },
    };
  }

  /**
   * Verify a payment and update session status
   * 
   * @param sessionId - Payment session ID
   * @param transactionSignature - Solana transaction signature
   * @param payerAddress - Optional payer wallet address
   * @returns Verification result
   */
  async verifyPayment(
    sessionId: string,
    transactionSignature: string,
    payerAddress?: string
  ): Promise<PaymentVerificationResult> {
    logger.info('Verifying payment', {
      sessionId,
      transactionSignature,
      payerAddress,
    });

    // Get session
    const session = this.sessions.get(sessionId);

    if (!session) {
      logger.warn('Payment verification failed: session not found', {
        sessionId,
      });
      return {
        success: false,
        message: 'Invalid session ID. Session may have expired or does not exist.',
      };
    }

    // Check if already paid
    if (session.status === PaymentStatus.PAID) {
      logger.info('Session already paid', { sessionId });
      return {
        success: true,
        message: 'Payment already verified',
        session,
      };
    }

    // Check if expired
    if (new Date() > session.expiresAt) {
      session.status = PaymentStatus.EXPIRED;
      logger.warn('Payment verification failed: session expired', {
        sessionId,
        expiresAt: session.expiresAt,
      });
      return {
        success: false,
        message: 'Payment session expired. Please create a new payment request.',
      };
    }

    // Verify payment on Solana blockchain
    const verificationResult = await this.solanaClient.verifyPayment(
      payerAddress || 'unknown',
      session.amount,
      transactionSignature
    );

    if (!verificationResult.success) {
      session.status = PaymentStatus.FAILED;
      logger.warn('Payment verification failed on blockchain', {
        sessionId,
        reason: verificationResult.message,
      });

      // Record failed payment attempt in reputation system
      this.reputationTracker.recordFailedPayment(
        session.agentId,
        sessionId,
        session.apiEndpoint,
        verificationResult.message
      );

      return {
        success: false,
        message: `Payment verification failed: ${verificationResult.message}`,
        actualAmount: verificationResult.actualAmount,
      };
    }

    // Payment verified successfully!
    session.status = PaymentStatus.PAID;
    session.transactionSignature = transactionSignature;
    session.payerAddress = payerAddress;
    session.verifiedAt = new Date();

    // Generate ZK privacy proof for this payment
    const zkProof = this.zkPrivacy.generatePaymentProof(
      session.agentId,
      transactionSignature,
      session.amount
    );
    const zkProofHash = this.zkPrivacy.generateProofHash(zkProof);

    // Record successful payment in reputation system
    this.reputationTracker.recordSuccessfulPayment(
      session.agentId,
      sessionId,
      transactionSignature,
      session.amount,
      session.apiEndpoint,
      zkProofHash
    );

    logger.info('Payment verified successfully', {
      sessionId,
      transactionSignature,
      amount: session.amount,
      payerAddress,
      zkProofHash: zkProofHash.slice(0, 16) + '...',
    });

    return {
      success: true,
      message: 'Payment verified successfully',
      actualAmount: verificationResult.actualAmount,
      session,
    };
  }

  /**
   * Check if a session is paid and valid
   * 
   * @param sessionId - Payment session ID
   * @returns True if session is paid and not expired
   */
  isSessionPaid(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);

    if (!session) {
      return false;
    }

    // Check if expired
    if (new Date() > session.expiresAt) {
      session.status = PaymentStatus.EXPIRED;
      return false;
    }

    return session.status === PaymentStatus.PAID;
  }

  /**
   * Get a payment session by ID
   * 
   * @param sessionId - Payment session ID
   * @returns Payment session or undefined
   */
  getSession(sessionId: string): PaymentSession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Get all sessions matching criteria
   * 
   * @param options - Query options
   * @returns Array of matching sessions
   */
  getSessions(options: SessionQueryOptions = {}): PaymentSession[] {
    const sessions = Array.from(this.sessions.values());

    return sessions.filter((session) => {
      // Filter by agent ID
      if (options.agentId && session.agentId !== options.agentId) {
        return false;
      }

      // Filter by status
      if (options.status && session.status !== options.status) {
        return false;
      }

      // Filter expired sessions
      if (!options.includeExpired && new Date() > session.expiresAt) {
        return false;
      }

      return true;
    });
  }

  /**
   * Delete expired sessions
   * 
   * @returns Number of sessions deleted
   */
  cleanupExpiredSessions(): number {
    const now = new Date();
    let deletedCount = 0;

    for (const [sessionId, session] of this.sessions.entries()) {
      if (now > session.expiresAt) {
        this.sessions.delete(sessionId);
        deletedCount++;
      }
    }

    if (deletedCount > 0) {
      logger.info('Cleaned up expired sessions', {
        deletedCount,
        remainingSessions: this.sessions.size,
      });
    }

    return deletedCount;
  }

  /**
   * Start automatic cleanup task
   */
  private startCleanupTask(): void {
    // Run cleanup every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredSessions();
    }, 60 * 1000);

    logger.info('Session cleanup task started', {
      intervalSeconds: 60,
    });
  }

  /**
   * Stop automatic cleanup task
   */
  stopCleanupTask(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      logger.info('Session cleanup task stopped');
    }
  }

  /**
   * Get gateway statistics
   */
  getStats(): {
    totalSessions: number;
    pendingSessions: number;
    paidSessions: number;
    expiredSessions: number;
    failedSessions: number;
  } {
    const now = new Date();
    const sessions = Array.from(this.sessions.values());

    return {
      totalSessions: sessions.length,
      pendingSessions: sessions.filter(
        (s) => s.status === PaymentStatus.PENDING && now <= s.expiresAt
      ).length,
      paidSessions: sessions.filter((s) => s.status === PaymentStatus.PAID)
        .length,
      expiredSessions: sessions.filter(
        (s) => s.status === PaymentStatus.EXPIRED || now > s.expiresAt
      ).length,
      failedSessions: sessions.filter((s) => s.status === PaymentStatus.FAILED)
        .length,
    };
  }

  /**
   * Get reputation tracker instance
   */
  getReputationTracker(): ReputationTracker {
    return this.reputationTracker;
  }

  /**
   * Get ZK privacy system instance
   */
  getZKPrivacySystem(): ZKPrivacySystem {
    return this.zkPrivacy;
  }

  /**
   * Shutdown the gateway gracefully
   */
  shutdown(): void {
    this.stopCleanupTask();
    logger.info('X402 Gateway shutdown', {
      finalSessionCount: this.sessions.size,
    });
  }
}

