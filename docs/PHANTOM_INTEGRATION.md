# Phantom Wallet Integration Guide

## Overview

AgentBridge fully supports payments from Phantom Wallet. Users can connect their Phantom wallet and send USDC payments to access premium APIs.

## How It Works

### Backend (AgentBridge Server)
✅ **Already Implemented** - No additional code needed!

AgentBridge verifies transactions from ANY Solana wallet, including:
- Phantom Wallet
- Solflare
- Backpack
- Command-line wallets
- Programmatic wallets

### Frontend (User/Agent Side)

Users make payments using Phantom Wallet in 3 steps:

#### Step 1: Get Payment Challenge
```typescript
// Agent requests a paid API
const response = await fetch('http://localhost:3000/api/premium/weather?city=NYC', {
  headers: {
    'x-agent-id': 'my-agent-123'
  }
});

// Receives 402 Payment Required
const challenge = await response.json();
/*
{
  "payment": {
    "sessionId": "abc-123",
    "amount": 0.01,
    "recipient": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    "token": "USDC"
  }
}
*/
```

#### Step 2: Send Payment via Phantom
```typescript
// Using Phantom Wallet (browser)
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { createTransferInstruction, getAssociatedTokenAddress } from '@solana/spl-token';

async function payWithPhantom(challenge) {
  // Connect to Phantom
  const provider = window.solana;
  await provider.connect();
  
  const connection = new Connection('https://api.devnet.solana.com');
  const usdcMint = new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU');
  
  // Get token accounts
  const fromTokenAccount = await getAssociatedTokenAddress(
    usdcMint,
    provider.publicKey
  );
  
  const toTokenAccount = await getAssociatedTokenAddress(
    usdcMint,
    new PublicKey(challenge.payment.recipient)
  );
  
  // Create transfer instruction
  const transaction = new Transaction().add(
    createTransferInstruction(
      fromTokenAccount,
      toTokenAccount,
      provider.publicKey,
      challenge.payment.amount * 1e6, // USDC has 6 decimals
      [],
      TOKEN_PROGRAM_ID
    )
  );
  
  // Sign and send with Phantom
  transaction.feePayer = provider.publicKey;
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  
  const signed = await provider.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());
  
  return signature;
}
```

#### Step 3: Retry API Call with Proof
```typescript
// Retry with payment proof
const result = await fetch('http://localhost:3000/api/premium/weather?city=NYC', {
  headers: {
    'x-agent-id': 'my-agent-123',
    'x-payment-session': challenge.payment.sessionId,
    'x-payment-signature': signature
  }
});

// Success! Receive API data
const data = await result.json();
```

## Command-Line Payment (For Testing)

Users can also pay using Solana CLI:

```bash
# 1. Get payment challenge from server
curl "http://localhost:3000/api/premium/weather?city=NYC"

# 2. Send USDC payment
spl-transfer --fund-recipient \
  4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU \
  0.01 \
  7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU \
  --allow-unfunded-recipient

# 3. Retry with signature
curl "http://localhost:3000/api/premium/weather?city=NYC" \
  -H "x-payment-session: SESSION_ID" \
  -H "x-payment-signature: TRANSACTION_SIGNATURE"
```

## Mobile App Integration

For mobile apps using Phantom Mobile:

```typescript
import { transact } from '@solana-mobile/mobile-wallet-adapter';

async function payWithPhantomMobile(challenge) {
  const signature = await transact(async (wallet) => {
    // Create USDC transfer transaction
    const transaction = createUSDCTransfer(
      challenge.payment.recipient,
      challenge.payment.amount
    );
    
    // Sign with Phantom Mobile
    return await wallet.signAndSendTransactions({
      transactions: [transaction]
    });
  });
  
  return signature;
}
```

## Best Practices

### For Users
1. **Keep USDC Ready**: Ensure your Phantom wallet has USDC on devnet/mainnet
2. **Check Network**: Make sure Phantom is on the correct network (devnet for testing)
3. **Wait for Confirmation**: Payments confirm in ~400ms on Solana
4. **Save Signatures**: Keep transaction signatures for records

### For Developers
1. **Test on Devnet First**: Always test with devnet USDC
2. **Handle Failures**: Implement retry logic for failed transactions
3. **Show Progress**: Display payment status to users
4. **Verify Amounts**: Always check payment amounts match

## Testing

### Get Devnet USDC
```bash
# Install spl-token CLI
cargo install spl-token-cli

# Create USDC token account
spl-token create-account 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU

# Request airdrop (devnet only)
# Use a faucet like: https://spl-token-faucet.com
```

### Test Payment Flow
1. Start AgentBridge server: `npm run start:server`
2. Request a paid API (get 402 response)
3. Send USDC payment via Phantom
4. Retry API call with signature
5. Verify payment in Solana Explorer

## Phantom Wallet Resources

- **Website**: https://phantom.app
- **Documentation**: https://docs.phantom.app
- **Developer Guide**: https://phantom.app/developer
- **Support**: https://help.phantom.app

## Security Notes

⚠️ **Important Security Considerations:**

1. **Never Share Private Keys**: Phantom never asks for your seed phrase
2. **Verify Recipients**: Always check the recipient address before sending
3. **Test Small Amounts**: Start with small payments on devnet
4. **Use Hardware Wallets**: For large amounts, use Ledger integration
5. **Check Network**: Ensure you're on the right network (devnet/mainnet)

## Troubleshooting

### "Insufficient Funds"
- Check your USDC balance in Phantom
- Make sure you're on the correct network
- Get devnet USDC from a faucet

### "Transaction Failed"
- Wait a few seconds and retry
- Check Solana network status
- Verify recipient address is correct

### "Payment Not Verified"
- Wait for transaction confirmation (~400ms)
- Check transaction signature is correct
- Verify you're using the right session ID

## Integration Features

✅ **AgentBridge + Phantom Integration**

This integration provides comprehensive wallet support:

1. ✅ **Phantom Wallet Support**: Full integration with Phantom
2. ✅ **USDC Payments**: Uses USDC (stablecoin) for micropayments
3. ✅ **Solana Network**: Fast, cheap transactions on Solana
4. ✅ **Production Ready**: Real wallet integration, not mocked
5. ✅ **Well Documented**: Complete integration guide

---

**Built with the Solana x402 Protocol**

