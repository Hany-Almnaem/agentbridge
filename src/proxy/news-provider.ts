/**
 * NewsAPI.org Provider
 * 
 * Provides news articles from various sources
 * Free tier: 100 requests/day
 * 
 * Sign up: https://newsapi.org/
 */

import { BaseAPIProvider } from './base-provider';
import logger from '../utils/logger';

/**
 * News article
 */
export interface NewsArticle {
  title: string;
  description: string;
  url: string;
  source: string;
  author: string | null;
  publishedAt: string;
  content: string | null;
  imageUrl: string | null;
}

/**
 * News response
 */
export interface NewsResponse {
  topic: string;
  totalResults: number;
  articles: NewsArticle[];
  timestamp: string;
}

/**
 * NewsAPI.org response structure
 */
interface NewsAPIResponse {
  status: string;
  totalResults: number;
  articles: Array<{
    source: {
      id: string | null;
      name: string;
    };
    author: string | null;
    title: string;
    description: string;
    url: string;
    urlToImage: string | null;
    publishedAt: string;
    content: string | null;
  }>;
}

/**
 * NewsAPI Provider
 */
export class NewsProvider extends BaseAPIProvider {
  constructor(apiKey: string) {
    super(
      'NewsAPI',
      'https://newsapi.org/v2',
      apiKey,
      { maxRequests: 100, windowMs: 86400000 } // 100 requests per day
    );
  }

  /**
   * Get top headlines for a topic
   */
  async getTopHeadlines(
    topic: string,
    limit: number = 5
  ): Promise<NewsResponse> {
    this.validateAPIKey();

    logger.info('Fetching news', {
      provider: this.name,
      topic,
      limit,
    });

    try {
      const response = await this.makeRequest<NewsAPIResponse>({
        method: 'GET',
        url: '/everything',
        params: {
          q: topic,
          apiKey: this.apiKey,
          pageSize: limit,
          sortBy: 'publishedAt',
          language: 'en',
        },
      });

      // Transform API response
      const newsResponse: NewsResponse = {
        topic,
        totalResults: response.totalResults,
        articles: response.articles.map((article) => ({
          title: article.title,
          description: article.description || '',
          url: article.url,
          source: article.source.name,
          author: article.author,
          publishedAt: article.publishedAt,
          content: article.content,
          imageUrl: article.urlToImage,
        })),
        timestamp: new Date().toISOString(),
      };

      logger.info('News retrieved successfully', {
        topic,
        articlesCount: newsResponse.articles.length,
      });

      return newsResponse;
    } catch (error: any) {
      logger.error('Failed to fetch news', {
        topic,
        error: error.message,
      });

      if (!this.apiKey) {
        throw new Error(
          'NewsAPI key not configured. Get a free key at https://newsapi.org/ and set NEWS_API_KEY environment variable.'
        );
      }

      throw error;
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    if (!this.apiKey) {
      logger.warn('NewsAPI key not configured');
      return false;
    }

    try {
      await this.makeRequest({
        method: 'GET',
        url: '/everything',
        params: {
          q: 'technology',
          apiKey: this.apiKey,
          pageSize: 1,
        },
      });

      logger.info('NewsAPI health check passed');
      return true;
    } catch (error) {
      logger.error('NewsAPI health check failed', { error });
      return false;
    }
  }
}

