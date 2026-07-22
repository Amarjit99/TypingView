'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { profileApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { formatDate, formatNumber, formatTime, getInitials } from '@/lib/utils';
import {
  Zap, Flame, Trophy, Target, Keyboard, Timer, Activity,
  Award, Sword, Shield, Skull, UserPlus,
  ChevronRight, Calendar, Clock,
  CheckCircle2, Lock, Gem, Coins, BarChart3, History,
  Palette, Users, Swords, ChevronLeft,
} from 'lucide-react';

type Tab = 'stats' | 'history' | 'achievements' | 'skins' | 'social';

const tabs: { id: Tab; label: string; icon: any }[] = [
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'history', label: 'History', icon: History },
  { id: 'achievements', label: 'Achievements', icon: Trophy },
  { id: 'skins', label: 'Skins', icon: Palette },
  { id: 'social', label: 'Social', icon: Users },
];

const classStyles: Record<string, { label: string; icon: any; color: string }> = {
  KEYBOARD_KNIGHT: { label: 'Keyboard Knight', icon: Sword, color: 'from-cyan-400 to-blue-600' },
  SPEED_SORCERER: { label: 'Speed Sorcerer', icon: Zap, color: 'from-purple-400 to-pink-600' },
  ACCURACY_ARCHER: { label: 'Accuracy Archer', icon: Target, color: 'from-green-400 to-emerald-600' },
  COMBO_NINJA: { label: 'Combo Ninja', icon: Skull, color: 'from-red-400 to-orange-600' },
};

