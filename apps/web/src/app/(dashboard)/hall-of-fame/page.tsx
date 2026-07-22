'use client';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { leaderboardApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, getInitials, formatWpm, formatAccuracy, formatNumber } from '@/lib/utils';
import {
  Trophy, Medal, Crown, TrendingUp, Star, Users, Swords,
  ChevronLeft, ChevronRight, Sparkles, Flame, Shield,
  Zap, Gem, UserPlus, ChevronDown, Search,
} from 'lucide-react';

type Period = 'all-time' | 'monthly' | 'weekly';
type Category = 'wpm' | 'accuracy' | 'xp' | 'gold' | 'streak' | 'wins';

const PERIODS: { id: Period; label: string; icon: any }[] = [
  { id: 'all-time', label: 'All-Time', icon: Trophy },
  { id: 'monthly', label: 'Monthly', icon: Star },
  { id: 'weekly', label: 'Weekly', icon: TrendingUp },
];

const CATEGORIES: { id: Category; label: string; icon: any; color: string }[] = [
  { id: 'wpm', label: 'WPM', icon: Zap, color: 'text-cyan-400' },
  { id: 'accuracy', label: 'Accuracy', icon: Shield, color: 'text-emerald-400' },
  { id: 'xp', label: 'XP', icon: Sparkles, color: 'text-purple-400' },
  { id: 'gold', label: 'Gold', icon: Gem, color: 'text-yellow-400' },
  { id: 'streak', label: 'Streak', icon: Flame, color: 'text-orange-400' },
  { id: 'wins', label: 'Wins', icon: Trophy, color: 'text-rose-400' },
];

const CLASSES = [
  { id: 'all', label: 'All Classes', icon: Users },
  { id: 'KEYBOARD_KNIGHT', label: 'Knight', icon: Swords },
  { id: 'SPEED_SORCERER', label: 'Sorcerer', icon: Zap },
  { id: 'ACCURACY_ARCHER', label: 'Archer', icon: Shield },
  { id: 'COMBO_NINJA', label: 'Ninja', icon: Star },
];

const PAGE_SIZE = 20;

