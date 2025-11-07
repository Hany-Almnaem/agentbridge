/**
 * API Router
 * 
 * Manages all external API providers and routes requests
 * Handles provider initialization, health checks, and request routing
 */

import { WeatherProvider } from './weather-provider';
import { NewsProvider } from './news-provider';
import { OpenAIProvider } from './openai-provider';
import logger from '../utils/logger';

/**
 * API Router - manages all external API providers
 */
export class APIRouter {
  private weatherProvider: WeatherProvider | null = null;
  private newsProvider: NewsProvider | null = null;
  private openaiProvider: OpenAIProvider | null = null;

  constructor(
    weatherAPIKey?: string,
    newsAPIKey?: string,
    openaiAPIKey?: string
  ) {
    // Initialize Weather provider
    if (weatherAPIKey) {
      try {
        this.weatherProvider = new WeatherProvider(weatherAPIKey);
        logger.info('Weather provider initialized');
      } catch (error) {
        logger.error('Failed to initialize Weather provider', { error });
      }
    } else {
      logger.warn('Weather API key not configured - weather endpoints will fail');
    }

    // Initialize News provider
    if (newsAPIKey) {
      try {
        this.newsProvider = new NewsProvider(newsAPIKey);
        logger.info('News provider initialized');
      } catch (error) {
        logger.error('Failed to initialize News provider', { error });
      }
    } else {
      logger.warn('News API key not configured - news endpoints will fail');
    }

    // Initialize OpenAI provider (optional)
    if (openaiAPIKey) {
      try {
        this.openaiProvider = new OpenAIProvider(openaiAPIKey);
        logger.info('OpenAI provider initialized');
      } catch (error) {
        logger.error('Failed to initialize OpenAI provider', { error });
      }
    } else {
      logger.info('OpenAI API key not configured - AI endpoints disabled (optional)');
    }

    logger.info('API Router initialized', {
      weatherEnabled: !!this.weatherProvider,
      newsEnabled: !!this.newsProvider,
      openaiEnabled: !!this.openaiProvider,
    });
  }

  /**
   * Get weather data
   */
  async getWeather(location: string) {
    if (!this.weatherProvider) {
      throw new Error(
        'Weather API not configured. Set OPENWEATHER_API_KEY environment variable. ' +
          'Get a free key at: https://openweathermap.org/api'
      );
    }

    return await this.weatherProvider.getCurrentWeather(location);
  }

  /**
   * Get news articles
   */
  async getNews(topic: string, limit: number = 5) {
    if (!this.newsProvider) {
      throw new Error(
        'News API not configured. Set NEWS_API_KEY environment variable. ' +
          'Get a free key at: https://newsapi.org/'
      );
    }

    return await this.newsProvider.getTopHeadlines(topic, limit);
  }

  /**
   * Get AI completion
   */
  async getCompletion(prompt: string, maxTokens: number = 100) {
    if (!this.openaiProvider) {
      throw new Error(
        'OpenAI API not configured. Set OPENAI_API_KEY environment variable. ' +
          'Get a key at: https://platform.openai.com/ (Optional for demo)'
      );
    }

    return await this.openaiProvider.generateCompletion({ prompt, maxTokens });
  }

  /**
   * Health check all providers
   */
  async healthCheckAll() {
    const results = {
      weather: false,
      news: false,
      openai: false,
    };

    if (this.weatherProvider) {
      try {
        results.weather = await this.weatherProvider.healthCheck();
      } catch (error) {
        logger.error('Weather health check error', { error });
      }
    }

    if (this.newsProvider) {
      try {
        results.news = await this.newsProvider.healthCheck();
      } catch (error) {
        logger.error('News health check error', { error });
      }
    }

    if (this.openaiProvider) {
      try {
        results.openai = await this.openaiProvider.healthCheck();
      } catch (error) {
        logger.error('OpenAI health check error', { error });
      }
    }

    return results;
  }

  /**
   * Get rate limit stats for all providers
   */
  getRateLimitStats() {
    return {
      weather: this.weatherProvider?.getRateLimitStats() || null,
      news: this.newsProvider?.getRateLimitStats() || null,
      openai: this.openaiProvider?.getRateLimitStats() || null,
    };
  }

  /**
   * Get provider status
   */
  getProviderStatus() {
    return {
      weather: {
        enabled: !!this.weatherProvider,
        configured: !!this.weatherProvider,
      },
      news: {
        enabled: !!this.newsProvider,
        configured: !!this.newsProvider,
      },
      openai: {
        enabled: !!this.openaiProvider,
        configured: !!this.openaiProvider,
      },
    };
  }
}

