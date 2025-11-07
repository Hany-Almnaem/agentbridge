/**
 * Agent Reputation Tracker
 * 
 * Tracks agent behavior, payment history, and trust scores
 * Provides fraud detection and risk assessment
 */

import { AgentReputation, FraudAlert, PaymentRecord } from './types';
import logger from '../utils/logger';

/**
 * Reputation System
 * 
 * Maintains reputation scores for all agents based on their payment
 * behavior and API usage patterns
 */
export class ReputationTracker {
  private reputations: Map<string, AgentReputation> = new Map();
  private paymentHistory: Map<string, PaymentRecord[]> = new Map();
  private fraudAlerts: FraudAlert[] = [];

  constructor() {
    logger.info('Reputation Tracker initialized');
  }

  /**
   * Get or create agent reputation
   */
  private getOrCreateReputation(agentId: string): AgentReputation {
    let reputation = this.reputations.get(agentId);

    if (!reputation) {
      reputation = {
        agentId,
        totalTransactions: 0,
        successfulPayments: 0,
        failedPayments: 0,
        totalSpentUSDC: 0,
        firstSeen: new Date(),
        lastSeen: new Date(),
        lastTransaction: null,
        trustScore: 50, // Start with neutral score
        riskLevel: 'medium',
        flagged: false,
        flagReason: null,
        apiCalls: {
          total: 0,
          byEndpoint: {},
        },
      };

      this.reputations.set(agentId, reputation);

      logger.info('New agent reputation created', {
        agentId,
        initialTrustScore: reputation.trustScore,
      });
    }

    return reputation;
  }

  /**
   * Record a successful payment
   */
  recordSuccessfulPayment(
    agentId: string,
    sessionId: string,
    transactionSignature: string,
    amount: number,
    apiEndpoint: string,
    zkProofHash: string
  ): void {
    const reputation = this.getOrCreateReputation(agentId);

    // Update statistics
    reputation.totalTransactions++;
    reputation.successfulPayments++;
    reputation.totalSpentUSDC += amount;
    reputation.lastSeen = new Date();
    reputation.lastTransaction = new Date();

    // Update API usage
    reputation.apiCalls.total++;
    reputation.apiCalls.byEndpoint[apiEndpoint] =
      (reputation.apiCalls.byEndpoint[apiEndpoint] || 0) + 1;

    // Increase trust score (cap at 100)
    reputation.trustScore = Math.min(100, reputation.trustScore + 2);

    // Update risk level based on trust score
    reputation.riskLevel = this.calculateRiskLevel(reputation.trustScore);

    // Record payment in history
    const paymentRecord: PaymentRecord = {
      id: `${agentId}-${sessionId}`,
      agentId,
      sessionId,
      transactionSignature,
      amount,
      apiEndpoint,
      status: 'success',
      verifiedAt: new Date(),
      zkProofHash,
    };

    if (!this.paymentHistory.has(agentId)) {
      this.paymentHistory.set(agentId, []);
    }
    this.paymentHistory.get(agentId)!.push(paymentRecord);

    logger.info('Successful payment recorded', {
      agentId,
      amount,
      newTrustScore: reputation.trustScore,
      totalSpent: reputation.totalSpentUSDC,
    });

    // Check if agent should be unflagged after good behavior
    if (reputation.flagged && reputation.trustScore > 60) {
      this.unflagAgent(agentId);
    }
  }

  /**
   * Record a failed payment attempt
   */
  recordFailedPayment(
    agentId: string,
    sessionId: string,
    apiEndpoint: string,
    reason: string
  ): void {
    const reputation = this.getOrCreateReputation(agentId);

    // Update statistics
    reputation.totalTransactions++;
    reputation.failedPayments++;
    reputation.lastSeen = new Date();

    // Decrease trust score
    reputation.trustScore = Math.max(0, reputation.trustScore - 5);
    reputation.riskLevel = this.calculateRiskLevel(reputation.trustScore);

    logger.warn('Failed payment recorded', {
      agentId,
      reason,
      newTrustScore: reputation.trustScore,
      failedPayments: reputation.failedPayments,
    });

    // Check for fraud patterns
    this.checkForFraud(agentId, reputation);
  }

  /**
   * Record an API call (even without payment)
   */
  recordAPICall(agentId: string, apiEndpoint: string): void {
    const reputation = this.getOrCreateReputation(agentId);
    reputation.lastSeen = new Date();
  }

  /**
   * Calculate risk level from trust score
   */
  private calculateRiskLevel(trustScore: number): 'low' | 'medium' | 'high' {
    if (trustScore >= 70) return 'low';
    if (trustScore >= 40) return 'medium';
    return 'high';
  }

