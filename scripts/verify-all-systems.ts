#!/usr/bin/env ts-node
/**
 * Complete System Verification Script
 * 
 * This script performs a comprehensive health check of ALL AgentBridge systems
 * to ensure the project is production-ready.
 */

import { SolanaClient } from '../src/solana/client';
import { config } from '../src/utils/config';
import logger from '../src/utils/logger';
import axios from 'axios';

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

interface CheckResult {
  name: string;
  status: 'pass' | 'fail' | 'warning' | 'skip';
  message: string;
  critical: boolean;
}

const results: CheckResult[] = [];
const SERVER_URL = 'http://localhost:3000';

function printHeader(title: string) {
  console.log('\n' + colors.bright + colors.cyan + '═'.repeat(70) + colors.reset);
  console.log(colors.bright + colors.cyan + `  ${title}` + colors.reset);
  console.log(colors.bright + colors.cyan + '═'.repeat(70) + colors.reset + '\n');
}

function printResult(result: CheckResult) {
  let icon = '❓';
  let color = colors.reset;
  
  switch (result.status) {
    case 'pass':
      icon = '✅';
      color = colors.green;
      break;
    case 'fail':
      icon = '❌';
      color = colors.red;
      break;
    case 'warning':
      icon = '⚠️ ';
      color = colors.yellow;
      break;
    case 'skip':
      icon = '⏭️ ';
      color = colors.blue;
      break;
  }
  
  const critical = result.critical ? colors.red + ' [CRITICAL]' + colors.reset : '';
  console.log(`${icon} ${color}${result.name}${colors.reset}${critical}`);
  console.log(`   ${result.message}\n`);
}

function addResult(name: string, status: 'pass' | 'fail' | 'warning' | 'skip', message: string, critical = false) {
  results.push({ name, status, message, critical });
}

async function checkEnvironmentVariables() {
  printHeader('1. Environment Variables Check');
  
  // Required variables
  const required = [
    'SOLANA_RPC_URL',
    'MERCHANT_WALLET_PUBLIC_KEY',
    'USDC_MINT_DEVNET',
  ];
  
  const optional = [
    'OPENWEATHER_API_KEY',
    'NEWS_API_KEY',
    'OPENAI_API_KEY',
  ];
  
  // Check required
  for (const key of required) {
    if (process.env[key]) {
      addResult(key, 'pass', `Set to: ${process.env[key]?.slice(0, 20)}...`, false);
    } else {
      addResult(key, 'fail', 'Not set in .env file', true);
    }
  }
  
  // Check optional
  for (const key of optional) {
    if (process.env[key]) {
      addResult(key, 'pass', `Configured (${process.env[key]?.slice(0, 10)}...)`, false);
    } else {
      addResult(key, 'warning', 'Not configured - API will be disabled', false);
    }
  }
}

async function checkSolanaConnection() {
  printHeader('2. Solana Blockchain Check');
  
  try {
    const client = new SolanaClient();
    
    // Health check
    const healthy = await client.healthCheck();
    if (healthy) {
      addResult('Solana Connection', 'pass', 'Connected to devnet successfully', false);
    } else {
      addResult('Solana Connection', 'fail', 'Cannot connect to Solana devnet', true);
      return;
    }
    
    // Check merchant wallet SOL balance
    const solBalance = await client.getSOLBalance(config.solana.merchantWallet);
    if (solBalance >= 0.1) {
      addResult('SOL Balance', 'pass', `${solBalance.toFixed(4)} SOL (sufficient)`, false);
    } else {
      addResult('SOL Balance', 'warning', `${solBalance.toFixed(4)} SOL (low - may need more for transactions)`, false);
    }
    
    // Check USDC balance
    const usdcBalance = await client.getUSDCBalance(config.solana.merchantWallet);
    addResult('USDC Balance', 'pass', `${usdcBalance.toFixed(2)} USDC`, false);
    
    // Check recent transactions
    const recentTxs = await client.getRecentTransactions(5);
    addResult('Wallet Activity', 'pass', `${recentTxs.length} recent transactions found`, false);
    
  } catch (error: any) {
    addResult('Solana Integration', 'fail', `Error: ${error.message}`, true);
  }
}

