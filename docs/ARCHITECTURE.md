# Architecture

System design and technical implementation of AgentBridge.

---

## System Overview

AgentBridge is a payment gateway that enables AI agents to autonomously pay for and access premium APIs using blockchain micropayments. The system combines multiple protocols and technologies to create a seamless, secure, and scalable infrastructure.

```
┌─────────────────────────────────────────────────────────────┐
│                    🤖 AI AGENTS LAYER                       │
│   Claude • GPT-4 • Custom Agents • Trading Bots            │
└────────────────────┬────────────────────────────────────────┘
                     │ MCP Protocol (Discovery & Tools)
                     │
┌────────────────────▼────────────────────────────────────────┐
│              🌉 AGENTBRIDGE CORE                            │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          MCP Server (Model Context Protocol)         │  │
│  │  • Tool Discovery  • Input Validation  • Routing    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          x402 Payment Gateway                        │  │
│  │  • Challenge Generation  • Session Management       │  │
│  │  • Payment Verification  • On-chain Validation      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          API Proxy Layer                             │  │
│  │  • Request Routing  • Rate Limiting  • Caching      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          Trust & Reputation System                   │  │
│  │  • Agent Scoring  • Fraud Detection  • ZK Privacy   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          Analytics & Monitoring                      │  │
│  │  • Usage Tracking  • Revenue Analytics  • Logging   │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────┬──────────────────────┬─────────────────────────┘
             │                      │
        ┌────▼─────┐         ┌─────▼──────┐
        │ Solana   │         │ Premium    │
        │ Blockchain│         │ APIs       │
        │          │         │            │
        │ • USDC   │         │ • Weather  │
        │ • Fast   │         │ • News     │
        │ • Cheap  │         │ • OpenAI   │
        └──────────┘         └────────────┘
```

---

## Core Components

### 1. MCP Server

**Purpose:** AI agent discovery and interaction interface

**Technology:** `@modelcontextprotocol/sdk`

**Responsibilities:**
- Expose 5 tools for agent interaction
- Handle tool invocation requests
- Validate input schemas
- Route requests to appropriate handlers

**Key Files:**
- `src/mcp/server.ts` - Main MCP server implementation
- `src/mcp/server-stdio.ts` - Claude Desktop integration
- `src/mcp/tools.ts` - Tool definitions and schemas

**Communication Protocol:**
- **Transport:** stdio (standard input/output)
- **Format:** JSON-RPC 2.0
- **Initialization:** Handshake with protocol version negotiation

**Example Tool:**
```typescript
{
  name: "list_available_apis",
  description: "List all available premium APIs with pricing",
  inputSchema: {
    type: "object",
    properties: {}
  }
}
```

---

### 2. x402 Payment Gateway

**Purpose:** Standardized payment protocol for API access

**Protocol:** x402 (HTTP 402 Payment Required extension)

**Responsibilities:**
- Generate payment challenges
- Create and manage payment sessions
- Verify transactions on Solana blockchain
- Grant API access after payment confirmation

**Key Files:**
- `src/x402/gateway.ts` - Payment gateway implementation
- `src/x402/middleware.ts` - Express middleware for protection
- `src/x402/types.ts` - Payment session and challenge types

**Payment Flow:**

```
┌─────────┐
│ Agent   │
│ Request │
└────┬────┘
     │
     ▼
┌─────────────────┐
│ Check Payment   │
│ Status          │
└────┬────┬───────┘
     │    │
   No│    │Yes
     │    │
     ▼    ▼
┌────────┐  ┌────────┐
│ Return │  │ Return │
│ 402    │  │ API    │
│ + Info │  │ Data   │
└────────┘  └────────┘
```

**Session Management:**
- Sessions stored in-memory (HashMap)
- Unique UUIDs for session identification
- 5-minute expiry for security
- State transitions: pending → paid → expired/failed

**Payment Verification:**
1. Extract transaction signature from headers
2. Fetch transaction from Solana blockchain
3. Verify transaction success
4. Validate recipient address
5. Validate payment amount (within 1% tolerance)
6. Validate sender matches agent's claimed address
7. Mark session as paid