function Podium({ entries, category }: { entries: any[]; category: Category }) {
  if (entries.length === 0) return null;
  const podium = [entries[1], entries[0], entries[2]];

  const styles = [
    { rank: 2, color: 'from-slate-400 to-slate-500', border: 'border-slate-400', shadow: 'shadow-slate-400/20', bg: 'from-slate-800 to-slate-900', label: 'Silver', medal: '🥈' },
    { rank: 1, color: 'from-yellow-400 to-amber-500', border: 'border-yellow-400', shadow: 'shadow-yellow-400/30', bg: 'from-yellow-800 to-amber-900', label: 'Gold', medal: '🥇' },
    { rank: 3, color: 'from-orange-400 to-orange-500', border: 'border-orange-400', shadow: 'shadow-orange-400/20', bg: 'from-orange-800 to-orange-900', label: 'Bronze', medal: '🥉' },
  ];

  const getValue = (entry: any) => {
    if (entry.value !== undefined) return entry.value;
    if (category === 'wpm' || category === 'accuracy') return entry[category === 'wpm' ? 'averageWpm' : 'averageAccuracy'];
    return entry[category] ?? entry.xp;
  };

  const formatValue = (v: number) => {
    if (category === 'wpm') return formatWpm(v);
    if (category === 'accuracy') return formatAccuracy(v);
    if (category === 'gold') return `${v}`;
    if (category === 'streak') return `${v} days`;
    return formatNumber(v);
  };

  return (
    <div className="flex items-end justify-center gap-3 md:gap-6 px-4 pb-4">
      {podium.map((entry, i) => {
        if (!entry) return <div key={i} className="w-24 md:w-32" />;
        const style = styles[i];
        const isFirst = i === 1;
        return (
          <motion.div
            key={entry.userId || entry.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.12, type: 'spring', stiffness: 120 }}
            className={cn('flex flex-col items-center', isFirst ? 'order-1 -mt-4' : i === 0 ? 'order-0' : 'order-2')}
          >
            <div className="relative">
              {isFirst && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: 'spring' }} className="absolute -top-8 left-1/2 -translate-x-1/2">
                  <Crown className="h-7 w-7 text-yellow-400 drop-shadow-[0_0_10px_rgba(255,215,0,0.6)]" />
                </motion.div>
              )}
              <div className="relative">
                <Avatar className={cn('h-16 w-16 md:h-20 md:w-20 ring-2 ring-offset-2 ring-offset-[#0a0a1a]', style.border, 'shadow-lg', style.shadow)}>
                  {entry.avatarUrl ? <AvatarImage src={entry.avatarUrl} /> : null}
                  <AvatarFallback className={cn('bg-gradient-to-br text-lg font-bold', style.bg)}>
                    {getInitials(entry.displayName || entry.username)}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 text-lg">{style.medal}</div>
              </div>
            </div>
            <p className="font-bold text-sm mt-3 truncate max-w-24 text-center text-white">{entry.displayName || entry.username}</p>
            <p className="text-2xl font-black mt-1 bg-gradient-to-r bg-clip-text text-transparent from-white to-white/80">
              {formatValue(getValue(entry))}
            </p>
            <div className={cn('mt-2 rounded-full px-4 py-0.5 bg-gradient-to-r text-white text-xs font-bold', style.color)}>
              #{entry.rank} {style.label}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function RankRow({ entry, index, currentUserId, category }: { entry: any; index: number; currentUserId?: string; category: Category }) {
  const isCurrentUser = (entry.userId || entry.id) === currentUserId;

  const getValue = (e: any) => {
    if (e.value !== undefined) return e.value;
    if (category === 'wpm') return e.averageWpm || 0;
    if (category === 'accuracy') return e.averageAccuracy || 0;
    return e[category] ?? e.xp ?? 0;
  };

  const formatValue = (v: number) => {
    if (category === 'wpm') return `${Math.round(v)}`;
    if (category === 'accuracy') return `${v.toFixed(1)}%`;
    if (category === 'gold') return `${v}`;
    if (category === 'streak') return `${v}d`;
    return formatNumber(v);
  };

  const rankColors = ['text-yellow-400', 'text-slate-300', 'text-orange-400'];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.02 }}
      className={cn(
        'grid grid-cols-[40px_1fr_80px] md:grid-cols-[48px_1fr_100px_100px_80px] gap-2 items-center p-3 rounded-xl transition-all',
        isCurrentUser
          ? 'bg-cyan-500/10 ring-1 ring-cyan-500/30 shadow-[0_0_15px_rgba(0,212,255,0.1)]'
          : 'hover:bg-white/5',
      )}
    >
      <div className="flex justify-center">
        {entry.rank <= 3 ? (
          <Medal className={cn('h-5 w-5', rankColors[entry.rank - 1] || '')} />
        ) : (
          <span className="text-sm tabular-nums text-muted-foreground font-medium">#{entry.rank}</span>
        )}
      </div>

      <div className="flex items-center gap-2.5 min-w-0">
        <Avatar className="h-8 w-8 md:h-9 md:w-9 shrink-0 ring-1 ring-white/10">
          {entry.avatarUrl ? <AvatarImage src={entry.avatarUrl} /> : null}
          <AvatarFallback className="text-xs bg-gradient-to-br from-cyan-600 to-purple-600">{getInitials(entry.displayName || entry.username)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate flex items-center gap-1.5">
            {entry.displayName || entry.username}
            {isCurrentUser && <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4 bg-cyan-500/20 text-cyan-300 border-cyan-500/30">You</Badge>}
          </p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            {entry.characterClass && <span className="text-[10px] opacity-60">{entry.characterClass.replace(/_/g, ' ')}</span>}
            <span className="text-yellow-400/60">Lv.{entry.level || 1}</span>
          </p>
        </div>
      </div>

      <span className="text-sm font-mono font-bold text-right text-white">{formatValue(getValue(entry))}</span>

      <span className="text-xs text-muted-foreground text-right hidden md:block">{formatAccuracy(entry.averageAccuracy || 0)}</span>

      <span className="text-xs text-muted-foreground text-right hidden md:block">{formatNumber(entry.xp || 0)} XP</span>
    </motion.div>
  );
}