  /**
   * Check for fraudulent behavior patterns
   */
  private checkForFraud(agentId: string, reputation: AgentReputation): void {
    // Pattern 1: Multiple consecutive failures
    if (reputation.failedPayments >= 5 && reputation.successfulPayments === 0) {
      this.createFraudAlert(
        agentId,
        'multiple_failures',
        'high',
        `Agent has ${reputation.failedPayments} failed payments with no successes`,
        { failedCount: reputation.failedPayments }
      );
      this.flagAgent(agentId, 'Multiple failed payment attempts');
    }

    // Pattern 2: Very low trust score
    if (reputation.trustScore < 20) {
      this.createFraudAlert(
        agentId,
        'suspicious_pattern',
        'medium',
        `Agent trust score critically low: ${reputation.trustScore}`,
        { trustScore: reputation.trustScore }
      );
    }

    // Pattern 3: High failure rate
    const failureRate =
      reputation.failedPayments / Math.max(1, reputation.totalTransactions);
    if (reputation.totalTransactions >= 10 && failureRate > 0.5) {
      this.createFraudAlert(
        agentId,
        'suspicious_pattern',
        'medium',
        `High failure rate: ${(failureRate * 100).toFixed(1)}%`,
        { failureRate, totalTransactions: reputation.totalTransactions }
      );
    }
  }

  /**
   * Create fraud alert
   */
  private createFraudAlert(
    agentId: string,
    alertType: FraudAlert['alertType'],
    severity: FraudAlert['severity'],
    description: string,
    metadata: Record<string, any>
  ): void {
    const alert: FraudAlert = {
      agentId,
      alertType,
      severity,
      description,
      timestamp: new Date(),
      metadata,
    };

    this.fraudAlerts.push(alert);

    logger.warn('Fraud alert created', {
      agentId,
      alertType,
      severity,
      description,
    });
  }

  /**
   * Flag an agent for suspicious behavior
   */
  private flagAgent(agentId: string, reason: string): void {
    const reputation = this.reputations.get(agentId);
    if (reputation && !reputation.flagged) {
      reputation.flagged = true;
      reputation.flagReason = reason;

      logger.warn('Agent flagged', { agentId, reason });
    }
  }

  /**
   * Unflag an agent after improved behavior
   */
  private unflagAgent(agentId: string): void {
    const reputation = this.reputations.get(agentId);
    if (reputation && reputation.flagged) {
      reputation.flagged = false;
      reputation.flagReason = null;

      logger.info('Agent unflagged', { agentId });
    }
  }

  /**
   * Get agent reputation
   */
  getReputation(agentId: string): AgentReputation | null {
    return this.reputations.get(agentId) || null;
  }

  /**
   * Get all reputations
   */
  getAllReputations(): AgentReputation[] {
    return Array.from(this.reputations.values());
  }

  /**
   * Get payment history for agent
   */
  getPaymentHistory(agentId: string): PaymentRecord[] {
    return this.paymentHistory.get(agentId) || [];
  }

  /**
   * Get fraud alerts
   */
  getFraudAlerts(agentId?: string): FraudAlert[] {
    if (agentId) {
      return this.fraudAlerts.filter((alert) => alert.agentId === agentId);
    }
    return this.fraudAlerts;
  }

  /**
   * Get recent fraud alerts
   */
  getRecentFraudAlerts(hours: number = 24): FraudAlert[] {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.fraudAlerts.filter((alert) => alert.timestamp >= cutoff);
  }

  /**
   * Check if agent is trusted
   */
  isAgentTrusted(agentId: string): boolean {
    const reputation = this.reputations.get(agentId);
    if (!reputation) return true; // New agents get benefit of doubt

    return !reputation.flagged && reputation.trustScore >= 40;
  }

  /**
   * Get trust statistics
   */
  getTrustStats() {
    const reputations = Array.from(this.reputations.values());
    
    if (reputations.length === 0) {
      return {
        totalAgents: 0,
        averageTrustScore: 0,
        flaggedAgents: 0,
        highRiskAgents: 0,
        trustedAgents: 0,
      };
    }

    const totalTrust = reputations.reduce((sum, r) => sum + r.trustScore, 0);
    const flagged = reputations.filter((r) => r.flagged).length;
    const highRisk = reputations.filter((r) => r.riskLevel === 'high').length;
    const trusted = reputations.filter((r) => r.trustScore >= 70).length;

    return {
      totalAgents: reputations.length,
      averageTrustScore: totalTrust / reputations.length,
      flaggedAgents: flagged,
      highRiskAgents: highRisk,
      trustedAgents: trusted,
    };
  }

  /**
   * Get top agents by spending
   */
  getTopAgents(limit: number = 10): Array<{
    agentId: string;
    totalSpent: number;
    transactionCount: number;
    trustScore: number;
  }> {
    return Array.from(this.reputations.values())
      .sort((a, b) => b.totalSpentUSDC - a.totalSpentUSDC)
      .slice(0, limit)
      .map((r) => ({
        agentId: r.agentId,
        totalSpent: r.totalSpentUSDC,
        transactionCount: r.successfulPayments,
        trustScore: r.trustScore,
      }));
  }
}

