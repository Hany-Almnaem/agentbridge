# AgentBridge

**Autonomous Payment Infrastructure for AI Agents**

AgentBridge enables AI agents to autonomously discover, pay for, and access premium APIs using blockchain micropayments. Built on Solana with the x402 payment protocol and Model Context Protocol (MCP) for seamless AI integration.

---

## Overview

AI agents need access to premium data—weather forecasts, news feeds, market analytics—but currently lack the ability to pay for these services autonomously. AgentBridge bridges this gap by providing:

- **API Discovery** via Model Context Protocol (MCP)
- **Micropayments** using Solana blockchain and USDC
- **Payment Verification** through the x402 protocol
- **Trust & Reputation** system for fraud prevention
- **Privacy-Preserving** reputation with zero-knowledge proofs

## Key Features

### 🤖 AI Agent Integration
- **MCP Server** for agent discovery and tool execution
- **5 MCP Tools** for listing APIs, checking prices, and managing payments
- **Autonomous Payment Flow** from request to verified access

### 💳 Payment Infrastructure
- **x402 Protocol** implementation with 402 Payment Required responses
- **Solana Blockchain** for fast (<1s), cheap (<$0.001) transactions
- **USDC Payments** for stable pricing
- **On-Chain Verification** of all payment transactions

### 🛡️ Trust & Security
- **Reputation Tracking** for all agents
- **Fraud Detection** with automatic flagging
- **ZK Privacy System** for anonymous reputation proofs
- **Rate Limiting** and abuse prevention

### 🌐 API Proxy Layer
- **OpenWeatherMap** integration (real-time weather data)
- **NewsAPI** integration (global news feeds)
- **Extensible Architecture** for adding more providers

### 📊 Analytics & Monitoring
- **Revenue Tracking** per API and agent
- **Usage Analytics** with detailed metrics
- **System Health** monitoring
- **Real-Time Statistics** dashboard

---

## Quick Start

### Prerequisites
- Node.js 18+
- Solana CLI
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/Hany-Almnaem/agentbridge.git
cd agentbridge

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your configuration

# Build the project
npm run build

# Start the server
npm run start:server
```

### Verify Installation

```bash
# Run automated verification
npm run verify

# Run tests
npm test

# Check server health
curl http://localhost:3000/health
```

### 🎬 Run the Complete Demo

See **ALL features** in action with real blockchain payments:

```bash
# Start the server (Terminal 1)
npm run start:server

# Run the automated demo (Terminal 2)
npm run demo
```

**What the demo shows:**
- ✅ Real USDC payments on Solana devnet
- ✅ Complete x402 payment flow (402 challenges)
- ✅ Trust & reputation building
- ✅ Fraud detection in action
- ✅ Analytics dashboard
- ✅ On-chain verification

**Duration:** ~3 minutes | **Real Data:** 100%

See [QUICK_START.md](docs/QUICK_START.md) for detailed setup instructions.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    🤖 AI AGENTS                         │
│   Claude • GPT • Custom Agents • Trading Bots          │
└────────────────────┬────────────────────────────────────┘
                     │ MCP Protocol
┌────────────────────▼────────────────────────────────────┐
│              🌉 AGENTBRIDGE SERVER                      │
│                                                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │ MCP Server  │  │ x402 Gateway│  │ API Proxy   │   │
│  └─────────────┘  └─────────────┘  └─────────────┘   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │ Trust       │  │ Analytics   │  │ ZK Privacy  │   │
│  └─────────────┘  └─────────────┘  └─────────────┘   │
└────────────┬──────────────────────┬───────────────────┘
             │                      │
        ┌────▼─────┐         ┌─────▼──────┐
        │ Solana   │         │ Premium    │
        │ Blockchain│         │ APIs       │
        └──────────┘         └────────────┘
```

