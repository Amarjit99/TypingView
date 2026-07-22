'use client';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Medal, Crown, Zap, Target, Trophy } from 'lucide-react';
import { cn, formatWpm, formatAccuracy, formatNumber, getInitials } from '@/lib/utils';

interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  level?: number;
  wpm: number;
  accuracy: number;
  sessions: number;
  xpEarned: number;
}

interface LeagueLeaderboardProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
  isLoading?: boolean;
  showSessions?: boolean;
}

const rankStyles = [
  { color: 'text-yellow-400', bg: 'bg-yellow-400/10', icon: Crown },
  { color: 'text-slate-300', bg: 'bg-slate-300/10', icon: Medal },
  { color: 'text-orange-400', bg: 'bg-orange-400/10', icon: Medal },
];

export function LeagueLeaderboard({
  entries,
  currentUserId,
  isLoading = false,
  showSessions = true,
}: LeagueLeaderboardProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-lg">
            <Skeleton className="h-6 w-8" />
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-14" />
          </div>
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="py-12 text-center">
        <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
        <p className="text-sm font-medium text-muted-foreground">No entries yet</p>
        <p className="text-xs text-muted-foreground/70 mt-1">
          Join the league and start typing to climb the ranks
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div
        className={cn(
          'hidden md:grid gap-2 px-3 py-2 text-xs text-muted-foreground font-medium',
          showSessions
            ? 'grid-cols-[48px_1fr_80px_80px_80px_80px]'
            : 'grid-cols-[48px_1fr_80px_80px_80px]',
        )}
      >
        <span>Rank</span>
        <span>Player</span>
        <span className="text-right">WPM</span>
        <span className="text-right">Accuracy</span>
        <span className="text-right">XP</span>
        {showSessions && <span className="text-right">Sessions</span>}
      </div>

      {entries.map((entry, i) => {
        const isCurrentUser = entry.userId === currentUserId;
        const isTop3 = i < 3;
        const rankStyle = isTop3 ? rankStyles[i] : null;

        return (
          <div
            key={entry.userId}
            className={cn(
              'grid gap-2 items-center p-3 rounded-lg transition-colors',
              showSessions
                ? 'grid-cols-[48px_1fr_80px_80px_80px_80px] max-md:grid-cols-[40px_1fr_70px_60px]'
                : 'grid-cols-[48px_1fr_80px_80px_80px] max-md:grid-cols-[40px_1fr_70px_60px]',
              isCurrentUser
                ? 'bg-purple-500/10 ring-1 ring-purple-500/30'
                : isTop3
                  ? 'bg-white/[0.02]'
                  : 'hover:bg-white/[0.02]',
            )}
          >
            <div className="flex justify-center">
              {isTop3 && rankStyle ? (
                <div
                  className={cn(
                    'w-7 h-7 rounded-full flex items-center justify-center',
                    rankStyle.bg,
                  )}
                >
                  <rankStyle.icon className={cn('h-4 w-4', rankStyle.color)} />
                </div>
              ) : (
                <span className="text-sm tabular-nums text-muted-foreground font-medium">
                  #{entry.rank}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar className="h-8 w-8 md:h-9 md:w-9 shrink-0">
                {entry.avatarUrl ? <AvatarImage src={entry.avatarUrl} /> : null}
                <AvatarFallback className="text-xs">
                  {getInitials(entry.displayName || entry.username)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {entry.displayName || entry.username}
                  {isCurrentUser && (
                    <Badge
                      variant="secondary"
                      className="ml-1.5 text-[10px] px-1 py-0 bg-purple-500/10 text-purple-400"
                    >
                      You
                    </Badge>
                  )}
                </p>
                <p className="text-xs text-muted-foreground md:hidden">
                  {formatWpm(entry.wpm)} · {formatAccuracy(entry.accuracy)}
                </p>
                {entry.level !== undefined && (
                  <p className="text-xs text-muted-foreground max-md:hidden">Lv.{entry.level}</p>
                )}
              </div>
            </div>

            <span className="text-sm font-mono font-semibold text-right max-md:hidden">
              {formatWpm(entry.wpm)}
            </span>
            <span className="text-sm text-muted-foreground text-right max-md:hidden">
              {formatAccuracy(entry.accuracy)}
            </span>
            <div className="flex items-center justify-end gap-1 max-md:hidden">
              <Zap className="h-3 w-3 text-purple-400" />
              <span className="text-sm text-purple-400/80 font-medium">
                {formatNumber(entry.xpEarned)}
              </span>
            </div>
            {showSessions && (
              <div className="flex items-center justify-end gap-1 max-md:hidden">
                <Target className="h-3 w-3 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{entry.sessions}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
