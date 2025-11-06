import { Request, Response, NextFunction } from 'express';
import { X402Gateway } from './gateway';
import logger from '../utils/logger';

/**
 * Extended Express Request with payment information
 */
export interface X402Request extends Request {
  /** Payment verification status */
  paymentVerified?: boolean;
  
  /** Payment session ID */
  paymentSessionId?: string;
  
  /** Transaction signature */
  paymentSignature?: string;
  
  /** Agent identifier */
  agentId?: string;
}

/**
 * Options for x402 protection middleware
 */
export interface X402ProtectionOptions {
  /** Price in USDC for this endpoint */
  priceUSDC: number;
  
  /** Optional custom agent ID extractor */
  getAgentId?: (req: Request) => string;
  
  /** Optional custom endpoint identifier */
  endpointName?: string;
}

/**
 * Create x402 payment protection middleware
 * 
 * This middleware intercepts requests to protected endpoints and:
 * 1. Checks for payment session headers
 * 2. Verifies payment if headers present
 * 3. Returns 402 Payment Required if not paid
 * 4. Allows request through if payment verified
 * 
 * @param gateway - X402Gateway instance
 * @param options - Protection options
 * @returns Express middleware function
 */
export function x402Protected(
  gateway: X402Gateway,
  options: X402ProtectionOptions
) {
  return async (req: X402Request, res: Response, next: NextFunction) => {
    try {
      const { priceUSDC, getAgentId, endpointName } = options;

      // Extract agent ID (from header or custom function)
      const agentId = getAgentId
        ? getAgentId(req)
        : (req.headers['x-agent-id'] as string) || 'anonymous';
      
      req.agentId = agentId;

      // Extract payment headers
      const sessionId = req.headers['x-payment-session'] as string;
      const txSignature = req.headers['x-payment-signature'] as string;

      const endpoint = endpointName || req.path;

      logger.info('x402 protected endpoint accessed', {
        endpoint,
        agentId,
        hasSessionId: !!sessionId,
        hasSignature: !!txSignature,
        method: req.method,
      });

      // Check if payment headers are provided
      if (sessionId && txSignature) {
        // Verify payment
        logger.info('Verifying payment', {
          sessionId,
          txSignature: txSignature.slice(0, 20) + '...',
          agentId,
        });

        const verificationResult = await gateway.verifyPayment(
          sessionId,
          txSignature,
          agentId
        );

        if (verificationResult.success) {
          // Payment verified! Allow request through
          req.paymentVerified = true;
          req.paymentSessionId = sessionId;
          req.paymentSignature = txSignature;

          logger.info('Payment verified - allowing access', {
            sessionId,
            agentId,
            endpoint,
          });

          return next();
        } else {
          // Payment verification failed
          logger.warn('Payment verification failed', {
            sessionId,
            reason: verificationResult.message,
            agentId,
          });

          return res.status(402).json({
            error: 'Payment Verification Failed',
            message: verificationResult.message,
            details: {
              sessionId,
              actualAmount: verificationResult.actualAmount,
            },
          });
        }
      }

      // No payment provided - issue payment challenge
      logger.info('No payment provided - issuing 402 challenge', {
        endpoint,
        agentId,
        priceUSDC,
      });

      const challenge = gateway.createPaymentChallenge(
        agentId,
        endpoint,
        priceUSDC
      );

      return res.status(402).json(challenge.body);
    } catch (error) {
      logger.error('Error in x402 middleware', {
        error,
        path: req.path,
        agentId: req.agentId,
      });

      return res.status(500).json({
        error: 'Internal Server Error',
        message: 'An error occurred processing your payment request',
      });
    }
  };
}

/**
 * Middleware to extract and validate agent ID
 * Should be used before x402Protected middleware
 */
export function extractAgentId(req: X402Request, res: Response, next: NextFunction) {
  const agentId = req.headers['x-agent-id'] as string;
  
  if (agentId) {
    req.agentId = agentId;
    logger.debug('Agent ID extracted', { agentId, path: req.path });
  } else {
    req.agentId = 'anonymous';
    logger.debug('No agent ID provided, using anonymous', { path: req.path });
  }
  
  next();
}

/**
 * Middleware to check if request has valid payment
 * Does not issue 402 challenge, just checks and sets flag
 */
export function checkPayment(gateway: X402Gateway) {
  return async (req: X402Request, res: Response, next: NextFunction) => {
    const sessionId = req.headers['x-payment-session'] as string;

    if (sessionId && gateway.isSessionPaid(sessionId)) {
      req.paymentVerified = true;
      req.paymentSessionId = sessionId;
      logger.debug('Payment check passed', { sessionId });
    } else {
      req.paymentVerified = false;
      logger.debug('Payment check failed', { sessionId });
    }

    next();
  };
}

/**
 * Require payment verification middleware
 * Returns 403 if payment not verified (assumes checkPayment was called first)
 */
export function requirePayment(req: X402Request, res: Response, next: NextFunction) {
  if (!req.paymentVerified) {
    logger.warn('Payment required but not verified', {
      path: req.path,
      agentId: req.agentId,
    });

    return res.status(403).json({
      error: 'Payment Required',
      message: 'This endpoint requires payment verification',
    });
  }

  next();
}

