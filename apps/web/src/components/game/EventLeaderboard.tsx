'use client';

import { cn } from '@/lib/utils';
import { Crown, Medal, Trophy } from 'lucide-react';

interface LeaderboardEntry {
  id: string;
  userId: string;
  user?: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
  };
  wpm: number;
  accuracy: number;
  score: number;
  rank: number;
}

export function EventLeaderboard({
  entries,
  currentUserId,
}: {
  entries: LeaderboardEntry[];
  currentUserId?: string;
}) {
  if (!entries || entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <Medal className="h-10 w-10 text-muted-foreground/20 mb-2" />
        <p className="text-sm text-muted-foreground">No scores submitted yet</p>
        <p className="text-xs text-muted-foreground/60 mt-1">Be the first to set a score!</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {entries.map((entry, i) => {
        const isTop3 = i < 3;
        const isCurrentUser = entry.userId === currentUserId;
        const displayName = entry.user?.displayName || entry.user?.username || `Player ${entry.rank}`;

        return (
          <div
            key={entry.id}
            className={cn(
              'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-all',
              isTop3 && i === 0 && 'bg-gradient-to-r from-yellow-500/10 to-transparent border-l-2 border-yellow-500',
              isTop3 && i === 1 && 'bg-gradient-to-r from-gray-300/5 to-transparent border-l-2 border-gray-400',
              isTop3 && i === 2 && 'bg-gradient-to-r from-orange-500/5 to-transparent border-l-2 border-orange-500',
              !isTop3 && isCurrentUser && 'bg-cyan-500/5 border-l-2 border-cyan-500',
              !isTop3 && !isCurrentUser && 'hover:bg-white/5',
            )}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold shrink-0',
                i === 0 && 'bg-yellow-500 text-yellow-950',
                i === 1 && 'bg-gray-400 text-gray-950',
                i === 2 && 'bg-orange-500 text-orange-950',
                i > 2 && 'bg-white/10 text-muted-foreground',
              )}>
                {i === 0 ? <Crown className="h-3.5 w-3.5" /> : i === 1 ? <Trophy className="h-3 w-3" /> : i === 2 ? <Medal className="h-3 w-3" /> : entry.rank}
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                  {displayName[0].toUpperCase()}
                </div>
                <span className={cn(
                  'font-medium truncate',
                  isCurrentUser && 'text-cyan-300',
                )}>
                  {displayName}
                  {isCurrentUser && <span className="text-[10px] text-cyan-400 ml-1">(you)</span>}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs shrink-0">
              <span className="text-muted-foreground">{entry.wpm} <span className="text-[10px]">wpm</span></span>
              <span className="text-muted-foreground">{entry.accuracy}%</span>
              <span className={cn(
                'font-semibold w-16 text-right',
                i === 0 && 'text-yellow-400',
                i < 3 && 'text-orange-400',
              )}>
                {entry.score} pts
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