---

### 3. Solana Client

**Purpose:** Blockchain interaction and payment verification

**Technology:** `@solana/web3.js`, `@solana/spl-token`

**Responsibilities:**
- Connect to Solana RPC
- Query account balances (SOL and USDC)
- Fetch and verify transactions
- Interact with SPL Token Program

**Key Files:**
- `src/solana/client.ts` - Solana client implementation

**Features:**
- Connection health monitoring
- Transaction parsing and validation
- SPL token account handling
- Error recovery and retry logic

**Transaction Verification Process:**
```typescript
1. getTransaction(signature) → Fetch from blockchain
2. Check transaction.meta.err === null → Success?
3. Parse transaction instructions → Find token transfer
4. Validate transfer details:
   - Token mint = USDC
   - Recipient = merchant wallet
   - Amount matches expected
   - Sender matches claimed
```

---

### 4. API Proxy Layer

**Purpose:** Route requests to premium API providers

**Responsibilities:**
- Abstract API provider implementations
- Handle rate limiting per provider
- Manage API keys securely
- Provide health checks for providers

**Key Files:**
- `src/proxy/router.ts` - Main routing logic
- `src/proxy/base-provider.ts` - Abstract provider class
- `src/proxy/weather-provider.ts` - OpenWeatherMap integration
- `src/proxy/news-provider.ts` - NewsAPI integration
- `src/proxy/openai-provider.ts` - OpenAI integration

**Provider Architecture:**
```typescript
abstract class BaseProvider {
  abstract name: string;
  abstract baseUrl: string;
  abstract rateLimit: { requests: number; window: number };
  
  abstract callAPI(params: any): Promise<any>;
  abstract healthCheck(): Promise<boolean>;
  
  // Common functionality
  protected handleRateLimit() { }
  protected handleError() { }
  protected logRequest() { }
}
```

**Rate Limiting:**
- Token bucket algorithm
- Per-provider limits
- Configurable windows (per minute/hour/day)
- Graceful degradation on limit exceeded

---

### 5. Trust & Reputation System

**Purpose:** Track agent behavior and prevent fraud

**Responsibilities:**
- Maintain reputation scores for all agents
- Detect fraudulent patterns
- Flag suspicious agents
- Provide privacy-preserving reputation proofs

**Key Files:**
- `src/trust/reputation.ts` - Reputation tracking
- `src/trust/zk-privacy.ts` - Zero-knowledge privacy (concept)
- `src/trust/types.ts` - Trust-related types

**Reputation Score Calculation:**
```typescript
trustScore = baseScore + successBonus - failurePenalty

where:
  baseScore = 50
  successBonus = min(successfulPayments * 2, 40)
  failurePenalty = failedPayments * 5
  
  final score clamped to [0, 100]
```

**Risk Levels:**
- **Low**: Score > 70 (trusted agent)
- **Medium**: Score 30-70 (normal agent)
- **High**: Score < 30 (suspicious)
- **Critical**: Flagged by fraud detection

**Fraud Detection Patterns:**
- Multiple rapid failed payments (>5 in short time)
- Low success rate (<30%)
- Suspicious transaction patterns
- Session manipulation attempts

**ZK Privacy (Conceptual):**
- Agents can generate proofs of reputation
- Proofs don't reveal transaction history
- Verifiers can confirm trustworthiness anonymously
- Currently demonstration only (placeholder implementation)

---

### 6. Analytics System

**Purpose:** Track usage and revenue metrics

**Responsibilities:**
- Record all payment events
- Aggregate revenue by provider and agent
- Track API usage patterns
- Monitor system health

**Key Files:**
- `src/trust/analytics.ts` - Analytics implementation

**Metrics Collected:**
- Total revenue (lifetime and daily)
- Payments per provider
- Unique agent count
- Popular endpoints
- Top-spending agents
- System uptime and response times
- Error rates

---

## Data Flow

