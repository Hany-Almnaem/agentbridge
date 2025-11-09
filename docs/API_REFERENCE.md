# API Reference

Complete endpoint documentation for AgentBridge server.

---

## Base URL

```
http://localhost:3000
```

For production, replace with your deployed domain.

---

## Authentication

### Agent Identification

All requests to protected endpoints require an agent identifier:

```
Header: x-agent-id: <your-agent-id>
```

**Example:**
```bash
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: my-weather-bot"
```

### Payment Proof

After making a payment, include the session and signature:

```
Header: x-payment-session: <session-id>
Header: x-payment-signature: <solana-tx-signature>
```

---

## HTTP Status Codes

| Code | Meaning | When |
|------|---------|------|
| **200** | OK | Successful request |
| **402** | Payment Required | Payment needed for resource |
| **400** | Bad Request | Invalid parameters |
| **404** | Not Found | Endpoint doesn't exist |
| **500** | Internal Server Error | Server error occurred |

---

## Health & Status Endpoints

### GET /health

Server health check.

**Request:**
```bash
curl http://localhost:3000/health
```

**Response: 200 OK**
```json
{
  "status": "ok",
  "timestamp": "2025-11-08T12:34:56.789Z"
}
```

**Fields:**
- `status` (string): "ok" if healthy
- `timestamp` (string): ISO 8601 timestamp

---

### GET /health/solana

Solana blockchain connection health.

**Request:**
```bash
curl http://localhost:3000/health/solana
```

**Response: 200 OK**
```json
{
  "status": "ok",
  "network": "devnet",
  "slot": 245678901,
  "blockHeight": 234567890,
  "merchantWallet": "Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm",
  "solBalance": 1.5,
  "usdcBalance": 100.25
}
```

**Fields:**
- `status` (string): Connection status
- `network` (string): "devnet" or "mainnet"
- `slot` (number): Current Solana slot
- `blockHeight` (number): Current block height
- `merchantWallet` (string): Merchant wallet address
- `solBalance` (number): SOL balance
- `usdcBalance` (number): USDC balance

---

### GET /stats

Gateway statistics.

**Request:**
```bash
curl http://localhost:3000/stats
```

**Response: 200 OK**
```json
{
  "totalSessions": 150,
  "pendingSessions": 5,
  "paidSessions": 140,
  "failedSessions": 5,
  "totalRevenue": 2.85
}
```

**Fields:**
- `totalSessions` (number): Total payment sessions created
- `pendingSessions` (number): Active unpaid sessions
- `paidSessions` (number): Successfully paid sessions
- `failedSessions` (number): Failed payment attempts
- `totalRevenue` (number): Total USDC revenue

---

## API Provider Endpoints

### GET /api/providers/status

List all API providers and their configuration status.

**Request:**
```bash
curl http://localhost:3000/api/providers/status
```

**Response: 200 OK**
```json
{
  "providers": {
    "weather": {
      "name": "Weather API",
      "enabled": true,
      "configured": true,
      "price": 0.02,
      "currency": "USDC",
      "endpoint": "/api/premium/weather"
    },
    "news": {
      "name": "News API",
      "enabled": true,
      "configured": true,
      "price": 0.03,
      "currency": "USDC",
      "endpoint": "/api/premium/news"
    },
    "openai": {
      "name": "OpenAI API",
      "enabled": false,
      "configured": false,
      "price": 0.05,
      "currency": "USDC",
      "endpoint": "/api/premium/ai"
    }
  },
  "status": "healthy"
}
```

---

### GET /api/providers/health

Health check for all API providers (makes actual API calls).

**Request:**
```bash
curl http://localhost:3000/api/providers/health
```

**Response: 200 OK**
```json
{
  "weather": {
    "healthy": true,
    "responseTime": 245,
    "lastCheck": "2025-11-08T12:34:56.789Z"
  },
  "news": {
    "healthy": true,
    "responseTime": 312,
    "lastCheck": "2025-11-08T12:34:56.789Z"
  },
  "openai": {
    "healthy": false,
    "error": "Not configured",
    "lastCheck": "2025-11-08T12:34:56.789Z"
  }
}
```

---

## Premium API Endpoints

All premium endpoints require payment. First request returns 402, subsequent request with valid payment returns data.

### GET /api/test

Test endpoint for payment flow testing.

**Price:** 0.01 USDC

**Request (without payment):**
```bash
curl http://localhost:3000/api/test \
  -H "x-agent-id: test-agent"
```

**Response: 402 Payment Required**
```json
{
  "error": "Payment Required",
  "payment": {
    "sessionId": "550e8400-e29b-41d4-a716-446655440000",
    "amount": 0.01,
    "recipient": "Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm",
    "token": "USDC",
    "blockchain": "solana",
    "network": "devnet",
    "protocol": "x402",
    "expiresAt": "2025-11-08T12:39:56.789Z"
  }
}
```