function Pagination({ page, totalPages, onPageChange }: { page: number; totalPages: number; onPageChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    if (totalPages <= 7) return i + 1;
    if (page <= 4) return i + 1;
    if (page >= totalPages - 3) return totalPages - 6 + i;
    return page - 3 + i;
  });

  return (
    <div className="flex items-center justify-center gap-1.5 pt-4">
      <Button variant="ghost" size="sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1} className="text-muted-foreground">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      {pages[0] > 1 && (
        <>
          <Button variant="ghost" size="sm" onClick={() => onPageChange(1)} className="min-w-8 text-muted-foreground">1</Button>
          {pages[0] > 2 && <span className="text-muted-foreground px-1">...</span>}
        </>
      )}
      {pages.map((p) => (
        <Button
          key={p}
          variant={p === page ? 'default' : 'ghost'}
          size="sm"
          className={cn('min-w-8', p === page && 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30')}
          onClick={() => onPageChange(p)}
        >
          {p}
        </Button>
      ))}
      {pages[pages.length - 1] < totalPages && (
        <>
          {pages[pages.length - 1] < totalPages - 1 && <span className="text-muted-foreground px-1">...</span>}
          <Button variant="ghost" size="sm" onClick={() => onPageChange(totalPages)} className="min-w-8 text-muted-foreground">{totalPages}</Button>
        </>
      )}
      <Button variant="ghost" size="sm" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} className="text-muted-foreground">
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

function ClassLeaderboard({ characterClass }: { characterClass: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['leaderboard-class', characterClass],
    queryFn: () => leaderboardApi.getByClass(characterClass, { limit: 5 }),
    enabled: characterClass !== 'all',
  });

  const entries = (data as any)?.data?.items || [];

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
        <Swords className="h-3.5 w-3.5" />
        {CLASSES.find(c => c.id === characterClass)?.label || characterClass} Top 5
      </h4>
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
        </div>
      ) : entries.length === 0 ? (
        <p className="text-xs text-muted-foreground py-2">No players in this class yet</p>
      ) : (
        entries.map((e: any, i: number) => (
          <div key={e.id || e.userId} className="flex items-center gap-2 text-xs py-1.5 px-2 rounded-lg hover:bg-white/5">
            <span className="text-muted-foreground w-4 font-mono">#{e.rank}</span>
            <Avatar className="h-5 w-5 shrink-0">
              {e.avatarUrl ? <AvatarImage src={e.avatarUrl} /> : null}
              <AvatarFallback className="text-[8px]">{getInitials(e.displayName || e.username)}</AvatarFallback>
            </Avatar>
            <span className="truncate flex-1">{e.displayName || e.username}</span>
            <span className="font-mono font-bold text-white">{Math.round(e.averageWpm || 0)}</span>
          </div>
        ))
      )}
    </div>
  );
}

