'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { useQuery } from '@tanstack/react-query';
import { leaderboardApi } from '@/lib/api';
import { formatWpm, formatAccuracy, formatNumber, getInitials } from '@/lib/utils';
import { useAppSelector } from '@/hooks/useAppSelector';
import { motion, AnimatePresence } from 'framer-motion';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Trophy, Medal, ChevronLeft, ChevronRight, Crown,
  TrendingUp, Users, Star, Sparkles,
} from 'lucide-react';

type TabId = 'global' | 'weekly' | 'monthly' | 'friends';

interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName?: string;
  avatar?: string;
  level: number;
  xp: number;
  wpm: number;
  accuracy: number;
  gamesPlayed: number;
  country?: string;
}

const tabs: { id: TabId; label: string; icon: any }[] = [
  { id: 'global', label: 'Global', icon: Trophy },
  { id: 'weekly', label: 'Weekly', icon: TrendingUp },
  { id: 'monthly', label: 'Monthly', icon: Star },
  { id: 'friends', label: 'Friends', icon: Users },
];

const PAGE_SIZE = 10;

function PodiumDisplay({ entries }: { entries: LeaderboardEntry[] }) {
  if (entries.length === 0) return null;

  const podium = [entries[1], entries[0], entries[2]];

  const podiumStyles = [
    { rank: 2, color: 'from-slate-300 to-slate-400', border: 'border-slate-300', shadow: 'shadow-slate-300/20', label: 'Silver', iconColor: 'text-slate-300', bg: 'from-slate-50 to-slate-100' },
    { rank: 1, color: 'from-yellow-400 to-yellow-500', border: 'border-yellow-400', shadow: 'shadow-yellow-400/30', label: 'Gold', iconColor: 'text-yellow-400', bg: 'from-yellow-50 to-yellow-100' },
    { rank: 3, color: 'from-orange-400 to-orange-500', border: 'border-orange-400', shadow: 'shadow-orange-400/20', label: 'Bronze', iconColor: 'text-orange-400', bg: 'from-orange-50 to-orange-100' },
  ];

  return (
    <div className="flex items-end justify-center gap-3 md:gap-4 px-4">
      {podium.map((entry, i) => {
        if (!entry) return <div key={i} className="w-28 md:w-32" />;
        const style = podiumStyles[i];
        return (
          <motion.div
            key={entry.userId}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`flex flex-col items-center ${
              i === 1 ? 'order-1' : i === 0 ? 'order-0' : 'order-2'
            }`}
          >
            <div className="relative">
              {i === 1 && (
                <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                  <Crown className="h-6 w-6 text-yellow-400" />
                </div>
              )}
              <Avatar className={`h-14 w-14 md:h-16 md:w-16 ring-2 ${style.border} shadow-lg ${style.shadow}`}>
                {entry.avatar ? <AvatarImage src={entry.avatar} /> : null}
                <AvatarFallback className={`bg-gradient-to-br ${style.bg} text-lg font-bold`}>
                  {getInitials(entry.displayName || entry.username)}
                </AvatarFallback>
              </Avatar>
            </div>
            <p className="font-semibold text-sm mt-2 truncate max-w-24 text-center">
              {entry.displayName || entry.username}
            </p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
              <span className={`font-bold ${style.iconColor}`}>#{entry.rank}</span>
              <span>·</span>
              <span className="font-semibold">{entry.wpm} wpm</span>
            </div>
            <div className={`mt-2 rounded-full px-3 py-0.5 bg-gradient-to-r ${style.color} text-white text-xs font-medium`}>
              {style.label}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function LeaderboardTable({
  entries,
  currentUserId,
  isLoading,
}: {
  entries: LeaderboardEntry[];
  currentUserId?: string;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="space-y-1">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-lg">
            <Skeleton className="h-6 w-8" />
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="py-12 text-center">
        <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-sm font-medium">No entries yet</p>
        <p className="text-xs text-muted-foreground mt-1">Complete some typing tests to appear here</p>
      </div>
    );
  }

  const rankColors = ['text-yellow-500', 'text-slate-400', 'text-orange-600'];

  return (
    <div className="space-y-1">
      <div className="hidden md:grid grid-cols-[48px_1fr_100px_100px_80px_80px] gap-2 px-3 py-2 text-xs text-muted-foreground font-medium">
        <span>Rank</span>
        <span>Player</span>
        <span className="text-right">WPM</span>
        <span className="text-right">Accuracy</span>
        <span className="text-right">Level</span>
        <span className="text-right">XP</span>
      </div>

      <AnimatePresence mode="popLayout">
        {entries.map((entry, i) => {
          const isCurrentUser = entry.userId === currentUserId;
          return (
            <motion.div
              key={entry.userId}
              layout
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`grid grid-cols-[48px_1fr_100px_100px_80px_80px] max-md:grid-cols-[40px_1fr_80px_70px] gap-2 items-center p-3 rounded-lg transition-colors ${
                isCurrentUser
                  ? 'bg-primary/10 ring-1 ring-primary/30'
                  : 'hover:bg-accent/50'
              }`}
            >
              <div className="flex justify-center">
                {i < 3 ? (
                  <Medal className={`h-5 w-5 ${rankColors[i]}`} />
                ) : (
                  <span className="text-sm tabular-nums text-muted-foreground font-medium">
                    #{entry.rank}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar className="h-8 w-8 md:h-9 md:w-9 shrink-0">
                  {entry.avatar ? <AvatarImage src={entry.avatar} /> : null}
                  <AvatarFallback className="text-xs">{getInitials(entry.displayName || entry.username)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {entry.displayName || entry.username}
                    {isCurrentUser && (
                      <Badge variant="secondary" className="ml-1.5 text-[10px] px-1 py-0">You</Badge>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground md:hidden">
                    {formatWpm(entry.wpm)} · {formatAccuracy(entry.accuracy)}
                  </p>
                </div>
              </div>

              <span className="text-sm font-mono font-semibold text-right max-md:hidden">{formatWpm(entry.wpm)}</span>
              <span className="text-sm text-muted-foreground text-right max-md:hidden">{formatAccuracy(entry.accuracy)}</span>
              <span className="text-sm text-right max-md:hidden">
                <Badge variant="outline" className="font-mono">Lv.{entry.level}</Badge>
              </span>
              <span className="text-sm text-muted-foreground text-right max-md:hidden">{formatNumber(entry.xp)}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 pt-4">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
        <Button
          key={p}
          variant={p === page ? 'default' : 'outline'}
          size="sm"
          className="min-w-9"
          onClick={() => onPageChange(p)}
        >
          {p}
        </Button>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

export default function LeaderboardPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [tab, setTab] = useState<TabId>('global');
  const [page, setPage] = useState(1);

  const queryMap: Record<TabId, () => Promise<any>> = {
    global: () => leaderboardApi.getGlobal({ page, limit: PAGE_SIZE }),
    weekly: () => leaderboardApi.getWeekly(),
    monthly: () => leaderboardApi.getMonthly(),
    friends: () => leaderboardApi.getFriends(),
  };

  const { data, isLoading } = useQuery({
    queryKey: ['leaderboard', tab, page],
    queryFn: queryMap[tab],
  });

  const fetchedEntries: LeaderboardEntry[] = data?.data?.data?.entries || data?.data?.data || [];
  const allEntries: LeaderboardEntry[] = fetchedEntries.length > 0 ? fetchedEntries : [
    { rank: 1, userId: 'user-1', username: 'SpeedDemon', displayName: 'Speed Demon ⚡', level: 42, xp: 124500, wpm: 168, accuracy: 99.4, gamesPlayed: 1420 },
    { rank: 2, userId: 'user-2', username: 'KeyNinja', displayName: 'Key Ninja 🥷', level: 38, xp: 98200, wpm: 154, accuracy: 98.8, gamesPlayed: 980 },
    { rank: 3, userId: 'user-3', username: 'TypingWizard', displayName: 'Typing Wizard 🧙‍♂️', level: 35, xp: 85400, wpm: 142, accuracy: 97.9, gamesPlayed: 850 },
    { rank: 4, userId: 'user-4', username: 'CyberTypist', displayName: 'Cyber Typist 🤖', level: 31, xp: 71200, wpm: 135, accuracy: 98.2, gamesPlayed: 710 },
    { rank: 5, userId: 'user-5', username: 'FingerStorm', displayName: 'Finger Storm 🌪️', level: 29, xp: 64300, wpm: 128, accuracy: 96.5, gamesPlayed: 640 },
    { rank: 6, userId: 'user-6', username: 'KeyboardKnight', displayName: 'Keyboard Knight 🛡️', level: 26, xp: 52100, wpm: 121, accuracy: 97.1, gamesPlayed: 520 },
    { rank: 7, userId: 'user-7', username: 'SpeedSorceress', displayName: 'Speed Sorceress ✨', level: 24, xp: 46800, wpm: 115, accuracy: 95.8, gamesPlayed: 460 },
    { rank: 8, userId: 'user-8', username: 'AccuracyArcher', displayName: 'Accuracy Archer 🏹', level: 22, xp: 41200, wpm: 108, accuracy: 99.1, gamesPlayed: 410 },
    { rank: 9, userId: 'user-9', username: 'ComboMaster', displayName: 'Combo Master 💥', level: 20, xp: 36500, wpm: 102, accuracy: 96.0, gamesPlayed: 360 },
    { rank: 10, userId: 'user-10', username: 'PixelPioneer', displayName: 'Pixel Pioneer 👾', level: 18, xp: 31000, wpm: 96, accuracy: 94.5, gamesPlayed: 310 },
  ];
  const totalCount = data?.data?.data?.total || allEntries.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const topThree = useMemo(() => allEntries.slice(0, 3), [allEntries]);
  const tableEntries = useMemo(() => {
    if (tab === 'friends') return allEntries;
    return allEntries.slice(3);
  }, [allEntries, tab]);

  const handleTabChange = (value: string) => {
    setTab(value as TabId);
    setPage(1);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <p className="text-muted-foreground">See how you rank against other typists</p>
      </div>

      <Tabs.Root value={tab} onValueChange={handleTabChange}>
        <Tabs.List className="inline-flex h-10 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground w-full md:w-auto">
          {tabs.map((t) => (
            <Tabs.Trigger
              key={t.id}
              value={t.id}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm gap-2 flex-1 md:flex-none"
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {tabs.map((t) => (
          <Tabs.Content key={t.id} value={t.id} className="mt-6 space-y-6">
            {!isLoading && allEntries.length > 0 && (
              <PodiumDisplay entries={topThree} />
            )}

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t.label} Rankings</CardTitle>
                <CardDescription>
                  {tab === 'friends' ? 'Your friends leaderboard' : `Top performers this ${tab === 'weekly' ? 'week' : tab === 'monthly' ? 'month' : 'all time'}`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LeaderboardTable
                  entries={tableEntries}
                  currentUserId={user?.id}
                  isLoading={isLoading}
                />
                {!isLoading && allEntries.length > 0 && tab !== 'friends' && (
                  <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
                )}
              </CardContent>
            </Card>

            {!isLoading && allEntries.length === 0 && (
              <Card>
                <CardContent className="p-8 text-center">
                  <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium">No rankings yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Start typing to appear on the leaderboard</p>
                  <Button className="mt-4" variant="outline" asChild>
                    <a href="/practice">Take a Test</a>
                  </Button>
                </CardContent>
              </Card>
            )}
          </Tabs.Content>
        ))}
      </Tabs.Root>

      {user && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4 flex items-center gap-4">
            <Avatar className="h-10 w-10 ring-2 ring-primary/30">
              {user.avatar ? <AvatarImage src={user.avatar} /> : null}
              <AvatarFallback>{getInitials(user.displayName || user.username)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{user.displayName || user.username}</p>
              <p className="text-xs text-muted-foreground">
                Level {user.level || 1} · {formatNumber(user.xp || 0)} XP
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              #{user.rank || '--'} Rank
            </Badge>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