### Complete Request Flow

```
1. Agent Discovery
   │
   ├─→ MCP Client calls list_available_apis()
   │   └─→ MCP Server returns API catalog
   │
2. API Request (Unpaid)
   │
   ├─→ HTTP GET /api/premium/weather?city=London
   │   ├─→ x402 Middleware intercepts
   │   ├─→ Check payment status (not found)
   │   ├─→ Gateway generates payment challenge
   │   ├─→ Create session with UUID
   │   └─→ Return 402 + payment details
   │
3. Payment Execution (Off-chain)
   │
   ├─→ Agent sends USDC on Solana
   │   ├─→ Creates SPL token transfer
   │   ├─→ Signs transaction
   │   └─→ Submits to blockchain
   │
4. API Request (With Payment)
   │
   ├─→ HTTP GET /api/premium/weather?city=London
   │   + Headers: x-payment-session, x-payment-signature
   │   ├─→ x402 Middleware intercepts
   │   ├─→ Find session by ID
   │   ├─→ Verify transaction on Solana
   │   │   ├─→ Fetch transaction
   │   │   ├─→ Check success
   │   │   ├─→ Validate amount
   │   │   ├─→ Validate recipient
   │   │   └─→ Validate sender
   │   ├─→ Mark session as paid
   │   ├─→ Update agent reputation (+)
   │   ├─→ Record analytics
   │   ├─→ Call API proxy
   │   │   ├─→ Route to Weather Provider
   │   │   ├─→ Call OpenWeatherMap API
   │   │   └─→ Return weather data
   │   └─→ Return 200 + API data
```

---

## Technology Stack

### Backend Framework
- **Node.js** 18+
- **TypeScript** 5.x (strict mode)
- **Express.js** 5.x

**Why:** Mature ecosystem, excellent async support, TypeScript for type safety

### Blockchain
- **Solana** devnet/mainnet
- **@solana/web3.js** 1.98+
- **@solana/spl-token** 0.4+
- **USDC** SPL token

**Why:** 
- Fast: <1 second confirmations
- Cheap: <$0.001 transaction fees
- Scalable: 65,000 TPS
- Stable: USDC for predictable pricing

### AI Agent Protocol
- **@modelcontextprotocol/sdk** 1.21+

**Why:** Standard protocol created by Anthropic, growing ecosystem

### Testing
- **Jest** 30.x
- **Supertest** 7.x
- **ts-jest** 29.x

**Why:** Industry standard, excellent TypeScript support

### Utilities
- **Winston** - Structured logging
- **Axios** - HTTP client
- **UUID** - Unique identifiers
- **dotenv** - Environment configuration

---

## Design Patterns

### 1. Middleware Pattern

x402 protection implemented as Express middleware:

```typescript
export function requirePayment(price: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Check payment status
    // If not paid: return 402
    // If paid: call next()
  };
}
```

**Benefits:**
- Reusable across endpoints
- Clean separation of concerns
- Easy to test independently

### 2. Provider Pattern

API providers inherit from abstract base:

```typescript
abstract class BaseProvider {
  abstract callAPI(params: any): Promise<any>;
  // Common rate limiting, error handling, logging
}

class WeatherProvider extends BaseProvider {
  callAPI(params: { city: string }) {
    // Weather-specific implementation
  }
}
```

**Benefits:**
- Consistent interface
- Shared functionality
- Easy to add new providers

### 3. Gateway Pattern

x402 Gateway centralizes payment logic:

```typescript
class X402Gateway {
  createChallenge(agentId, amount) { }
  verifyPayment(sessionId, signature) { }
  getSession(sessionId) { }
}
```

**Benefits:**
- Single source of truth for payments
- Testable independently
- Encapsulated state management

### 4. Client Pattern

Solana Client encapsulates blockchain interaction:

```typescript
class SolanaClient {
  connect() { }
  getBalance() { }
  verifyTransaction() { }
  verifyPayment() { }
}
```

**Benefits:**
- Abstracts Solana complexity
- Easy to mock for testing
- Handles connection management

