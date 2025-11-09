# AI Agent Integration Demo

## 🤖 How AI Agents Use AgentBridge

This document explains how AI agents (like Claude, GPT, or custom agents) interact with AgentBridge to discover, pay for, and access premium APIs.

---

## 🎯 The Complete Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ STEP 1: AI Agent Wants Data                                     │
│ ────────────────────────────────────────────────────────────    │
│ User: "Claude, what's the weather in London?"                   │
│ Claude: "I need to call a weather API..."                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 2: Discover Available APIs (via MCP)                       │
│ ────────────────────────────────────────────────────────────    │
│ Claude calls: list_available_apis()                             │
│                                                                  │
│ Response:                                                        │
│   {                                                              │
│     "weather": {                                                 │
│       "name": "Weather API",                                     │
│       "price": "0.02 USDC",                                      │
│       "endpoint": "/api/premium/weather"                         │
│     },                                                           │
│     "news": {...}                                                │
│   }                                                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 3: Attempt API Call (Gets 402 Payment Required)            │
│ ────────────────────────────────────────────────────────────    │
│ Claude calls: call_paid_api("weather", {city: "London"})        │
│                                                                  │
│ Response: 402 Payment Required                                  │
│   {                                                              │
│     "error": "Payment Required",                                 │
│     "payment": {                                                 │
│       "sessionId": "abc-123-xyz",                                │
│       "amount": 0.02,                                            │
│       "recipient": "Dmj3r...XFCm",                               │
│       "token": "USDC",                                           │
│       "blockchain": "solana",                                    │
│       "network": "devnet"                                        │
│     }                                                            │
│   }                                                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 4: AI Agent Makes Payment                                  │
│ ────────────────────────────────────────────────────────────    │
│ Claude (with wallet access):                                    │
│   1. Reads payment requirements                                 │
│   2. Signs transaction: Send 0.02 USDC to merchant              │
│   3. Submits to Solana blockchain                               │
│   4. Gets transaction signature                                 │
│                                                                  │
│ Transaction: 5kH8j2...xyz123                                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 5: Retry API with Payment Proof                            │
│ ────────────────────────────────────────────────────────────    │
│ Claude retries: call_paid_api("weather", {city: "London"})      │
│   Headers:                                                       │
│     x-payment-session: abc-123-xyz                               │
│     x-payment-signature: 5kH8j2...xyz123                         │
│                                                                  │
│ AgentBridge:                                                     │
│   1. Verifies transaction on Solana ✅                           │
│   2. Checks amount matches ✅                                    │
│   3. Confirms recipient correct ✅                               │
│   4. Grants API access ✅                                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ STEP 6: Get Premium Data                                        │
│ ────────────────────────────────────────────────────────────    │
│ Response: 200 OK                                                 │
│   {                                                              │
│     "location": "London",                                        │
│     "temperature": 15,                                           │
│     "condition": "Cloudy",                                       │
│     "humidity": 80                                               │
│   }                                                              │
│                                                                  │
│ Claude to User: "The weather in London is 15°C and cloudy."     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ MCP Tools Available to AI Agents

AgentBridge exposes **5 MCP tools** that AI agents can use:

### 1. **list_available_apis**
```typescript
// Discover what APIs are available
{
  name: "list_available_apis",
  description: "List all available premium APIs with pricing",
  inputSchema: {} // No parameters needed
}

// Returns:
{
  apis: {
    weather: { name, price, endpoint, description },
    news: { name, price, endpoint, description },
    openai: { name, price, endpoint, description }
  }
}
```

### 2. **call_paid_api**
```typescript
// Call a premium API (handles payment flow automatically)
{
  name: "call_paid_api",
  description: "Call a premium API with automatic payment handling",
  inputSchema: {
    apiName: "weather" | "news" | "openai",
    parameters: { city?, topic?, prompt? }
  }
}

// Returns API data or payment challenge
```

### 3. **get_api_price**
```typescript
// Check the price before calling
{
  name: "get_api_price",
  description: "Get the price of a specific API",
  inputSchema: {
    apiName: string
  }
}

// Returns: { apiName, price, token, blockchain }
```

### 4. **check_payment_status**
```typescript
// Check if a payment session is complete
{
  name: "check_payment_status",
  description: "Check the status of a payment session",
  inputSchema: {
    sessionId: string
  }
}

// Returns: { status: "pending" | "paid" | "expired" }
```

