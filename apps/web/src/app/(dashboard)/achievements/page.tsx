'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { achievementApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { formatNumber } from '@/lib/utils';
import {
  Trophy, Award, Flame, Target, Zap, Star, Medal,
  TrendingUp, Clock, ChevronRight, Lock, Unlock,
  Filter, Sparkles, Gem, Crown,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts';
interface UserAchievement {
  id: string;
  achievementId?: string;
  name?: string;
  description?: string;
  category?: string;
  icon?: string;
  xpReward?: number;
  unlockedAt?: string;
  progress?: number;
  maxProgress?: number;
  isCompleted?: boolean;
  achievement?: any;
}

interface UserBadge {
  id: string;
  badgeId?: string;
  name?: string;
  description?: string;
  rarity?: string;
  icon?: string;
  unlockedAt?: string;
  badge?: any;
}

interface StreakDay {
  date: string;
  count?: number;
  completed?: boolean;
  xpEarned?: number;
}
const AchievementCategory = {
  SPEED: 'SPEED',
  ACCURACY: 'ACCURACY',
  STREAK: 'STREAK',
  LESSONS: 'LESSONS',
  MULTIPLAYER: 'MULTIPLAYER',
  SOCIAL: 'SOCIAL',
  SPECIAL: 'SPECIAL',
};

const BadgeRarity = {
  COMMON: 'COMMON',
  UNCOMMON: 'UNCOMMON',
  RARE: 'RARE',
  EPIC: 'EPIC',
  LEGENDARY: 'LEGENDARY',
};

const categoryIcons: Record<string, any> = {
  SPEED: Zap,
  ACCURACY: Target,
  STREAK: Flame,
  LESSONS: Trophy,
  MULTIPLAYER: Medal,
  SOCIAL: Star,
  SPECIAL: Sparkles,
};

const categoryLabels: Record<string, string> = {
  SPEED: 'Speed',
  ACCURACY: 'Accuracy',
  STREAK: 'Streak',
  LESSONS: 'Lessons',
  MULTIPLAYER: 'Multiplayer',
  SOCIAL: 'Social',
  SPECIAL: 'Special',
};

const categories = Object.values(AchievementCategory);

const rarityColors: Record<string, string> = {
  COMMON: 'bg-gray-500',
  UNCOMMON: 'bg-green-500',
  RARE: 'bg-blue-500',
  EPIC: 'bg-purple-500',
  LEGENDARY: 'bg-orange-500',
};

const rarityLabels: Record<string, string> = {
  COMMON: 'Common',
  UNCOMMON: 'Uncommon',
  RARE: 'Rare',
  EPIC: 'Epic',
  LEGENDARY: 'Legendary',
};

function XpProgressCard() {
  const { user } = useAppSelector((state) => state.auth);
  const { data: levelData, isLoading } = useQuery({
    queryKey: ['level-progress'],
    queryFn: () => achievementApi.getLevelProgress(),
  });

  const level = levelData?.data?.data || {};
  const xpForNext = level.xpRequired || 1000;
  const totalXpForLevel = level.totalXpRequired || 1000;
  const progress = Math.min((user?.xp || 0) / totalXpForLevel, 1) * 100;

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10" />
      <CardContent className="relative p-6">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-2 w-full" />
          </div>
        ) : (
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 shadow-lg">
                  <span className="text-2xl font-bold text-white">{user?.level || 1}</span>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Current Level</p>
                  <p className="text-lg font-bold">Level {user?.level || 1}</p>
                  {level.title && (
                    <p className="text-xs text-muted-foreground">{level.title}</p>
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">XP Progress</span>
                  <span className="font-medium">{formatNumber(user?.xp || 0)} / {formatNumber(totalXpForLevel)} XP</span>
                </div>
                <Progress value={progress} className="h-2.5" />
                <p className="text-xs text-muted-foreground">
                  {formatNumber(xpForNext - (user?.xp || 0))} XP to next level
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-lg bg-yellow-500/10 px-3 py-2">
                <Gem className="h-4 w-4 text-yellow-500" />
                <span className="text-sm font-bold text-yellow-500">{formatNumber(user?.coins || 0)}</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AchievementCard({ achievement }: { achievement: UserAchievement }) {
  const isUnlocked = achievement.isCompleted;
  const category = (achievement.achievement?.category || achievement.category || 'SPEED') as string;
  const Icon = categoryIcons[category] || Award;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <Card className={`relative h-full cursor-pointer transition-colors hover:bg-accent/50 ${isUnlocked ? '' : 'opacity-60'}`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                isUnlocked ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
              }`}
            >
              {isUnlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
            </div>
            {isUnlocked && (
              <Badge variant="success" className="text-[10px]">Unlocked</Badge>
            )}
          </div>
          <div className="mt-3 space-y-1">
            <p className="text-sm font-semibold leading-tight">{achievement.achievement?.name}</p>
            <p className="text-xs text-muted-foreground line-clamp-2">{achievement.achievement?.description}</p>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Progress</span>
              <span>{Math.round(achievement.progress || 0)}%</span>
            </div>
            <Progress value={achievement.progress || 0} className="h-1.5" />
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-yellow-500" />
            <span className="text-xs font-medium text-yellow-500">+{achievement.achievement?.xpReward} XP</span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function BadgeCard({ badge }: { badge: UserBadge }) {
  const rarity = (badge.badge?.rarity || badge.rarity || 'COMMON') as string;

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="flex flex-col items-center gap-2"
    >
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br ${
          rarity === 'LEGENDARY' ? 'from-orange-400 to-red-500' :
          rarity === 'EPIC' ? 'from-purple-400 to-pink-500' :
          rarity === 'RARE' ? 'from-blue-400 to-cyan-500' :
          rarity === 'UNCOMMON' ? 'from-green-400 to-emerald-500' :
          'from-gray-300 to-gray-400'
        } shadow-lg`}
      >
        <Crown className={`h-7 w-7 ${rarity === 'COMMON' ? 'text-gray-600' : 'text-white'}`} />
      </div>
      <p className="text-xs font-medium text-center max-w-[100px] truncate">{badge.badge?.name}</p>
      <Badge
        variant="outline"
        className={`text-[10px] ${
          rarity === 'LEGENDARY' ? 'border-orange-500 text-orange-500' :
          rarity === 'EPIC' ? 'border-purple-500 text-purple-500' :
          rarity === 'RARE' ? 'border-blue-500 text-blue-500' :
          ''
        }`}
      >
        {rarityLabels[rarity] || rarity}
      </Badge>
    </motion.div>
  );
}

function StreakCalendar() {
  const { user } = useAppSelector((state) => state.auth);
  const days: StreakDay[] = [];

  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      date: d.toISOString().split('T')[0],
      completed: i === 0 || (user?.streak || 0) > i,
      xpEarned: i === 0 ? 50 : 0,
    });
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Flame className="h-4 w-4 text-orange-500" />
          Activity Streak
        </CardTitle>
        <CardDescription className="text-xs">Last 14 days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-1.5 mb-3">
          <span className="text-2xl font-bold text-orange-500">{user?.streak || 0}</span>
          <span className="text-xs text-muted-foreground">day streak</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((day) => {
            const date = new Date(day.date);
            const dayLabel = date.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
            return (
              <div key={day.date} className="flex flex-col items-center gap-0.5">
                <span className="text-[10px] text-muted-foreground">{dayLabel}</span>
                <div
                  className={`h-3 w-3 rounded-sm ${
                    day.completed
                      ? 'bg-orange-500'
                      : 'bg-muted'
                  }`}
                  title={day.date}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AchievementsPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: achievementsData, isLoading: achievementsLoading } = useQuery({
    queryKey: ['my-achievements'],
    queryFn: () => achievementApi.getMyAchievements(),
  });

  const { data: badgesData, isLoading: badgesLoading } = useQuery({
    queryKey: ['my-badges'],
    queryFn: () => achievementApi.getBadges(),
  });

  const { data: xpHistoryData, isLoading: xpHistoryLoading } = useQuery({
    queryKey: ['xp-history'],
    queryFn: () => achievementApi.getXpHistory(),
  });

  const achievements: UserAchievement[] = achievementsData?.data?.data || [];
  const badges: UserBadge[] = badgesData?.data?.data || [];
  const xpHistory = xpHistoryData?.data?.data || [];

  const filteredAchievements = activeCategory
    ? achievements.filter((a) => a.achievement?.category === activeCategory)
    : achievements;

  const unlockedCount = achievements.filter((a) => a.isCompleted).length;
  const totalCount = achievements.length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Achievements</h1>
          <p className="text-muted-foreground">Track your progress and earn rewards</p>
        </div>
        <Badge variant="premium" className="text-sm px-4 py-1.5">
          <Trophy className="h-3.5 w-3.5 mr-1.5" />
          {unlockedCount} / {totalCount} unlocked
        </Badge>
      </div>

      <XpProgressCard />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Trophy className="h-4 w-4 text-primary" />
                  Achievements
                </CardTitle>
                <div className="flex items-center gap-1 overflow-x-auto">
                  <Button
                    variant={activeCategory === null ? 'default' : 'ghost'}
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setActiveCategory(null)}
                  >
                    All
                  </Button>
                  {categories.map((cat) => {
                    const CatIcon = categoryIcons[cat] || Filter;
                    return (
                      <Button
                        key={cat}
                        variant={activeCategory === cat ? 'default' : 'ghost'}
                        size="sm"
                        className="h-7 gap-1 text-xs"
                        onClick={() => setActiveCategory(cat)}
                      >
                        <CatIcon className="h-3 w-3" />
                        <span className="hidden sm:inline">{categoryLabels[cat]}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {achievementsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-40 rounded-xl" />
                  ))}
                </div>
              ) : filteredAchievements.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Award className="h-12 w-12 text-muted-foreground/40 mb-3" />
                  <p className="text-sm font-medium">No achievements found</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {activeCategory
                      ? `No achievements in this category yet`
                      : 'Complete typing lessons to earn achievements'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filteredAchievements.map((achievement) => (
                    <AchievementCard key={achievement.id} achievement={achievement} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <TrendingUp className="h-4 w-4 text-primary" />
                XP History
              </CardTitle>
              <CardDescription className="text-xs">Your XP earnings over time</CardDescription>
            </CardHeader>
            <CardContent>
              {xpHistoryLoading ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : xpHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <TrendingUp className="h-12 w-12 text-muted-foreground/40 mb-3" />
                  <p className="text-sm font-medium">No XP history yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Complete lessons to start earning XP</p>
                </div>
              ) : (
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={xpHistory}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => {
                          const d = new Date(v);
                          return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        }}
                        className="text-muted-foreground"
                      />
                      <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" />
                      <Tooltip
                        contentStyle={{
                          background: 'var(--color-card)',
                          border: '1px solid var(--color-border)',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                        labelFormatter={(v) => new Date(v).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      />
                      <Line
                        type="monotone"
                        dataKey="xp"
                        stroke="var(--color-primary)"
                        strokeWidth={2}
                        dot={{ r: 3, fill: 'var(--color-primary)' }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <StreakCalendar />

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Crown className="h-4 w-4 text-primary" />
                Badges
              </CardTitle>
              <CardDescription className="text-xs">Your collected badges</CardDescription>
            </CardHeader>
            <CardContent>
              {badgesLoading ? (
                <div className="grid grid-cols-3 gap-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 rounded-xl" />
                  ))}
                </div>
              ) : badges.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Medal className="h-10 w-10 text-muted-foreground/40 mb-2" />
                  <p className="text-xs font-medium">No badges yet</p>
                  <p className="text-[11px] text-muted-foreground mt-1">Keep typing to earn badges</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {badges.map((badge) => (
                    <BadgeCard key={badge.id} badge={badge} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Zap className="h-4 w-4 text-primary" />
                Quick Stats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <span className="text-xs text-muted-foreground">Unlocked</span>
                <span className="text-sm font-bold">{unlockedCount} / {totalCount}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <span className="text-xs text-muted-foreground">Completion</span>
                <span className="text-sm font-bold">
                  {totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0}%
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <span className="text-xs text-muted-foreground">Badges</span>
                <span className="text-sm font-bold">{badges.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <span className="text-xs text-muted-foreground">Current Streak</span>
                <span className="text-sm font-bold">{user?.streak || 0} days</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