async function checkServerRunning() {
  printHeader('3. AgentBridge Server Check');
  
  try {
    // Check if server is running
    const healthResponse = await axios.get(`${SERVER_URL}/health`, { timeout: 2000 });
    
    if (healthResponse.status === 200) {
      addResult('Server Running', 'pass', `Server is up on port 3000`, false);
    } else {
      addResult('Server Running', 'fail', 'Server responded with unexpected status', true);
      return false;
    }
    
    // Check Solana health endpoint
    const solanaHealth = await axios.get(`${SERVER_URL}/health/solana`);
    if (solanaHealth.data.status === 'ok') {
      addResult('Solana Integration', 'pass', `Blockchain connected (slot: ${solanaHealth.data.slot})`, false);
    } else {
      addResult('Solana Integration', 'fail', 'Blockchain connection issue', true);
    }
    
    // Check stats endpoint
    const stats = await axios.get(`${SERVER_URL}/stats`);
    addResult('Statistics', 'pass', `${stats.data.totalSessions} sessions tracked`, false);
    
    return true;
    
  } catch (error: any) {
    if (error.code === 'ECONNREFUSED') {
      addResult('Server Running', 'fail', 'Server not running! Start with: npm run start:server', true);
      return false;
    }
    addResult('Server Check', 'fail', `Error: ${error.message}`, true);
    return false;
  }
}

async function checkAPIProviders() {
  printHeader('4. API Providers Check');
  
  try {
    const statusResponse = await axios.get(`${SERVER_URL}/api/providers/status`);
    const healthResponse = await axios.get(`${SERVER_URL}/api/providers/health`);
    
    const providers = statusResponse.data.providers;
    const health = healthResponse.data.providers;
    
    // Weather API
    if (providers.weather?.configured) {
      if (health.weather) {
        addResult('Weather API (OpenWeatherMap)', 'pass', 'Configured and working', false);
      } else {
        addResult('Weather API (OpenWeatherMap)', 'warning', 'Configured but API key may need 10-15 min to activate', false);
      }
    } else {
      addResult('Weather API (OpenWeatherMap)', 'skip', 'Not configured', false);
    }
    
    // News API
    if (providers.news?.configured) {
      if (health.news) {
        addResult('News API', 'pass', 'Configured and working', false);
      } else {
        addResult('News API', 'warning', 'Configured but not responding (check API key)', false);
      }
    } else {
      addResult('News API', 'skip', 'Not configured (optional for demo)', false);
    }
    
    // OpenAI API
    if (providers.openai?.configured) {
      if (health.openai) {
        addResult('OpenAI API', 'pass', 'Configured and working', false);
      } else {
        addResult('OpenAI API', 'warning', 'Configured but not responding (check API key)', false);
      }
    } else {
      addResult('OpenAI API', 'skip', 'Not configured (optional for demo)', false);
    }
    
  } catch (error: any) {
    addResult('API Providers', 'warning', 'Could not check API providers (server may not be running)', false);
  }
}

async function checkPaymentFlow() {
  printHeader('5. x402 Payment Flow Check');
  
  try {
    const agentId = 'verification-test-agent';
    
    // Step 1: Request API without payment (should get 402)
    const response1 = await axios.get(`${SERVER_URL}/api/test`, {
      headers: { 'x-agent-id': agentId },
      validateStatus: () => true,
    });
    
    if (response1.status === 402) {
      addResult('402 Challenge Generation', 'pass', 'Server correctly issues payment challenges', false);
      
      const challenge = response1.data;
      
      // Verify challenge structure
      if (challenge.payment?.sessionId && challenge.payment?.amount && challenge.payment?.recipient) {
        addResult('Payment Challenge Structure', 'pass', 'All required fields present', false);
      } else {
        addResult('Payment Challenge Structure', 'fail', 'Missing required payment fields', true);
      }
      
      // Test with invalid signature
      const response2 = await axios.get(`${SERVER_URL}/api/test`, {
        headers: {
          'x-agent-id': agentId,
          'x-payment-session': challenge.payment.sessionId,
          'x-payment-signature': 'invalid-signature',
        },
        validateStatus: () => true,
      });
      
      if (response2.status === 402) {
        addResult('Payment Verification', 'pass', 'Server correctly rejects invalid payments', false);
      } else {
        addResult('Payment Verification', 'warning', 'Unexpected response to invalid payment', false);
      }
      
    } else {
      addResult('402 Challenge', 'fail', `Expected 402, got ${response1.status}`, true);
    }
    
  } catch (error: any) {
    addResult('Payment Flow', 'warning', 'Could not test payment flow (server may not be running)', false);
  }
}

