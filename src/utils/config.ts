import dotenv from 'dotenv';

dotenv.config();

export const config = {
  solana: {
    rpcUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
    network: process.env.SOLANA_NETWORK || 'devnet',
    merchantWallet: process.env.MERCHANT_WALLET_PUBLIC_KEY || '',
    usdcMint: process.env.USDC_MINT_DEVNET || '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  },
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  payment: {
    sessionExpiryMinutes: parseInt(process.env.SESSION_EXPIRY_MINUTES || '5', 10),
    maxPaymentAmount: parseFloat(process.env.MAX_PAYMENT_AMOUNT_USDC || '10'),
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};

export function validateConfig(): boolean {
  const required = [
    'SOLANA_RPC_URL',
    'MERCHANT_WALLET_PUBLIC_KEY',
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    console.error('Missing required environment variables:', missing);
    return false;
  }

  return true;
}

