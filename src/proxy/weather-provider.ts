/**
 * OpenWeatherMap API Provider
 * 
 * Provides current weather data using OpenWeatherMap's free tier API
 * Free tier: 60 calls/minute, 1,000,000 calls/month
 * 
 * Sign up: https://openweathermap.org/api
 */

import { BaseAPIProvider } from './base-provider';
import logger from '../utils/logger';

/**
 * Weather data response
 */
export interface WeatherData {
  location: string;
  country: string;
  temperature: number;
  feelsLike: number;
  condition: string;
  description: string;
  humidity: number;
  pressure: number;
  windSpeed: number;
  windDirection: number;
  clouds: number;
  visibility: number;
  sunrise: string;
  sunset: string;
  timestamp: string;
}

/**
 * OpenWeatherMap API response structure
 */
interface OpenWeatherMapResponse {
  coord: {
    lon: number;
    lat: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  base: string;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  visibility: number;
  wind: {
    speed: number;
    deg: number;
  };
  clouds: {
    all: number;
  };
  dt: number;
  sys: {
    type: number;
    id: number;
    country: string;
    sunrise: number;
    sunset: number;
  };
  timezone: number;
  id: number;
  name: string;
  cod: number;
}

/**
 * OpenWeatherMap Provider
 */
export class WeatherProvider extends BaseAPIProvider {
  constructor(apiKey: string) {
    super(
      'OpenWeatherMap',
      'https://api.openweathermap.org/data/2.5',
      apiKey,
      { maxRequests: 50, windowMs: 60000 } // 50 requests per minute (conservative)
    );
  }

  /**
   * Get current weather for a location
   */
  async getCurrentWeather(location: string): Promise<WeatherData> {
    this.validateAPIKey();

    logger.info('Fetching weather data', {
      provider: this.name,
      location,
    });

    try {
      const response = await this.makeRequest<OpenWeatherMapResponse>({
        method: 'GET',
        url: '/weather',
        params: {
          q: location,
          appid: this.apiKey,
          units: 'imperial', // Fahrenheit
        },
      });

      // Transform API response to our format
      const weatherData: WeatherData = {
        location: response.name,
        country: response.sys.country,
        temperature: Math.round(response.main.temp),
        feelsLike: Math.round(response.main.feels_like),
        condition: response.weather[0].main,
        description: response.weather[0].description,
        humidity: response.main.humidity,
        pressure: response.main.pressure,
        windSpeed: Math.round(response.wind.speed),
        windDirection: response.wind.deg,
        clouds: response.clouds.all,
        visibility: response.visibility,
        sunrise: new Date(response.sys.sunrise * 1000).toISOString(),
        sunset: new Date(response.sys.sunset * 1000).toISOString(),
        timestamp: new Date().toISOString(),
      };

      logger.info('Weather data retrieved successfully', {
        location: weatherData.location,
        temperature: weatherData.temperature,
      });

      return weatherData;
    } catch (error: any) {
      logger.error('Failed to fetch weather data', {
        location,
        error: error.message,
      });

      // If API key not configured, return helpful error
      if (!this.apiKey) {
        throw new Error(
          'OpenWeatherMap API key not configured. Get a free key at https://openweathermap.org/api and set OPENWEATHER_API_KEY environment variable.'
        );
      }

      throw error;
    }
  }

  /**
   * Health check - verify API is accessible
   */
  async healthCheck(): Promise<boolean> {
    if (!this.apiKey) {
      logger.warn('OpenWeatherMap API key not configured');
      return false;
    }

    try {
      // Simple test call
      await this.makeRequest({
        method: 'GET',
        url: '/weather',
        params: {
          q: 'London',
          appid: this.apiKey,
          units: 'imperial',
        },
      });

      logger.info('OpenWeatherMap health check passed');
      return true;
    } catch (error) {
      logger.error('OpenWeatherMap health check failed', { error });
      return false;
    }
  }
}

