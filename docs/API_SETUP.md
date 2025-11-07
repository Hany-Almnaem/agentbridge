# API Setup Guide

This guide explains how to get **free API keys** for the premium API endpoints in AgentBridge.

All of these APIs offer **free tiers** that are perfect for development and hackathon demos!

---

## 🌤️ OpenWeatherMap API (Required for Weather)

**Endpoint:** `/api/premium/weather`  
**Price:** 0.02 USDC per call  
**Free Tier:** 60 calls/minute, 1,000,000 calls/month

### Setup:

1. Visit: https://openweathermap.org/api
2. Click **"Sign Up"** (top right)
3. Create a free account
4. After email verification, go to **"API keys"** tab
5. Copy your API key (it may take a few minutes to activate)
6. Add to `.env`:
   ```bash
   OPENWEATHER_API_KEY=your_key_here
   ```

**Test it:**
```bash
# Start server
npm run start:server

# In another terminal, call the weather API
curl http://localhost:3000/api/premium/weather?location=London
# (You'll get a 402 payment required response - that's expected!)
```

---

## 📰 NewsAPI (Required for News)

**Endpoint:** `/api/premium/news`  
**Price:** 0.03 USDC per call  
**Free Tier:** 100 requests/day, 1,000 requests/month

### Setup:

1. Visit: https://newsapi.org/
2. Click **"Get API Key"**
3. Sign up for a free account
4. Copy your API key from the dashboard
5. Add to `.env`:
   ```bash
   NEWS_API_KEY=your_key_here
   ```

**Test it:**
```bash
curl "http://localhost:3000/api/premium/news?topic=technology"
# (You'll get a 402 payment required response)
```

---

## 🤖 OpenAI API (Optional for AI Completions)

**Endpoint:** `/api/premium/ai` (can be added if desired)  
**Free Tier:** $5 credit for new accounts

### Setup (Optional):

1. Visit: https://platform.openai.com/
2. Sign up for an account
3. Go to **API Keys** section
4. Create a new secret key
5. Add to `.env`:
   ```bash
   OPENAI_API_KEY=your_key_here
   ```

**Note:** This is **optional** for the hackathon demo. The Weather and News APIs are sufficient to demonstrate the payment system.

---

## ✅ Verification

After adding your API keys to `.env`, restart the server and check provider status:

```bash
# Restart server
npm run start:server

# Check provider status
curl http://localhost:3000/api/providers/status

# Check provider health (makes actual API calls)
curl http://localhost:3000/api/providers/health
```

**Expected output (with Weather & News keys):**
```json
{
  "providers": {
    "weather": {
      "enabled": true,
      "configured": true
    },
    "news": {
      "enabled": true,
      "configured": true
    },
    "openai": {
      "enabled": false,
      "configured": false
    }
  },
  ...
}
```

---

## 🧪 Testing with Real APIs

### 1. Without Payment (get 402 challenge):

```bash
curl -H "X-Agent-Id: test-agent" \
  http://localhost:3000/api/premium/weather?location=Tokyo
```

**Response:** 402 Payment Required with payment instructions

### 2. With Payment (requires devnet USDC transaction):

```bash
# First, send 0.02 USDC to the merchant wallet on Solana devnet
# Then retry with the transaction signature:

curl -H "X-Agent-Id: test-agent" \
  -H "X-Payment-Session: <session_id_from_402>" \
  -H "X-Payment-Signature: <your_transaction_signature>" \
  http://localhost:3000/api/premium/weather?location=Tokyo
```

**Response:** 200 OK with real weather data!

---

## 🚨 Troubleshooting

### "Weather API not configured"
- Check that `OPENWEATHER_API_KEY` is set in `.env`
- Verify the key is activated (may take 10-15 minutes after signup)
- Test the key directly: `curl "https://api.openweathermap.org/data/2.5/weather?q=London&appid=YOUR_KEY"`

### "News API not configured"
- Check that `NEWS_API_KEY` is set in `.env`
- Verify you haven't exceeded the 100 requests/day limit
- Test the key directly: `curl "https://newsapi.org/v2/everything?q=test&apiKey=YOUR_KEY"`

### Rate Limit Errors
- OpenWeatherMap: 60 calls/minute (our code limits to 50/minute)
- NewsAPI: 100 calls/day (our code tracks this)
- Wait a few minutes or get a new key

---

## 💰 Cost Summary

| API | Free Tier | Paid Tier | Recommended for Hackathon |
|-----|-----------|-----------|---------------------------|
| **OpenWeatherMap** | 1M calls/month | $40/month for 5M | ✅ Free tier is perfect |
| **NewsAPI** | 100 calls/day | $449/month | ✅ Free tier sufficient |
| **OpenAI** | $5 credit | Pay as you go | ⚠️ Optional |

**Total Cost for Hackathon:** **$0** using free tiers! 🎉

---

## 🎯 What's Next?

Once your API keys are configured:

1. ✅ Test the HTTP endpoints directly
2. ✅ Connect Claude Desktop to the MCP server
3. ✅ Ask Claude to: "List available APIs"
4. ✅ Ask Claude to: "Get the weather for Paris"
5. ✅ Claude will see the 402 payment challenge
6. ✅ Make the payment on Solana devnet
7. ✅ Claude gets the real weather data! 🎉

---

## 📚 Additional Resources

- **OpenWeatherMap Docs:** https://openweathermap.org/api
- **NewsAPI Docs:** https://newsapi.org/docs
- **Solana Devnet Faucet:** https://faucet.solana.com/
- **USDC Devnet Faucet:** https://faucet.circle.com/

---

**Need help?** Check the logs in `logs/combined.log` for detailed error messages.

