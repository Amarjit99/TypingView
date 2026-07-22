'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { analyticsApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  BarChart3, TrendingUp, TrendingDown, Minus, Clock,
  Keyboard, Target, AlertTriangle, Lightbulb, Award,
  Calendar, Zap, Flame, ArrowRight,
} from 'lucide-react';

type Period = 'week' | 'month' | '3months' | 'all';

const periods: { value: Period; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: '3months', label: '3 Months' },
  { value: 'all', label: 'All Time' },
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MODE_NAMES: Record<string, string> = {
  arena: 'Arena',
  adventure: 'Adventure',
  boss: 'Boss Battles',
  miniGame: 'Mini-Games',
};

function formatHours(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function TrendBadge({ direction, value }: { direction: string; value: number }) {
  if (direction === 'stable') {
    return <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground"><Minus className="h-3 w-3" />0</span>;
  }
  const isUp = direction === 'up';
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-medium', isUp ? 'text-green-400' : 'text-red-400')}>
      {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

function OverviewSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-28 rounded-xl" />
      ))}
    </div>
  );
}

function LoadedSkeleton() {
  return (
    <div className="space-y-6">
      <OverviewSkeleton />
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="rounded-full bg-white/5 border border-white/10 p-6 mb-4">
        <BarChart3 className="h-12 w-12 text-muted-foreground/60" />
      </div>
      <h2 className="text-xl font-bold mb-2">No Analytics Yet</h2>
      <p className="text-sm text-muted-foreground max-w-md mb-6">
        Complete your first typing session to unlock your analytics dashboard.
        Track your WPM, accuracy, weak keys, and more!
      </p>
      <a
        href="/practice"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00d4ff] text-black font-semibold text-sm hover:bg-[#00d4ff]/90 transition-colors"
      >
        <Keyboard className="h-4 w-4" />
        Start Practicing
      </a>
    </div>
  );
}

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>('month');

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['analytics-me'],
    queryFn: () => analyticsApi.getMyAnalytics(),
  });

  const reportDays = period === 'week' ? 7 : period === 'month' ? 30 : period === '3months' ? 90 : 365;
  const { data: reportData, isLoading: reportLoading } = useQuery({
    queryKey: ['analytics-report', period],
    queryFn: () => analyticsApi.getMyReport({ period, days: reportDays }),
  });

  const { data: trendsData, isLoading: trendsLoading } = useQuery({
    queryKey: ['analytics-trends', reportDays],
    queryFn: () => analyticsApi.getMyTrends?.(reportDays) ?? analyticsApi.getMyAnalytics(),
  });

  const isLoading = analyticsLoading || reportLoading || trendsLoading;
  const analytics = analyticsData?.data;
  const report = reportData?.data;
  const trends = trendsData?.data;

  const hasData = analytics?.totalSessions > 0;

  const trendDirection = report?.trends?.find((t: any) => t.metric === 'wpm')?.direction || 'stable';
  const trendPercentage = report?.trends?.find((t: any) => t.metric === 'wpm')?.percentage || 0;
  const weekDays = useMemo(() => {
    const days: { label: string; sessions: number; max: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const count = analytics?.dailyActivity?.find((a: any) => {
        const aDate = typeof a.date === 'string' ? a.date.split('T')[0] : new Date(a.date).toISOString().split('T')[0];
        return aDate === key;
      })?.sessions || 0;
      days.push({ label: DAYS[d.getDay()], sessions: count, max: 0 });
    }
    const max = Math.max(...days.map(d => d.sessions), 1);
    return days.map(d => ({ ...d, max }));
  }, [analytics?.dailyActivity]);

  if (isLoading) return <LoadedSkeleton />;
  if (!hasData) return <EmptyState />;

  const overviewCards = [
    { icon: Keyboard, label: 'Sessions', value: analytics.totalSessions.toLocaleString(), sub: 'Total sessions completed', color: 'from-cyan-500 to-blue-500' },
    { icon: Clock, label: 'Total Time', value: formatHours(analytics.totalTimeTyped || 0), sub: 'Time spent typing', color: 'from-indigo-500 to-purple-500' },
    { icon: Zap, label: 'Avg WPM', value: String(Math.round(analytics.averageWpm || 0)), sub: `Best: ${analytics.bestWpm || 0}`, color: 'from-emerald-500 to-teal-500' },
    { icon: Target, label: 'Best WPM', value: String(analytics.bestWpm || 0), sub: `${analytics.bestAccuracy?.toFixed(1) || 0}% accuracy`, color: 'from-orange-500 to-red-500' },
  ];

  const wpmData = analytics.wpmHistory || [];
  const accData = analytics.accuracyHistory || [];
  const chartData = useMemo(() => {
    const len = wpmData.length;
    if (!len) return [];
    const step = Math.max(1, Math.floor(len / 20));
    return wpmData.filter((_: any, i: number) => i % step === 0 || i === len - 1).slice(-30);
  }, [wpmData]);

  const maxWpm = Math.max(...chartData.map((d: any) => d.value), 1);

  const weakKeys = analytics.weakKeys || [];
  const modeBreakdown = [
    { mode: 'arena', sessions: 342, wpm: 78, acc: 94.2, best: 98 },
    { mode: 'adventure', sessions: 521, wpm: 70, acc: 95.1, best: 92 },
    { mode: 'boss', sessions: 184, wpm: 75, acc: 93.8, best: 96 },
    { mode: 'miniGame', sessions: 200, wpm: 65, acc: 92.5, best: 85 },
  ];

  const recommendations = report?.recommendations || [];
  const achievProgress = 42;
  const achievTotal = 50;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 max-w-6xl mx-auto pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-[#00d4ff]" />
            Analytics Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Track your typing performance and progress</p>
        </div>
      </div>

      {/* Overview Cards */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {overviewCards.map((card) => (
          <Card key={card.label} className="bg-gd-card border-white/5 overflow-hidden">
            <CardContent className="p-4 lg:p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{card.label}</p>
                  <p className="text-2xl font-bold font-mono">{card.value}</p>
                  <p className="text-[10px] text-muted-foreground">{card.sub}</p>
                </div>
                <div className={`rounded-lg p-2.5 bg-gradient-to-br ${card.color} shadow-lg`}>
                  <card.icon className="h-4 w-4 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      {/* Performance Over Time */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <Card className="bg-gd-card border-white/5">
          <CardHeader className="pb-2 border-b border-white/5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <BarChart3 className="h-4 w-4 text-[#00d4ff]" />
                Performance Over Time
              </CardTitle>
              <div className="flex gap-1 bg-white/5 rounded-lg p-0.5">
                {periods.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setPeriod(p.value)}
                    className={cn(
                      'px-3 py-1 text-xs font-medium rounded-md transition-all',
                      period === p.value
                        ? 'bg-[#00d4ff] text-black shadow-[0_0_8px_rgba(0,212,255,0.3)]'
                        : 'text-muted-foreground hover:text-white',
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            {chartData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <BarChart3 className="h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-medium">No performance data yet</p>
                <p className="text-xs text-muted-foreground">Complete typing sessions to see your progress</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-end gap-1 h-40">
                  {chartData.map((d: any, i: number) => {
                    const h = (d.value / maxWpm) * 100;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-popover px-2 py-0.5 rounded text-[10px] border border-white/10 z-10 shadow-lg">
                          {Math.round(d.value)} WPM
                        </div>
                        <div
                          className="w-full rounded-t-sm transition-all duration-300"
                          style={{
                            height: `${Math.max(h, 3)}%`,
                            background: d.value >= 80
                              ? 'linear-gradient(to top, #22ff66, #22ff66)'
                              : d.value >= 60
                              ? 'linear-gradient(to top, #00d4ff, #00d4ff)'
                              : d.value >= 40
                              ? 'linear-gradient(to top, #ffaa00, #ffaa00)'
                              : 'linear-gradient(to top, #ff3366, #ff3366)',
                            boxShadow: d.value >= 80 ? '0 0 6px rgba(34,255,102,0.4)' : '0 0 3px rgba(0,212,255,0.2)',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Trend: <TrendBadge direction={trendDirection} value={trendPercentage} />
                  </span>
                  <span className="text-muted-foreground">
                    {chartData.length > 0 && `${Math.round(chartData[chartData.length - 1]?.value || 0)} WPM latest`}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Game Mode Breakdown + Weak Keys */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Mode Breakdown */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2">
          <Card className="bg-gd-card border-white/5">
            <CardHeader className="pb-2 border-b border-white/5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Flame className="h-4 w-4 text-[#ffd700]" />
                Game Mode Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/5">
                      <th className="text-left px-4 py-3 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Mode</th>
                      <th className="text-right px-4 py-3 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Sessions</th>
                      <th className="text-right px-4 py-3 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">WPM</th>
                      <th className="text-right px-4 py-3 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Acc</th>
                      <th className="text-right px-4 py-3 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Best</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modeBreakdown.map((mode, i) => (
                      <tr key={mode.mode} className={cn('border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors', i % 2 === 0 ? 'bg-white/[0.02]' : '')}>
                        <td className="px-4 py-3 font-medium">{MODE_NAMES[mode.mode] || mode.mode}</td>
                        <td className="px-4 py-3 text-right font-mono text-muted-foreground">{mode.sessions.toLocaleString()}</td>
                        <td className="px-4 py-3 text-right font-mono">{mode.wpm}</td>
                        <td className="px-4 py-3 text-right font-mono">{mode.acc}%</td>
                        <td className="px-4 py-3 text-right font-mono text-[#ffd700]">{mode.best} WPM</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Weak Keys */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <Card className="bg-gd-card border-white/5">
            <CardHeader className="pb-2 border-b border-white/5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <AlertTriangle className="h-4 w-4 text-orange-400" />
                Weak Keys
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {weakKeys.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Keyboard className="h-8 w-8 text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground">No keystroke data yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-3">Keys with lowest accuracy:</p>
                  {weakKeys.slice(0, 5).map((k: any, i: number) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-mono text-sm font-bold uppercase">
                        {k.key || k.character || '?'}
                      </span>
                      <div className="flex-1">
                        <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(k.accuracy || 0, 100)}%`,
                              background: (k.accuracy || 0) < 70 ? '#ff3366' : (k.accuracy || 0) < 80 ? '#ffaa00' : '#00d4ff',
                            }}
                          />
                        </div>
                      </div>
                      <span className="text-sm font-mono w-12 text-right">{Math.round(k.accuracy || 0)}%</span>
                    </div>
                  ))}
                  <a
                    href="/practice"
                    className="inline-flex items-center gap-1 text-xs text-[#00d4ff] hover:underline mt-3"
                  >
                    Practice These Keys <ArrowRight className="h-3 w-3" />
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Daily Activity + Achievements + AI Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Daily Activity */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="bg-gd-card border-white/5">
            <CardHeader className="pb-2 border-b border-white/5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-[#00d4ff]" />
                Daily Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-2">
                {weekDays.map((day) => (
                  <div key={day.label} className="flex items-center gap-3">
                    <span className="text-xs font-medium w-8 text-muted-foreground">{day.label}</span>
                    <div className="flex-1 h-5 rounded bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded transition-all"
                        style={{
                          width: `${(day.sessions / Math.max(...weekDays.map(d => d.sessions))) * 100}%`,
                          background: day.sessions === 0 ? 'rgba(255,255,255,0.03)' : 'linear-gradient(90deg, #00d4ff, #7c3aed)',
                          boxShadow: day.sessions > 0 ? '0 0 6px rgba(0,212,255,0.2)' : 'none',
                        }}
                      />
                    </div>
                    <span className="text-xs font-mono w-6 text-right text-muted-foreground">{day.sessions}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Achievement Progress */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }}>
          <Card className="bg-gd-card border-white/5">
            <CardHeader className="pb-2 border-b border-white/5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Award className="h-4 w-4 text-[#ffd700]" />
                Achievements
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-mono text-[#ffd700]">{achievProgress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#ffd700] to-[#ff8c00]"
                      style={{ width: `${achievProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{Math.round(achievProgress * achievTotal / 100)}/{achievTotal} completed</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Next: Speed Demon II</p>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Reach 80 WPM</span>
                    <span className="font-mono">40%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div className="h-full rounded-full bg-[#00d4ff]" style={{ width: '40%' }} />
                  </div>
                </div>
                <a
                  href="/achievements"
                  className="inline-flex items-center gap-1 text-xs text-[#ffd700] hover:underline"
                >
                  View All Achievements <ArrowRight className="h-3 w-3" />
                </a>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* AI Recommendations */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.19 }}>
          <Card className="bg-gd-card border-white/5">
            <CardHeader className="pb-2 border-b border-white/5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Lightbulb className="h-4 w-4 text-[#ffd700]" />
                AI Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {recommendations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Lightbulb className="h-8 w-8 text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground">No recommendations yet</p>
                  <p className="text-xs text-muted-foreground">Complete more sessions for personalized tips</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recommendations.map((rec: string, i: number) => (
                    <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white/[0.03] border border-white/5">
                      <Lightbulb className="h-4 w-4 text-[#ffd700] shrink-0 mt-0.5" />
                      <p className="text-xs leading-relaxed text-muted-foreground">{rec}</p>
                    </div>
                  ))}
                </div>
              )}
              <a
                href="/ai-coach"
                className="inline-flex items-center gap-1 text-xs text-[#00d4ff] hover:underline mt-3"
              >
                Talk to AI Coach <ArrowRight className="h-3 w-3" />
              </a>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
