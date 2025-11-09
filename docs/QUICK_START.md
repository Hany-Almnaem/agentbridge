# Quick Start Guide

Get AgentBridge running in under 5 minutes.

---

## Prerequisites

Ensure you have the following installed:

- **Node.js** 18 or higher ([download](https://nodejs.org/))
- **npm** 9 or higher (included with Node.js)
- **Git** ([download](https://git-scm.com/))
- **Solana CLI** (optional for manual payments)

---

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/agentbridge.git
cd agentbridge
```

### 2. Install Dependencies

```bash
npm install
```

This installs all required packages including:
- Express server
- Solana web3.js and SPL token libraries
- Model Context Protocol SDK
- Testing frameworks

### 3. Configure Environment

```bash
# Copy the example environment file
cp .env.example .env
```

Edit `.env` and configure the required variables:

```bash
# Solana Configuration
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_NETWORK=devnet
MERCHANT_WALLET_PUBLIC_KEY=your_wallet_address_here
USDC_MINT_DEVNET=Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr

# Server Configuration
PORT=3000
NODE_ENV=development

# Optional: API Keys (for premium features)
OPENWEATHER_API_KEY=your_key_here
NEWS_API_KEY=your_key_here
```

**Getting Your Wallet Address:**

```bash
# If you have Solana CLI installed:
solana-keygen new -o keypair.json
solana address -k ./keypair.json

# Use this address as MERCHANT_WALLET_PUBLIC_KEY
```

### 4. Build the Project

```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` directory.

### 5. Start the Server

```bash
npm run start:server
```

You should see:

```
info: AgentBridge server started on port 3000
info: Solana client initialized
info: x402 Gateway initialized
```

---

## Verification

### Test Server Health

```bash
curl http://localhost:3000/health
```

**Expected response:**
```json
{
  "status": "ok",
  "timestamp": "2025-11-08T..."
}
```

### Run Automated Verification

```bash
npm run verify
```

This checks:
- ✅ Environment variables
- ✅ Solana connection
- ✅ Server endpoints
- ✅ API providers
- ✅ Payment flow
- ✅ Test suite

**Expected output:**
```
✅ Environment Variables - All required vars set
✅ Solana Connection - Connected to devnet
✅ Server Health - Responding correctly
...
```

### Run Tests

```bash
npm test
```

**Expected output:**
```
Test Suites: 6 passed, 6 total
Tests:       90 passed, 90 total
```

---

## First Payment Flow

### 1. Request an API

```bash
curl http://localhost:3000/api/test \
  -H "x-agent-id: quick-start-agent"
```

**Response (402 Payment Required):**
```json
{
  "error": "Payment Required",
  "payment": {
    "sessionId": "abc-123-xyz",
    "amount": 0.01,
    "recipient": "Dmj3r...XFCm",
    "token": "USDC",
    "network": "devnet",
    "blockchain": "solana",
    "expiresAt": "2025-11-08T..."
  }
}
```

### 2. Get Devnet USDC

Visit: https://spl-token-faucet.com/?token-name=USDC

- Paste your wallet address
- Select "USDC" and "Devnet"
- Click "Request Airdrop"
- Wait 30-60 seconds

**Verify balance:**
```bash
npm run test:solana
```

### 3. Send Payment

```bash
# Using Solana CLI (if installed)
spl-transfer <recipient> <amount> --fund-recipient --allow-unfunded-recipient
```

**Or test the complete flow:**
```bash
npm run test:real-payment
```

This script:
- Creates a real USDC transfer
- Sends it to Solana devnet
- Verifies the transaction
- Shows the signature

### 4. Verify Payment

```bash
curl http://localhost:3000/api/test \
  -H "x-agent-id: quick-start-agent" \
  -H "x-payment-session: <session_id>" \
  -H "x-payment-signature: <tx_signature>"
```

**Response (200 OK):**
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

---

## Demo

### Interactive HTML Demo

```bash
# Make sure server is running
npm run start:server

# Open demo in browser
open examples/phantom-demo.html
```

Click "Test Payment Flow" to see:
- Server issuing 402 challenges
- Payment session creation
- x402 protocol in action

### Claude Desktop Integration

```bash
# Add to Claude Desktop config:
# ~/Library/Application Support/Claude/claude_desktop_config.json

{
  "mcpServers": {
    "agentbridge": {
      "command": "node",
      "args": ["/full/path/to/agentbridge/dist/mcp/server-stdio.js"],
      "env": {
        "SOLANA_RPC_URL": "https://api.devnet.solana.com",
        "SOLANA_NETWORK": "devnet",
        "MERCHANT_WALLET_PUBLIC_KEY": "your_address",
        "USDC_MINT_DEVNET": "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr"
      }
    }
  }
}
```

Restart Claude Desktop and ask:
> "What APIs are available through AgentBridge?"

---

## Common Commands

### Development

```bash
npm run dev              # Start in development mode
npm run build            # Compile TypeScript
npm run lint             # Check code quality
npm run format           # Format code
```

### Testing

```bash
npm test                 # Run all tests
npm run test:unit        # Unit tests only
npm run test:integration # Integration tests
npm run test:e2e         # End-to-end tests
npm run test:watch       # Watch mode
```

### Solana

```bash
npm run test:solana      # Test Solana connection
npm run test:real-payment # Real USDC payment test
npm run check-usdc       # Check USDC balance
```

### Server

```bash
npm run start:server     # Start HTTP server
npm run mcp              # Start MCP server (stdio mode)
```

### Verification

```bash
npm run verify           # Comprehensive system check
```

---

## Troubleshooting

### Server Won't Start

**Problem:** `Cannot find module` error

**Solution:**
```bash
npm install
npm run build
```

### Solana Connection Failed

**Problem:** `Connection unhealthy`

**Solution:**
```bash
# Check .env file
cat .env | grep SOLANA_RPC_URL

# Should be: https://api.devnet.solana.com

# Test connection
curl https://api.devnet.solana.com -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'
```

### No USDC Balance

**Problem:** `USDC Balance: 0`

**Solution:**
1. Visit https://spl-token-faucet.com/?token-name=USDC
2. Paste your wallet address
3. Request airdrop (devnet)
4. Wait 30-60 seconds
5. Check: `npm run test:solana`

### Payment Verification Failed

**Problem:** `Invalid signature`

**Solution:**
- Ensure you're using a real transaction signature (not mock)
- Check signature on explorer: https://explorer.solana.com/tx/YOUR_SIG?cluster=devnet
- Verify amount matches exactly
- Check session hasn't expired (5 minutes)

### API Key Not Working

**Problem:** `401 Unauthorized`

**Solution:**
- OpenWeatherMap keys take 10-15 minutes to activate
- Verify key in `.env`: `cat .env | grep API_KEY`
- Test key directly: `npm run debug:apis`
- Regenerate key if needed

---

## Next Steps

### Explore the APIs

```bash
# List available APIs
curl http://localhost:3000/api/providers/status

# Try weather API
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: test-agent"

# Try news API
curl "http://localhost:3000/api/premium/news?topic=technology" \
  -H "x-agent-id: test-agent"
```

### Check Analytics

```bash
# System statistics
curl http://localhost:3000/stats

# Analytics dashboard
curl http://localhost:3000/api/analytics

# Agent reputation
curl http://localhost:3000/api/trust/stats
```

### Connect Your AI Agent

See [AI_AGENT_DEMO.md](AI_AGENT_DEMO.md) for:
- MCP tool integration
- Custom agent examples
- Payment flow implementation

---

## What You've Built

After completing this quick start, you have:

✅ **Working AgentBridge Server**
- HTTP server on port 3000
- MCP server for AI agents
- x402 payment gateway

✅ **Solana Integration**
- Connected to devnet
- USDC payment verification
- Real blockchain transactions

✅ **API Proxy Layer**
- Weather API integration
- News API integration
- Extensible architecture

✅ **Trust & Security**
- Reputation tracking
- Fraud detection
- Analytics dashboard

---

## Documentation

- **[API Reference](API_REFERENCE.md)** - Complete endpoint docs
- **[Architecture](ARCHITECTURE.md)** - System design
- **[Setup Guide](SETUP.md)** - Detailed configuration
- **[Deployment](DEPLOYMENT.md)** - Production guide
- **[Demo Script](DEMO_SCRIPT.md)** - Interactive demo

---

## Get Help

- Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for common issues
- Review logs in `logs/combined.log`
- Run verification: `npm run verify`

---

**You're ready to build the AI economy!** 🚀

Next: Try [DEMO_SCRIPT.md](DEMO_SCRIPT.md) for an interactive demonstration.

