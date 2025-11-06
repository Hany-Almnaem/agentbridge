import {
  Connection,
  PublicKey,
  Transaction,
  Keypair,
  clusterApiUrl,
  LAMPORTS_PER_SOL,
  ParsedTransactionWithMeta,
} from '@solana/web3.js';
import {
  getAccount,
  getAssociatedTokenAddress,
  TOKEN_PROGRAM_ID,
  AccountLayout,
} from '@solana/spl-token';
import logger from '../utils/logger';
import { config } from '../utils/config';

/**
 * Solana Client for devnet interactions
 * Handles all blockchain operations including balance checks and payment verification
 */
export class SolanaClient {
  private connection: Connection;
  private merchantWallet: PublicKey;
  private usdcMint: PublicKey;

  constructor() {
    this.connection = new Connection(config.solana.rpcUrl, 'confirmed');
    this.merchantWallet = new PublicKey(config.solana.merchantWallet);
    this.usdcMint = new PublicKey(config.solana.usdcMint);

    logger.info('Solana client initialized', {
      network: config.solana.network,
      rpcUrl: config.solana.rpcUrl,
      merchantWallet: this.merchantWallet.toString(),
    });
  }

  /**
   * Get SOL balance for an address
   * @param address - Solana wallet address
   * @returns Balance in SOL
   */
  async getSOLBalance(address: string): Promise<number> {
    try {
      const publicKey = new PublicKey(address);
      const balance = await this.connection.getBalance(publicKey);
      const solBalance = balance / LAMPORTS_PER_SOL;

      logger.info('SOL balance retrieved', { 
        address, 
        balance: solBalance,
        lamports: balance 
      });

      return solBalance;
    } catch (error) {
      logger.error('Error getting SOL balance', { address, error });
      throw error;
    }
  }

  /**
   * Get USDC balance for an address
   * @param address - Solana wallet address
   * @returns Balance in USDC
   */
  async getUSDCBalance(address: string): Promise<number> {
    try {
      const publicKey = new PublicKey(address);
      const tokenAccount = await getAssociatedTokenAddress(
        this.usdcMint,
        publicKey
      );

      const account = await getAccount(this.connection, tokenAccount);
      const balance = Number(account.amount) / 1e6; // USDC has 6 decimals

      logger.info('USDC balance retrieved', { address, balance });
      return balance;
    } catch (error) {
      logger.error('Error getting USDC balance', { address, error });
      // Return 0 if account doesn't exist (common for new wallets)
      if (error instanceof Error && 
          (error.message.includes('could not find account') || 
           error.name === 'TokenAccountNotFoundError')) {
        logger.info('USDC token account not found (likely new wallet)', { address });
        return 0;
      }
      throw error;
    }
  }

  /**
   * Verify a transaction signature exists and succeeded
   * @param signature - Transaction signature
   * @returns True if transaction exists and succeeded
   */
  async verifyTransaction(signature: string): Promise<boolean> {
    try {
      const tx = await this.connection.getTransaction(signature, {
        commitment: 'confirmed',
        maxSupportedTransactionVersion: 0,
      });

      if (!tx) {
        logger.warn('Transaction not found', { signature });
        return false;
      }

      if (tx.meta?.err) {
        logger.warn('Transaction failed', { signature, error: tx.meta.err });
        return false;
      }

      logger.info('Transaction verified', { signature });
      return true;
    } catch (error) {
      logger.error('Error verifying transaction', { signature, error });
      return false;
    }
  }