See [ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed system design.

---

## Usage Example

### For AI Agents

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';

// Connect to AgentBridge
const client = new Client({ name: 'my-agent', version: '1.0.0' }, {});
await client.connect(transport);

// Discover available APIs
const apis = await client.callTool({
  name: 'list_available_apis',
  arguments: {}
});

// Call a paid API (automatic payment handling)
const weather = await client.callTool({
  name: 'call_paid_api',
  arguments: {
    apiName: 'weather',
    parameters: { city: 'London' }
  }
});
```

### For API Consumers

```bash
# 1. Request API (get payment challenge)
curl http://localhost:3000/api/premium/weather?city=London \
  -H "x-agent-id: my-agent"

# Response: 402 Payment Required with payment details

# 2. Send USDC payment on Solana
spl-transfer <recipient> <amount> --fund-recipient

# 3. Retry with payment signature
curl http://localhost:3000/api/premium/weather?city=London \
  -H "x-agent-id: my-agent" \
  -H "x-payment-signature: <tx-signature>"

# Response: 200 OK with weather data
```

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **AI Interface** | MCP | Agent discovery and interaction |
| **Payment Protocol** | x402 | Standardized API payment flow |
| **Blockchain** | Solana | Fast, cheap transaction settlement |
| **Currency** | USDC | Stable value micropayments |
| **Backend** | Node.js + TypeScript | Server logic and orchestration |
| **APIs** | OpenWeather, NewsAPI | Real-time data sources |
| **Trust** | Custom System | Fraud prevention and reputation |
| **Privacy** | ZK Proofs (concept) | Anonymous reputation verification |

---

## Documentation

- **[Quick Start Guide](docs/QUICK_START.md)** - Get up and running in 5 minutes
- **[API Reference](docs/API_REFERENCE.md)** - Complete endpoint documentation
- **[Architecture](docs/ARCHITECTURE.md)** - System design and components
- **[Setup Guide](docs/SETUP.md)** - Detailed installation and configuration
- **[Deployment Guide](docs/DEPLOYMENT.md)** - Production deployment instructions
- **[Demo Script](docs/DEMO_SCRIPT.md)** - Interactive demonstration guide

---

## Testing

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:unit          # Unit tests
npm run test:integration   # Integration tests
npm run test:e2e          # End-to-end tests

# Test with real blockchain
npm run test:real-payment  # Actual USDC transaction on devnet

# Automated verification
npm run verify            # Comprehensive system check
```

**Test Coverage**: 90+ tests, 100% passing

---

## Demo

### Interactive HTML Demo
```bash
# Start server
npm run start:server

# Open demo in browser
open examples/phantom-demo.html
```

### Real Payment Flow
```bash
# Complete end-to-end payment test
npm run test:real-payment
```

### Claude Desktop Integration
See [Claude Desktop Setup](docs/CLAUDE_DESKTOP_SETUP.md) for connecting Claude AI to AgentBridge.

---

## Use Cases

### 1. Personal AI Assistant
AI agent that autonomously:
- Checks weather before meetings
- Researches topics from news APIs
- Pays microfees per service
- **Cost**: ~$0.10/day

### 2. Research Agent
Autonomous researcher that:
- Searches multiple premium databases
- Accesses academic journals
- Compiles comprehensive reports
- **Cost**: ~$1-5/report

### 3. Trading Bot
Algorithmic trading agent that:
- Accesses real-time market data
- Gets premium analytics
- Makes autonomous decisions
- **Cost**: ~$10-50/day

### 4. Multi-Agent System
Collaborative AI agents that:
- Work together on complex tasks
- Each pays for their API needs
- Build collective reputation
- **Cost**: Scales with usage

---

## Wallet Support

AgentBridge works with **all Solana wallets**:

- ✅ **Phantom Wallet** (browser, mobile)
- ✅ **Solflare** (browser, mobile)
- ✅ **Backpack** (browser)
- ✅ **Command-line wallets** (solana-keygen)
- ✅ **Programmatic wallets** (Keypair)

The backend is wallet-agnostic and verifies payments on-chain, regardless of wallet used.

---

## Security

### Payment Verification
- All transactions verified on Solana blockchain
- Amount, recipient, and sender validation
- Invalid signatures rejected immediately

### Trust System
- Reputation tracking for all agents
- Automatic fraud detection
- Progressive trust scoring
- Agent flagging for suspicious behavior

### Rate Limiting
- Per-agent request limits
- Provider-specific rate controls
- Abuse prevention mechanisms

### Privacy
- Zero-knowledge proof concepts for anonymous reputation
- No PII storage requirements
- Transparent on-chain verification

---

## Performance

- **Transaction Speed**: < 1 second (Solana)
- **Transaction Cost**: < $0.001 per payment
- **Payment Verification**: < 2 seconds
- **API Response Time**: < 5 seconds
- **Concurrent Agents**: Tested with 10+

---

## Contributing

We welcome contributions! Please see our contributing guidelines.

### Development Setup

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests in watch mode
npm run test:watch

# Check code quality
npm run lint
npm run format
```

### Testing
- Write tests for new features
- Ensure all tests pass: `npm test`
- Run verification: `npm run verify`

---

## Roadmap

### Current (v1.0)
- ✅ MCP server implementation
- ✅ x402 payment gateway
- ✅ Solana/USDC integration
- ✅ Trust & reputation system
- ✅ API proxy layer (Weather, News)

### Near-term (v1.1)
- [ ] Additional API providers
- [ ] Enhanced analytics dashboard
- [ ] Web UI for monitoring
- [ ] Mainnet deployment

### Long-term (v2.0)
- [ ] Multi-chain support
- [ ] Advanced ZK privacy proofs
- [ ] Agent SDK for easier integration
- [ ] Marketplace for API providers

---

## Support & Resources

- **Documentation**: [docs/](docs/)
- **Issues**: [GitHub Issues](https://github.com/yourusername/agentbridge/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/agentbridge/discussions)

---

## License

MIT License - see [LICENSE](LICENSE) file for details.

---

## Acknowledgments

- **MCP Protocol:** Created by Anthropic
- **x402 Protocol:** Open standard for API micropayments
- **References:** [Coinbase x402 docs](https://docs.cdp.coinbase.com/x402/), [Solana x402 guide](https://solana.com/developers/guides/getstarted/build-a-x402-facilitator)
- **Solana Foundation** for blockchain infrastructure
- **OpenWeatherMap** and **NewsAPI** for API access

---

**Built for the AI Economy** 🚀

Enabling autonomous AI agents to discover, pay for, and consume services in a trustless, transparent, and efficient manner.

---

## Status

- **Version**: 1.0.0
- **Status**: Production Ready
- **Tests**: 90+ passing
- **Network**: Solana Devnet (Mainnet ready)
- **Code Quality**: TypeScript strict mode, zero errors
