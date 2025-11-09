# Deployment Guide

Production deployment instructions for AgentBridge.

---

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Configuration](#environment-configuration)
3. [Mainnet Setup](#mainnet-setup)
4. [Deployment Options](#deployment-options)
5. [Security Hardening](#security-hardening)
6. [Monitoring & Logging](#monitoring--logging)
7. [Scaling](#scaling)
8. [Maintenance](#maintenance)

---

## Pre-Deployment Checklist

Before deploying to production:

### Code Quality
- [ ] All tests passing (`npm test`)
- [ ] TypeScript compiles without errors (`npx tsc --noEmit`)
- [ ] Linting passes (`npm run lint`)
- [ ] Code formatted (`npm run format`)
- [ ] No security vulnerabilities (`npm audit`)

### Configuration
- [ ] Production `.env` file ready
- [ ] Mainnet wallet configured
- [ ] Mainnet USDC obtained
- [ ] API keys validated
- [ ] CORS origins configured
- [ ] Rate limits set appropriately

### Infrastructure
- [ ] Domain name acquired
- [ ] SSL certificate obtained
- [ ] Database configured (if used)
- [ ] Redis configured (recommended)
- [ ] Monitoring tools set up
- [ ] Backup strategy defined

### Testing
- [ ] Tested on mainnet devnet clone
- [ ] Load testing completed
- [ ] Payment flow verified
- [ ] API integrations tested
- [ ] Failover scenarios tested

---

## Environment Configuration

### Production .env File

```bash
#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PRODUCTION ENVIRONMENT
#━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# Server Configuration
NODE_ENV=production
PORT=3000

# Solana Configuration (MAINNET)
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_NETWORK=mainnet
MERCHANT_WALLET_PUBLIC_KEY=YOUR_MAINNET_WALLET_ADDRESS
USDC_MINT=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v

# Security
SESSION_EXPIRY_MINUTES=5
MAX_PAYMENT_AMOUNT=100.0
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# API Keys (Production)
OPENWEATHER_API_KEY=prod_key_here
NEWS_API_KEY=prod_key_here
OPENAI_API_KEY=prod_key_here

# Logging
LOG_LEVEL=warn
LOG_TO_FILE=true

# Optional: External Services
REDIS_URL=redis://your-redis-host:6379
DATABASE_URL=postgresql://user:pass@host:5432/agentbridge
SENTRY_DSN=https://...@sentry.io/...

# Monitoring
PROMETHEUS_PORT=9090
```

### Important Differences from Development

| Variable | Development | Production |
|----------|-------------|------------|
| `NODE_ENV` | development | **production** |
| `SOLANA_RPC_URL` | devnet RPC | **Mainnet RPC** |
| `SOLANA_NETWORK` | devnet | **mainnet** |
| `USDC_MINT` | Devnet address | **Mainnet address** |
| `LOG_LEVEL` | info/debug | **warn/error** |
| `ALLOWED_ORIGINS` | * | **Specific domains** |

---

## Mainnet Setup

### 1. Create Mainnet Wallet

**⚠️ CRITICAL:** This will hold real funds. Use hardware wallet or secure key management.

```bash
# Generate new keypair
solana-keygen new -o mainnet-keypair.json

# Or use hardware wallet
solana-keygen pubkey usb://ledger
```

**Save the seed phrase securely!**

### 2. Fund Wallet with SOL

You'll need SOL for transaction fees.

**Minimum:** 0.1 SOL (~$10 at time of writing)

**Purchase SOL:**
- Coinbase, Binance, Kraken, etc.
- Transfer to your wallet address

**Verify balance:**
```bash
solana balance -k ./mainnet-keypair.json --url mainnet-beta
```

### 3. Get Mainnet USDC

**Option A: Buy on Exchange**
1. Purchase USDC on exchange
2. Withdraw to your Solana wallet address
3. Ensure you select "Solana" network

**Option B: Swap on DEX**
1. Use Jupiter, Raydium, or Orca
2. Swap SOL for USDC
3. Confirm in wallet

**Verify USDC balance:**
```bash
spl-token balance EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v \
  --owner ./mainnet-keypair.json \
  --url mainnet-beta
```

### 4. Update Configuration

Edit `.env`:
```bash
MERCHANT_WALLET_PUBLIC_KEY=<your_mainnet_address>
USDC_MINT=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_NETWORK=mainnet
```

### 5. Test on Mainnet

**⚠️ Use Small Amounts for Testing**

```bash
# Start server with mainnet config
npm run build
npm run start:server

# Test with minimal payment (0.01 USDC)
curl http://localhost:3000/api/test \
  -H "x-agent-id: mainnet-test"
```

Make a small test payment and verify it works before going live.

---

## Deployment Options

### Option 1: VPS (DigitalOcean, Linode, Vultr)

**Recommended for:** Small to medium deployments

**Steps:**

1. **Create VPS**
   ```bash
   # Minimum specs:
   # - 2 CPU cores
   # - 4GB RAM
   # - 50GB SSD
   # - Ubuntu 22.04 LTS
   ```

2. **Setup Server**
   ```bash
   # SSH into server
   ssh root@your-server-ip
   
   # Update system
   apt update && apt upgrade -y
   
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
   apt-get install -y nodejs
   
   # Install PM2 (process manager)
   npm install -g pm2
   
   # Install nginx (reverse proxy)
   apt install -y nginx
   
   # Install certbot (SSL)
   apt install -y certbot python3-certbot-nginx
   ```

3. **Deploy Code**
   ```bash
   # Clone repository
   cd /opt
   git clone https://github.com/yourusername/agentbridge.git
   cd agentbridge
   
   # Install dependencies
   npm install --production
   
   # Build
   npm run build
   
   # Copy production .env
   nano .env  # Paste production config
   
   # Copy mainnet keypair (securely!)
   # Use SCP or similar secure method
   ```

4. **Configure PM2**
   ```bash
   # Create ecosystem file
   cat > ecosystem.config.js << 'EOF'
   module.exports = {
     apps: [{
       name: 'agentbridge',
       script: './dist/server.js',
       instances: 2,
       exec_mode: 'cluster',
       env: {
         NODE_ENV: 'production'
       },
       error_file: './logs/pm2-error.log',
       out_file: './logs/pm2-out.log',
       log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
     }]
   };
   EOF
   
   # Start with PM2
   pm2 start ecosystem.config.js
   
   # Save PM2 configuration
   pm2 save
   
   # Setup PM2 to start on boot
   pm2 startup
   ```

5. **Configure Nginx**
   ```bash
   cat > /etc/nginx/sites-available/agentbridge << 'EOF'
   server {
       listen 80;
       server_name yourdomain.com www.yourdomain.com;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   EOF
   
   # Enable site
   ln -s /etc/nginx/sites-available/agentbridge /etc/nginx/sites-enabled/
   
   # Test nginx config
   nginx -t
   
   # Restart nginx
   systemctl restart nginx
   ```

6. **Setup SSL**
   ```bash
   # Get SSL certificate
   certbot --nginx -d yourdomain.com -d www.yourdomain.com
   
   # Auto-renewal is configured by default
   # Test renewal:
   certbot renew --dry-run
   ```

7. **Configure Firewall**
   ```bash
   ufw allow 22/tcp   # SSH
   ufw allow 80/tcp   # HTTP
   ufw allow 443/tcp  # HTTPS
   ufw enable
   ```

---

### Option 2: Docker Deployment

**Recommended for:** Containerized environments, Kubernetes

**1. Create Dockerfile**

```dockerfile
# Dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy source
COPY . .

# Build TypeScript
RUN npm run build

# Production image
FROM node:18-alpine

WORKDIR /app

# Copy built files and dependencies
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

USER nodejs

EXPOSE 3000

CMD ["node", "dist/server.js"]
```

**2. Create docker-compose.yml**

```yaml
version: '3.8'

services:
  agentbridge:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    env_file:
      - .env
    restart: unless-stopped
    volumes:
      - ./logs:/app/logs
    depends_on:
      - redis
    networks:
      - agentbridge-net

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    volumes:
      - redis-data:/data
    networks:
      - agentbridge-net

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - agentbridge
    restart: unless-stopped
    networks:
      - agentbridge-net

volumes:
  redis-data:

networks:
  agentbridge-net:
    driver: bridge
```

**3. Build and Run**

```bash
# Build image
docker-compose build

# Start services
docker-compose up -d

# View logs
docker-compose logs -f agentbridge

# Stop services
docker-compose down
```

---

### Option 3: Cloud Platform (AWS, GCP, Azure)

#### AWS Elastic Beanstalk

**1. Install EB CLI**
```bash
pip install awsebcli
```

**2. Initialize**
```bash
eb init -p node.js-18 agentbridge
```

**3. Create Environment**
```bash
eb create agentbridge-prod \
  --instance-type t3.medium \
  --envvars "$(cat .env | grep -v '^#' | xargs)"
```

**4. Deploy**
```bash
eb deploy
```

#### Google Cloud Run

**1. Build Container**
```bash
gcloud builds submit --tag gcr.io/PROJECT-ID/agentbridge
```

**2. Deploy**
```bash
gcloud run deploy agentbridge \
  --image gcr.io/PROJECT-ID/agentbridge \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "$(cat .env | grep -v '^#' | xargs)"
```

#### Azure Container Instances

**1. Create Resource Group**
```bash
az group create --name agentbridge-rg --location eastus
```

**2. Deploy Container**
```bash
az container create \
  --resource-group agentbridge-rg \
  --name agentbridge \
  --image yourdockerhub/agentbridge:latest \
  --dns-name-label agentbridge \
  --ports 3000 \
  --environment-variables $(cat .env | grep -v '^#' | xargs)
```

---

## Security Hardening

### 1. Secure Keypair Storage

**Never commit keypair to repository!**

**Options:**
- **AWS Secrets Manager** - Store encrypted keypair
- **HashiCorp Vault** - Enterprise secret management
- **Hardware Wallet** - For maximum security

**Example with AWS Secrets Manager:**
```typescript
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

async function getKeypair() {
  const client = new SecretsManagerClient({ region: 'us-east-1' });
  const response = await client.send(
    new GetSecretValueCommand({ SecretId: 'agentbridge/mainnet-keypair' })
  );
  return JSON.parse(response.SecretString);
}
```

### 2. Environment Variables

**Never expose `.env` in repository or logs!**

```bash
# .gitignore should include:
.env
.env.production
.env.local
keypair.json
mainnet-keypair.json
```

### 3. CORS Configuration

Restrict origins in production:

```bash
# .env
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

Update `src/server.ts`:
```typescript
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));
```

### 4. Rate Limiting

Implement stricter rate limits for production:

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
});

app.use('/api/', limiter);
```

### 5. Helmet.js Security Headers

```bash
npm install helmet
```

```typescript
import helmet from 'helmet';
app.use(helmet());
```

### 6. API Key Rotation

Regularly rotate API keys:
- OpenWeatherMap: Every 90 days
- NewsAPI: Every 90 days
- Generate new keys before old ones expire

### 7. SSL/TLS

**Always use HTTPS in production!**

Let's Encrypt provides free SSL certificates:
```bash
certbot --nginx -d yourdomain.com
```

### 8. Monitoring & Alerts

Set up alerts for:
- Failed authentication attempts
- Unusual payment patterns
- High error rates
- Resource exhaustion

---

## Monitoring & Logging

### 1. Structured Logging

Already implemented with Winston. Ensure production logs to file:

```typescript
// src/utils/logger.ts already configured
// Logs to:
// - logs/error.log (errors only)
// - logs/combined.log (all logs)
```

### 2. External Logging Service

**Option A: Papertrail**
```bash
# Install winston-papertrail
npm install winston-papertrail

# Add to logger.ts:
import { Papertrail } from 'winston-papertrail';

logger.add(new Papertrail({
  host: 'logs.papertrailapp.com',
  port: 12345
}));
```

**Option B: Loggly**
```bash
npm install winston-loggly-bulk

import { Loggly } from 'winston-loggly-bulk';

logger.add(new Loggly({
  token: 'YOUR-TOKEN',
  subdomain: 'your-subdomain',
  tags: ['agentbridge', 'production']
}));
```

### 3. Application Performance Monitoring

**New Relic:**
```bash
npm install newrelic

# Copy config
cp node_modules/newrelic/newrelic.js .

# Edit newrelic.js with your license key

# Add to server.ts (first line):
require('newrelic');
```

**Datadog:**
```bash
npm install dd-trace

// server.ts
import tracer from 'dd-trace';
tracer.init();
```

### 4. Uptime Monitoring

**External Services:**
- **UptimeRobot** (free for basic monitoring)
- **Pingdom**
- **StatusCake**

Monitor these endpoints:
- `https://yourdomain.com/health`
- `https://yourdomain.com/health/solana`

### 5. Prometheus Metrics

```bash
npm install prom-client

// src/metrics.ts
import promClient from 'prom-client';

const register = new promClient.Registry();

export const paymentCounter = new promClient.Counter({
  name: 'agentbridge_payments_total',
  help: 'Total payments processed',
  labelNames: ['status', 'agent']
});

register.registerMetric(paymentCounter);

// Expose metrics endpoint
app.get('/metrics', (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(register.metrics());
});
```

---

## Scaling

### Horizontal Scaling

**Architecture:**
```
Internet
    │
    └─→ Load Balancer (nginx)
            │
            ├─→ AgentBridge Instance 1 ──┐
            ├─→ AgentBridge Instance 2 ──┼─→ Shared Redis
            └─→ AgentBridge Instance N ──┘       │
                                               Solana
```

**Requirements:**
1. **Shared Session Storage** - Move from in-memory to Redis
2. **Shared Logging** - External logging service
3. **Load Balancer** - Nginx or cloud LB

**Redis Session Storage:**

```typescript
// Install redis
npm install redis

// src/session/redis-store.ts
import { createClient } from 'redis';

const client = createClient({
  url: process.env.REDIS_URL
});

await client.connect();

// Store session
await client.setEx(`session:${sessionId}`, 300, JSON.stringify(session));

// Get session
const data = await client.get(`session:${sessionId}`);
```

### Vertical Scaling

**Recommended Specs by Load:**

| Load | CPU | RAM | Disk |
|------|-----|-----|------|
| **Light** (<100 req/min) | 1 core | 2GB | 20GB |
| **Medium** (<1000 req/min) | 2 cores | 4GB | 50GB |
| **Heavy** (1000+ req/min) | 4+ cores | 8GB+ | 100GB+ |

### Database for Analytics

For larger deployments, use PostgreSQL:

```bash
npm install pg

// src/analytics/db.ts
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Store payment
await pool.query(
  'INSERT INTO payments (session_id, agent_id, amount, signature) VALUES ($1, $2, $3, $4)',
  [sessionId, agentId, amount, signature]
);
```

---

## Maintenance

### Regular Tasks

**Daily:**
- [ ] Check error logs
- [ ] Monitor transaction success rate
- [ ] Verify API provider health

**Weekly:**
- [ ] Review analytics
- [ ] Check server resources (CPU, RAM, disk)
- [ ] Verify SSL certificate validity
- [ ] Update dependencies (`npm outdated`)

**Monthly:**
- [ ] Rotate API keys
- [ ] Review and optimize database queries
- [ ] Check for security updates
- [ ] Backup configuration
- [ ] Test disaster recovery

### Backup Strategy

**Critical Data to Backup:**
1. **Keypair** - Encrypted, offsite storage
2. **Configuration** - `.env` file
3. **Analytics Database** - If using PostgreSQL
4. **Logs** - Archive old logs

**Backup Script:**
```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d)
BACKUP_DIR="/backups"

# Backup configuration (encrypted)
tar -czf $BACKUP_DIR/config-$DATE.tar.gz .env ecosystem.config.js
gpg --encrypt --recipient your@email.com $BACKUP_DIR/config-$DATE.tar.gz

# Backup logs
tar -czf $BACKUP_DIR/logs-$DATE.tar.gz logs/

# Upload to S3 (optional)
aws s3 cp $BACKUP_DIR/ s3://your-backup-bucket/ --recursive

# Clean old backups (keep 30 days)
find $BACKUP_DIR -type f -mtime +30 -delete
```

### Disaster Recovery

**Recovery Plan:**

1. **Server Failure**
   - Spin up new VPS
   - Deploy latest code
   - Restore `.env` from backup
   - Restore keypair
   - Start services

2. **Keypair Compromise**
   - Generate new mainnet wallet immediately
   - Transfer funds to new wallet
   - Update configuration
   - Redeploy
   - Notify users

3. **Database Corruption**
   - Restore from latest backup
   - Replay transaction logs if available
   - Verify data integrity

**Expected Recovery Time:** < 1 hour with proper backups

---

## Post-Deployment Checklist

After deployment:

- [ ] Server accessible via domain
- [ ] SSL certificate valid
- [ ] Health check passes
- [ ] Payment flow works on mainnet
- [ ] All API providers responding
- [ ] Monitoring alerts configured
- [ ] Logs being collected
- [ ] Backups configured
- [ ] Load testing completed
- [ ] Documentation updated
- [ ] Team notified of deployment

---

## Support & Troubleshooting

### Common Issues

**High Memory Usage:**
- Implement session cleanup
- Move sessions to Redis
- Increase server RAM

**Slow Response Times:**
- Enable response caching
- Optimize database queries
- Scale horizontally

**Payment Verification Failures:**
- Check Solana RPC endpoint
- Verify network connectivity
- Consider backup RPC endpoints

### Getting Help

- Check logs: `tail -f logs/error.log`
- Review metrics: `curl http://localhost:9090/metrics`
- Contact support: support@yourdomain.com

---

**Deployment complete!** Your AgentBridge instance is production-ready. 🚀

Monitor your deployment and adjust scaling as needed based on actual usage patterns.

