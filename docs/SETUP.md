# Setup Guide

Comprehensive installation and configuration guide for AgentBridge.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Environment Configuration](#environment-configuration)
4. [Solana Setup](#solana-setup)
5. [API Keys](#api-keys)
6. [Verification](#verification)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

#### Node.js (v18+)

**Check if installed:**
```bash
node --version  # Should be v18.0.0 or higher
```

**Install (if needed):**
- **macOS:** `brew install node`
- **Ubuntu:** `curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs`
- **Windows:** Download from [nodejs.org](https://nodejs.org/)

#### npm (v9+)

Comes with Node.js. Verify:
```bash
npm --version  # Should be 9.0.0 or higher
```

#### Git

**Check if installed:**
```bash
git --version
```

**Install (if needed):**
- **macOS:** `brew install git` or comes with Xcode
- **Ubuntu:** `sudo apt-get install git`
- **Windows:** Download from [git-scm.com](https://git-scm.com/)

### Optional Software

#### Solana CLI

**For manual USDC payments and testing.**

**Install:**
```bash
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
```

**Or via Homebrew (macOS):**
```bash
brew install solana
```

**Verify:**
```bash
solana --version
```

#### Rust & Cargo

**For spl-token CLI (USDC operations).**

**Install Rust:**
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env
```

**Install spl-token CLI:**
```bash
cargo install spl-token-cli
```

**Verify:**
```bash
spl-token --version
```

---

## Installation

### 1. Clone Repository

```bash
git clone https://github.com/Hany-Almnaem/agentbridge.git
cd agentbridge
```

### 2. Install Dependencies

```bash
npm install
```

This installs:
- Express and middleware
- Solana web3 libraries
- MCP SDK
- Testing frameworks
- TypeScript and build tools

**Expected output:**
```
added 234 packages in 12s
```

### 3. Build TypeScript

```bash
npm run build
```

This compiles TypeScript (`src/`) to JavaScript (`dist/`).

**Expected output:**
```
Successfully compiled TypeScript
```

**Verify build:**
```bash
ls -la dist/
# Should see: server.js, mcp/, solana/, x402/, etc.
```

---

## Environment Configuration

### 1. Create Environment File

```bash
cp .env.example .env
```

### 2. Configure Required Variables

Edit `.env` with your preferred editor:

```bash
nano .env
# or
code .env
# or
vim .env
```

### Required Environment Variables

#### Solana Configuration

```bash
# Solana RPC URL
SOLANA_RPC_URL=https://api.devnet.solana.com

# Network (devnet or mainnet)
SOLANA_NETWORK=devnet

# Your merchant wallet public key (see Solana Setup below)
MERCHANT_WALLET_PUBLIC_KEY=YOUR_WALLET_ADDRESS_HERE

# USDC token mint address on devnet
USDC_MINT_DEVNET=Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr
```

#### Server Configuration

```bash
# Server port
PORT=3000

# Environment (development or production)
NODE_ENV=development

# Session expiry in minutes
SESSION_EXPIRY_MINUTES=5

# Maximum payment amount in USDC
MAX_PAYMENT_AMOUNT=10.0

# Log level (error, warn, info, debug)
LOG_LEVEL=info
```

#### Optional API Keys

```bash
# OpenWeatherMap API key (for weather endpoint)
OPENWEATHER_API_KEY=your_key_here

# NewsAPI key (for news endpoint)
NEWS_API_KEY=your_key_here

# OpenAI API key (optional, for AI completions)
OPENAI_API_KEY=your_key_here
```

---

## Solana Setup

### Option 1: Generate New Wallet (Recommended)

#### Step 1: Generate Keypair

```bash
solana-keygen new -o keypair.json
```

**Output:**
```
Generating a new keypair

For added security, enter a BIP39 passphrase

NOTE: This passphrase improves security of the recovery seed phrase...

[Press Enter if you want none]

Wrote new keypair to keypair.json
```

**⚠️ IMPORTANT:** Save the seed phrase shown! Don't commit `keypair.json` to git.

#### Step 2: Get Wallet Address

```bash
solana address -k ./keypair.json
```

**Output:**
```
Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm
```

Copy this address.

#### Step 3: Update .env

Add the address to `.env`:

```bash
MERCHANT_WALLET_PUBLIC_KEY=Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm
```

#### Step 4: Get Devnet SOL

```bash
solana airdrop 2 -k ./keypair.json --url devnet
```

**Output:**
```
Requesting airdrop of 2 SOL

Signature: 5kH8j2B3mN9xL4pQ7rS8tU1vW2yZ3...

2 SOL
```

**Verify balance:**
```bash
solana balance -k ./keypair.json --url devnet
```

#### Step 5: Create USDC Token Account

```bash
spl-token create-account Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr \
  --owner ./keypair.json \
  --url devnet
```

**Output:**
```
Creating account...

Signature: 3aB4c5D6...

Account created: FvQ8r9S0tU1vW2xY3zA4B5C6D7E8F9G0H1I2J3K4L5M6N7
```

#### Step 6: Get Devnet USDC

**Option A: Web Faucet (Recommended)**

1. Visit: https://spl-token-faucet.com/?token-name=USDC
2. Paste your wallet address
3. Select "USDC" and "Devnet"
4. Click "Request Airdrop"
5. Wait 30-60 seconds

**Option B: Find Community Faucets**

Check Solana Discord or community forums for active faucets.

**Verify USDC balance:**
```bash
npm run test:solana
```

Or:
```bash
spl-token balance Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr \
  --owner ./keypair.json \
  --url devnet
```

### Option 2: Use Existing Phantom Wallet

If you have Phantom wallet:

#### Step 1: Export Private Key

**⚠️ WARNING:** Only do this for testing wallets, never your main wallet!

1. Open Phantom
2. Go to Settings → Show Secret Recovery Phrase
3. Copy your seed phrase
4. Or export private key directly if available

#### Step 2: Import to Solana CLI

```bash
solana-keygen recover -o keypair.json
# Paste your seed phrase when prompted
```

#### Step 3: Get Address

```bash
solana address -k ./keypair.json
```

Use this in `.env` as `MERCHANT_WALLET_PUBLIC_KEY`.

---

## API Keys

### OpenWeatherMap (Weather Data)

**Free Tier:** 1,000,000 calls/month

**Setup:**

1. Visit: https://openweathermap.org/api
2. Click "Sign Up"
3. Create account and verify email
4. Go to "API keys" tab
5. Copy your API key

**⏰ Activation Time:** 10-15 minutes

**Add to .env:**
```bash
OPENWEATHER_API_KEY=your_api_key_here
```

**Test:**
```bash
# After 15 minutes
npm run debug:apis
```

### NewsAPI (News Articles)

**Free Tier:** 100 requests/day

**Setup:**

1. Visit: https://newsapi.org/
2. Click "Get API Key"
3. Sign up for free account
4. Copy API key from dashboard

**Add to .env:**
```bash
NEWS_API_KEY=your_api_key_here
```

**Test:**
```bash
npm run debug:apis
```

### OpenAI (Optional)

**Free Tier:** $5 credit for new accounts

**Setup:**

1. Visit: https://platform.openai.com/
2. Sign up for account
3. Go to "API Keys" section
4. Create new secret key
5. Copy the key (only shown once!)

**Add to .env:**
```bash
OPENAI_API_KEY=sk-...your_key_here
```

**Note:** This is optional. Weather and News APIs are sufficient for demo.

---

## Verification

### 1. Environment Check

```bash
# Verify Node.js
node --version  # v18+

# Verify npm
npm --version  # v9+

# Verify build
ls -la dist/  # Should have compiled files

# Check environment
cat .env | grep -v "^#" | grep -v "^$"  # Show non-comment lines
```

### 2. Start Server

```bash
npm run start:server
```

**Expected output:**
```
info: AgentBridge server started on port 3000
info: Solana client initialized
info: x402 Gateway initialized
info: MCP server ready
```

**Keep this terminal open.**

### 3. Test Endpoints (New Terminal)

```bash
# Test health
curl http://localhost:3000/health

# Expected: {"status":"ok","timestamp":"..."}

# Test Solana connection
curl http://localhost:3000/health/solana

# Expected: {"status":"ok","network":"devnet",...}

# Test providers
curl http://localhost:3000/api/providers/status

# Expected: List of APIs with prices
```

### 4. Run Test Suite

```bash
npm test
```

**Expected output:**
```
Test Suites: 6 passed, 6 total
Tests:       90 passed, 90 total
Snapshots:   0 total
Time:        8.123 s
```

### 5. Automated Verification

```bash
npm run verify
```

This checks:
- ✅ Environment variables
- ✅ Solana connection
- ✅ Server health
- ✅ API providers
- ✅ Payment flow
- ✅ Test suite

**Expected:** Mostly green checkmarks ✅

---

## Testing Payment Flow

### 1. Request Protected API

```bash
curl http://localhost:3000/api/test \
  -H "x-agent-id: test-agent"
```

**Expected: 402 Payment Required**
```json
{
  "error": "Payment Required",
  "payment": {
    "sessionId": "550e8400-...",
    "amount": 0.01,
    "recipient": "Dmj3r...XFCm",
    "token": "USDC",
    "network": "devnet"
  }
}
```

### 2. Make Real Payment

**If you have USDC:**
```bash
spl-transfer <recipient_address> 0.01 \
  --fund-recipient \
  --allow-unfunded-recipient \
  --url devnet
```

**Or run automated test:**
```bash
npm run test:real-payment
```

### 3. Verify Payment

```bash
curl http://localhost:3000/api/test \
  -H "x-agent-id: test-agent" \
  -H "x-payment-session: <session_id>" \
  -H "x-payment-signature: <tx_signature>"
```

**Expected: 200 OK with data**

---

## Claude Desktop Integration

### 1. Build for Claude

```bash
npm run build
```

### 2. Get Full Path

```bash
pwd
# Example: /Users/yourusername/agentbridge
```

### 3. Edit Claude Config

**macOS:**
```bash
code ~/Library/Application\ Support/Claude/claude_desktop_config.json
```

**Add this configuration:**
```json
{
  "mcpServers": {
    "agentbridge": {
      "command": "node",
      "args": [
        "/full/path/to/agentbridge/dist/mcp/server-stdio.js"
      ],
      "env": {
        "SOLANA_RPC_URL": "https://api.devnet.solana.com",
        "SOLANA_NETWORK": "devnet",
        "MERCHANT_WALLET_PUBLIC_KEY": "your_wallet_address",
        "USDC_MINT_DEVNET": "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr"
      }
    }
  }
}
```

**⚠️ Important:**
- Use FULL absolute path (no ~, no relative paths)
- No array brackets around the config
- Must point to `.js` file in `dist/`, not `.ts` in `src/`

### 4. Restart Claude Desktop

Completely quit and reopen Claude Desktop (Cmd+Q on macOS).

### 5. Test Integration

Ask Claude:
> "What MCP tools do you have access to?"

Or:
> "What APIs are available through AgentBridge?"

Claude should list AgentBridge tools.

---

## Troubleshooting

### Server Won't Start

**Problem:** `Cannot find module`

**Solution:**
```bash
npm install
npm run build
```

**Problem:** `Port 3000 already in use`

**Solution:**
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or change port in .env
echo "PORT=3001" >> .env
```

### Solana Connection Failed

**Problem:** `Connection unhealthy`

**Solution:**
```bash
# Check RPC is reachable
curl https://api.devnet.solana.com -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'

# Try alternative RPC (if main is down)
# Update .env:
SOLANA_RPC_URL=https://devnet.solana.com
```

### No USDC Balance

**Problem:** Faucet not working or balance shows 0

**Solution:**
```bash
# Check if token account exists
spl-token accounts \
  --owner ./keypair.json \
  --url devnet

# If not, create it
spl-token create-account Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr \
  --owner ./keypair.json \
  --url devnet

# Try different faucet or ask in Solana Discord
```

### API Keys Not Working

**Problem:** `401 Unauthorized` from API providers

**Solution:**
```bash
# Check keys are in .env
cat .env | grep API_KEY

# OpenWeatherMap takes 10-15 min to activate
# Wait and retry: npm run debug:apis

# Verify key directly
curl "https://api.openweathermap.org/data/2.5/weather?q=London&appid=YOUR_KEY"
```

### Tests Failing

**Problem:** Some tests fail

**Solution:**
```bash
# Clear Jest cache
npm test -- --clearCache

# Run tests individually
npm run test:unit
npm run test:integration
npm run test:e2e

# Check logs
cat logs/error.log
```

### TypeScript Errors

**Problem:** Build fails with type errors

**Solution:**
```bash
# Check for errors
npx tsc --noEmit

# Reinstall types
npm install --save-dev @types/node @types/express

# Clean and rebuild
rm -rf dist/
npm run build
```

### Claude Desktop Not Connecting

**Problem:** Claude doesn't see AgentBridge

**Solution:**
```bash
# Verify config format (must be valid JSON)
cat ~/Library/Application\ Support/Claude/claude_desktop_config.json | jq .

# Check absolute path
ls -la /full/path/to/agentbridge/dist/mcp/server-stdio.js

# Check logs
# Claude Desktop → Settings → View Logs

# Common issues:
# - Array brackets around config (remove them)
# - Relative path (use absolute)
# - .ts file instead of .js (use built .js file)
# - Server not built (run npm run build)
```

---

## Post-Setup Checklist

After completing setup:

- [ ] Server starts without errors
- [ ] Health endpoint responds
- [ ] Solana connection healthy
- [ ] At least 1 API provider configured
- [ ] Tests pass (`npm test`)
- [ ] Verification passes (`npm run verify`)
- [ ] Can generate 402 payment challenge
- [ ] Have USDC in devnet wallet
- [ ] Optional: Claude Desktop connected

**If all checked:** ✅ You're ready to use AgentBridge!

---

## Next Steps

1. **Try the Demo:**
   ```bash
   open examples/phantom-demo.html
   ```

2. **Make a Real Payment:**
   ```bash
   npm run test:real-payment
   ```

3. **Connect an AI Agent:**
   See [AI_AGENT_DEMO.md](AI_AGENT_DEMO.md)

4. **Deploy to Production:**
   See [DEPLOYMENT.md](DEPLOYMENT.md)

---

## Getting Help

If you encounter issues:

1. **Check logs:**
   ```bash
   tail -f logs/combined.log
   tail -f logs/error.log
   ```

2. **Run verification:**
   ```bash
   npm run verify
   ```

3. **Review documentation:**
   - [API Reference](API_REFERENCE.md)
   - [Architecture](ARCHITECTURE.md)
   - [Troubleshooting](TROUBLESHOOTING.md)

4. **Check GitHub Issues:**
   - Search existing issues
   - Create new issue with logs and error details

---

**Setup complete!** You're ready to build the AI economy. 🚀