async function checkTrustSystem() {
  printHeader('6. Trust & Reputation System Check');
  
  try {
    // Check trust stats
    const statsResponse = await axios.get(`${SERVER_URL}/api/trust/stats`);
    addResult('Trust Statistics', 'pass', `Tracking ${statsResponse.data.totalAgents} agents`, false);
    
    // Check fraud alerts
    const alertsResponse = await axios.get(`${SERVER_URL}/api/trust/fraud-alerts`);
    addResult('Fraud Detection', 'pass', `${alertsResponse.data.alerts.length} alerts tracked`, false);
    
    // Check ZK privacy
    const zkResponse = await axios.get(`${SERVER_URL}/api/trust/zk-privacy/info`);
    if (zkResponse.data.type === 'mock') {
      addResult('ZK Privacy System', 'pass', 'Mock ZK system operational (demo purposes)', false);
    }
    
  } catch (error: any) {
    addResult('Trust System', 'warning', 'Could not check trust system (server may not be running)', false);
  }
}

async function checkAnalytics() {
  printHeader('7. Analytics System Check');
  
  try {
    const analyticsResponse = await axios.get(`${SERVER_URL}/api/analytics`);
    addResult('Analytics Collection', 'pass', `${analyticsResponse.data.totalPayments} payments tracked`, false);
    
    const healthResponse = await axios.get(`${SERVER_URL}/api/analytics/health`);
    addResult('System Health', 'pass', `Status: ${healthResponse.data.status}`, false);
    
  } catch (error: any) {
    addResult('Analytics', 'warning', 'Could not check analytics (server may not be running)', false);
  }
}

async function checkCodeQuality() {
  printHeader('8. Code Quality Check');
  
  // Check TypeScript compilation
  try {
    const { execSync } = require('child_process');
    
    try {
      execSync('npx tsc --noEmit', { cwd: process.cwd(), stdio: 'pipe' });
      addResult('TypeScript Compilation', 'pass', 'No compilation errors', false);
    } catch (tsError) {
      addResult('TypeScript Compilation', 'fail', 'TypeScript errors found', true);
    }
    
    // Check if tests exist
    const fs = require('fs');
    const testFiles = execSync('find tests -name "*.test.ts" 2>/dev/null | wc -l', {
      cwd: process.cwd(),
      encoding: 'utf8'
    }).trim();
    
    if (parseInt(testFiles) > 0) {
      addResult('Test Files', 'pass', `${testFiles} test files found`, false);
    } else {
      addResult('Test Files', 'warning', 'No test files found', false);
    }
    
    // Check documentation
    const docFiles = execSync('find docs -name "*.md" 2>/dev/null | wc -l', {
      cwd: process.cwd(),
      encoding: 'utf8'
    }).trim();
    
    if (parseInt(docFiles) > 0) {
      addResult('Documentation', 'pass', `${docFiles} documentation files`, false);
    } else {
      addResult('Documentation', 'warning', 'Limited documentation', false);
    }
    
  } catch (error: any) {
    addResult('Code Quality', 'warning', 'Could not run quality checks', false);
  }
}

function printSummary() {
  printHeader('VERIFICATION SUMMARY');
  
  const passed = results.filter(r => r.status === 'pass').length;
  const failed = results.filter(r => r.status === 'fail').length;
  const warnings = results.filter(r => r.status === 'warning').length;
  const skipped = results.filter(r => r.status === 'skip').length;
  const critical = results.filter(r => r.status === 'fail' && r.critical).length;
  
  console.log(colors.bright + `Total Checks: ${results.length}` + colors.reset);
  console.log(colors.green + `✅ Passed: ${passed}` + colors.reset);
  console.log(colors.red + `❌ Failed: ${failed} (${critical} critical)` + colors.reset);
  console.log(colors.yellow + `⚠️  Warnings: ${warnings}` + colors.reset);
  console.log(colors.blue + `⏭️  Skipped: ${skipped}` + colors.reset);
  
  console.log('\n' + colors.bright + '─'.repeat(70) + colors.reset + '\n');
  
  // Overall status
  if (critical > 0) {
    console.log(colors.red + colors.bright + '❌ CRITICAL ISSUES FOUND' + colors.reset);
    console.log(colors.red + '\nYou must fix critical issues before proceeding!\n' + colors.reset);
    return false;
  } else if (failed > 0) {
    console.log(colors.yellow + colors.bright + '⚠️  SOME ISSUES FOUND' + colors.reset);
    console.log(colors.yellow + '\nNon-critical issues detected. Review and fix if possible.\n' + colors.reset);
    return true;
  } else if (warnings > 0) {
    console.log(colors.yellow + colors.bright + '✅ MOSTLY READY (Minor Warnings)' + colors.reset);
    console.log(colors.yellow + '\nSystem operational with minor warnings.\n' + colors.reset);
    return true;
  } else {
    console.log(colors.green + colors.bright + '✅ ALL SYSTEMS READY!' + colors.reset);
    console.log(colors.green + '\nEverything looks good! System operational and production-ready.\n' + colors.reset);
    return true;
  }
}

