/**
 * Base API Provider
 * 
 * Abstract class for all external API integrations
 * Provides common functionality:
 * - Rate limiting
 * - Error handling
 * - Request logging
 * - Response caching (optional)
 */

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import logger from '../utils/logger';

/**
 * Rate limiter configuration
 */
interface RateLimitConfig {
  /** Maximum requests per window */
  maxRequests: number;
  /** Time window in milliseconds */
  windowMs: number;
}

/**
 * Rate limiter state
 */
class RateLimiter {
  private requests: number[] = [];
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
  }

  /**
   * Check if request is allowed under rate limit
   */
  isAllowed(): boolean {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    // Remove old requests outside the window
    this.requests = this.requests.filter((timestamp) => timestamp > windowStart);

    // Check if under limit
    if (this.requests.length < this.config.maxRequests) {
      this.requests.push(now);
      return true;
    }

    return false;
  }

  /**
   * Get time until next request is allowed
   */
  getTimeUntilNextRequest(): number {
    if (this.requests.length < this.config.maxRequests) {
      return 0;
    }

    const oldestRequest = this.requests[0];
    const windowEnd = oldestRequest + this.config.windowMs;
    return Math.max(0, windowEnd - Date.now());
  }

  /**
   * Get current request count
   */
  getCurrentCount(): number {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    return this.requests.filter((timestamp) => timestamp > windowStart).length;
  }
}

/**
 * Base provider for external APIs
 */
export abstract class BaseAPIProvider {
  protected name: string;
  protected baseURL: string;
  protected apiKey: string;
  protected client: AxiosInstance;
  protected rateLimiter: RateLimiter;

  constructor(
    name: string,
    baseURL: string,
    apiKey: string,
    rateLimit: RateLimitConfig = { maxRequests: 60, windowMs: 60000 }
  ) {
    this.name = name;
    this.baseURL = baseURL;
    this.apiKey = apiKey;

    // Create axios instance
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'User-Agent': 'AgentBridge/1.0',
      },
    });

    // Initialize rate limiter
    this.rateLimiter = new RateLimiter(rateLimit);

    logger.info('API Provider initialized', {
      name: this.name,
      baseURL: this.baseURL,
      rateLimit,
    });
  }

  /**
   * Make HTTP request with rate limiting and error handling
   */
  protected async makeRequest<T = any>(
    config: AxiosRequestConfig
  ): Promise<T> {
    // Check rate limit
    if (!this.rateLimiter.isAllowed()) {
      const waitTime = this.rateLimiter.getTimeUntilNextRequest();
      logger.warn('Rate limit exceeded', {
        provider: this.name,
        waitTime,
      });

      throw new Error(
        `Rate limit exceeded. Try again in ${Math.ceil(waitTime / 1000)} seconds.`
      );
    }

    try {
      logger.info('API request', {
        provider: this.name,
        method: config.method || 'GET',
        url: config.url,
      });

      const response = await this.client.request<T>(config);

      logger.info('API response received', {
        provider: this.name,
        status: response.status,
        url: config.url,
      });

      return response.data;
    } catch (error: any) {
      logger.error('API request failed', {
        provider: this.name,
        error: error.message,
        url: config.url,
        status: error.response?.status,
      });

      // Handle common errors
      if (error.response) {
        const status = error.response.status;

        if (status === 401 || status === 403) {
          throw new Error(
            `${this.name} API authentication failed. Check your API key.`
          );
        }

        if (status === 429) {
          throw new Error(
            `${this.name} API rate limit exceeded. Please try again later.`
          );
        }

        if (status >= 500) {
          throw new Error(`${this.name} API is currently unavailable.`);
        }
      }

      throw new Error(
        `${this.name} API error: ${error.message || 'Unknown error'}`
      );
    }
  }

  /**
   * Validate that API key is configured
   */
  protected validateAPIKey(): void {
    if (!this.apiKey) {
      throw new Error(
        `${this.name} API key not configured. Set the appropriate environment variable.`
      );
    }
  }

  /**
   * Get rate limiter stats
   */
  getRateLimitStats() {
    return {
      provider: this.name,
      currentRequests: this.rateLimiter.getCurrentCount(),
      maxRequests: this.rateLimiter['config'].maxRequests,
      windowMs: this.rateLimiter['config'].windowMs,
    };
  }

  /**
   * Abstract method: each provider must implement health check
   */
  abstract healthCheck(): Promise<boolean>;
}

