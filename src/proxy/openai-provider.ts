/**
 * OpenAI API Provider
 * 
 * Provides AI completions using OpenAI's API
 * Note: This is an optional provider for extended functionality
 * Free tier: $5 credit for new accounts
 * 
 * Sign up: https://platform.openai.com/
 * 
 * For demo purposes, this can remain unconfigured and will gracefully fall back
 */

import { BaseAPIProvider } from './base-provider';
import logger from '../utils/logger';

/**
 * OpenAI completion request
 */
export interface CompletionRequest {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
}

/**
 * OpenAI completion response
 */
export interface CompletionResponse {
  text: string;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  timestamp: string;
}

/**
 * OpenAI API response structure
 */
interface OpenAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    text: string;
    index: number;
    logprobs: null;
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * OpenAI Provider
 */
export class OpenAIProvider extends BaseAPIProvider {
  constructor(apiKey: string) {
    super(
      'OpenAI',
      'https://api.openai.com/v1',
      apiKey,
      { maxRequests: 60, windowMs: 60000 } // 60 requests per minute
    );
  }

  /**
   * Generate text completion
   */
  async generateCompletion(
    request: CompletionRequest
  ): Promise<CompletionResponse> {
    this.validateAPIKey();

    logger.info('Generating AI completion', {
      provider: this.name,
      promptLength: request.prompt.length,
    });

    try {
      const response = await this.makeRequest<OpenAIResponse>({
        method: 'POST',
        url: '/completions',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        data: {
          model: 'gpt-3.5-turbo-instruct',
          prompt: request.prompt,
          max_tokens: request.maxTokens || 100,
          temperature: request.temperature || 0.7,
        },
      });

      const completion: CompletionResponse = {
        text: response.choices[0].text.trim(),
        model: response.model,
        usage: {
          promptTokens: response.usage.prompt_tokens,
          completionTokens: response.usage.completion_tokens,
          totalTokens: response.usage.total_tokens,
        },
        timestamp: new Date().toISOString(),
      };

      logger.info('AI completion generated', {
        outputLength: completion.text.length,
        tokens: completion.usage.totalTokens,
      });

      return completion;
    } catch (error: any) {
      logger.error('Failed to generate completion', {
        error: error.message,
      });

      if (!this.apiKey) {
        throw new Error(
          'OpenAI API key not configured. Get a key at https://platform.openai.com/ and set OPENAI_API_KEY environment variable. ' +
            'Note: This is optional for basic functionality.'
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
      logger.warn('OpenAI API key not configured (optional)');
      return false;
    }

    try {
      await this.makeRequest({
        method: 'GET',
        url: '/models',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      logger.info('OpenAI health check passed');
      return true;
    } catch (error) {
      logger.error('OpenAI health check failed', { error });
      return false;
    }
  }
}

