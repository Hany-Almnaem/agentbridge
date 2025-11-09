# Claude Desktop MCP Setup Guide

## 🎯 Connecting Claude Desktop to AgentBridge

This guide shows you how to connect Claude Desktop to your AgentBridge MCP server so Claude can autonomously discover and use your premium APIs.

---

## ⚠️ Important Notes

**Claude Desktop MCP integration is still experimental and has limitations:**

1. **No wallet access** - Claude can't make actual blockchain payments yet
2. **Discovery only** - Claude can see available APIs and prices
3. **Demo mode** - Great for showing the concept, but limited functionality
4. **Better for custom agents** - For full payment flow, build a custom agent

**Recommend:**
- ✅ Use the demo HTML page (`examples/phantom-demo.html`)
- ✅ Use the manual test scripts (`npm run test:real-payment`)
- ✅ Build a simple custom agent (see example below)
- ⚠️ Claude Desktop = nice-to-have, not critical

---

## 🔧 Setup Instructions

### Step 1: Build Your Project
```bash
cd /Users/Project-Path/Downloads/agentbridge
npm run build
```

This compiles TypeScript to JavaScript that Claude can run.

### Step 2: Verify Build
```bash
ls -la dist/mcp/server.js
# Should show: -rw-r--r-- ... dist/mcp/server.js
```

### Step 3: Copy Config 
```bash
# Config is at:
~/Library/Application Support/Claude/claude_desktop_config.json

# To view it:
cat ~/Library/Application\ Support/Claude/claude_desktop_config.json
```

### Step 4: Restart Claude Desktop
1. **Quit Claude Desktop** completely (Cmd+Q)
2. **Wait 5 seconds**
3. **Open Claude Desktop** again
4. Look for **MCP tools icon** in the interface

---

## ✅ Correct Config Format

```json
{
  "mcpServers": {
    "agentbridge": {
      "command": "node",
      "args": [
        "/Users/Project-Path/Downloads/agentbridge/dist/mcp/server.js"
      ],
      "env": {
        "SOLANA_RPC_URL": "https://api.devnet.solana.com",
        "SOLANA_NETWORK": "devnet",
        "MERCHANT_WALLET_PUBLIC_KEY": "Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm",
        "USDC_MINT_DEVNET": "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr"
      }
    }
  }
}
```

**Key Points:**
- ✅ No array brackets `[...]` around the config
- ✅ Just a plain JSON object `{...}`
- ✅ Absolute path to the compiled `.js` file
- ✅ Environment variables in `env` section

---

## ❌ Common Mistakes

### Mistake 1: Array Wrapper
```json
❌ WRONG:
[{
  "mcpServers": { ... }
}]

✅ CORRECT:
{
  "mcpServers": { ... }
}
```

### Mistake 2: TypeScript Path
```json
❌ WRONG:
"args": ["src/mcp/server.ts"]

✅ CORRECT:
"args": ["dist/mcp/server.js"]
```

### Mistake 3: Relative Path
```json
❌ WRONG:
"args": ["./dist/mcp/server.js"]

✅ CORRECT:
"args": ["/Users/Project-Path/Downloads/agentbridge/dist/mcp/server.js"]
```

### Mistake 4: Missing Build
```bash
# If you skip this, Claude can't find the file:
npm run build
```

---

## 🧪 Testing Claude Integration

### Test 1: Check if Claude Sees AgentBridge
After restarting Claude Desktop, ask:
> "What MCP servers are connected?"

Or:
> "What tools do you have access to?"

Claude should mention AgentBridge if connected successfully.

### Test 2: List Available APIs
Ask Claude:
> "What APIs are available through AgentBridge?"

Claude should call `list_available_apis()` and show you:
- Weather API (0.02 USDC)
- News API (0.03 USDC)
- OpenAI API (0.05 USDC)

### Test 3: Check API Price
Ask Claude:
> "How much does the weather API cost?"

Claude should call `get_api_price("weather")` and respond.

---

## 🐛 Troubleshooting

### Problem: Claude Desktop Freezes/Hangs

**Cause:** Invalid JSON config (usually array wrapper)

**Solution:**
```bash
# Verify your config is valid JSON:
cat ~/Library/Application\ Support/Claude/claude_desktop_config.json | jq .

# If error, replace with correct config:
cp /Users/Project-Path/Downloads/agentbridge/claude_desktop_config.json \
   ~/Library/Application\ Support/Claude/claude_desktop_config.json
```

