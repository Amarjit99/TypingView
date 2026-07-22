'use client';

import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { Trophy, Minus, UserX } from 'lucide-react';

interface Match {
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
}

interface Player {
  id: string;
  username: string;
  avatarUrl?: string | null;
  characterClass?: string;
}

interface BracketProps {
  matches: Match[];
  participants: { user: Player }[];
  currentUserId?: string;
  tournamentCreatorId?: string;
  onResult?: (matchId: string, winnerId: string, p1Wpm: number, p2Wpm: number, p1Acc: number, p2Acc: number) => void;
}

function PlayerSlot({
  playerId,
  winnerId,
  currentUserId,
  players,
  wpm,
  acc,
  status,
  side,
}: {
  playerId: string | null;
  winnerId: string | null;
  currentUserId?: string;
  players: Map<string, Player>;
  wpm: number | null;
  acc: number | null;
  status: string;
  side: 'top' | 'bottom';
}) {
  if (!playerId) {
    return (
      <div className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-white/10 text-muted-foreground text-sm',
        side === 'bottom' && 'mt-px',
      )}>
        <UserX className="h-3.5 w-3.5 shrink-0" />
        <span className="text-xs">TBD</span>
      </div>
    );
  }

  const player = players.get(playerId);
  const isWinner = winnerId === playerId;
  const isCurrentUser = currentUserId === playerId;
  const isBye = status === 'BYE';
  const isCompleted = status === 'COMPLETED';

  return (
    <div className={cn(
      'flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all',
      isWinner && !isBye
        ? 'border-yellow-500/50 bg-yellow-500/10 shadow-[0_0_12px_rgba(234,179,8,0.15)]'
        : isCompleted && !isWinner
          ? 'border-white/5 bg-white/5 opacity-50'
          : isBye
            ? 'border-blue-500/30 bg-blue-500/5'
            : isCurrentUser
              ? 'border-cyan-500/50 bg-cyan-500/10'
              : 'border-white/10 bg-white/5',
      side === 'bottom' && 'mt-px',
    )}>
      {isWinner && !isBye && <Trophy className="h-3.5 w-3.5 text-yellow-500 shrink-0" />}
      {isBye && <Minus className="h-3.5 w-3.5 text-blue-400 shrink-0" />}
      <div className="flex-1 min-w-0">
        <span className={cn(
          'truncate block',
          isCurrentUser && 'text-cyan-400 font-medium',
          isWinner && !isBye && 'text-yellow-300 font-medium',
        )}>
          {player?.username || 'Unknown'}
        </span>
      </div>
      {isCompleted && wpm !== null && (
        <span className="text-xs font-mono text-muted-foreground shrink-0">{wpm} wpm</span>
      )}
    </div>
  );
}

function MatchCard({
  match,
  players,
  currentUserId,
  tournamentCreatorId,
  onResult,
}: {
  match: Match;
  players: Map<string, Player>;
  currentUserId?: string;
  tournamentCreatorId?: string;
  onResult?: BracketProps['onResult'];
}) {
  const isBye = match.status === 'BYE';
  const isPending = match.status === 'PENDING';
  const isCompleted = match.status === 'COMPLETED';
  const isCurrentMatch = isPending && match.player1Id && match.player2Id;
  const isCreator = tournamentCreatorId === currentUserId;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        'min-w-[180px] rounded-xl border p-2 space-y-0.5 transition-all',
        isCompleted
          ? 'border-white/5 bg-card/50'
          : isCurrentMatch
            ? 'border-cyan-500/40 bg-cyan-500/5 shadow-[0_0_16px_rgba(6,182,212,0.1)] animate-pulse'
            : isBye
              ? 'border-blue-500/20 bg-blue-500/5'
              : 'border-white/10 bg-card',
      )}
    >
      <PlayerSlot
        playerId={match.player1Id}
        winnerId={match.winnerId}
        currentUserId={currentUserId}
        players={players}
        wpm={match.player1Wpm}
        acc={match.player1Acc}
        status={match.status}
        side="top"
      />
      <PlayerSlot
        playerId={match.player2Id}
        winnerId={match.winnerId}
        currentUserId={currentUserId}
        players={players}
        wpm={match.player2Wpm}
        acc={match.player2Acc}
        status={match.status}
        side="bottom"
      />
      {match.player1Id && match.player2Id && !isCompleted && !isBye && isCreator && (
        <button
          onClick={() => onResult?.(match.id, match.player1Id!, 0, 0, 0, 0)}
          className="mt-1.5 w-full text-[10px] py-1 rounded-md bg-primary/20 text-primary hover:bg-primary/30 transition-colors"
        >
          Submit Result
        </button>
      )}
    </motion.div>
  );
}

export function TournamentBracket({
  matches,
  participants,
  currentUserId,
  tournamentCreatorId,
  onResult,
}: BracketProps) {
  const players = new Map<string, Player>();
  participants.forEach((p) => players.set(p.user.id, p.user));

  const rounds = new Map<number, Match[]>();
  matches.forEach((m) => {
    if (!rounds.has(m.round)) rounds.set(m.round, []);
    rounds.get(m.round)!.push(m);
  });

  const sortedRounds = Array.from(rounds.entries()).sort(([a], [b]) => a - b);

  if (sortedRounds.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 text-center">
        <div className="space-y-2">
          <Trophy className="mx-auto h-12 w-12 text-muted-foreground/20" />
          <p className="text-sm text-muted-foreground">Bracket will be generated once the tournament starts</p>
        </div>
      </div>
    );
  }

  const roundLabels = ['', 'Quarter-Finals', 'Semi-Finals', 'Finals'];

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-6 min-w-max">
        {sortedRounds.map(([round, roundMatches]) => (
          <div key={round} className="flex flex-col justify-center">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 text-center">
              {roundLabels[round] || `Round ${round}`}
            </p>
            <div className="flex flex-col justify-center gap-3">
              {roundMatches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  players={players}
                  currentUserId={currentUserId}
                  tournamentCreatorId={tournamentCreatorId}
                  onResult={onResult}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
