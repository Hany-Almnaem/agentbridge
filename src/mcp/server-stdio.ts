#!/usr/bin/env node

/**
 * MCP Server for Claude Desktop
 * 
 * This version is specifically designed to work with Claude Desktop's stdio transport.
 * It avoids console output and file logging that would interfere with MCP communication.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { agentBridgeTools } from './tools.js';
import * as path from 'path';
import * as fs from 'fs';

// Load environment silently (no console output)
import * as dotenv from 'dotenv';
const envPath = path.join(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
  // Configure dotenv to not output to console
  const originalConsoleLog = console.log;
  console.log = () => {}; // Temporarily disable console.log
  dotenv.config({ path: envPath, override: false });
  console.log = originalConsoleLog; // Restore console.log
}

// Set defaults if not in env
process.env.SOLANA_RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
process.env.SOLANA_NETWORK = process.env.SOLANA_NETWORK || 'devnet';
process.env.MERCHANT_WALLET_PUBLIC_KEY = 
  process.env.MERCHANT_WALLET_PUBLIC_KEY || 'Dmj3rUjmhvZ2y16D1vEYyPoJwUchRGgL4qDrB1fhXFCm';
process.env.USDC_MINT_DEVNET = 
  process.env.USDC_MINT_DEVNET || 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr';

// Simple logger that writes to stderr (safe for MCP)
function log(message: string, data?: any) {
  const timestamp = new Date().toISOString();
  const logMessage = data 
    ? `[${timestamp}] ${message}: ${JSON.stringify(data)}`
    : `[${timestamp}] ${message}`;
  // Write to stderr so it doesn't interfere with MCP stdio communication
  process.stderr.write(logMessage + '\n');
}

// Create MCP server
const server = new Server(
  {
    name: 'agentbridge',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register tool list handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  log('Listing available tools');
  return {
    tools: agentBridgeTools,
  };
});

// Register tool call handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  log('Tool called', { name, args });

  try {
    switch (name) {
      case 'list_available_apis': {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                apis: {
                  weather: {
                    name: 'Weather API',
                    price: '0.02 USDC',
                    endpoint: '/api/premium/weather',
                    parameters: { city: 'string' },
                    description: 'Get current weather data for any city'
                  },
                  news: {
                    name: 'News API',
                    price: '0.03 USDC',
                    endpoint: '/api/premium/news',
                    parameters: { topic: 'string' },
                    description: 'Get latest news articles by topic'
                  },
                  openai: {
                    name: 'OpenAI API',
                    price: '0.05 USDC',
                    endpoint: '/api/premium/openai',
                    parameters: { prompt: 'string' },
                    description: 'AI-powered text completion (optional)'
                  }
                }
              }, null, 2)
            }
          ]
        };
      }

      case 'get_api_price': {
        const { apiName } = args as { apiName: string };
        const prices: Record<string, string> = {
          weather: '0.02',
          news: '0.03',
          openai: '0.05'
        };

        if (!prices[apiName]) {
          throw new Error(`Unknown API: ${apiName}`);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                apiName,
                price: prices[apiName],
                token: 'USDC',
                blockchain: 'solana',
                network: 'devnet'
              }, null, 2)
            }
          ]
        };
      }

      case 'call_paid_api': {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                note: 'This is a discovery-only demo for Claude Desktop',
                message: 'Claude Desktop cannot make actual blockchain payments yet',
                nextSteps: [
                  '1. Use the HTML demo: open examples/phantom-demo.html',
                  '2. Run real payment test: npm run test:real-payment',
                  '3. Follow manual guide: docs/MANUAL_TESTING.md'
                ],
                serverUrl: 'http://localhost:3000',
                howItWorks: 'Start server with npm run start:server, then make HTTP requests with payment headers'
              }, null, 2)
            }
          ]
        };
      }

      case 'check_payment_status': {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                note: 'Payment status checking requires running server',
                suggestion: 'Use npm run start:server and curl http://localhost:3000/api/payment/status/{sessionId}'
              }, null, 2)
            }
          ]
        };
      }

      case 'get_payment_instructions': {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                instructions: [
                  '1. Request API endpoint (gets 402 Payment Required)',
                  '2. Extract payment details (recipient, amount, sessionId)',
                  '3. Send USDC on Solana blockchain',
                  '4. Get transaction signature',
                  '5. Retry API with x-payment-session and x-payment-signature headers'
                ],
                merchantWallet: process.env.MERCHANT_WALLET_PUBLIC_KEY,
                blockchain: 'solana',
                network: 'devnet',
                token: 'USDC',
                documentation: 'See docs/MANUAL_TESTING.md for complete guide'
              }, null, 2)
            }
          ]
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    log('Error handling tool call', { error: error instanceof Error ? error.message : String(error) });
    throw error;
  }
});

// Start server with stdio transport
async function main() {
  log('Starting AgentBridge MCP Server for Claude Desktop');
  log('Environment', {
    rpcUrl: process.env.SOLANA_RPC_URL,
    network: process.env.SOLANA_NETWORK,
    merchant: process.env.MERCHANT_WALLET_PUBLIC_KEY
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  log('Server connected and ready');
}

// Handle errors
process.on('uncaughtException', (error) => {
  log('Uncaught exception', { error: error.message, stack: error.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  log('Unhandled rejection', { reason });
  process.exit(1);
});

// Run
main().catch((error) => {
  log('Fatal error', { error: error.message });
  process.exit(1);
});