**Request (with payment):**
```bash
curl http://localhost:3000/api/test \
  -H "x-agent-id: test-agent" \
  -H "x-payment-session: 550e8400-e29b-41d4-a716-446655440000" \
  -H "x-payment-signature: 5kH8j2B3mN9xL4pQ7rS8tU1vW2yZ3..."
```

**Response: 200 OK**
```json
{
  "message": "Test endpoint - payment verified!",
  "data": {
    "status": "success",
    "paidAmount": 0.01,
    "timestamp": "2025-11-08T12:35:12.345Z"
  }
}
```

---

### GET /api/premium/weather

Real-time weather data.

**Price:** 0.02 USDC

**Parameters:**
- `city` (required): City name (e.g., "London", "New York", "Tokyo")
- `location` (alternative): Location string

**Request:**
```bash
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: weather-agent"
```

**Response: 402 Payment Required** (first call)
```json
{
  "error": "Payment Required",
  "payment": {
    "sessionId": "...",
    "amount": 0.02,
    "recipient": "...",
    "token": "USDC",
    "blockchain": "solana",
    "network": "devnet"
  }
}
```

**After Payment - Response: 200 OK**
```json
{
  "location": "London",
  "country": "GB",
  "temperature": 15.2,
  "feelsLike": 14.1,
  "humidity": 72,
  "pressure": 1013,
  "windSpeed": 3.5,
  "description": "partly cloudy",
  "icon": "02d",
  "timestamp": "2025-11-08T12:35:12.345Z"
}
```

**Error Response: 400 Bad Request**
```json
{
  "error": "Missing required parameter: city or location"
}
```

---

### GET /api/premium/news

Global news articles by topic.

**Price:** 0.03 USDC

**Parameters:**
- `topic` (required): News topic (e.g., "technology", "business", "science")

**Request:**
```bash
curl "http://localhost:3000/api/premium/news?topic=technology" \
  -H "x-agent-id: news-agent"
```

**Response: 402 Payment Required** (first call)

**After Payment - Response: 200 OK**
```json
{
  "topic": "technology",
  "articles": [
    {
      "title": "AI Breakthrough in Natural Language Processing",
      "description": "Researchers announce major advancement...",
      "url": "https://example.com/article1",
      "source": "Tech News Daily",
      "publishedAt": "2025-11-08T10:30:00Z",
      "author": "Jane Smith"
    },
    {
      "title": "Quantum Computing Reaches New Milestone",
      "description": "Scientists achieve...",
      "url": "https://example.com/article2",
      "source": "Science Today",
      "publishedAt": "2025-11-08T09:15:00Z",
      "author": "John Doe"
    }
  ],
  "totalResults": 42,
  "timestamp": "2025-11-08T12:35:12.345Z"
}
```

---

## Payment Status Endpoints

### GET /api/payment/status/:sessionId

Check payment status for a session.

**Request:**
```bash
curl http://localhost:3000/api/payment/status/550e8400-e29b-41d4-a716-446655440000
```

**Response: 200 OK**
```json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "paid",
  "amount": 0.02,
  "agentId": "weather-agent",
  "createdAt": "2025-11-08T12:30:00.000Z",
  "paidAt": "2025-11-08T12:35:12.345Z",
  "transactionSignature": "5kH8j2B3mN9xL4pQ7rS8tU1vW2yZ3..."
}
```

**Status Values:**
- `pending`: Awaiting payment
- `paid`: Payment verified
- `expired`: Session expired (>5 minutes)
- `failed`: Payment verification failed

---

## Trust & Reputation Endpoints

### GET /api/trust/stats

Overall trust system statistics.

**Request:**
```bash
curl http://localhost:3000/api/trust/stats
```

**Response: 200 OK**
```json
{
  "totalAgents": 42,
  "averageTrustScore": 68.5,
  "flaggedAgents": 3,
  "totalPayments": 1250,
  "successRate": 94.2,
  "fraudDetections": 8
}
```

---

### GET /api/trust/reputation/:agentId

Get reputation for a specific agent.

**Request:**
```bash
curl http://localhost:3000/api/trust/reputation/weather-agent
```

**Response: 200 OK**
```json
{
  "agentId": "weather-agent",
  "trustScore": 85,
  "riskLevel": "low",
  "totalPayments": 45,
  "successfulPayments": 43,
  "failedPayments": 2,
  "totalSpent": 0.92,
  "flagged": false,
  "firstSeen": "2025-11-01T10:00:00.000Z",
  "lastActivity": "2025-11-08T12:35:12.345Z"
}
```