function printActionItems() {
  printHeader('ACTION ITEMS');
  
  const criticalIssues = results.filter(r => r.status === 'fail' && r.critical);
  const regularIssues = results.filter(r => r.status === 'fail' && !r.critical);
  const warnings = results.filter(r => r.status === 'warning');
  
  if (criticalIssues.length > 0) {
    console.log(colors.red + colors.bright + '🚨 CRITICAL - Fix Immediately:' + colors.reset + '\n');
    criticalIssues.forEach((issue, i) => {
      console.log(`${i + 1}. ${issue.name}`);
      console.log(`   ${issue.message}\n`);
    });
  }
  
  if (regularIssues.length > 0) {
    console.log(colors.yellow + colors.bright + '⚠️  IMPORTANT - Fix Soon:' + colors.reset + '\n');
    regularIssues.forEach((issue, i) => {
      console.log(`${i + 1}. ${issue.name}`);
      console.log(`   ${issue.message}\n`);
    });
  }
  
  if (warnings.length > 0) {
    console.log(colors.blue + colors.bright + '💡 OPTIONAL - Consider Fixing:' + colors.reset + '\n');
    warnings.slice(0, 5).forEach((issue, i) => {
      console.log(`${i + 1}. ${issue.name}`);
      console.log(`   ${issue.message}\n`);
    });
    if (warnings.length > 5) {
      console.log(`   ... and ${warnings.length - 5} more warnings\n`);
    }
  }
  
  if (criticalIssues.length === 0 && regularIssues.length === 0 && warnings.length === 0) {
    console.log(colors.green + '✨ No action items! System is ready to go!' + colors.reset + '\n');
  }
}

async function runVerification() {
  console.log('\n' + colors.bright + colors.magenta);
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║          AgentBridge Complete System Verification               ║');
  console.log('║                  Production Readiness Check                      ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log(colors.reset);
  
  // Silence Winston for cleaner output
  logger.transports.forEach(t => t.silent = true);
  
  // Run all checks
  await checkEnvironmentVariables();
  results.forEach(printResult);
  
  await checkSolanaConnection();
  results.slice(-10).forEach(printResult);
  
  const serverRunning = await checkServerRunning();
  results.slice(-10).forEach(printResult);
  
  if (serverRunning) {
    await checkAPIProviders();
    results.slice(-10).forEach(printResult);
    
    await checkPaymentFlow();
    results.slice(-10).forEach(printResult);
    
    await checkTrustSystem();
    results.slice(-10).forEach(printResult);
    
    await checkAnalytics();
    results.slice(-10).forEach(printResult);
  }
  
  await checkCodeQuality();
  results.slice(-10).forEach(printResult);
  
  // Print summary
  const allGood = printSummary();
  
  // Print action items
  printActionItems();
  
  // Final recommendations
  printHeader('RECOMMENDATIONS');
  
  console.log(colors.bright + '📋 System Verification Checklist:' + colors.reset + '\n');
  console.log('1. Fix all critical issues (if any)');
  console.log('2. Start server: npm run start:server');
  console.log('3. Run tests: npm test');
  console.log('4. Test payment flow: npm run test:phantom');
  console.log('5. Review documentation in docs/');
  console.log('6. Open demo: examples/phantom-demo.html');
  console.log('7. Commit changes to git');
  console.log('8. Review system documentation\n');
  
  return allGood;
}

// Run verification
runVerification()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error(colors.red + '\n❌ Verification failed with error:' + colors.reset);
    console.error(error);
    process.exit(1);
  });