---

## Security

### Payment Security

1. **Transaction Verification**
   - All payments verified on-chain
   - No off-chain payment records trusted
   - Solana provides immutable audit trail

2. **Session Security**
   - UUID-based session IDs (collision-resistant)
   - 5-minute expiry (prevents replay)
   - One-time use (session marked paid)

3. **Amount Validation**
   - Exact amount matching (within 1% for precision)
   - Prevents underpayment attacks
   - Overpayment accepted but noted

### API Security

1. **Agent Identification**
   - Required for all requests
   - Tracked across sessions
   - Reputation-based access control

2. **Rate Limiting**
   - Per-agent limits
   - Per-provider limits
   - Prevents abuse and DoS

3. **Input Validation**
   - All inputs validated against schemas
   - TypeScript compile-time checks
   - Runtime validation for external inputs

### Infrastructure Security

1. **Environment Variables**
   - Sensitive data in `.env` (not committed)
   - Validation on startup
   - Fail-fast if missing

2. **Logging**
   - Structured logs with Winston
   - No sensitive data logged
   - Separate error and combined logs

3. **CORS**
   - Configurable origins
   - Development: permissive
   - Production: restrictive

---

## Scalability

### Horizontal Scaling

**Stateless Design:**
- No server-side session storage required for HTTP
- Payment sessions can be moved to Redis/database
- Multiple instances can run behind load balancer

**Recommendation for Production:**
```
Load Balancer (nginx)
    │
    ├─→ AgentBridge Instance 1 ──┐
    ├─→ AgentBridge Instance 2 ──┤
    └─→ AgentBridge Instance N ──┘
                │
        Shared Redis (Sessions)
                │
           Shared DB (Analytics)
```

### Vertical Scaling

**Current Limits (single instance):**
- 1000+ requests/minute
- 100+ concurrent agents
- Tested on 2 CPU, 4GB RAM

**Bottlenecks:**
- Solana RPC calls (can be cached)
- External API calls (rate-limited)
- In-memory session storage (move to Redis)

### Performance Optimizations

1. **Caching**
   - Cache Solana RPC responses (short TTL)
   - Cache API provider health checks
   - Cache agent reputation scores

2. **Connection Pooling**
   - HTTP keep-alive for API providers
   - Solana websocket for real-time updates
   - Database connection pools

3. **Async Operations**
   - Non-blocking I/O throughout
   - Parallel API health checks
   - Background analytics processing

---

## Error Handling

### Error Types

1. **Client Errors (4xx)**
   - Missing parameters
   - Invalid formats
   - Session not found
   - Payment required

2. **Server Errors (5xx)**
   - Solana RPC failures
   - API provider outages
   - Database errors
   - Unexpected exceptions

### Error Recovery

```typescript
try {
  const tx = await solanaClient.getTransaction(signature);
} catch (error) {
  logger.error('Solana RPC error', { error, signature });
  
  // Retry logic
  if (isRetryable(error)) {
    await sleep(exponentialBackoff(attempt));
    return retry();
  }
  
  // Graceful degradation
  return { success: false, message: 'Blockchain unavailable' };
}
```

**Strategies:**
- Exponential backoff for transient errors
- Circuit breakers for failing dependencies
- Graceful degradation when possible
- Detailed logging for debugging

---

## Monitoring & Observability

### Logging

**Levels:**
- **error**: Critical failures requiring attention
- **warn**: Degraded functionality
- **info**: Normal operations
- **debug**: Detailed diagnostic information

**Structured Format:**
```json
{
  "level": "info",
  "message": "Payment verified",
  "timestamp": "2025-11-08T12:34:56.789Z",
  "agentId": "weather-bot",
  "sessionId": "550e8400-...",
  "amount": 0.02,
  "signature": "5kH8j2B3..."
}
```

### Metrics

**Key Metrics:**
- Request rate (per endpoint)
- Error rate (overall and per endpoint)
- Payment success rate
- Average response time
- Solana RPC latency
- API provider latency