**Risk Levels:**
- `low`: Trust score > 70
- `medium`: Trust score 30-70
- `high`: Trust score < 30
- `critical`: Flagged by fraud detection

---

### GET /api/trust/fraud-alerts

Active fraud alerts.

**Request:**
```bash
curl http://localhost:3000/api/trust/fraud-alerts
```

**Response: 200 OK**
```json
{
  "alerts": [
    {
      "agentId": "suspicious-bot",
      "reason": "Multiple failed payments (>5)",
      "severity": "medium",
      "timestamp": "2025-11-08T11:30:00.000Z",
      "details": {
        "failedPayments": 7,
        "successRate": 12.5,
        "suspiciousPatterns": ["rapid_requests", "invalid_signatures"]
      }
    }
  ],
  "totalAlerts": 3
}
```

---

### GET /api/trust/zk-privacy/info

Zero-knowledge privacy system information.

**Request:**
```bash
curl http://localhost:3000/api/trust/zk-privacy/info
```

**Response: 200 OK**
```json
{
  "note": "This is a conceptual implementation",
  "explanation": "ZK proofs allow agents to prove reputation without revealing transaction history",
  "features": [
    "Anonymous reputation verification",
    "Privacy-preserving payment history",
    "Cryptographic proof generation"
  ],
  "status": "demonstration"
}
```

---

## Analytics Endpoints

### GET /api/analytics

System-wide analytics.

**Request:**
```bash
curl http://localhost:3000/api/analytics
```

**Response: 200 OK**
```json
{
  "revenue": {
    "total": 12.45,
    "byProvider": {
      "weather": 5.80,
      "news": 6.65
    },
    "today": 2.15
  },
  "usage": {
    "totalRequests": 1250,
    "paidRequests": 1180,
    "uniqueAgents": 42,
    "popularEndpoints": [
      {
        "endpoint": "/api/premium/weather",
        "calls": 720,
        "revenue": 5.80
      },
      {
        "endpoint": "/api/premium/news",
        "calls": 460,
        "revenue": 6.65
      }
    ]
  },
  "topAgents": [
    {
      "agentId": "weather-bot-pro",
      "calls": 145,
      "spent": 1.85,
      "trustScore": 92
    },
    {
      "agentId": "news-aggregator",
      "calls": 98,
      "spent": 2.94,
      "trustScore": 88
    }
  ],
  "systemHealth": {
    "uptime": 864000,
    "averageResponseTime": 234,
    "errorRate": 0.8
  }
}
```

---

## MCP Tools

AgentBridge exposes 5 tools via the Model Context Protocol for AI agent integration.

### Tool: list_available_apis

List all available APIs with pricing.

**Input Schema:**
```json
{}
```

**Output:**
```json
{
  "apis": {
    "weather": {
      "name": "Weather API",
      "description": "Real-time weather data for any city",
      "price": 0.02,
      "currency": "USDC",
      "endpoint": "/api/premium/weather",
      "parameters": {
        "city": "City name (required)"
      }
    },
    "news": {
      "name": "News API",
      "description": "Global news articles by topic",
      "price": 0.03,
      "currency": "USDC",
      "endpoint": "/api/premium/news",
      "parameters": {
        "topic": "News topic (required)"
      }
    }
  }
}
```

---

### Tool: call_paid_api

Call a premium API with automatic payment handling.

**Input Schema:**
```json
{
  "apiName": "weather",
  "parameters": {
    "city": "London"
  }
}
```

**Output (if payment required):**
```json
{
  "status": 402,
  "error": "Payment Required",
  "payment": {
    "sessionId": "...",
    "amount": 0.02,
    "recipient": "...",
    "instructions": "Send 0.02 USDC to the recipient address"
  }
}
```

**Output (after payment):**
```json
{
  "status": 200,
  "data": {
    "location": "London",
    "temperature": 15.2,
    "...": "..."
  }
}
```

---

### Tool: get_api_price

Check the price of a specific API before calling.

**Input Schema:**
```json
{
  "apiName": "weather"
}
```

**Output:**
```json
{
  "apiName": "weather",
  "price": 0.02,
  "currency": "USDC",
  "blockchain": "solana",
  "network": "devnet"
}
```

---

### Tool: check_payment_status

Check if a payment session has been completed.

