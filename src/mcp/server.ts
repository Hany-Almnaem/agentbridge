/**
 * AgentBridge MCP Server
 * 
 * Model Context Protocol server that enables AI agents to:
 * - Discover and call premium APIs
 * - Handle x402 payment flows automatically
 * - Integrate with Solana blockchain payments
 * 
 * This server bridges AI agents (Claude, ChatGPT, etc.) with paid API access.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import axios from 'axios';
import { config } from '../utils/config';
import logger from '../utils/logger';
import {
  agentBridgeTools,
  apiCatalog,
  getAPIByPath,
} from './tools';

/**
 * AgentBridge MCP Server
 * 
 * Provides MCP protocol interface for AI agents to access paid APIs
 * with automatic Solana USDC payment handling
 */
export class AgentBridgeMCPServer {
  private server: Server;
  private baseURL: string;
  private agentId: string;

  constructor(baseURL: string = `http://localhost:${config.server.port}`, agentId: string = 'mcp-agent') {
    this.baseURL = baseURL;
    this.agentId = agentId;

    // Initialize MCP server
    this.server = new Server(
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

    logger.info('MCP Server initialized', {
      baseURL: this.baseURL,
      agentId: this.agentId,
      toolCount: agentBridgeTools.length,
    });

    this.setupHandlers();
  }

  /**
   * Setup MCP request handlers
   */
  private setupHandlers(): void {
    // Handle tools/list - return available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      logger.info('MCP: Listing tools');
      return {
        tools: agentBridgeTools,
      };
    });

    // Handle tools/call - execute tool
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      logger.info('MCP: Tool called', {
        toolName: name,
        arguments: args,
      });

