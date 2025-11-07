import express, { Request, Response } from 'express';
import cors from 'cors';
import { SolanaClient } from './solana/client';
import { X402Gateway } from './x402/gateway';
import { x402Protected, extractAgentId } from './x402/middleware';
import { APIRouter } from './proxy/router';
import { AnalyticsSystem } from './trust/analytics';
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

// Initialize API router with real API providers
const apiRouter = new APIRouter(
  process.env.OPENWEATHER_API_KEY,
  process.env.NEWS_API_KEY,
  process.env.OPENAI_API_KEY
);

// Initialize analytics system
const reputationTracker = x402Gateway.getReputationTracker();
const analyticsSystem = new AnalyticsSystem(reputationTracker);
const zkPrivacy = x402Gateway.getZKPrivacySystem();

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

// API providers status endpoint (free)
app.get('/api/providers/status', async (req: Request, res: Response) => {
  const status = apiRouter.getProviderStatus();
  const rateLimits = apiRouter.getRateLimitStats();
  
  res.json({
    providers: status,
    rateLimits,
    timestamp: new Date().toISOString(),
  });
});

// API providers health check endpoint (free)
app.get('/api/providers/health', async (req: Request, res: Response) => {
  try {
    const health = await apiRouter.healthCheckAll();
    const allHealthy = Object.values(health).every((h) => h === true);
    
    res.json({
      status: allHealthy ? 'healthy' : 'degraded',
      providers: health,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    logger.error('Provider health check failed', { error });
    res.status(503).json({
      status: 'error',
      message: 'Health check failed',
    });
  }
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

// Weather API endpoint (requires payment)
app.get(
  '/api/premium/weather',
  x402Protected(x402Gateway, {
    priceUSDC: 0.02, // 2 cents
    endpointName: '/api/premium/weather',
  }),
  async (req: Request, res: Response) => {
    const location = (req.query.location as string) || 'San Francisco';
    
    try {
      // Call real Weather API
      const weatherData = await apiRouter.getWeather(location);
      
      res.json({
        success: true,
        data: weatherData,
        provider: 'OpenWeatherMap',
        network: config.solana.network,
      });
    } catch (error: any) {
      logger.error('Weather API error', { error: error.message, location });
      res.status(503).json({
        error: 'Weather API Error',
        message: error.message,
        location,
      });
    }
  }
);

// News API endpoint (requires payment)
app.get(
  '/api/premium/news',
  x402Protected(x402Gateway, {
    priceUSDC: 0.03, // 3 cents
    endpointName: '/api/premium/news',
  }),
  async (req: Request, res: Response) => {
    const topic = (req.query.topic as string) || 'technology';
    const limit = parseInt((req.query.limit as string) || '5', 10);
    
    try {
      // Call real News API
      const newsData = await apiRouter.getNews(topic, limit);
      
      res.json({
        success: true,
        data: newsData,
        provider: 'NewsAPI',
        network: config.solana.network,
      });
    } catch (error: any) {
      logger.error('News API error', { error: error.message, topic });
      res.status(503).json({
        error: 'News API Error',
        message: error.message,
        topic,
      });
    }
  }
);

// Trust & Reputation Endpoints (free - for transparency)

// Get agent reputation
app.get('/api/trust/reputation/:agentId', (req: Request, res: Response) => {
  const { agentId } = req.params;
  const reputation = reputationTracker.getReputation(agentId);

  if (!reputation) {
    return res.status(404).json({
      error: 'Agent not found',
      message: 'No reputation data for this agent',
    });
  }

  res.json(reputation);
});

// Get trust statistics
app.get('/api/trust/stats', (req: Request, res: Response) => {
  const stats = reputationTracker.getTrustStats();
  res.json(stats);
});

// Get fraud alerts
app.get('/api/trust/fraud-alerts', (req: Request, res: Response) => {
  const hours = parseInt((req.query.hours as string) || '24', 10);
  const alerts = reputationTracker.getRecentFraudAlerts(hours);
  
  res.json({
    alerts,
    count: alerts.length,
    period: `Last ${hours} hours`,
  });
});

// Get usage analytics
app.get('/api/analytics', (req: Request, res: Response) => {
  const analytics = analyticsSystem.getAnalytics();
  res.json(analytics);
});

// Get system health
app.get('/api/analytics/health', (req: Request, res: Response) => {
  const health = analyticsSystem.getSystemHealth();
  res.json(health);
});

// Get ZK privacy explanation
app.get('/api/trust/zk-privacy/info', (req: Request, res: Response) => {
  res.json({
    explanation: zkPrivacy.getExplanation(),
    note: 'This is a mock implementation for demonstration',
  });
});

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
      providersStatus: 'GET /api/providers/status',
      providersHealth: 'GET /api/providers/health',
      trustReputation: 'GET /api/trust/reputation/:agentId',
      trustStats: 'GET /api/trust/stats',
      fraudAlerts: 'GET /api/trust/fraud-alerts',
      analytics: 'GET /api/analytics',
      analyticsHealth: 'GET /api/analytics/health',
      zkPrivacyInfo: 'GET /api/trust/zk-privacy/info',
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
  console.log('  Health:');
  console.log('    GET  /health                         - Server health check');
  console.log('    GET  /health/solana                  - Solana connection health');
  console.log('    GET  /stats                          - Gateway statistics');
  console.log('  API Providers:');
  console.log('    GET  /api/providers/status           - API providers status');
  console.log('    GET  /api/providers/health           - API providers health');
  console.log('  Trust & Reputation:');
  console.log('    GET  /api/trust/reputation/:id       - Agent reputation');
  console.log('    GET  /api/trust/stats                - Trust statistics');
  console.log('    GET  /api/trust/fraud-alerts         - Fraud alerts');
  console.log('    GET  /api/trust/zk-privacy/info      - ZK privacy info');
  console.log('  Analytics:');
  console.log('    GET  /api/analytics                  - Usage analytics');
  console.log('    GET  /api/analytics/health           - System health');
  console.log('  Paid APIs:');
  console.log('    GET  /api/test                       - Test endpoint (0.01 USDC)');
  console.log('    GET  /api/premium/weather            - Weather API (0.02 USDC)');
  console.log('    GET  /api/premium/news               - News API (0.03 USDC)');
  console.log('  Payment:');
  console.log('    GET  /api/payment/status/:id         - Payment status');
  console.log('');
});

export { app, x402Gateway, solanaClient };

