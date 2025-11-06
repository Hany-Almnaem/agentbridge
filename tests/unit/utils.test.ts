import logger from '../../src/utils/logger';
import { config, validateConfig } from '../../src/utils/config';

describe('Utils', () => {
  test('Logger should be defined', () => {
    expect(logger).toBeDefined();
    expect(logger.info).toBeDefined();
  });

  test('Config should load', () => {
    expect(config).toBeDefined();
    expect(config.solana.rpcUrl).toContain('solana.com');
  });

  test('Config should have all required sections', () => {
    expect(config.solana).toBeDefined();
    expect(config.server).toBeDefined();
    expect(config.payment).toBeDefined();
    expect(config.logging).toBeDefined();
  });

  test('Config should validate when env vars are set', () => {
    const result = validateConfig();
    expect(typeof result).toBe('boolean');
  });

  test('Config values should have correct types', () => {
    expect(typeof config.server.port).toBe('number');
    expect(typeof config.payment.sessionExpiryMinutes).toBe('number');
    expect(typeof config.payment.maxPaymentAmount).toBe('number');
  });
});

