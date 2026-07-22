'use client';

import { cn } from '@/lib/utils';
import { Trophy, Minus, UserX, Swords } from 'lucide-react';

export interface BracketMatchData {
  id: string;
  round: number;
  matchIndex: number;
  player1Id: string | null;
  player2Id: string | null;
  winnerId: string | null;
  player1Wpm: number | null;
  player2Wpm: number | null;
  player1Acc: number | null;
  player2Acc: number | null;
  status: string;
  player1Username?: string;
  player2Username?: string;
}

interface Props {
  match: BracketMatchData;
  userId?: string;
  onClick?: () => void;
}

export function BracketMatch({ match, userId, onClick }: Props) {
  const isBye = match.status === 'BYE';
  const isCompleted = match.status === 'COMPLETED';
  const isPlayersMatch = match.player1Id === userId || match.player2Id === userId;

  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'w-full min-w-[180px] rounded-xl border overflow-hidden transition-all text-left',
        isCompleted
          ? 'border-white/5 bg-card/50'
          : isBye
            ? 'border-blue-500/20 bg-blue-500/5'
            : isPlayersMatch
              ? 'border-cyan-500/40 bg-cyan-500/5 shadow-[0_0_16px_rgba(6,182,212,0.12)]'
              : 'border-white/10 bg-card',
        onClick && 'cursor-pointer hover:border-white/20',
      )}
    >
      <PlayerSlot
        playerId={match.player1Id}
        playerName={match.player1Username}
        isWinner={match.winnerId === match.player1Id}
        isCurrentUser={match.player1Id === userId}
        wpm={match.player1Wpm}
        isCompleted={isCompleted}
        isBye={isBye && !!match.player1Id && !match.player2Id}
      />
      <div className="h-px bg-white/5" />
      <PlayerSlot
        playerId={match.player2Id}
        playerName={match.player2Username}
        isWinner={match.winnerId === match.player2Id}
        isCurrentUser={match.player2Id === userId}
        wpm={match.player2Wpm}
        isCompleted={isCompleted}
        isBye={isBye && !!match.player2Id && !match.player1Id}
      />
      {isPlayersMatch && !isCompleted && !isBye && (
        <div className="px-3 pb-2">
          <div className="flex items-center gap-1.5 text-[10px] text-cyan-400 font-medium">
            <Swords className="h-3 w-3" />
            Your match
          </div>
        </div>
      )}
    </button>
  );
}

function PlayerSlot({
  playerId,
  playerName,
  isWinner,
  isCurrentUser,
  wpm,
  isCompleted,
  isBye,
}: {
  playerId: string | null;
  playerName?: string;
  isWinner: boolean;
  isCurrentUser: boolean;
  wpm: number | null;
  isCompleted: boolean;
  isBye: boolean;
}) {
  if (!playerId) {
    return (
      <div className="flex items-center gap-2 px-3 py-2.5 text-muted-foreground">
        <UserX className="h-3.5 w-3.5 shrink-0" />
        <span className="text-xs">TBD</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-2.5 transition-all',
        isWinner && isCompleted ? 'bg-yellow-500/10' : isCompleted && !isWinner ? 'opacity-50' : '',
        isCurrentUser && !isCompleted && 'bg-cyan-500/5',
      )}
    >
      {isWinner && isCompleted ? (
        <Trophy className="h-3.5 w-3.5 text-yellow-500 shrink-0" />
      ) : isBye ? (
        <Minus className="h-3.5 w-3.5 text-blue-400 shrink-0" />
      ) : (
        <div className="h-3.5 w-3.5 shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <span
          className={cn(
            'truncate block text-sm',
            isCurrentUser && 'text-cyan-400 font-medium',
            isWinner && isCompleted && 'text-yellow-300 font-medium',
          )}
        >
          {playerName || 'Unknown'}
        </span>
      </div>
      {wpm !== null ? (
        <span className="text-xs font-mono text-muted-foreground shrink-0 tabular-nums">{wpm}</span>
      ) : isCompleted ? (
        <span className="text-xs font-mono text-muted-foreground shrink-0">&mdash;</span>
      ) : null}
    </div>
  );
}
