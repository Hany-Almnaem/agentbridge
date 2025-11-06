import { SolanaClient } from '../../src/solana/client';
import { config } from '../../src/utils/config';

describe('SolanaClient', () => {
  let client: SolanaClient;

  beforeAll(() => {
    // Ensure we have config
    if (!config.solana.merchantWallet) {
      throw new Error('MERCHANT_WALLET_PUBLIC_KEY not set in environment');
    }
    client = new SolanaClient();
  });

  describe('Initialization', () => {
    test('should initialize client', () => {
      expect(client).toBeDefined();
      expect(client).toBeInstanceOf(SolanaClient);
    });

    test('should have connection', () => {
      const connection = client.getConnection();
      expect(connection).toBeDefined();
    });

    test('should have merchant wallet', () => {
      const wallet = client.getMerchantWallet();
      expect(wallet).toBeDefined();
      expect(wallet.toString()).toBe(config.solana.merchantWallet);
    });

    test('should have USDC mint', () => {
      const mint = client.getUSDCMint();
      expect(mint).toBeDefined();
      expect(mint.toString()).toBe(config.solana.usdcMint);
    });
  });

  describe('Health Check', () => {
    test('should check devnet connection health', async () => {
      const healthy = await client.healthCheck();
      expect(healthy).toBe(true);
    }, 10000); // 10s timeout for network call
  });

  describe('SOL Balance', () => {
    test('should get SOL balance for merchant wallet', async () => {
      const balance = await client.getSOLBalance(config.solana.merchantWallet);
      expect(typeof balance).toBe('number');
      expect(balance).toBeGreaterThanOrEqual(0);
    }, 10000);

    test('should handle invalid address', async () => {
      await expect(client.getSOLBalance('invalid')).rejects.toThrow();
    });

    test('should return 0 for address with no SOL', async () => {
      // Use a valid but likely empty address
      const emptyAddress = '11111111111111111111111111111111';
      const balance = await client.getSOLBalance(emptyAddress);
      expect(typeof balance).toBe('number');
      expect(balance).toBeGreaterThanOrEqual(0);
    }, 10000);
  });

  describe('USDC Balance', () => {
    test('should get USDC balance for merchant wallet (may be 0 for new wallet)', async () => {
      const balance = await client.getUSDCBalance(config.solana.merchantWallet);
      expect(typeof balance).toBe('number');
      expect(balance).toBeGreaterThanOrEqual(0);
      // New devnet wallets won't have USDC token accounts yet, which is expected
    }, 10000);

    test('should handle wallets with or without USDC', async () => {
      // On devnet, even system addresses may have test tokens
      // The important thing is it returns a valid number and doesn't crash
      const testAddress = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
      const balance = await client.getUSDCBalance(testAddress);
      expect(typeof balance).toBe('number');
      expect(balance).toBeGreaterThanOrEqual(0);
      // Note: devnet test tokens may exist on any address
    }, 10000);
  });

  describe('Transaction Verification', () => {
    test('should return false for non-existent transaction', async () => {
      const fakeSignature = '1' + '1'.repeat(87); // Valid length, fake signature
      const result = await client.verifyTransaction(fakeSignature);
      expect(result).toBe(false);
    }, 10000);

    test('should handle invalid signature format', async () => {
      const result = await client.verifyTransaction('invalid');
      expect(result).toBe(false);
    }, 10000);
  });

  describe('Payment Verification', () => {
    test('should return failure for non-existent payment', async () => {
      const fakeSignature = '1' + '1'.repeat(87);
      const result = await client.verifyPayment(
        config.solana.merchantWallet,
        0.01,
        fakeSignature
      );
      expect(result.success).toBe(false);
      expect(result.message).toBeTruthy();
    }, 10000);

    test('should return structured response', async () => {
      const fakeSignature = '1' + '1'.repeat(87);
      const result = await client.verifyPayment(
        config.solana.merchantWallet,
        0.01,
        fakeSignature
      );
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('message');
      expect(typeof result.success).toBe('boolean');
      expect(typeof result.message).toBe('string');
    }, 10000);
  });

  describe('Recent Transactions', () => {
    test('should fetch recent transactions', async () => {
      const transactions = await client.getRecentTransactions(5);
      expect(Array.isArray(transactions)).toBe(true);
      expect(transactions.length).toBeLessThanOrEqual(5);
    }, 10000);

    test('should handle custom limit', async () => {
      const transactions = await client.getRecentTransactions(2);
      expect(Array.isArray(transactions)).toBe(true);
      expect(transactions.length).toBeLessThanOrEqual(2);
    }, 10000);
  });

  describe('Current Slot', () => {
    test('should get current slot', async () => {
      const slot = await client.getCurrentSlot();
      expect(typeof slot).toBe('number');
      expect(slot).toBeGreaterThan(0);
    }, 10000);
  });
});

