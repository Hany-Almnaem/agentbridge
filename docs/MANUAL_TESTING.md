# Manual Testing Guide for AgentBridge

This guide covers manual testing procedures for features that require real blockchain interactions and human verification.

---

## 🎯 Prerequisites

### 1. **Devnet Wallet Setup**
```bash
# Already done in Phase 1
solana address -k ./keypair.json
solana balance -k ./keypair.json

# Should have 2+ SOL
```

### 2. **Get Devnet USDC**

#### Option A: SPL Token Faucet (Recommended)
```bash
# 1. Get your wallet address
WALLET=$(solana address -k ./keypair.json)

# 2. Create USDC token account
spl-token create-account 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU

# 3. Visit a faucet:
# https://spl-token-faucet.com
# Enter your wallet address and request devnet USDC
```

#### Option B: Command Line (if available)
```bash
# Some devnet faucets allow CLI requests
curl -X POST https://api.devnet.solana.com/airdrop \
  -H "Content-Type: application/json" \
  -d '{"address":"YOUR_WALLET","amount":10}'
```

### 3. **Verify USDC Balance**
```bash
npm run test:solana
# Should show USDC balance > 0
```

---

## 🧪 Test 1: Complete Payment Flow with Real USDC

### Purpose
Verify the entire payment flow works with actual blockchain transactions.

### Steps

#### 1. Start the Server
```bash
# Terminal 1
npm run start:server
```

#### 2. Request an API (Get 402 Challenge)
```bash
# Terminal 2
curl http://localhost:3000/api/test \
  -H "x-agent-id: manual-test-agent"
```

**Expected Response:**
```json
{
  "error": "Payment Required",
  "payment": {
    "sessionId": "abc-123-...",
    "amount": 0.01,
    "recipient": "Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm",
    "token": "USDC",
    "network": "devnet"
  }
}
```

**Save the sessionId!**

#### 3. Send Real USDC Payment
```bash
# Replace with your session's recipient and amount
RECIPIENT="Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm"
AMOUNT=0.01

spl-transfer 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU \
  $AMOUNT \
  $RECIPIENT \
  --fund-recipient \
  --allow-unfunded-recipient
```

**Expected Output:**
```
Signature: 5kH8j2... (COPY THIS!)
```

#### 4. Retry API with Transaction Signature
```bash
# Replace SESSION_ID and SIGNATURE with your values
SESSION_ID="abc-123-..."
SIGNATURE="5kH8j2..."

curl http://localhost:3000/api/test \
  -H "x-agent-id: manual-test-agent" \
  -H "x-payment-session: $SESSION_ID" \
  -H "x-payment-signature: $SIGNATURE"
```

**Expected Response:**
```json
{
  "message": "Test endpoint - payment verified!",
  "data": {
    "status": "success",
    "paidAmount": 0.01,
    "timestamp": "..."
  }
}
```

#### 5. Verify Reputation Updated
```bash
curl http://localhost:3000/api/trust/reputation/manual-test-agent
```

**Expected:**
- `successfulPayments`: 1
- `trustScore`: > 50 (increased)
- `totalSpent`: 0.01

### Success Criteria
- ✅ Payment verified successfully
- ✅ API access granted (200 OK)
- ✅ Reputation score increased
- ✅ Transaction visible on Solana Explorer

---

## 🧪 Test 2: Weather API with Real Payment

### Purpose
Test real API proxy with payment.

### Steps

#### 1. Get Payment Challenge
```bash
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: weather-test"
```

**Note the:**
- Session ID
- Amount (0.02 USDC for weather)
- Recipient

#### 2. Send Payment
```bash
spl-transfer 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU \
  0.02 \
  $RECIPIENT \
  --fund-recipient \
  --allow-unfunded-recipient
```

#### 3. Retry with Signature
```bash
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: weather-test" \
  -H "x-payment-session: $SESSION_ID" \
  -H "x-payment-signature: $SIGNATURE"
```

**Expected:**
- Weather data from OpenWeatherMap
- Real API call successful
- Payment recorded in analytics