function StatCard({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string; sub?: string; color: string }) {
  return (
    <Card className="game-border bg-gd-card overflow-hidden">
      <CardContent className="p-4 lg:p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
            <p className="text-2xl font-bold font-mono">{value}</p>
            {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
          </div>
          <div className={`rounded-lg p-2.5 bg-gradient-to-br ${color} shadow-lg`}>
            <Icon className="h-4 w-4 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function WpmChart({ data }: { data: any[] }) {
  if (!data.length) return null;
  const max = Math.max(...data.map((d) => d.wpm));
  const min = Math.min(...data.map((d) => d.wpm));
  const range = max - min || 1;

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1 h-32">
        {data.map((d, i) => {
          const h = ((d.wpm - min) / range) * 100;
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-gd-popover px-2 py-0.5 rounded text-[10px] border border-white/10 z-10">
                {d.wpm} wpm
              </div>
              <div
                className="w-full rounded-t-sm transition-all duration-300"
                style={{
                  height: `${Math.max(h, 4)}%`,
                  background: `linear-gradient(to top, ${d.wpm >= 80 ? '#22ff66' : d.wpm >= 60 ? '#00d4ff' : d.wpm >= 40 ? '#ffaa00' : '#ff3366'}, ${d.wpm >= 80 ? '#22ff66' : d.wpm >= 60 ? '#00d4ff' : d.wpm >= 40 ? '#ffaa00' : '#ff3366'})`,
                  boxShadow: d.wpm >= 80 ? '0 0 8px rgba(34,255,102,0.4)' : '0 0 4px rgba(0,212,255,0.2)',
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        {data.length > 1 && (
          <>
            <span>{data[0]?.date}</span>
            <span>{data[data.length - 1]?.date}</span>
          </>
        )}
      </div>
    </div>
  );
}

function SkeletonPage() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <Skeleton className="h-52 w-full rounded-xl" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
      </div>
    </div>
  );
}

export default function EnhancedProfilePage() {
  const { user: authUser } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState<Tab>('stats');
  const [historyPage, setHistoryPage] = useState(1);
  const [historyType, setHistoryType] = useState('');

  const { data: enhancedData, isLoading: enhancedLoading } = useQuery({
    queryKey: ['profile-enhanced'],
    queryFn: () => profileApi.getEnhanced(),
  });

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ['profile-history', historyPage, historyType],
    queryFn: () => profileApi.getHistory({ page: historyPage, limit: 10, type: historyType || undefined }),
  });

  const enhanced = enhancedData?.data;
  const p = enhanced?.profile;
  const stats = enhanced?.stats;
  const history = historyData?.data?.data || [];
  const historyMeta = historyData?.data?.meta;

  const recentSessions = enhanced?.recentHistory || [];
  const bestResults = enhanced?.bestResults || [];
  const achievements = enhanced?.achievements || [];
  const equippedSkins = enhanced?.equippedSkins || [];
  const social = enhanced?.social || { friendCount: 0, leagues: 0, challengesWon: 0, challengesLost: 0 };

  const chartData = recentSessions
    .filter((r: any) => r.wpm)
    .slice(-20)
    .map((r: any) => ({
      date: new Date(r.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      wpm: Math.round(r.wpm),
      accuracy: Math.round(r.accuracy),
    }));

  const cls = classStyles[p?.characterClass || authUser?.characterClass || 'KEYBOARD_KNIGHT'] || classStyles.KEYBOARD_KNIGHT;
  const ClsIcon = cls.icon;
  const level = stats?.level || p?.level || authUser?.level || 1;
  const xpProgress = stats?.xpProgress || 0;

  if (enhancedLoading) return <SkeletonPage />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 max-w-6xl mx-auto pb-8">
      {/* Hero Card */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="relative overflow-hidden game-border-glow bg-gd-card">
          <div className={`h-32 bg-gradient-to-r ${cls.color} opacity-20`} />
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <Badge variant="outline" className="bg-black/40 border-white/10 text-xs gap-1">
              <Calendar className="h-3 w-3" />
              Joined {formatDate(p?.createdAt || authUser?.createdAt)}
            </Badge>
          </div>
          <CardContent className="relative -mt-12 px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="relative">
                <Avatar className="h-24 w-24 border-4 border-background ring-2 ring-[#00d4ff]/30 shadow-[0_0_20px_rgba(0,212,255,0.15)]">
                  <AvatarImage src={p?.avatarUrl || authUser?.avatarUrl} alt={p?.displayName || authUser?.displayName} />
                  <AvatarFallback className="text-2xl font-bold bg-gradient-to-br from-[#00d4ff] to-[#7c3aed] text-white">
                    {getInitials(p?.displayName || authUser?.displayName || 'U')}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ff8c00] flex items-center justify-center text-[10px] font-bold text-black shadow-lg">
                  {level}
                </div>
              </div>
              <div className="flex-1 min-w-0 pt-2 sm:pt-0 sm:pb-1">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div>
                    <h1 className="text-2xl font-bold truncate">{p?.displayName || authUser?.displayName || 'User'}</h1>
                    <p className="text-sm text-muted-foreground">@{p?.username || authUser?.username}</p>
                  </div>
                  <div className="flex items-center gap-2 sm:ml-auto">
                    <Badge variant="secondary" className="bg-white/5 border-white/10 text-xs gap-1">
                      <ClsIcon className="h-3 w-3" />
                      {cls.label}
                    </Badge>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-[#ffd700]">XP</span>
                    <div className="flex-1 xp-bar">
                      <div className="xp-bar-fill" style={{ width: `${Math.min(xpProgress, 100)}%` }} />
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {formatNumber(p?.xp || authUser?.xp || 0)} / {formatNumber(stats?.xpForNext || (level + 1) * 100)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-orange-500" />
                    {stats?.streak || p?.streak || authUser?.streak || 0} day streak
                  </span>
                  <span className="flex items-center gap-1">
                    <Coins className="h-3.5 w-3.5 text-yellow-500" />
                    {formatNumber(stats?.coins || p?.coins || authUser?.coins || 0)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Gem className="h-3.5 w-3.5 text-cyan-400" />
                    {formatNumber(p?.gems || 0)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Trophy className="h-3.5 w-3.5 text-[#ffd700]" />
                    {stats?.trophies || 0} / {stats?.totalAchievements || 0} trophies
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tab Navigation */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="flex gap-1 bg-white/5 rounded-lg p-1 overflow-x-auto">
          {tabs.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#00d4ff] text-black shadow-[0_0_12px_rgba(0,212,255,0.3)]'
                    : 'text-muted-foreground hover:text-white hover:bg-white/5'
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          {/* === STATS TAB === */}
          {activeTab === 'stats' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard icon={Zap} label="Avg WPM" value={String(Math.round(stats?.averageWpm || 0))} sub={`Best: ${stats?.bestWpm || 0}`} color="from-emerald-500 to-teal-500" />
                <StatCard icon={Target} label="Accuracy" value={`${(stats?.averageAccuracy || 0).toFixed(1)}%`} sub={`Best: ${(stats?.bestAccuracy || 0).toFixed(1)}%`} color="from-cyan-500 to-blue-500" />
                <StatCard icon={Keyboard} label="Sessions" value={formatNumber(stats?.totalSessions || 0)} sub={`Total: ${formatTotalTime(stats?.totalTime || 0)}`} color="from-indigo-500 to-purple-500" />
                <StatCard icon={Timer} label="Total Time" value={formatTotalTime(stats?.totalTime || 0)} sub={`${stats?.totalSessions || 0} sessions`} color="from-orange-500 to-red-500" />
              </div>

              <Card className="game-border bg-gd-card">
                <CardHeader className="pb-2 border-b border-white/5">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Activity className="h-4 w-4 text-[#00d4ff]" />
                    WPM History (Last 30 Days)
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  {chartData.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <BarChart3 className="h-10 w-10 text-muted-foreground/40 mb-2" />
                      <p className="text-sm font-medium">No data yet</p>
                      <p className="text-xs text-muted-foreground">Complete typing sessions to see your progress</p>
                    </div>
                  ) : (
                    <WpmChart data={chartData} />
                  )}
                </CardContent>
              </Card>

              <Card className="game-border bg-gd-card">
                <CardHeader className="pb-2 border-b border-white/5">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Trophy className="h-4 w-4 text-[#ffd700]" />
                    Personal Bests
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  {bestResults.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">No best results yet</p>
                  ) : (
                    <div className="space-y-2">
                      {bestResults.map((r: any, i: number) => (
                        <div
                          key={i}
                          className={`flex items-center justify-between rounded-lg p-3 ${
                            i === 0 ? 'bg-yellow-500/5 border border-yellow-500/20' :
                            i === 1 ? 'bg-gray-300/5 border border-gray-300/20' :
                            i === 2 ? 'bg-orange-500/5 border border-orange-500/20' :
                            'bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`text-lg font-bold font-mono ${
                              i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-orange-500' : 'text-muted-foreground'
                            }`}>
                              #{i + 1}
                            </span>
                            <div>
                              <p className="text-sm font-medium">
                                {r.wpm} WPM &middot; {r.accuracy}% acc
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {r.lessonType || 'Typing'} &middot; {formatDate(r.completedAt)}
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px] border-white/10">
                            +{r.xpEarned || 0} XP
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* === HISTORY TAB === */}
          {activeTab === 'history' && (
            <Card className="game-border bg-gd-card">
              <CardHeader className="pb-2 border-b border-white/5">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <History className="h-4 w-4 text-[#00d4ff]" />
                    Session History
                  </CardTitle>
                  <div className="flex gap-1">
                    {['', 'TIMED', 'QUOTE', 'PARAGRAPH'].map((t) => (
                      <button
                        key={t}
                        onClick={() => { setHistoryType(t); setHistoryPage(1); }}
                        className={`px-2 py-1 text-[10px] rounded-md transition-colors ${
                          historyType === t
                            ? 'bg-[#00d4ff]/20 text-[#00d4ff]'
                            : 'text-muted-foreground hover:text-white'
                        }`}
                      >
                        {t || 'All'}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                {historyLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
                  </div>
                ) : history.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Clock className="h-10 w-10 text-muted-foreground/40 mb-2" />
                    <p className="text-sm font-medium">No history yet</p>
                    <p className="text-xs text-muted-foreground">Complete a typing session to see it here</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {history.map((entry: any, i: number) => (
                      <motion.div
                        key={entry.id || i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="flex items-center justify-between rounded-lg p-2.5 hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                            entry.wpm >= 80 ? 'bg-green-500/10 text-green-500' :
                            entry.wpm >= 60 ? 'bg-blue-500/10 text-blue-500' :
                            'bg-white/5 text-muted-foreground'
                          }`}>
                            <Keyboard className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {entry.wpm} wpm &middot; {entry.accuracy}% acc
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {formatTime(entry.timeSeconds)} &middot; {formatDate(entry.completedAt)}
                              {entry.lessonType && ` &middot; ${entry.lessonType}`}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[10px] border-white/10 shrink-0 ml-2">
                          +{entry.xpEarned || 0} XP
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                )}
                {historyMeta && historyMeta.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
                    <p className="text-[10px] text-muted-foreground">
                      Page {historyMeta.page} of {historyMeta.totalPages} ({historyMeta.total} total)
                    </p>
                    <div className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 w-7 p-0"
                        disabled={historyPage <= 1}
                        onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 w-7 p-0"
                        disabled={historyPage >= historyMeta.totalPages}
                        onClick={() => setHistoryPage((p) => p + 1)}
                      >
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* === ACHIEVEMENTS TAB === */}
          {activeTab === 'achievements' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {achievements.length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                    <Trophy className="h-10 w-10 text-muted-foreground/40 mb-2" />
                    <p className="text-sm font-medium">No achievements yet</p>
                    <p className="text-xs text-muted-foreground">Keep typing to unlock achievements</p>
                  </div>
                ) : (
                  achievements.map((a: any, i: number) => (
                    <motion.div
                      key={a.id || i}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.03 }}
                    >
                      <Card className={`h-full game-border bg-gd-card ${
                        a.isCompleted ? 'border-yellow-500/30' : 'opacity-60'
                      }`}>
                        <CardContent className="p-3 flex flex-col items-center text-center gap-1.5">
                          <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                            a.isCompleted ? 'bg-gradient-to-br from-yellow-500/20 to-orange-500/20' : 'bg-white/5'
                          }`}>
                            {a.isCompleted ? (
                              <Trophy className={`h-5 w-5 ${
                                a.rarity === 'LEGENDARY' ? 'text-yellow-500' :
                                a.rarity === 'EPIC' ? 'text-purple-400' :
                                a.rarity === 'RARE' ? 'text-blue-400' :
                                'text-green-400'
                              }`} />
                            ) : (
                              <Lock className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                          <p className="text-[10px] font-semibold leading-tight line-clamp-2">{a.name}</p>
                          {a.isCompleted ? (
                            <span className="text-[8px] text-yellow-500 flex items-center gap-0.5">
                              <CheckCircle2 className="h-2.5 w-2.5" /> Unlocked
                            </span>
                          ) : (
                            <div className="w-full xp-bar mt-1">
                              <div className="xp-bar-fill" style={{ width: `${Math.min(a.progress || 0, 100)}%` }} />
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* === SKINS TAB === */}
          {activeTab === 'skins' && (
            <Card className="game-border bg-gd-card">
              <CardHeader className="pb-2 border-b border-white/5">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Palette className="h-4 w-4 text-[#00d4ff]" />
                  Equipped Skins
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {equippedSkins.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Palette className="h-10 w-10 text-muted-foreground/40 mb-2" />
                    <p className="text-sm font-medium">No skins equipped</p>
                    <p className="text-xs text-muted-foreground">Visit the shop to get skins</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {equippedSkins.map((s: any) => (
                      <Card key={s.id} className="bg-white/5 border-white/10">
                        <CardContent className="p-4 flex items-center gap-3">
                          <div
                            className="w-12 h-12 rounded-lg flex items-center justify-center"
                            style={{ background: `linear-gradient(135deg, ${s.colorPrimary}, ${s.colorPrimary}88)` }}
                          >
                            <Palette className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{s.name}</p>
                            <p className="text-[10px] text-muted-foreground capitalize">{s.type}</p>
                            <Badge variant="outline" className="text-[8px] mt-0.5 border-white/10">{s.rarity}</Badge>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* === SOCIAL TAB === */}
          {activeTab === 'social' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <Card className="game-border bg-gd-card">
                <CardHeader className="pb-2 border-b border-white/5">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-[#00d4ff]" />
                    Friends & Leagues
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                    <div className="flex items-center gap-2">
                      <UserPlus className="h-4 w-4 text-blue-400" />
                      <span className="text-sm font-medium">Friends</span>
                    </div>
                    <span className="text-lg font-bold font-mono text-blue-400">{social.friendCount}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                    <div className="flex items-center gap-2">
                      <Swords className="h-4 w-4 text-purple-400" />
                      <span className="text-sm font-medium">Leagues</span>
                    </div>
                    <span className="text-lg font-bold font-mono text-purple-400">{social.leagues}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="game-border bg-gd-card">
                <CardHeader className="pb-2 border-b border-white/5">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Swords className="h-4 w-4 text-[#00d4ff]" />
                    Challenges
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                    <div className="flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-green-400" />
                      <span className="text-sm font-medium">Won</span>
                    </div>
                    <span className="text-lg font-bold font-mono text-green-400">{social.challengesWon}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-red-400" />
                      <span className="text-sm font-medium">Lost</span>
                    </div>
                    <span className="text-lg font-bold font-mono text-red-400">{social.challengesLost}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function formatTotalTime(seconds: number): string {
  if (!seconds) return '0m';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