### 5. **get_payment_instructions**
```typescript
// Get instructions for making a payment
{
  name: "get_payment_instructions",
  description: "Get detailed payment instructions",
  inputSchema: {
    sessionId: string
  }
}

// Returns: { recipient, amount, token, instructions }
```

---

## 💻 **Connect Claude Desktop to AgentBridge**

### Step 1: Start AgentBridge MCP Server
```bash
cd /Project-Path/agentbridge
npm run mcp
```

### Step 2: Configure Claude Desktop

Edit Claude Desktop config:
```bash
# macOS
code ~/Library/Application\ Support/Claude/claude_desktop_config.json

# Add this configuration:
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
        "MERCHANT_WALLET_PUBLIC_KEY": "Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm"
      }
    }
  }
}
```

### Step 3: Restart Claude Desktop

After restart, Claude will see the AgentBridge tools in the MCP panel.

### Step 4: Test in Claude

Ask Claude:
> "What APIs are available through AgentBridge?"

Claude will call `list_available_apis()` and show you the results!

---

## 🧪 **Test AI Agent Flow (Without Claude)**

You can test the MCP integration manually:

### Test 1: List APIs
```bash
npm run test:mcp
```

This simulates an AI agent:
1. Connecting to MCP server
2. Listing available tools
3. Calling APIs
4. Handling payment flow

### Test 2: Full Payment Flow
```bash
# Terminal 1: Start server
npm run start:server

# Terminal 2: Simulate AI agent
curl http://localhost:3000/api/test \
  -H "x-agent-id: claude-ai-001"

# Returns 402 with payment challenge

# AI agent would then:
# 1. Make payment on blockchain
# 2. Get transaction signature
# 3. Retry with signature
```

---

## 🤖 **Example: Custom AI Agent Code**

Here's how a custom AI agent would use AgentBridge:

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

class WeatherAgent {
  private mcpClient: Client;

  async initialize() {
    // Connect to AgentBridge MCP server
    const transport = new StdioClientTransport({
      command: 'node',
      args: ['./dist/mcp/server.js']
    });

    this.mcpClient = new Client({
      name: 'weather-agent',
      version: '1.0.0',
    }, {
      capabilities: {}
    });

    await this.mcpClient.connect(transport);
  }

  async getWeather(city: string) {
    // Step 1: Check available APIs
    const apis = await this.mcpClient.callTool({
      name: 'list_available_apis',
      arguments: {}
    });

    console.log('Available APIs:', apis);

    // Step 2: Call weather API (handles payment internally)
    const result = await this.mcpClient.callTool({
      name: 'call_paid_api',
      arguments: {
        apiName: 'weather',
        parameters: { city }
      }
    });

    if (result.status === 402) {
      // Payment required - AI would make payment here
      const payment = result.payment;
      console.log('Payment needed:', payment);

      // Make payment on blockchain...
      const signature = await this.makePayment(payment);

      // Retry with payment proof
      return await this.retryWithPayment(payment.sessionId, signature);
    }

    return result;
  }

  async makePayment(paymentInfo: any) {
    // AI agent sends USDC on Solana
    // Returns transaction signature
    // ... blockchain interaction code ...
  }
}

// Usage
const agent = new WeatherAgent();
await agent.initialize();
const weather = await agent.getWeather('London');
console.log('Weather:', weather);
```

---

## 🎬 **Demo Scenarios**

### Scenario 1: Weather Assistant
```
User → AI Agent: "What's the weather in Tokyo?"
AI Agent → AgentBridge: list_available_apis()
AgentBridge → AI Agent: {weather: 0.02 USDC, ...}
AI Agent → AgentBridge: call_paid_api("weather", {city: "Tokyo"})
AgentBridge → AI Agent: 402 Payment Required
AI Agent → Solana: Send 0.02 USDC
Solana → AI Agent: Transaction signature
AI Agent → AgentBridge: Retry with signature
AgentBridge → Solana: Verify payment ✅
AgentBridge → Weather API: Get data
Weather API → AgentBridge: {temp: 18, ...}
AgentBridge → AI Agent: Weather data
AI Agent → User: "It's 18°C in Tokyo, partly cloudy"
```

### Scenario 2: News Researcher
```
User → AI Agent: "Find me tech news"
AI Agent → AgentBridge: call_paid_api("news", {topic: "technology"})
AgentBridge → AI Agent: 402 Payment Required (0.03 USDC)
AI Agent → Makes payment → Gets news data
AI Agent → User: "Here are the top 5 tech stories..."
```

### Scenario 3: AI Assistant with Budget
```
AI Agent checks balance: 1 USDC
User requests multiple APIs
AI Agent:
  - Checks prices first (get_api_price)
  - Calculates total cost
  - Makes payments
  - Returns results
  - Tracks remaining budget