### Success Criteria
- ✅ Real weather data returned
- ✅ Payment of 0.02 USDC verified
- ✅ API provider called successfully

---

## 🧪 Test 3: Multiple Payments (Load Test)

### Purpose
Verify system handles multiple concurrent payments.

### Steps

#### 1. Create Test Script
```bash
cat > test-load.sh << 'EOF'
#!/bin/bash

for i in {1..5}; do
  echo "Agent $i: Requesting API..."
  curl http://localhost:3000/api/test \
    -H "x-agent-id: load-agent-$i" \
    -o /tmp/challenge-$i.json
  
  echo "Agent $i: Payment challenge received"
done

echo "All agents have challenges. Send payments manually."
EOF

chmod +x test-load.sh
./test-load.sh
```

#### 2. Check Each Challenge
```bash
for i in {1..5}; do
  echo "Agent $i:"
  cat /tmp/challenge-$i.json | jq '.payment.sessionId'
done
```

#### 3. Send Payments
For each agent, send USDC and retry with signature.

### Success Criteria
- ✅ All agents get unique sessions
- ✅ All payments can be verified
- ✅ No session conflicts
- ✅ Server remains stable

---

## 🧪 Test 4: Session Expiry

### Purpose
Verify expired sessions are rejected.

### Steps

#### 1. Get Payment Challenge
```bash
curl http://localhost:3000/api/test \
  -H "x-agent-id: expiry-test" > challenge.json

cat challenge.json | jq '.payment.expiresAt'
```

#### 2. Wait for Expiry
```bash
# Default expiry: 5 minutes
# Wait 6 minutes...
sleep 360
```

#### 3. Try with Valid Signature After Expiry
```bash
# Even with valid payment, should reject if session expired
curl http://localhost:3000/api/test \
  -H "x-agent-id: expiry-test" \
  -H "x-payment-session: $SESSION_ID" \
  -H "x-payment-signature: $SIGNATURE"
```

**Expected:**
```json
{
  "error": "Payment Required",
  "message": "Payment session expired"
}
```

### Success Criteria
- ✅ Expired sessions rejected
- ✅ Clear error message
- ✅ New session required

---

## 🧪 Test 5: Fraud Detection

### Purpose
Verify trust system detects suspicious behavior.

### Steps

#### 1. Make Multiple Failed Attempts
```bash
for i in {1..7}; do
  # Get challenge
  RESPONSE=$(curl -s http://localhost:3000/api/test \
    -H "x-agent-id: fraudster")
  
  SESSION=$(echo $RESPONSE | jq -r '.payment.sessionId')
  
  # Try with fake signature
  curl http://localhost:3000/api/test \
    -H "x-agent-id: fraudster" \
    -H "x-payment-session: $SESSION" \
    -H "x-payment-signature: fake-sig-$i"
  
  sleep 1
done
```

#### 2. Check Reputation
```bash
curl http://localhost:3000/api/trust/reputation/fraudster
```

**Expected:**
- `failedPayments`: 7+
- `trustScore`: < 20
- `flagged`: true

#### 3. Check Fraud Alerts
```bash
curl http://localhost:3000/api/trust/fraud-alerts
```

**Expected:**
- Alert for "fraudster" agent
- Reason: Multiple failures or high failure rate

### Success Criteria
- ✅ Agent flagged after multiple failures
- ✅ Trust score decreased significantly
- ✅ Fraud alert generated

---

## 🧪 Test 6: Phantom Wallet Integration (UI)

### Purpose
Verify the demo page works with browser wallet.

### Steps

#### 1. Open Demo
```bash
open examples/phantom-demo.html
```

#### 2. Click "Test Payment Flow"
- Should show green banner
- Payment details should stay visible
- Console shows "✅ DEMO SUCCESSFUL!"

#### 3. Try with Phantom Wallet (Optional)
If you have Phantom installed:
- Wallet should be detected
- Can see payment challenge
- Full browser integration requires @solana/web3.js