**Recommended Tools:**
- Prometheus (metrics collection)
- Grafana (visualization)
- ELK Stack (log aggregation)

### Health Checks

**Endpoints:**
- `/health` - Basic server health
- `/health/solana` - Blockchain connectivity
- `/api/providers/health` - API provider status

**Monitoring:**
- Set up uptime monitoring (Pingdom, UptimeRobot)
- Alert on health check failures
- Monitor Solana RPC endpoint status

---

## Testing Strategy

### Unit Tests (64 tests)

**Coverage:**
- Utility functions (logger, config)
- Solana client methods
- x402 gateway logic
- MCP server tools

**Approach:**
- Test pure functions
- Mock external dependencies sparingly
- Use real Solana devnet where possible

### Integration Tests (21 tests)

**Coverage:**
- HTTP endpoint responses
- x402 middleware behavior
- API proxy routing
- Trust system integration

**Approach:**
- Test against running server
- Use supertest for HTTP assertions
- Real database/cache if used

### E2E Tests (6 tests)

**Coverage:**
- Complete payment flows
- Multi-agent scenarios
- Session expiry handling
- Fraud detection triggers

**Approach:**
- Full system integration
- Real Solana transactions
- Minimal mocking

### Manual Tests

**Critical Flows:**
- Real USDC payment on devnet
- Claude Desktop integration
- Phantom wallet compatibility
- API provider health

---

## Future Enhancements

### Near-term (v1.1)

1. **Persistent Sessions**
   - Move from in-memory to Redis
   - Enables multi-instance deployment
   - Session recovery after restarts

2. **Enhanced Analytics**
   - Time-series data
   - Grafana dashboards
   - Real-time metrics

3. **Additional Providers**
   - More API integrations
   - Provider marketplace
   - Custom provider plugins

### Long-term (v2.0)

1. **Multi-chain Support**
   - Ethereum Layer 2s
   - Other fast chains
   - Cross-chain bridges

2. **Advanced ZK Privacy**
   - Real zero-knowledge proof implementation
   - Anonymous reputation verification
   - Privacy-preserving analytics

3. **Agent SDK**
   - JavaScript/TypeScript library
   - Python library
   - Simplified integration

4. **Decentralized Architecture**
   - Distributed session storage
   - Peer-to-peer discovery
   - DAO governance

---

## Development Guidelines

### Code Style

- **TypeScript strict mode** - No `any` types
- **Functional where possible** - Immutability preferred
- **Async/await** - No callback hell
- **Error handling** - Never swallow errors
- **Logging** - Log all important operations

### Testing Requirements

- All new features require tests
- Maintain >80% coverage
- Integration tests for APIs
- E2E tests for critical flows

### Documentation

- JSDoc for complex functions
- README for new modules
- Update API docs for endpoints
- Architecture docs for major changes

---

## Deployment Architecture

### Development

```
Developer Machine
└─→ npm run dev
    ├─→ AgentBridge Server (localhost:3000)
    ├─→ Solana Devnet (api.devnet.solana.com)
    └─→ External APIs (free tiers)
```

### Production (Recommended)

```
Internet
└─→ Load Balancer (SSL termination)
    └─→ AgentBridge Instances (3+)
        ├─→ Redis (sessions, cache)
        ├─→ PostgreSQL (analytics, optional)
        ├─→ Solana Mainnet (RPC provider)
        └─→ External APIs
```

---

## Conclusion

AgentBridge combines modern protocols (MCP, x402), blockchain technology (Solana, USDC), and robust software engineering practices to create a production-ready payment gateway for AI agents.

The architecture is:
- **Modular**: Components can be developed and tested independently
- **Scalable**: Horizontal scaling via stateless design
- **Secure**: Payment verification on-chain, comprehensive error handling
- **Observable**: Structured logging and health checks throughout
- **Maintainable**: TypeScript strict mode, extensive tests, clear patterns

---

**Last Updated:** November 8, 2025  
**Version:** 1.0.0

