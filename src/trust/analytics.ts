/**
 * Usage Analytics Module
 * 
 * Tracks system-wide metrics, revenue, and usage patterns
 */

import { UsageAnalytics } from './types';
import { ReputationTracker } from './reputation';
import logger from '../utils/logger';

/**
 * Analytics System
 * 
 * Provides insights into platform usage, revenue, and trends
 */
export class AnalyticsSystem {
  private reputationTracker: ReputationTracker;

  constructor(reputationTracker: ReputationTracker) {
    this.reputationTracker = reputationTracker;
    logger.info('Analytics System initialized');
  }

  /**
   * Get comprehensive usage analytics
   */
  getAnalytics(): UsageAnalytics {
    const reputations = this.reputationTracker.getAllReputations();
    const trustStats = this.reputationTracker.getTrustStats();

    // Calculate totals
    const totalPayments = reputations.reduce(
      (sum, r) => sum + r.successfulPayments,
      0
    );
    const totalRevenue = reputations.reduce(
      (sum, r) => sum + r.totalSpentUSDC,
      0
    );

    // Calculate last 24h metrics
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentReputations = reputations.filter(
      (r) => r.lastTransaction && r.lastTransaction >= twentyFourHoursAgo
    );

    const paymentsLast24h = recentReputations.reduce(
      (sum, r) => sum + r.successfulPayments,
      0
    );
    const revenueLast24h = recentReputations.reduce(
      (sum, r) => sum + r.totalSpentUSDC,
      0
    );

    // Top agents
    const topAgentsByVolume = this.reputationTracker
      .getTopAgents(5)
      .map((agent) => ({
        agentId: agent.agentId,
        totalSpent: agent.totalSpent,
        transactionCount: agent.transactionCount,
      }));

    // Popular endpoints
    const endpointStats = new Map<string, { calls: number; revenue: number }>();

    reputations.forEach((r) => {
      Object.entries(r.apiCalls.byEndpoint).forEach(([endpoint, calls]) => {
        const existing = endpointStats.get(endpoint) || { calls: 0, revenue: 0 };
        // Estimate revenue (this is approximate based on endpoint pricing)
        const estimatedPrice = this.estimateEndpointPrice(endpoint);
        existing.calls += calls;
        existing.revenue += calls * estimatedPrice;
        endpointStats.set(endpoint, existing);
      });
    });

    const popularEndpoints = Array.from(endpointStats.entries())
      .map(([endpoint, stats]) => ({
        endpoint,
        callCount: stats.calls,
        revenue: stats.revenue,
      }))
      .sort((a, b) => b.callCount - a.callCount)
      .slice(0, 10);

    const analytics: UsageAnalytics = {
      totalAgents: reputations.length,
      totalPayments,
      totalRevenue,
      paymentsLast24h,
      revenueLast24h,
      topAgentsByVolume,
      popularEndpoints,
      averageTrustScore: trustStats.averageTrustScore,
      flaggedAgents: trustStats.flaggedAgents,
    };

    logger.info('Analytics generated', {
      totalAgents: analytics.totalAgents,
      totalRevenue: analytics.totalRevenue,
      avgTrustScore: analytics.averageTrustScore.toFixed(1),
    });

    return analytics;
  }

  /**
   * Get revenue breakdown by time period
   */
  getRevenueByPeriod(hours: number = 24): Array<{
    period: string;
    revenue: number;
    transactions: number;
  }> {
    // This is a simplified version - in production, you'd track timestamps more granularly
    const analytics = this.getAnalytics();

    return [
      {
        period: `Last ${hours}h`,
        revenue: analytics.revenueLast24h,
        transactions: analytics.paymentsLast24h,
      },
      {
        period: 'All Time',
        revenue: analytics.totalRevenue,
        transactions: analytics.totalPayments,
      },
    ];
  }

  /**
   * Get agent growth over time
   */
  getAgentGrowth(): {
    totalAgents: number;
    newToday: number;
    activeAgents: number;
  } {
    const reputations = this.reputationTracker.getAllReputations();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const newToday = reputations.filter((r) => r.firstSeen >= today).length;

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const activeAgents = reputations.filter(
      (r) => r.lastSeen >= twentyFourHoursAgo
    ).length;

    return {
      totalAgents: reputations.length,
      newToday,
      activeAgents,
    };
  }

  /**
   * Get fraud statistics
   */
  getFraudStats(): {
    totalAlerts: number;
    recentAlerts: number;
    flaggedAgents: number;
    alertsByType: Record<string, number>;
  } {
    const allAlerts = this.reputationTracker.getFraudAlerts();
    const recentAlerts = this.reputationTracker.getRecentFraudAlerts(24);
    const trustStats = this.reputationTracker.getTrustStats();

    const alertsByType: Record<string, number> = {};
    allAlerts.forEach((alert) => {
      alertsByType[alert.alertType] = (alertsByType[alert.alertType] || 0) + 1;
    });

    return {
      totalAlerts: allAlerts.length,
      recentAlerts: recentAlerts.length,
      flaggedAgents: trustStats.flaggedAgents,
      alertsByType,
    };
  }

  /**
   * Get endpoint performance metrics
   */
  getEndpointMetrics(): Array<{
    endpoint: string;
    totalCalls: number;
    revenue: number;
    averagePerCall: number;
  }> {
    const analytics = this.getAnalytics();

    return analytics.popularEndpoints.map((ep) => ({
      endpoint: ep.endpoint,
      totalCalls: ep.callCount,
      revenue: ep.revenue,
      averagePerCall: ep.callCount > 0 ? ep.revenue / ep.callCount : 0,
    }));
  }

  /**
   * Estimate endpoint price (helper function)
   */
  private estimateEndpointPrice(endpoint: string): number {
    // Based on our pricing from the API catalog
    if (endpoint.includes('test')) return 0.01;
    if (endpoint.includes('weather')) return 0.02;
    if (endpoint.includes('news')) return 0.03;
    return 0.01; // Default
  }

  /**
   * Get system health metrics
   */
  getSystemHealth(): {
    status: 'healthy' | 'degraded' | 'critical';
    metrics: {
      averageTrustScore: number;
      paymentSuccessRate: number;
      flaggedAgentRate: number;
    };
  } {
    const reputations = this.reputationTracker.getAllReputations();
    const trustStats = this.reputationTracker.getTrustStats();

    if (reputations.length === 0) {
      return {
        status: 'healthy',
        metrics: {
          averageTrustScore: 0,
          paymentSuccessRate: 0,
          flaggedAgentRate: 0,
        },
      };
    }

    const totalTransactions = reputations.reduce(
      (sum, r) => sum + r.totalTransactions,
      0
    );
    const successfulTransactions = reputations.reduce(
      (sum, r) => sum + r.successfulPayments,
      0
    );

    const paymentSuccessRate =
      totalTransactions > 0 ? successfulTransactions / totalTransactions : 1;
    const flaggedAgentRate = trustStats.flaggedAgents / reputations.length;

    let status: 'healthy' | 'degraded' | 'critical' = 'healthy';

    if (
      trustStats.averageTrustScore < 40 ||
      paymentSuccessRate < 0.5 ||
      flaggedAgentRate > 0.2
    ) {
      status = 'critical';
    } else if (
      trustStats.averageTrustScore < 60 ||
      paymentSuccessRate < 0.7 ||
      flaggedAgentRate > 0.1
    ) {
      status = 'degraded';
    }

    return {
      status,
      metrics: {
        averageTrustScore: trustStats.averageTrustScore,
        paymentSuccessRate,
        flaggedAgentRate,
      },
    };
  }
}