### Success Criteria
- ✅ Demo loads correctly
- ✅ Server responds with 402
- ✅ Payment details display
- ✅ Message stays visible
- ✅ Phantom detected (if installed)

---

## 🧪 Test 7: MCP Integration (AI Agents)

### Purpose
Test MCP server with AI agent client.

### Steps

#### 1. Run MCP Test
```bash
npm run test:mcp
```

#### 2. Verify Output
Should show:
- Tools discovered
- API catalog retrieved
- Payment flow tested

### Success Criteria
- ✅ MCP server responds
- ✅ Tools listed correctly
- ✅ Schemas valid
- ✅ Payment integration works

---

## 📊 Manual Testing Checklist

### Core Functionality
- [ ] Real USDC payment verifies correctly
- [ ] Weather API returns real data after payment
- [ ] News API returns real data after payment
- [ ] Multiple concurrent payments work
- [ ] Session expiry enforced

### Trust & Security
- [ ] Fraud detection triggers correctly
- [ ] Trust scores update properly
- [ ] Flagged agents identified
- [ ] Invalid signatures rejected

### Performance
- [ ] 5+ concurrent agents handled
- [ ] Payment verification < 2 seconds
- [ ] API responses < 5 seconds
- [ ] No memory leaks during testing

### User Experience
- [ ] Demo page loads quickly
- [ ] Error messages are clear
- [ ] Payment instructions accurate
- [ ] Console logs helpful

### Integration
- [ ] MCP server works with clients
- [ ] Phantom detection works
- [ ] Analytics track all events
- [ ] Health endpoints respond

---

## 🚨 Troubleshooting

### Payment Verification Fails
```bash
# Check transaction on Explorer
echo "https://explorer.solana.com/tx/$SIGNATURE?cluster=devnet"

# Verify USDC mint address
spl-token accounts

# Check merchant wallet received payment
solana balance $MERCHANT_WALLET
```

### Session Not Found
- Sessions expire after 5 minutes
- Get new challenge if expired
- Verify sessionId is correct

### USDC Balance Issues
```bash
# Check token account exists
spl-token accounts

# Create if missing
spl-token create-account 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU

# Request from faucet
# Visit: https://spl-token-faucet.com
```

---

## 📝 Test Results Template

```markdown
## Manual Test Results - [Date]

### Test 1: Real USDC Payment
- Status: ✅ PASS / ❌ FAIL
- Transaction: [signature]
- Time: [seconds]
- Notes: [any observations]

### Test 2: Weather API
- Status: ✅ PASS / ❌ FAIL
- Data quality: [good/bad]
- Response time: [seconds]
- Notes: [any observations]

### Test 3: Load Test
- Status: ✅ PASS / ❌ FAIL
- Agents tested: [number]
- All successful: [yes/no]
- Notes: [any observations]

### Test 4: Session Expiry
- Status: ✅ PASS / ❌ FAIL
- Correctly rejected: [yes/no]
- Notes: [any observations]

### Test 5: Fraud Detection
- Status: ✅ PASS / ❌ FAIL
- Agent flagged: [yes/no]
- Alert generated: [yes/no]
- Notes: [any observations]

### Test 6: Demo Page
- Status: ✅ PASS / ❌ FAIL
- UI working: [yes/no]
- Phantom detected: [yes/no]
- Notes: [any observations]

### Test 7: MCP Integration
- Status: ✅ PASS / ❌ FAIL
- Tools discovered: [number]
- Integration working: [yes/no]
- Notes: [any observations]

### Overall Assessment
- All critical tests: ✅ PASS / ❌ FAIL
- Ready for demo: [yes/no]
- Issues to fix: [list]
```

---

## 🎯 Quick Test
```bash
# 1. Quick verification
npm run verify

# 2. Make ONE real payment
# [Follow Test 1 steps]

# 3. Open demo
open examples/phantom-demo.html

# 4. Check analytics
curl http://localhost:3000/api/analytics

# 5. Verify everything tracked
curl http://localhost:3000/api/trust/stats
```

