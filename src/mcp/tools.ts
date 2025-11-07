/**
 * MCP Tool Definitions for AgentBridge
 * 
 * Defines the tools that AI agents can use to:
 * - Discover available paid APIs
 * - Call paid APIs with automatic payment handling
 * - Check payment status
 * - Get pricing information
 */

import { Tool } from '@modelcontextprotocol/sdk/types.js';

/**
 * Tool: List Available APIs
 * 
 * Returns a list of all available premium APIs with their prices
 */
export const listAPIsTool: Tool = {
  name: 'list_available_apis',
  description: 'List all available premium APIs with their prices in USDC. Use this to discover what APIs you can access through payment.',
  inputSchema: {
    type: 'object',
    properties: {},
    required: [],
  },
};

/**
 * Tool: Call Paid API
 * 
 * Makes a request to a paid API endpoint. If payment is required (402 response),
 * returns payment instructions. If already paid, returns the API response.
 */
export const callPaidAPITool: Tool = {
  name: 'call_paid_api',
  description: 'Call a premium API that requires payment. If not yet paid, you will receive payment instructions. After payment, retry with the transaction signature.',
  inputSchema: {
    type: 'object',
    properties: {
      endpoint: {
        type: 'string',
        description: 'The API endpoint to call (e.g., "/api/premium/weather", "/api/test")',
      },
      params: {
        type: 'object',
        description: 'Query parameters for the API call (optional)',
        additionalProperties: true,
      },
      paymentSessionId: {
        type: 'string',
        description: 'Payment session ID from previous 402 response (optional, only needed after payment)',
      },
      transactionSignature: {
        type: 'string',
        description: 'Solana transaction signature proving payment (optional, only needed after payment)',
      },
    },
    required: ['endpoint'],
  },
};

/**
 * Tool: Get API Price
 * 
 * Returns the price for a specific API endpoint
 */
export const getAPIPriceTool: Tool = {
  name: 'get_api_price',
  description: 'Get the price in USDC for calling a specific API endpoint',
  inputSchema: {
    type: 'object',
    properties: {
      endpoint: {
        type: 'string',
        description: 'The API endpoint to get pricing for (e.g., "/api/premium/weather")',
      },
    },
    required: ['endpoint'],
  },
};

/**
 * Tool: Check Payment Status
 * 
 * Check the status of a payment session
 */
export const checkPaymentStatusTool: Tool = {
  name: 'check_payment_status',
  description: 'Check the status of a payment session to see if payment has been verified',
  inputSchema: {
    type: 'object',
    properties: {
      sessionId: {
        type: 'string',
        description: 'The payment session ID from the 402 response',
      },
    },
    required: ['sessionId'],
  },
};

/**
 * Tool: Get Payment Instructions
 * 
 * Get detailed instructions on how to pay for API access
 */
export const getPaymentInstructionsTool: Tool = {
  name: 'get_payment_instructions',
  description: 'Get detailed instructions on how to make a payment for API access using Solana USDC',
  inputSchema: {
    type: 'object',
    properties: {
      network: {
        type: 'string',
        description: 'Solana network (devnet or mainnet)',
        enum: ['devnet', 'mainnet'],
      },
    },
    required: [],
  },
};

/**
 * All available tools
 */
export const agentBridgeTools: Tool[] = [
  listAPIsTool,
  callPaidAPITool,
  getAPIPriceTool,
  checkPaymentStatusTool,
  getPaymentInstructionsTool,
];

/**
 * API catalog - defines all available APIs and their prices
 */
export interface APIEndpoint {
  path: string;
  name: string;
  description: string;
  priceUSDC: number;
  method: string;
  parameters?: Record<string, {
    type: string;
    description: string;
    required: boolean;
  }>;
}

export const apiCatalog: APIEndpoint[] = [
  {
    path: '/api/test',
    name: 'Test API',
    description: 'Simple test endpoint to verify payment flow',
    priceUSDC: 0.01,
    method: 'GET',
  },
  {
    path: '/api/premium/weather',
    name: 'Weather API',
    description: 'Get current weather information for any location',
    priceUSDC: 0.02,
    method: 'GET',
    parameters: {
      location: {
        type: 'string',
        description: 'City name or location',
        required: true,
      },
    },
  },
  {
    path: '/api/premium/news',
    name: 'News API',
    description: 'Get latest news articles on any topic',
    priceUSDC: 0.03,
    method: 'GET',
    parameters: {
      topic: {
        type: 'string',
        description: 'News topic or keyword',
        required: true,
      },
    },
  },
];

/**
 * Get API endpoint details by path
 */
export function getAPIByPath(path: string): APIEndpoint | undefined {
  return apiCatalog.find((api) => api.path === path);
}

/**
 * Get all API paths
 */
export function getAllAPIPaths(): string[] {
  return apiCatalog.map((api) => api.path);
}

