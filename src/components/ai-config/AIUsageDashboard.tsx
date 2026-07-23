/**
 * 📊 AI Usage Dashboard
 *
 * Analytics and monitoring dashboard for AI provider usage
 */

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Clock,
  Activity,
  AlertTriangle,
  RefreshCw,
  Download,
  Filter,
} from "lucide-react";
import {
  AIProviderService,
  AIUsageLog,
  AIProvider,
} from "@/services/aiProviderService";
import { useToast } from "@/hooks/use-toast";

interface UsageStats {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  averageDuration: number;
  successRate: number;
  topFeatures: { feature: string; count: number }[];
  providerBreakdown: { provider: AIProvider; requests: number; cost: number }[];
  recentUsage: AIUsageLog[];
}

export const AIUsageDashboard: React.FC = () => {
  const [usageData, setUsageData] = useState<AIUsageLog[]>([]);
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<"24h" | "7d" | "30d">("7d");
  const { toast } = useToast();

  // Calculate statistics from usage data
  const calculateStats = (data: AIUsageLog[]): UsageStats => {
    if (data.length === 0) {
      return {
        totalRequests: 0,
        totalTokens: 0,
        totalCost: 0,
        averageDuration: 0,
        successRate: 0,
        topFeatures: [],
        providerBreakdown: [],
        recentUsage: [],
      };
    }

    const totalRequests = data.length;
    const totalTokens = data.reduce((sum, log) => sum + log.tokensUsed, 0);
    const totalCost = data.reduce((sum, log) => sum + log.costUsd, 0);
    const totalDuration = data.reduce(
      (sum, log) => sum + log.requestDurationMs,
      0,
    );
    const successfulRequests = data.filter((log) => log.success).length;

    // Feature breakdown
    const featureMap = new Map<string, number>();
    data.forEach((log) => {
      featureMap.set(log.feature, (featureMap.get(log.feature) || 0) + 1);
    });
    const topFeatures = Array.from(featureMap.entries())
      .map(([feature, count]) => ({ feature, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Provider breakdown
    const providerMap = new Map<
      AIProvider,
      { requests: number; cost: number }
    >();
    data.forEach((log) => {
      const current = providerMap.get(log.provider) || { requests: 0, cost: 0 };
      providerMap.set(log.provider, {
        requests: current.requests + 1,
        cost: current.cost + log.costUsd,
      });
    });
    const providerBreakdown = Array.from(providerMap.entries())
      .map(([provider, stats]) => ({ provider, ...stats }))
      .sort((a, b) => b.requests - a.requests);

    return {
      totalRequests,
      totalTokens,
      totalCost,
      averageDuration: totalDuration / totalRequests,
      successRate: (successfulRequests / totalRequests) * 100,
      topFeatures,
      providerBreakdown,
      recentUsage: data.slice(0, 10),
    };
  };

  // Load usage data
  const loadUsageData = async () => {
    setIsLoading(true);
    try {
      const now = new Date();
      const startDate = new Date();

      switch (timeRange) {
        case "24h":
          startDate.setDate(now.getDate() - 1);
          break;
        case "7d":
          startDate.setDate(now.getDate() - 7);
          break;
        case "30d":
          startDate.setDate(now.getDate() - 30);
          break;
      }

      const data = await AIProviderService.getUsageStats({
        startDate: startDate.toISOString(),
        endDate: now.toISOString(),
        limit: 1000,
      });

      setUsageData(data);
      setStats(calculateStats(data));
    } catch (error) {
      toast({
        title: "Failed to load usage data",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Export usage data
  const exportData = () => {
    const csv = [
      "Timestamp,Provider,Feature,Tokens,Cost,Duration,Success,Error",
      ...usageData.map((log) =>
        [
          log.createdAt,
          log.provider,
          log.feature,
          log.tokensUsed,
          log.costUsd,
          log.requestDurationMs,
          log.success,
          log.errorMessage || "",
        ].join(","),
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-usage-${timeRange}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Load data on mount and time range change
  useEffect(() => {
    loadUsageData();
  }, [timeRange, loadUsageData]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin" />
        <span className="ml-2">Loading usage data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6" />
            AI Usage Analytics
          </h3>
          <p className="text-muted-foreground">
            Monitor AI provider usage, costs, and performance
          </p>
        </div>
        <div className="flex gap-2">
          <Tabs
            value={timeRange}
            onValueChange={(value) => setTimeRange(value as any)}
          >
            <TabsList>
              <TabsTrigger value="24h">24H</TabsTrigger>
              <TabsTrigger value="7d">7D</TabsTrigger>
              <TabsTrigger value="30d">30D</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" onClick={loadUsageData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={exportData}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Requests
              </CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.totalRequests.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                Past{" "}
                {timeRange === "24h"
                  ? "24 hours"
                  : timeRange === "7d"
                    ? "7 days"
                    : "30 days"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${stats.totalCost.toFixed(4)}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.totalTokens.toLocaleString()} tokens
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Avg Duration
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.round(stats.averageDuration)}ms
              </div>
              <p className="text-xs text-muted-foreground">Per request</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Success Rate
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.successRate.toFixed(1)}%
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.totalRequests -
                  Math.round(
                    (stats.totalRequests * stats.successRate) / 100,
                  )}{" "}
                failures
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Detailed Analytics */}
      <Tabs defaultValue="providers" className="space-y-4">
        <TabsList>
          <TabsTrigger value="providers">Providers</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="recent">Recent Activity</TabsTrigger>
        </TabsList>

        {/* Providers Tab */}
        <TabsContent value="providers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Provider Breakdown</CardTitle>
              <CardDescription>
                Usage and cost distribution across AI providers
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats && stats.providerBreakdown.length > 0 ? (
                <div className="space-y-4">
                  {stats.providerBreakdown.map(
                    ({ provider, requests, cost }) => (
                      <div
                        key={provider}
                        className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Badge variant="outline">{provider}</Badge>
                          <div>
                            <div className="font-medium">
                              {requests} requests
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {((requests / stats.totalRequests) * 100).toFixed(
                                1,
                              )}
                              % of total
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold">${cost.toFixed(4)}</div>
                          <div className="text-sm text-muted-foreground">
                            ${(cost / requests).toFixed(6)} per req
                          </div>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">No usage data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Feature Usage</CardTitle>
              <CardDescription>Most used AI-powered features</CardDescription>
            </CardHeader>
            <CardContent>
              {stats && stats.topFeatures.length > 0 ? (
                <div className="space-y-3">
                  {stats.topFeatures.map(({ feature, count }) => (
                    <div
                      key={feature}
                      className="flex items-center justify-between"
                    >
                      <span className="font-medium">{feature}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-muted rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{
                              width: `${(count / stats.totalRequests) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-12 text-right">
                          {count}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">
                  No feature usage data available
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recent Activity Tab */}
        <TabsContent value="recent" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                Latest AI provider requests and responses
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats && stats.recentUsage.length > 0 ? (
                <div className="space-y-2">
                  {stats.recentUsage.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between p-2 border rounded"
                    >
                      <div className="flex items-center gap-3">
                        <Badge
                          variant={log.success ? "default" : "destructive"}
                        >
                          {log.provider}
                        </Badge>
                        <span className="font-medium">{log.feature}</span>
                        {!log.success && (
                          <AlertTriangle className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-sm">
                          {log.tokensUsed} tokens • ${log.costUsd.toFixed(4)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No recent activity</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