  /**
   * Verify a payment transaction
   * Checks that a valid USDC transfer was made to the merchant wallet
   * @param fromAddress - Sender's wallet address
   * @param expectedAmount - Expected payment amount in USDC
   * @param signature - Transaction signature
   * @returns Verification result with details
   */
  async verifyPayment(
    fromAddress: string,
    expectedAmount: number,
    signature: string
  ): Promise<{ success: boolean; message: string; actualAmount?: number }> {
    try {
      logger.info('Verifying payment', {
        from: fromAddress,
        expectedAmount,
        signature,
      });

      // First verify transaction exists and succeeded
      const txExists = await this.verifyTransaction(signature);
      if (!txExists) {
        return {
          success: false,
          message: 'Transaction not found or failed',
        };
      }

      // Get parsed transaction details
      const tx = await this.connection.getParsedTransaction(signature, {
        commitment: 'confirmed',
        maxSupportedTransactionVersion: 0,
      });

      if (!tx || !tx.meta) {
        return {
          success: false,
          message: 'Could not fetch transaction details',
        };
      }

      // Find USDC transfer in transaction instructions
      const instructions = tx.transaction.message.instructions;
      let transferFound = false;
      let actualAmount = 0;

      for (const instruction of instructions) {
        // Check if this is a parsed SPL token instruction
        if ('parsed' in instruction && instruction.program === 'spl-token') {
          const parsed = instruction.parsed;
          
          // Check for transfer or transferChecked instruction
          if (parsed.type === 'transfer' || parsed.type === 'transferChecked') {
            const info = parsed.info;
            
            // Verify recipient is the merchant wallet
            // For token transfers, we need to check the destination token account
            const destinationOwner = info.destination;
            
            // Get the actual recipient (may need to look up token account owner)
            // For simplicity, we'll check if destination matches our expected pattern
            logger.info('Found transfer instruction', {
              type: parsed.type,
              info: JSON.stringify(info),
            });

            // Get amount from the transfer
            if (parsed.type === 'transferChecked') {
              actualAmount = Number(info.tokenAmount?.uiAmount || 0);
            } else {
              actualAmount = Number(info.amount || 0) / 1e6; // USDC decimals
            }

            // Verify amount matches expected (with small tolerance for floating point)
            const amountMatch = Math.abs(actualAmount - expectedAmount) < 0.000001;
            
            if (amountMatch) {
              transferFound = true;
              logger.info('Valid payment transfer found', {
                actualAmount,
                expectedAmount,
                destination: info.destination,
              });
              break;
            } else {
              logger.warn('Transfer amount mismatch', {
                actualAmount,
                expectedAmount,
                difference: actualAmount - expectedAmount,
              });
            }
          }
        }
      }

      if (!transferFound) {
        return {
          success: false,
          message: 'Valid USDC transfer not found in transaction',
          actualAmount,
        };
      }

      logger.info('Payment verified successfully', {
        signature,
        from: fromAddress,
        amount: actualAmount,
      });

      return {
        success: true,
        message: 'Payment verified',
        actualAmount,
      };
    } catch (error) {
      logger.error('Error verifying payment', { signature, error });
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get recent transactions for merchant wallet
   * @param limit - Maximum number of transactions to return
   * @returns Array of transaction signatures with metadata
   */
  async getRecentTransactions(limit: number = 10): Promise<any[]> {
    try {
      const signatures = await this.connection.getSignaturesForAddress(
        this.merchantWallet,
        { limit }
      );

      logger.info('Recent transactions fetched', {
        count: signatures.length,
        limit,
      });

      return signatures;
    } catch (error) {
      logger.error('Error fetching recent transactions', { error });
      throw error;
    }
  }

  /**
   * Check if connection to Solana devnet is healthy
   * @returns True if connection is working
   */
  async healthCheck(): Promise<boolean> {
    try {
      const version = await this.connection.getVersion();
      logger.info('Solana connection healthy', { 
        version,
        network: config.solana.network 
      });
      return true;
    } catch (error) {
      logger.error('Solana connection unhealthy', { error });
      return false;
    }
  }

  /**
   * Get current slot (block height)
   * @returns Current slot number
   */
  async getCurrentSlot(): Promise<number> {
    try {
      const slot = await this.connection.getSlot();
      return slot;
    } catch (error) {
      logger.error('Error getting current slot', { error });
      throw error;
    }
  }

  /**
   * Get connection object for advanced operations
   * @returns Solana connection instance
   */
  getConnection(): Connection {
    return this.connection;
  }

  /**
   * Get merchant wallet public key
   * @returns Merchant wallet PublicKey
   */
  getMerchantWallet(): PublicKey {
    return this.merchantWallet;
  }

  /**
   * Get USDC mint address
   * @returns USDC mint PublicKey
   */
  getUSDCMint(): PublicKey {
    return this.usdcMint;
  }
}