export default function HallOfFamePage() {
  const { user } = useAppSelector((state) => state.auth);
  const [period, setPeriod] = useState<Period>('all-time');
  const [category, setCategory] = useState<Category>('wpm');
  const [classFilter, setClassFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [showClassDropdown, setShowClassDropdown] = useState(false);

  const isTypeSpecific = category !== 'xp';

  const { data: globalData, isLoading: globalLoading } = useQuery({
    queryKey: ['leaderboard-global', period, category, classFilter, page],
    queryFn: () => isTypeSpecific
      ? leaderboardApi.getGlobalByType(category, { period, class: classFilter !== 'all' ? classFilter : undefined, page, limit: PAGE_SIZE })
      : leaderboardApi.getGlobal({ period, class: classFilter !== 'all' ? classFilter : undefined, page, limit: PAGE_SIZE }),
  });

  const { data: userRankData } = useQuery({
    queryKey: ['user-rank', user?.id],
    queryFn: () => leaderboardApi.getUserRank(user?.id || ''),
    enabled: !!user?.id,
  });

  const { data: classData } = useQuery({
    queryKey: ['leaderboard-class-all', 'all'],
    queryFn: () => leaderboardApi.getByClass('KEYBOARD_KNIGHT', { limit: 5 }),
  });

  const entries: any[] = (globalData as any)?.data?.items || [];
  const total = (globalData as any)?.data?.total || entries.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const userRank = (userRankData as any)?.data;

  const topThree = useMemo(() => entries.slice(0, 3), [entries]);
  const tableEntries = useMemo(() => entries.slice(3), [entries]);

  const handlePeriodChange = (p: Period) => { setPeriod(p); setPage(1); };
  const handleCategoryChange = (c: Category) => { setCategory(c); setPage(1); };

  const classLabel = CLASSES.find(c => c.id === classFilter)?.label || 'All Classes';
  const ClassIcon = CLASSES.find(c => c.id === classFilter)?.icon || Users;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-black flex items-center gap-3">
          <Trophy className="h-8 w-8 text-yellow-400" />
          <span className="bg-gradient-to-r from-yellow-400 to-amber-500 bg-clip-text text-transparent">Hall of Fame</span>
        </h1>
        <p className="text-muted-foreground mt-1">The realm&apos;s most legendary typists. Will you claim a spot?</p>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 space-y-4">
          <Card className="bg-[#0a0a1a]/80 border-white/5 backdrop-blur">
            <CardContent className="p-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                {PERIODS.map((p) => (
                  <Button
                    key={p.id}
                    variant={period === p.id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handlePeriodChange(p.id)}
                    className={cn(
                      'gap-1.5 text-xs',
                      period === p.id && 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40 hover:bg-cyan-500/30',
                    )}
                  >
                    <p.icon className="h-3.5 w-3.5" />
                    {p.label}
                  </Button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <Button
                    key={c.id}
                    variant={category === c.id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleCategoryChange(c.id)}
                    className={cn(
                      'gap-1.5 text-xs',
                      category === c.id && `${c.color} border-current/30 bg-current/10`,
                    )}
                  >
                    <c.icon className="h-3.5 w-3.5" />
                    {c.label}
                  </Button>
                ))}
              </div>

              <div className="relative">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowClassDropdown(!showClassDropdown)}
                  className="gap-1.5 text-xs"
                >
                  <ClassIcon className="h-3.5 w-3.5" />
                  {classLabel}
                  <ChevronDown className="h-3 w-3 ml-1" />
                </Button>
                {showClassDropdown && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowClassDropdown(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute top-full mt-1 left-0 z-20 bg-[#0a0a1a] border border-white/10 rounded-xl p-1.5 shadow-2xl w-48"
                    >
                      {CLASSES.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => { setClassFilter(c.id); setShowClassDropdown(false); setPage(1); }}
                          className={cn(
                            'flex items-center gap-2.5 w-full px-3 py-2 text-sm rounded-lg transition-colors',
                            classFilter === c.id ? 'bg-cyan-500/20 text-cyan-400' : 'text-muted-foreground hover:text-white hover:bg-white/5',
                          )}
                        >
                          <c.icon className="h-4 w-4" />
                          {c.label}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {globalLoading ? (
            <div className="space-y-4">
              <div className="flex items-end justify-center gap-4 h-48">
                {[1, 2, 3].map((i) => <Skeleton key={i} className={cn('w-24 rounded-t-xl', i === 2 ? 'h-48' : 'h-36')} />)}
              </div>
              <div className="space-y-1">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-xl" />
                ))}
              </div>
            </div>
          ) : entries.length === 0 ? (
            <Card className="bg-[#0a0a1a]/80 border-white/5">
              <CardContent className="p-12 text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
                  <Search className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                </motion.div>
                <h3 className="text-xl font-bold mb-2">No rankings yet</h3>
                <p className="text-muted-foreground max-w-md mx-auto mb-6">No rankings yet. Play your first game!</p>
                <Button asChild className="bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500">
                  <a href="/practice">Start Typing</a>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <Podium entries={topThree} category={category} />

              <Card className="bg-[#0a0a1a]/80 border-white/5 backdrop-blur">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-yellow-400" />
                    Rankings
                    <span className="text-xs font-normal text-muted-foreground">({total} players)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-0.5">
                    <div className="grid grid-cols-[40px_1fr_80px_100px_80px] max-md:hidden gap-2 px-3 py-2 text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                      <span>Rank</span>
                      <span>Player</span>
                      <span className="text-right">{category.toUpperCase()}</span>
                      <span className="text-right">Accuracy</span>
                      <span className="text-right">XP</span>
                    </div>
                    <AnimatePresence mode="popLayout">
                      {tableEntries.map((entry: any, i: number) => (
                        <RankRow key={entry.userId || entry.id} entry={entry} index={i} currentUserId={user?.id} category={category} />
                      ))}
                    </AnimatePresence>
                  </div>

                  <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="w-full lg:w-72 space-y-4">
          {userRank && (
            <Card className="bg-gradient-to-br from-cyan-500/10 to-purple-600/10 border-cyan-500/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="h-10 w-10 ring-2 ring-cyan-400/30">
                    {userRank.avatarUrl ? <AvatarImage src={userRank.avatarUrl} /> : null}
                    <AvatarFallback className="bg-gradient-to-br from-cyan-600 to-purple-600">
                      {getInitials(userRank.displayName || userRank.username)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{userRank.displayName || userRank.username}</p>
                    <p className="text-xs text-muted-foreground">Lv.{userRank.level || 1}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'XP Rank', value: `#${userRank.ranks?.xp || '-'}`, color: 'text-purple-400' },
                    { label: 'WPM Rank', value: `#${userRank.ranks?.wpm || '-'}`, color: 'text-cyan-400' },
                    { label: 'Acc Rank', value: `#${userRank.ranks?.accuracy || '-'}`, color: 'text-emerald-400' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg bg-black/20 p-2">
                      <p className={cn('text-sm font-bold', s.color)}>{s.value}</p>
                      <p className="text-[10px] text-muted-foreground">{s.label}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {classFilter !== 'all' && <ClassLeaderboard characterClass={classFilter} />}

          <Card className="bg-[#0a0a1a]/80 border-white/5">
            <CardContent className="p-4">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2 mb-3">
                <UserPlus className="h-3.5 w-3.5" />
                Friends
              </h4>
              <p className="text-xs text-muted-foreground">View your friends&apos; rankings in the Friends section</p>
              <Button variant="outline" size="sm" className="w-full mt-3 gap-1.5 text-xs" asChild>
                <a href="/friends"><UserPlus className="h-3.5 w-3.5" /> Friends Leaderboard</a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