### Problem: "MCP Server Not Found"

**Cause:** File doesn't exist or wrong path

**Solution:**
```bash
# Check file exists:
ls -la /Users/Project-Path/Downloads/agentbridge/dist/mcp/server.js

# If not found, build it:
cd /Users/Project-Path/Downloads/agentbridge
npm run build
```

### Problem: Claude Doesn't See Tools

**Cause 1:** Didn't restart Claude properly
- Solution: Quit completely (Cmd+Q), wait, reopen

**Cause 2:** MCP server crashed on startup
- Solution: Check logs (see below)

**Cause 3:** Node.js not in PATH
- Solution: Use full path to node:
  ```json
  "command": "/usr/local/bin/node"
  ```

### Problem: How to See Logs?

Claude Desktop doesn't show MCP server logs easily. To debug:

```bash
# Test the MCP server directly:
node /Users/Project-Path/Downloads/agentbridge/dist/mcp/server.js

# Or use our test script:
cd /Users/Project-Path/Downloads/agentbridge
npm run test:mcp
```

---

## 🚨 Known Limitations

### What Claude CAN Do:
✅ Discover available APIs  
✅ Check prices  
✅ See payment requirements  
✅ Understand the x402 flow  

### What Claude CANNOT Do (Yet):
❌ Make actual blockchain payments  
❌ Sign Solana transactions  
❌ Store USDC wallet keys  
❌ Complete the full payment flow  

**Why?**
- Claude Desktop doesn't have wallet integration
- No access to private keys (by design, for security)
- MCP protocol is still evolving

---

## 💡 Alternative: Build a Custom Agent

Instead of using Claude Desktop, build a simple custom agent:

```typescript
// simple-agent.ts
import { Connection, Keypair } from '@solana/web3.js';
import axios from 'axios';
import * as fs from 'fs';

const SERVER_URL = 'http://localhost:3000';
const AGENT_ID = 'my-custom-agent';

async function getWeather(city: string) {
  console.log(`🤖 Agent: Getting weather for ${city}...`);
  
  // Step 1: Try to call API
  const response1 = await axios.get(
    `${SERVER_URL}/api/premium/weather?city=${city}`,
    { 
      headers: { 'x-agent-id': AGENT_ID },
      validateStatus: () => true // Accept all status codes
    }
  );

  if (response1.status === 402) {
    console.log('💳 Agent: Payment required!');
    const payment = response1.data.payment;
    
    console.log(`💰 Agent: Need to pay ${payment.amount} USDC`);
    console.log(`📋 Agent: Session ID: ${payment.sessionId}`);
    
    // Step 2: Make payment (using your wallet)
    console.log('🔐 Agent: Loading wallet...');
    const keypair = Keypair.fromSecretKey(
      new Uint8Array(JSON.parse(fs.readFileSync('./keypair.json', 'utf-8')))
    );
    
    // Here you would:
    // 1. Create Solana transaction
    // 2. Send USDC to merchant
    // 3. Get transaction signature
    
    console.log('💸 Agent: Making payment...');
    // ... payment code ...
    
    // Step 3: Retry with signature
    const signature = 'YOUR_TX_SIGNATURE';
    const response2 = await axios.get(
      `${SERVER_URL}/api/premium/weather?city=${city}`,
      {
        headers: {
          'x-agent-id': AGENT_ID,
          'x-payment-session': payment.sessionId,
          'x-payment-signature': signature
        }
      }
    );
    
    console.log('✅ Agent: Got weather data!');
    console.log(response2.data);
    return response2.data;
  }
  
  return response1.data;
}

// Run it
getWeather('Tokyo').catch(console.error);
```

Run it:
```bash
# Start server first
npm run start:server

# In another terminal
ts-node simple-agent.ts
```

---

## ✅ Quick Setup Checklist

- [x] Build project: `npm run build`
- [x] Config copied to Claude Desktop
- [x] Config format correct (no array wrapper)
- [ ] Restart Claude Desktop
- [ ] Test: Ask Claude about available tools
- [ ] If working: Great!

---

**Remember: Claude Desktop MCP is a bonus feature, not required for success!** ✅

