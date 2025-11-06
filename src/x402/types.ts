/**
 * Type definitions for x402 Payment Gateway
 * HTTP 402 Payment Required protocol for Solana blockchain
 */

/**
 * Payment session status
 */
export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  EXPIRED = 'expired',
  FAILED = 'failed',
}

/**
 * Payment session data structure
 */
export interface PaymentSession {
  /** Unique session identifier */
  id: string;
  
  /** Agent/client identifier */
  agentId: string;
  
  /** API endpoint being accessed */
  apiEndpoint: string;
  
  /** Payment amount in USDC */
  amount: number;
  
  /** Session creation timestamp */
  createdAt: Date;
  
  /** Session expiry timestamp */
  expiresAt: Date;
  
  /** Current payment status */
  status: PaymentStatus;
  
  /** Solana transaction signature (when paid) */
  transactionSignature?: string;
  
  /** Payer's wallet address */
  payerAddress?: string;
  
  /** Payment verification timestamp */
  verifiedAt?: Date;
}

/**
 * x402 Payment challenge response
 */
export interface PaymentChallenge {
  /** HTTP status code (402) */
  statusCode: 402;
  
  /** Response body with payment instructions */
  body: PaymentChallengeBody;
}

/**
 * Payment challenge response body
 */
export interface PaymentChallengeBody {
  /** Error message */
  error: string;
  
  /** Human-readable message */
  message: string;
  
  /** Payment details */
  payment: PaymentDetails;
  
  /** Payment instructions for agent */
  instructions: PaymentInstructions;
}

/**
 * Payment details in 402 response
 */
export interface PaymentDetails {
  /** Session ID for this payment */
  sessionId: string;
  
  /** Protocol identifier */
  protocol: 'x402';
  
  /** Blockchain network */
  blockchain: 'solana';
  
  /** Network type */
  network: 'devnet' | 'mainnet';
  
  /** Token to use for payment */
  token: 'USDC';
  
  /** Payment amount in USDC */
  amount: number;
  
  /** Recipient wallet address */
  recipient: string;
  
  /** Session expiry ISO timestamp */
  expiresAt: string;
  
  /** USDC token mint address */
  tokenMint?: string;
}

/**
 * Payment instructions for the agent
 */
export interface PaymentInstructions {
  /** Human-readable description */
  description: string;
  
  /** Step-by-step instructions */
  steps: string[];
  
  /** Optional retry instructions */
  retry?: string;
}

/**
 * Payment verification result
 */
export interface PaymentVerificationResult {
  /** Verification success status */
  success: boolean;
  
  /** Result message */
  message: string;
  
  /** Actual amount paid (if found) */
  actualAmount?: number;
  
  /** Session data (if successful) */
  session?: PaymentSession;
}

/**
 * Session query options
 */
export interface SessionQueryOptions {
  /** Include expired sessions */
  includeExpired?: boolean;
  
  /** Agent ID filter */
  agentId?: string;
  
  /** Status filter */
  status?: PaymentStatus;
}

