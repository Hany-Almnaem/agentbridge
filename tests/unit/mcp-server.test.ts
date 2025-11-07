import { AgentBridgeMCPServer } from '../../src/mcp/server';
import { agentBridgeTools, apiCatalog, getAPIByPath } from '../../src/mcp/tools';

describe('AgentBridgeMCPServer', () => {
  let mcpServer: AgentBridgeMCPServer;

  beforeAll(() => {
    // Initialize MCP server (won't actually start transport in tests)
    mcpServer = new AgentBridgeMCPServer('http://localhost:3000', 'test-agent');
  });

  describe('Initialization', () => {
    test('should initialize MCP server', () => {
      expect(mcpServer).toBeDefined();
      expect(mcpServer).toBeInstanceOf(AgentBridgeMCPServer);
    });

    test('should have server instance', () => {
      const server = mcpServer.getServer();
      expect(server).toBeDefined();
    });
  });

  describe('Tool Definitions', () => {
    test('should have all required tools', () => {
      expect(agentBridgeTools).toBeDefined();
      expect(agentBridgeTools.length).toBe(5);
    });

    test('should have list_available_apis tool', () => {
      const tool = agentBridgeTools.find(
        (t) => t.name === 'list_available_apis'
      );
      expect(tool).toBeDefined();
      expect(tool?.description).toBeTruthy();
      expect(tool?.inputSchema).toBeDefined();
    });

    test('should have call_paid_api tool', () => {
      const tool = agentBridgeTools.find((t) => t.name === 'call_paid_api');
      expect(tool).toBeDefined();
      expect(tool?.description).toBeTruthy();
      expect(tool?.inputSchema.properties).toHaveProperty('endpoint');
    });

    test('should have get_api_price tool', () => {
      const tool = agentBridgeTools.find((t) => t.name === 'get_api_price');
      expect(tool).toBeDefined();
      expect(tool?.inputSchema.properties).toHaveProperty('endpoint');
    });

    test('should have check_payment_status tool', () => {
      const tool = agentBridgeTools.find(
        (t) => t.name === 'check_payment_status'
      );
      expect(tool).toBeDefined();
      expect(tool?.inputSchema.properties).toHaveProperty('sessionId');
    });

    test('should have get_payment_instructions tool', () => {
      const tool = agentBridgeTools.find(
        (t) => t.name === 'get_payment_instructions'
      );
      expect(tool).toBeDefined();
    });
  });

  describe('API Catalog', () => {
    test('should have API catalog defined', () => {
      expect(apiCatalog).toBeDefined();
      expect(apiCatalog.length).toBeGreaterThanOrEqual(3);
    });

    test('should have test API', () => {
      const api = getAPIByPath('/api/test');
      expect(api).toBeDefined();
      expect(api?.name).toBe('Test API');
      expect(api?.priceUSDC).toBe(0.01);
    });

    test('should have weather API', () => {
      const api = getAPIByPath('/api/premium/weather');
      expect(api).toBeDefined();
      expect(api?.name).toBe('Weather API');
      expect(api?.priceUSDC).toBe(0.02);
      expect(api?.parameters).toBeDefined();
    });

    test('should have news API', () => {
      const api = getAPIByPath('/api/premium/news');
      expect(api).toBeDefined();
      expect(api?.name).toBe('News API');
      expect(api?.priceUSDC).toBe(0.03);
    });

    test('should return undefined for non-existent API', () => {
      const api = getAPIByPath('/api/nonexistent');
      expect(api).toBeUndefined();
    });
  });

  describe('Tool Input Schemas', () => {
    test('call_paid_api should have correct schema', () => {
      const tool = agentBridgeTools.find((t) => t.name === 'call_paid_api');
      expect(tool?.inputSchema.type).toBe('object');
      expect(tool?.inputSchema.properties).toHaveProperty('endpoint');
      expect(tool?.inputSchema.properties).toHaveProperty('params');
      expect(tool?.inputSchema.properties).toHaveProperty('paymentSessionId');
      expect(tool?.inputSchema.properties).toHaveProperty(
        'transactionSignature'
      );
      expect(tool?.inputSchema.required).toContain('endpoint');
    });

    test('get_api_price should require endpoint', () => {
      const tool = agentBridgeTools.find((t) => t.name === 'get_api_price');
      expect(tool?.inputSchema.required).toContain('endpoint');
    });

    test('check_payment_status should require sessionId', () => {
      const tool = agentBridgeTools.find(
        (t) => t.name === 'check_payment_status'
      );
      expect(tool?.inputSchema.required).toContain('sessionId');
    });
  });

  describe('API Pricing', () => {
    test('all APIs should have valid prices', () => {
      apiCatalog.forEach((api) => {
        expect(api.priceUSDC).toBeGreaterThan(0);
        expect(api.priceUSDC).toBeLessThanOrEqual(10);
      });
    });

    test('API paths should be unique', () => {
      const paths = apiCatalog.map((api) => api.path);
      const uniquePaths = new Set(paths);
      expect(uniquePaths.size).toBe(paths.length);
    });

    test('all APIs should have required fields', () => {
      apiCatalog.forEach((api) => {
        expect(api.path).toBeTruthy();
        expect(api.name).toBeTruthy();
        expect(api.description).toBeTruthy();
        expect(typeof api.priceUSDC).toBe('number');
        expect(api.method).toBeTruthy();
      });
    });
  });
});