      try {
        switch (name) {
          case 'list_available_apis':
            return await this.handleListAPIs();

          case 'call_paid_api':
            return await this.handleCallPaidAPI(args as any);

          case 'get_api_price':
            return await this.handleGetAPIPrice(args as any);

          case 'check_payment_status':
            return await this.handleCheckPaymentStatus(args as any);

          case 'get_payment_instructions':
            return await this.handleGetPaymentInstructions(args as any);

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        logger.error('MCP: Tool execution failed', {
          toolName: name,
          error,
        });

        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  /**
   * Handle: list_available_apis
   */
  private async handleListAPIs() {
    logger.info('MCP: Listing available APIs');

    const apiList = apiCatalog.map((api) => ({
      name: api.name,
      endpoint: api.path,
      description: api.description,
      price: `${api.priceUSDC} USDC`,
      method: api.method,
      parameters: api.parameters,
    }));

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              network: config.solana.network,
              availableAPIs: apiList,
              totalAPIs: apiList.length,
              paymentMethod: 'Solana USDC',
            },
            null,
            2
          ),
        },
      ],
    };
  }

  /**
   * Handle: call_paid_api
   */
  private async handleCallPaidAPI(args: {
    endpoint: string;
    params?: Record<string, any>;
    paymentSessionId?: string;
    transactionSignature?: string;
  }) {
    const { endpoint, params, paymentSessionId, transactionSignature } = args;

    logger.info('MCP: Calling paid API', {
      endpoint,
      hasPayment: !!(paymentSessionId && transactionSignature),
    });

    try {
      // Build URL with query parameters
      const url = new URL(endpoint, this.baseURL);
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          url.searchParams.append(key, String(value));
        });
      }

      // Make request with payment headers if provided
      const headers: Record<string, string> = {
        'X-Agent-Id': this.agentId,
      };

      if (paymentSessionId) {
        headers['X-Payment-Session'] = paymentSessionId;
      }
      if (transactionSignature) {
        headers['X-Payment-Signature'] = transactionSignature;
      }

      const response = await axios.get(url.toString(), { headers });

      // Success! Return API response
      logger.info('MCP: API call successful', {
        endpoint,
        status: response.status,
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                success: true,
                data: response.data,
                endpoint,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error: any) {
      if (error.response && error.response.status === 402) {
        // Payment required!
        const paymentData = error.response.data;

        logger.info('MCP: Payment required', {
          endpoint,
          sessionId: paymentData.payment?.sessionId,
          amount: paymentData.payment?.amount,
        });

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  paymentRequired: true,
                  message: paymentData.message,
                  payment: paymentData.payment,
                  instructions: paymentData.instructions,
                  nextSteps: [
                    '1. Send the required USDC amount to the recipient address',
                    '2. Get the transaction signature from your Solana wallet',
                    '3. Call this tool again with paymentSessionId and transactionSignature',
                  ],
                },
                null,
                2
              ),
            },
          ],
        };
      }

      // Other error
      logger.error('MCP: API call failed', {
        endpoint,
        error: error.message,
      });

      throw new Error(`API call failed: ${error.message}`);
    }
  }

  /**
   * Handle: get_api_price
   */
  private async handleGetAPIPrice(args: { endpoint: string }) {
    const { endpoint } = args;

    logger.info('MCP: Getting API price', { endpoint });

    const api = getAPIByPath(endpoint);

    if (!api) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              error: 'API endpoint not found',
              endpoint,
              availableEndpoints: apiCatalog.map((a) => a.path),
            }),
          },
        ],
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              endpoint: api.path,
              name: api.name,
              price: `${api.priceUSDC} USDC`,
              description: api.description,
              network: config.solana.network,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  /**
   * Handle: check_payment_status
   */
  private async handleCheckPaymentStatus(args: { sessionId: string }) {
    const { sessionId } = args;

    logger.info('MCP: Checking payment status', { sessionId });

    try {
      const response = await axios.get(
        `${this.baseURL}/api/payment/status/${sessionId}`
      );

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                error: 'Payment session not found',
                sessionId,
                message: 'Session may have expired or does not exist',
              }),
            },
          ],
        };
      }

      throw new Error(`Failed to check payment status: ${error.message}`);
    }
  }

  /**
   * Handle: get_payment_instructions
   */
  private async handleGetPaymentInstructions(args: { network?: string }) {
    const network = args.network || config.solana.network;

    logger.info('MCP: Getting payment instructions', { network });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              network,
              paymentMethod: 'Solana USDC',
              steps: [
                '1. You will receive a 402 Payment Required response when calling a paid API',
                '2. The response includes: payment session ID, amount, recipient wallet address',
                '3. Send the required USDC amount to the recipient address using your Solana wallet',
                '4. Copy the transaction signature from your wallet',
                '5. Call the API again with both the session ID and transaction signature',
                '6. The payment will be verified on the blockchain (takes ~400ms)',
                '7. Once verified, you will receive the API response',
              ],
              merchantWallet: config.solana.merchantWallet,
              tokenMint: config.solana.usdcMint,
              faucet:
                network === 'devnet'
                  ? 'Get devnet USDC from https://faucet.circle.com/'
                  : 'Use real USDC on mainnet',
            },
            null,
            2
          ),
        },
      ],
    };
  }

  /**
   * Start the MCP server
   */
  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    logger.info('AgentBridge MCP server started', {
      baseURL: this.baseURL,
      agentId: this.agentId,
      tools: agentBridgeTools.length,
    });

    console.error('AgentBridge MCP Server Running');
    console.error(`Base URL: ${this.baseURL}`);
    console.error(`Agent ID: ${this.agentId}`);
    console.error(`Tools: ${agentBridgeTools.length}`);
  }

  /**
   * Get the underlying Server instance
   */
  getServer(): Server {
    return this.server;
  }
}

// Main entry point when run as standalone
if (require.main === module) {
  const mcpServer = new AgentBridgeMCPServer();
  mcpServer.start().catch((error) => {
    logger.error('Failed to start MCP server', { error });
    process.exit(1);
  });
}

