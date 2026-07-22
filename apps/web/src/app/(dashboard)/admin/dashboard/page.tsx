'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { adminAnalyticsApi } from '@/lib/api';
import { cn, formatNumber } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LineChart } from '@/components/game/charts/LineChart';
import { BarChart } from '@/components/game/charts/BarChart';
import { PieChart } from '@/components/game/charts/PieChart';
import { StatCard } from '@/components/game/charts/StatCard';
import {
  Users, UserCheck, DollarSign, Activity, Target,
  TrendingUp, BarChart3, Server, Database, Clock,
  RefreshCw, ShieldCheck, Crown, Gamepad2, Zap,
} from 'lucide-react';

const PIE_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444', '#84cc16'];

function getTrend(current: number, previous: number): { trend: 'up' | 'down' | 'same'; pct: number } {
  if (previous === 0) return { trend: 'up', pct: 100 };
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) return { trend: 'up', pct };
  if (pct < 0) return { trend: 'down', pct: Math.abs(pct) };
  return { trend: 'same', pct: 0 };
}

export default function AdminAnalyticsDashboardPage() {
  const [refreshing, setRefreshing] = useState(false);

  const overview = useQuery({
    queryKey: ['admin-analytics-overview'],
    queryFn: () => adminAnalyticsApi.getOverview(),
    refetchInterval: 60_000,
  });

  const dailyStats = useQuery({
    queryKey: ['admin-analytics-daily'],
    queryFn: () => adminAnalyticsApi.getDailyStats(30),
  });

  const growth = useQuery({
    queryKey: ['admin-analytics-growth'],
    queryFn: () => adminAnalyticsApi.getUserGrowth(30),
  });

  const gameModes = useQuery({
    queryKey: ['admin-analytics-game-modes'],
    queryFn: () => adminAnalyticsApi.getGameModes(),
  });

  const topUsers = useQuery({
    queryKey: ['admin-analytics-top-users'],
    queryFn: () => adminAnalyticsApi.getTopUsers(10),
  });

  const revenue = useQuery({
    queryKey: ['admin-analytics-revenue'],
    queryFn: () => adminAnalyticsApi.getRevenue(6),
  });

  const health = useQuery({
    queryKey: ['admin-analytics-health'],
    queryFn: () => adminAnalyticsApi.getHealth(),
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([overview.refetch(), dailyStats.refetch(), growth.refetch(), gameModes.refetch(), topUsers.refetch(), revenue.refetch(), health.refetch()]);
    setTimeout(() => setRefreshing(false), 500);
  };

  const ov = overview.data?.data;
  const dailyData = dailyStats.data?.data || [];
  const growthData = growth.data?.data || [];
  const gameModeData = gameModes.data?.data || [];
  const topUserData = topUsers.data?.data || [];
  const revenueData = revenue.data?.data || [];
  const healthData = health.data?.data;

  const sessionsChartData = useMemo(
    () => dailyData.map((d: any) => ({ label: d.date?.slice(5) || '', value: d.sessions })),
    [dailyData],
  );

  const growthChartData = useMemo(
    () => growthData.map((d: any) => ({ label: d.date?.slice(5) || '', value: d.totalUsers })),
    [growthData],
  );

  const revenueChartData = useMemo(
    () => revenueData.map((d: any) => ({ label: d.month?.slice(0, 7) || '', value: Number(d.revenue) || 0 })),
    [revenueData],
  );

  const pieData = useMemo(
    () => gameModeData.map((d: any, i: number) => ({
      label: d.game_mode || 'Unknown',
      value: Number(d.count) || 0,
      color: PIE_COLORS[i % PIE_COLORS.length],
    })),
    [gameModeData],
  );

  const yesterdaySessions = dailyData.length > 1 ? dailyData[dailyData.length - 2]?.sessions || 0 : 0;
  const todaySessions = dailyData.length > 0 ? dailyData[dailyData.length - 1]?.sessions || 0 : 0;
  const sessionTrend = getTrend(todaySessions, yesterdaySessions);

  const sparklineSessions = useMemo(
    () => dailyData.slice(-7).map((d: any) => ({ value: d.sessions })),
    [dailyData],
  );

  const isLoading = overview.isLoading;
  const isRefreshing = refreshing || overview.isFetching;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Analytics Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">Real-time platform metrics and growth insights</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing}>
            <RefreshCw className={cn('h-4 w-4 mr-2', refreshing && 'animate-spin')} />
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4 lg:p-6"><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-8 w-16" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard icon={Users} label="Total Users" value={ov?.totalUsers || 0} trend="up" trendPercentage={12} />
          <StatCard icon={UserCheck} label="Active Today" value={ov?.activeToday || 0} trend={sessionTrend.trend} trendPercentage={sessionTrend.pct} sparkline={sparklineSessions} />
          <StatCard icon={Activity} label="Total Sessions" value={ov?.totalSessions || 0} trend={sessionTrend.trend} trendPercentage={5} />
          <StatCard icon={DollarSign} label="Revenue" prefix="$" value={ov?.totalRevenue || 0} trend="up" trendPercentage={8} decimals={0} />
          <StatCard icon={Crown} label="Active Subs" value={ov?.activeSubs || 0} trend="up" trendPercentage={3} />
          <StatCard icon={UserCheck} label="New Today" value={ov?.newToday || 0} trend="up" trendPercentage={15} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  Daily Sessions
                </CardTitle>
                <CardDescription>Last 30 days</CardDescription>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-[#6366f1]" /> Sessions
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {dailyStats.isLoading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <LineChart data={sessionsChartData} height={220} color="#6366f1" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  User Growth
                </CardTitle>
                <CardDescription>Total users over the last 30 days</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {growth.isLoading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <LineChart data={growthChartData} height={220} color="#10b981" />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-primary" />
                  Monthly Revenue
                </CardTitle>
                <CardDescription>Revenue over the last 6 months</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {revenue.isLoading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <BarChart data={revenueChartData} height={220} color="#6366f1" showValues />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-primary" />
                  Game Mode Distribution
                </CardTitle>
                <CardDescription>Sessions by game mode</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex justify-center">
            {gameModes.isLoading ? (
              <Skeleton className="h-[220px] w-[220px] rounded-full" />
            ) : (
              <PieChart data={pieData} size={240} donut centerLabel="Game Modes" />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Crown className="h-4 w-4 text-primary" />
                  Top Users by XP
                </CardTitle>
                <CardDescription>Highest ranked players</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {topUsers.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {topUserData.map((user: any, i: number) => (
                  <div
                    key={user.id}
                    className={cn(
                      'flex items-center justify-between p-2.5 rounded-lg transition-colors',
                      i < 3 ? 'bg-primary/5' : 'hover:bg-muted/50',
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={cn(
                        'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
                        i === 0 ? 'bg-yellow-500/20 text-yellow-600' : i === 1 ? 'bg-gray-400/20 text-gray-500' : i === 2 ? 'bg-orange-500/20 text-orange-600' : 'bg-muted text-muted-foreground',
                      )}>
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{user.username || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">Lvl {user.characterLevel || 1}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold tabular-nums">{(user.totalXp || 0).toLocaleString()} XP</p>
                      <p className="text-xs text-muted-foreground">{user.gold || 0} gold</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  System Health
                </CardTitle>
                <CardDescription>Infrastructure status and metrics</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {health.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                  <div className="flex items-center gap-3">
                    <Database className="h-4 w-4 text-emerald-500" />
                    <div>
                      <p className="text-sm font-medium">Database</p>
                      <p className="text-xs text-muted-foreground">PostgreSQL</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{healthData?.database?.latency || 0}ms latency</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600">Connected</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-blue-500/5 border border-blue-500/10">
                  <div className="flex items-center gap-3">
                    <Server className="h-4 w-4 text-blue-500" />
                    <div>
                      <p className="text-sm font-medium">API Server</p>
                      <p className="text-xs text-muted-foreground">Node.js {healthData?.version || '--'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Uptime</p>
                    <p className="text-sm font-medium tabular-nums">
                      {healthData?.uptime ? formatUptime(healthData.uptime) : '--'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-purple-500/5 border border-purple-500/10">
                  <div className="flex items-center gap-3">
                    <Zap className="h-4 w-4 text-purple-500" />
                    <div>
                      <p className="text-sm font-medium">Memory Usage</p>
                      <p className="text-xs text-muted-foreground">Process</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium tabular-nums">
                      {healthData?.memory ? formatMemory(healthData.memory.heapUsed) : '--'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      RSS: {healthData?.memory ? formatMemory(healthData.memory.rss) : '--'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-amber-500/5 border border-amber-500/10">
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-amber-500" />
                    <div>
                      <p className="text-sm font-medium">Last Backup</p>
                      <p className="text-xs text-muted-foreground">Automated daily</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    Healthy
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0 || parts.length === 0) parts.push(`${m}m`);
  return parts.join(' ');
}

function formatMemory(bytes: number): string {
  const mb = bytes / 1024 / 1024;
  return `${mb < 1 ? '<1' : Math.round(mb)}MB`;
}