**Input Schema:**
```json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Output:**
```json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "paid",
  "amount": 0.02,
  "paidAt": "2025-11-08T12:35:12.345Z"
}
```

---

### Tool: get_payment_instructions

Get detailed instructions for making a payment.

**Input Schema:**
```json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Output:**
```json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "amount": 0.02,
  "recipient": "Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm",
  "token": "USDC",
  "blockchain": "solana",
  "network": "devnet",
  "instructions": [
    "Send 0.02 USDC to the recipient address on Solana devnet",
    "Use SPL token transfer for USDC",
    "After sending, retry your API request with the transaction signature",
    "Include headers: x-payment-session and x-payment-signature"
  ],
  "cliCommand": "spl-transfer Dmj3r...XFCm 0.02 --fund-recipient",
  "expiresAt": "2025-11-08T12:39:56.789Z"
}
```

---

## Error Responses

### Payment Required (402)

```json
{
  "error": "Payment Required",
  "payment": {
    "sessionId": "...",
    "amount": 0.02,
    "recipient": "...",
    "token": "USDC",
    "blockchain": "solana",
    "network": "devnet",
    "expiresAt": "..."
  }
}
```

---

### Bad Request (400)

```json
{
  "error": "Bad Request",
  "message": "Missing required parameter: city",
  "code": "MISSING_PARAMETER"
}
```

---

### Payment Verification Failed (402)

```json
{
  "error": "Payment Required",
  "message": "Payment verification failed: Invalid signature",
  "payment": {
    "sessionId": "...",
    "amount": 0.02,
    "recipient": "..."
  }
}
```

---

### Session Expired (402)

```json
{
  "error": "Payment Required",
  "message": "Payment session expired",
  "note": "Sessions expire after 5 minutes. Please request a new payment challenge."
}
```

---

### Server Error (500)

```json
{
  "error": "Internal Server Error",
  "message": "An unexpected error occurred",
  "requestId": "req-abc-123"
}
```

---

## Rate Limits

### Default Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| **/api/test** | 10 requests | per minute |
| **/api/premium/weather** | 50 requests | per minute |
| **/api/premium/news** | 100 requests | per day |
| **All endpoints** | 100 requests | per minute per agent |

### Rate Limit Headers

All responses include rate limit information:

```
X-RateLimit-Limit: 50
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1699459200
```

### Rate Limit Exceeded (429)

```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded",
  "retryAfter": 60,
  "limit": 50,
  "window": "1 minute"
}
```

---

## Payment Flow Example

### Complete Flow

```bash
# 1. Request API (get 402 challenge)
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: my-bot"

# Response: 402 with sessionId and payment details

# 2. Send USDC payment on Solana
spl-transfer <recipient> <amount> --fund-recipient

# Get transaction signature: 5kH8j2B3...

# 3. Retry with payment proof
curl "http://localhost:3000/api/premium/weather?city=London" \
  -H "x-agent-id: my-bot" \
  -H "x-payment-session: <session-id>" \
  -H "x-payment-signature: 5kH8j2B3..."

# Response: 200 OK with weather data
```

---

## Testing Endpoints

### Automated Verification

```bash
npm run verify
```

Checks all endpoints and their health.

### Manual Testing

```bash
# Test health
curl http://localhost:3000/health

# Test Solana connection
curl http://localhost:3000/health/solana

# Test providers
curl http://localhost:3000/api/providers/status

# Test payment flow
curl http://localhost:3000/api/test -H "x-agent-id: test"
```

---

## SDKs & Libraries

### JavaScript/TypeScript

```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000',
  headers: {
    'x-agent-id': 'my-agent'
  }
});

// Request API
const response = await api.get('/api/premium/weather?city=London');

if (response.status === 402) {
  const payment = response.data.payment;
  // Make payment...
  // Retry with signature...
}
```

### Python

```python
import requests

headers = {'x-agent-id': 'my-agent'}
response = requests.get(
    'http://localhost:3000/api/premium/weather',
    params={'city': 'London'},
    headers=headers
)

if response.status_code == 402:
    payment = response.json()['payment']
    # Make payment...
    # Retry with signature...
```

---

## Best Practices

### 1. Agent IDs
- Use unique, descriptive agent IDs
- Include version in ID if applicable: `weather-bot-v1`
- Maintain consistency across requests

### 2. Session Management
- Store session IDs securely
- Sessions expire after 5 minutes
- Request new challenge if expired

### 3. Error Handling
- Always check response status codes
- Handle 402 responses gracefully
- Implement retry logic for network errors

### 4. Payment Verification
- Wait for transaction confirmation (1-2 seconds)
- Include full transaction signature
- Check signature on Solana Explorer if verification fails

### 5. Rate Limiting
- Respect rate limit headers
- Implement exponential backoff
- Cache responses when appropriate

---

## Support

For API issues or questions:
- Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
- Review server logs: `logs/combined.log`
- Run verification: `npm run verify`

---

**Last Updated:** November 8, 2025  
**API Version:** 1.0.0

