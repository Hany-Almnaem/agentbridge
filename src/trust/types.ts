/**
 * Trust & Reputation System Types
 * 
 * Defines data structures for agent reputation, fraud detection,
 * and privacy-preserving payment history
 */

/**
 * Agent reputation data
 */
export interface AgentReputation {
  agentId: string;
  
  // Transaction statistics
  totalTransactions: number;
  successfulPayments: number;
  failedPayments: number;
  totalSpentUSDC: number;
  
  // Time tracking
  firstSeen: Date;
  lastSeen: Date;
  lastTransaction: Date | null;
  
  // Trust metrics
  trustScore: number; // 0-100
  riskLevel: 'low' | 'medium' | 'high';
  
  // Behavioral flags
  flagged: boolean;
  flagReason: string | null;
  
  // API usage patterns
  apiCalls: {
    total: number;
    byEndpoint: Record<string, number>;
  };
}

/**
 * Payment history record
 */
export interface PaymentRecord {
  id: string;
  agentId: string;
  sessionId: string;
  
  // Transaction details
  transactionSignature: string;
  amount: number;
  apiEndpoint: string;
  
  // Status
  status: 'success' | 'failed' | 'expired';
  verifiedAt: Date;
  
  // Privacy-preserving identifier (ZK proof hash)
  zkProofHash: string;
}

/**
 * Fraud detection alert
 */
export interface FraudAlert {
  agentId: string;
  alertType: 'multiple_failures' | 'rapid_requests' | 'suspicious_pattern' | 'invalid_signatures';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  timestamp: Date;
  metadata: Record<string, any>;
}

/**
 * Usage analytics
 */
export interface UsageAnalytics {
  totalAgents: number;
  totalPayments: number;
  totalRevenue: number;
  
  // Time-based metrics
  paymentsLast24h: number;
  revenueLast24h: number;
  
  // Top agents
  topAgentsByVolume: Array<{
    agentId: string;
    totalSpent: number;
    transactionCount: number;
  }>;
  
  // API usage
  popularEndpoints: Array<{
    endpoint: string;
    callCount: number;
    revenue: number;
  }>;
  
  // Trust metrics
  averageTrustScore: number;
  flaggedAgents: number;
}

/**
 * ZK Privacy proof (mocked for demonstration)
 */
export interface ZKProof {
  type: 'anonymity_set_membership' | 'range_proof' | 'payment_proof';
  proofData: string; // Base64 encoded mock proof
  timestamp: Date;
  
  // Public inputs (what can be verified without revealing identity)
  amountRange: string; // e.g., "0.01-0.1 USDC"
  anonymitySetSize: number; // Number of possible agents
  
  // Verification status
  verified: boolean;
}

