/**
 * API Debug Script
 * 
 * Helps diagnose API configuration issues
 */

import { WeatherProvider } from '../src/proxy/weather-provider';
import { NewsProvider } from '../src/proxy/news-provider';
import logger from '../src/utils/logger';
import * as dotenv from 'dotenv';

dotenv.config();

async function debugAPIs() {
  console.log('');
  console.log('='.repeat(70));
  console.log('  API CONFIGURATION DEBUG');
  console.log('='.repeat(70));
  console.log('');

  // Check environment variables
  console.log('📋 Environment Variables:');
  console.log(`   OPENWEATHER_API_KEY: ${process.env.OPENWEATHER_API_KEY ? '✅ Set (' + process.env.OPENWEATHER_API_KEY.slice(0, 8) + '...)' : '❌ Not set'}`);
  console.log(`   NEWS_API_KEY: ${process.env.NEWS_API_KEY ? '✅ Set (' + process.env.NEWS_API_KEY.slice(0, 8) + '...)' : '❌ Not set'}`);
  console.log(`   OPENAI_API_KEY: ${process.env.OPENAI_API_KEY ? '✅ Set (optional)' : '⚠️ Not set (optional)'}`);
  console.log('');

  // Test Weather API
  if (process.env.OPENWEATHER_API_KEY) {
    console.log('🌤️  Testing OpenWeatherMap API...');
    try {
      const weatherProvider = new WeatherProvider(process.env.OPENWEATHER_API_KEY);
      
      console.log('   ⏳ Making test call to OpenWeatherMap...');
      const weatherData = await weatherProvider.getCurrentWeather('London');
      
      console.log('   ✅ Weather API Working!');
      console.log(`   📍 Location: ${weatherData.location}, ${weatherData.country}`);
      console.log(`   🌡️  Temperature: ${weatherData.temperature}°F`);
      console.log(`   ☁️  Condition: ${weatherData.condition} (${weatherData.description})`);
      console.log(`   💨 Wind: ${weatherData.windSpeed} mph`);
      console.log(`   💧 Humidity: ${weatherData.humidity}%`);
      console.log('');
    } catch (error: any) {
      console.log('   ❌ Weather API Failed!');
      console.log(`   Error: ${error.message}`);
      console.log('');
      console.log('   🔧 Troubleshooting:');
      console.log('   1. Check your API key is valid');
      console.log('   2. Wait 10-15 minutes after signup for activation');
      console.log('   3. Verify at: https://home.openweathermap.org/api_keys');
      console.log('   4. Test directly: curl "https://api.openweathermap.org/data/2.5/weather?q=London&appid=YOUR_KEY"');
      console.log('');
    }
  } else {
    console.log('⚠️  OpenWeatherMap API key not configured');
    console.log('   Get a free key: https://openweathermap.org/api');
    console.log('');
  }

  // Test News API
  if (process.env.NEWS_API_KEY) {
    console.log('📰 Testing NewsAPI...');
    try {
      const newsProvider = new NewsProvider(process.env.NEWS_API_KEY);
      
      console.log('   ⏳ Making test call to NewsAPI...');
      const newsData = await newsProvider.getTopHeadlines('technology', 3);
      
      console.log('   ✅ News API Working!');
      console.log(`   📊 Total Results: ${newsData.totalResults}`);
      console.log(`   📰 Articles Retrieved: ${newsData.articles.length}`);
      if (newsData.articles.length > 0) {
        console.log(`   📄 Sample: "${newsData.articles[0].title.slice(0, 60)}..."`);
      }
      console.log('');
    } catch (error: any) {
      console.log('   ❌ News API Failed!');
      console.log(`   Error: ${error.message}`);
      console.log('');
      console.log('   🔧 Troubleshooting:');
      console.log('   1. Check your API key is valid');
      console.log('   2. Verify at: https://newsapi.org/account');
      console.log('   3. Check daily limit (100 requests/day on free tier)');
      console.log('   4. Test directly: curl "https://newsapi.org/v2/everything?q=test&apiKey=YOUR_KEY"');
      console.log('');
    }
  } else {
    console.log('⚠️  NewsAPI key not configured');
    console.log('   Get a free key: https://newsapi.org/');
    console.log('');
  }

  // Summary
  console.log('='.repeat(70));
  console.log('  SUMMARY');
  console.log('='.repeat(70));
  console.log('');
  
  const weatherConfigured = !!process.env.OPENWEATHER_API_KEY;
  const newsConfigured = !!process.env.NEWS_API_KEY;
  
  if (weatherConfigured && newsConfigured) {
    console.log('🎉 Both APIs configured!');
  } else if (weatherConfigured || newsConfigured) {
    console.log('⚠️  Partial configuration - you can proceed but some features will be limited');
    if (!weatherConfigured) {
      console.log('   ❌ Weather API not configured');
    }
    if (!newsConfigured) {
      console.log('   ❌ News API not configured');
    }
  } else {
    console.log('⚠️  No APIs configured - endpoints will return 503 errors');
  }
  console.log('');
  console.log('💡 Next: Restart your server to pick up the new .env values!');
  console.log('   npm run start:server');
  console.log('');
}

debugAPIs()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

