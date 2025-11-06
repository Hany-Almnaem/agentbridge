import express, { Request, Response } from 'express';
import cors from 'cors';
import { SolanaClient } from './solana/client';
import { X402Gateway } from './x402/gateway';
import { x402Protected, extractAgentId } from './x402/middleware';
import { config, validateConfig } from './utils/config';
import logger from './utils/logger';

/**
 * AgentBridge HTTP Server
 * 
 * Express server with x402 payment protection for premium APIs.
 * Integrates Solana blockchain payments with HTTP API access.
 */

// Validate configuration
if (!validateConfig()) {
  logger.error('Configuration validation failed');
  process.exit(1);
}

// Initialize Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(extractAgentId); // Extract agent ID from all requests

// Initialize Solana client
const solanaClient = new SolanaClient();

// Initialize x402 gateway
const x402Gateway = new X402Gateway(solanaClient);

// Health check endpoint (free)
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'AgentBridge',
    version: '1.0.0',
    network: config.solana.network,
    timestamp: new Date().toISOString(),
  });
});

// Solana connection health check (free)
app.get('/health/solana', async (req: Request, res: Response) => {
  try {
    const healthy = await solanaClient.healthCheck();
    const slot = await solanaClient.getCurrentSlot();

    res.json({
      status: healthy ? 'ok' : 'error',
      network: config.solana.network,
      slot,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Solana health check failed', { error });
    res.status(503).json({
      status: 'error',
      message: 'Solana connection unavailable',
    });
  }
});

// Gateway statistics endpoint (free)
app.get('/stats', (req: Request, res: Response) => {
  const stats = x402Gateway.getStats();
  res.json(stats);
});

// Test endpoint with x402 protection (requires payment)
app.get(
  '/api/test',
  x402Protected(x402Gateway, {
    priceUSDC: 0.01, // 1 cent
    endpointName: '/api/test',
  }),
  (req: Request, res: Response) => {
    res.json({
      message: 'Payment verified! Access granted.',
      data: {
        greeting: 'Hello from AgentBridge!',
        timestamp: new Date().toISOString(),
        network: config.solana.network,
      },
    });
  }
);

// Example premium endpoint (weather simulation)
app.get(
  '/api/premium/weather',
  x402Protected(x402Gateway, {
    priceUSDC: 0.02, // 2 cents
    endpointName: '/api/premium/weather',
  }),
  (req: Request, res: Response) => {
    const location = (req.query.location as string) || 'San Francisco';
    
    // Simulated weather data (will be replaced with real API in Phase 5)
    res.json({
      location,
      temperature: 72,
      condition: 'sunny',
      humidity: 65,
      windSpeed: 10,
      timestamp: new Date().toISOString(),
      provider: 'AgentBridge Weather API',
      network: config.solana.network,
    });
  }
);

// Example premium endpoint (news simulation)
app.get(
  '/api/premium/news',
  x402Protected(x402Gateway, {
    priceUSDC: 0.03, // 3 cents
    endpointName: '/api/premium/news',
  }),
  (req: Request, res: Response) => {
    const topic = (req.query.topic as string) || 'technology';
    
    // Simulated news data (will be replaced with real API in Phase 5)
    res.json({
      topic,
      articles: [
        {
          title: `Latest ${topic} news`,
          description: 'Breaking news in the world of ' + topic,
          publishedAt: new Date().toISOString(),
        },
        {
          title: `${topic} industry update`,
          description: 'Industry analysis and insights',
          publishedAt: new Date().toISOString(),
        },
      ],
      provider: 'AgentBridge News API',
      network: config.solana.network,
    });
  }
);

// Payment session status check (free)
app.get('/api/payment/status/:sessionId', (req: Request, res: Response) => {
  const { sessionId } = req.params;
  const session = x402Gateway.getSession(sessionId);

  if (!session) {
    return res.status(404).json({
      error: 'Session not found',
      message: 'Payment session does not exist or has expired',
    });
  }

  res.json({
    sessionId: session.id,
    status: session.status,
    amount: session.amount,
    apiEndpoint: session.apiEndpoint,
    expiresAt: session.expiresAt,
    isPaid: x402Gateway.isSessionPaid(sessionId),
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Endpoint ${req.method} ${req.path} does not exist`,
    availableEndpoints: {
      health: 'GET /health',
      solanaHealth: 'GET /health/solana',
      stats: 'GET /stats',
      test: 'GET /api/test (requires payment)',
      weather: 'GET /api/premium/weather (requires payment)',
      news: 'GET /api/premium/news (requires payment)',
      paymentStatus: 'GET /api/payment/status/:sessionId',
    },
  });
});

// Error handler
app.use((err: Error, req: Request, res: Response, next: any) => {
  logger.error('Express error handler', {
    error: err.message,
    stack: err.stack,
    path: req.path,
  });

  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  x402Gateway.shutdown();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  x402Gateway.shutdown();
  process.exit(0);
});

// Start server
const PORT = config.server.port;

app.listen(PORT, () => {
  logger.info('AgentBridge server started', {
    port: PORT,
    network: config.solana.network,
    merchantWallet: config.solana.merchantWallet,
    environment: config.server.nodeEnv,
  });

  console.log('');
  console.log('🚀 AgentBridge Server Started');
  console.log('================================');
  console.log(`Port: ${PORT}`);
  console.log(`Network: ${config.solana.network}`);
  console.log(`Environment: ${config.server.nodeEnv}`);
  console.log('');
  console.log('Available Endpoints:');
  console.log('  GET  /health                     - Server health check');
  console.log('  GET  /health/solana              - Solana connection health');
  console.log('  GET  /stats                      - Gateway statistics');
  console.log('  GET  /api/test                   - Test endpoint (0.01 USDC)');
  console.log('  GET  /api/premium/weather        - Weather API (0.02 USDC)');
  console.log('  GET  /api/premium/news           - News API (0.03 USDC)');
  console.log('  GET  /api/payment/status/:id     - Payment status');
  console.log('');
});

export { app, x402Gateway, solanaClient };