```

---

## 🌟 **Why This Is Revolutionary**

### Traditional Model:
- 🔒 APIs require API keys
- 💳 Humans manually pay subscriptions
- 🤖 AI can't autonomously access paid services
- 📊 No transparent micropayments

### AgentBridge Model:
- ✅ AI agents discover APIs via MCP
- ✅ AI agents pay per request with USDC
- ✅ Blockchain verifies every payment
- ✅ Transparent, auditable, automated
- ✅ **AI agents become autonomous economic actors!**

---

## 🎯 **Value Propositions**

### For API Providers:
- 💰 Monetize every API call
- 🔒 No API key management
- 📊 Real-time revenue tracking
- 🌍 Global payments (crypto)

### For AI Agents:
- 🤖 Access premium data autonomously
- 💸 Pay only for what you use
- 🔐 No human intervention needed
- 📈 Build reputation over time

### For Users:
- 🎯 AI agents get better data
- 💰 Transparent pricing
- 🔍 Track AI spending
- 🛡️ Trust system prevents abuse

---

## 📊 **Real-World Use Cases**

### 1. Research Assistant
AI agent that:
- Searches news APIs for latest info
- Pays per search
- Compiles comprehensive reports
- All automated, all paid for

### 2. Trading Bot
AI agent that:
- Accesses real-time market data
- Pays for premium analytics
- Makes trading decisions
- Fully autonomous

### 3. Personal Assistant
AI agent that:
- Checks weather before meetings
- Researches restaurants
- Stays updated on news
- Pays microfees for each service

### 4. Multi-Agent System
Multiple AI agents that:
- Collaborate on complex tasks
- Each pays for their API needs
- Share information
- Build collective reputation

---

## 🚀 **Testing the Full Flow**

### Manual Test (You as the Agent):
```bash
# 1. Start server
npm run start:server

# 2. Discover APIs
curl http://localhost:3000/api/providers/status

# 3. Request API
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: test-agent-001"

# 4. Get 402 with payment instructions
# 5. Make payment on blockchain
npm run test:real-payment

# 6. Retry with signature
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: test-agent-001" \
  -H "x-payment-session: SESSION_ID" \
  -H "x-payment-signature: TX_SIGNATURE"
```

### Automated Test (MCP):
```bash
npm run test:mcp
```

---

## 🎓 **Key Concepts**

### MCP (Model Context Protocol)
- Standard for AI agents to discover services
- Like "API for AI agents"
- Created by Anthropic

### x402 Payment Protocol
- Extension of HTTP 402 status code
- Standardizes payment requirements
- Works with any blockchain

### Solana + USDC
- Fast transactions (< 1 second)
- Low fees (< $0.001)
- Stable currency (USDC)
- Perfect for micropayments

### Trust & Reputation
- Tracks agent payment history
- Flags suspicious behavior
- Builds trust over time
- Enables ZK privacy proofs

---

## 📖 **Further Reading**

- MCP Specification: https://modelcontextprotocol.io/
- x402 Protocol: https://docs.cdp.coinbase.com/x402/
- Solana Documentation: https://docs.solana.com
- SPL Token Program: https://spl.solana.com/token

---

## ✅ **Success Checklist**

- [ ] Server running: `npm run start:server`
- [ ] MCP tools exposed: `npm run test:mcp`
- [ ] Payment system working: `npm run test:real-payment`
- [ ] APIs configured: `npm run test:apis`
- [ ] Demo ready: `open examples/phantom-demo.html`
- [ ] Documentation complete: ✅

---
**Next:** Connect Claude Desktop or build your own AI agent to use AgentBridge!

