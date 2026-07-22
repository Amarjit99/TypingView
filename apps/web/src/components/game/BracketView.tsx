'use client';

import { memo, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { BracketMatch, BracketMatchData } from './BracketMatch';
import { Trophy } from 'lucide-react';

const CARD_HEIGHT = 88;
const CARD_GAP = 24;

interface Props {
  matches: BracketMatchData[];
  userId?: string;
  onMatchClick?: (matchId: string) => void;
}

function getYOffset(round: number, matchIndex: number): number {
  const slot = CARD_HEIGHT + CARD_GAP;
  return matchIndex * slot * Math.pow(2, round - 1) + (Math.pow(2, round - 1) - 1) * slot / 2;
}

const ROUND_LABELS: Record<number, string> = {
  1: 'Round 1',
  2: 'Quarter-Finals',
  3: 'Semi-Finals',
  4: 'Finals',
};

export const BracketView = memo(function BracketView({ matches, userId, onMatchClick }: Props) {
  const rounds = useMemo(() => {
    const map = new Map<number, BracketMatchData[]>();
    for (const m of matches) {
      if (!map.has(m.round)) map.set(m.round, []);
      map.get(m.round)!.push(m);
    }
    const sorted = Array.from(map.entries()).sort(([a], [b]) => a - b);
    const maxCount = sorted.reduce((max, [, ms]) => Math.max(max, ms.length), 0);
    return { sorted, maxCount };
  }, [matches]);

  if (rounds.sorted.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 text-center">
        <div className="space-y-2">
          <Trophy className="mx-auto h-12 w-12 text-muted-foreground/20" />
          <p className="text-sm text-muted-foreground">Bracket will be generated once the tournament starts</p>
        </div>
      </div>
    );
  }

  const totalSlots = rounds.maxCount;
  const bracketHeight = getYOffset(rounds.sorted.length, totalSlots) + CARD_HEIGHT;

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-6 min-w-max" style={{ height: bracketHeight }}>
        {rounds.sorted.map(([round, roundMatches], colIdx) => {
          const isLast = colIdx === rounds.sorted.length - 1;

          return (
            <div key={round} className="flex flex-col relative">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 text-center">
                {ROUND_LABELS[round] || `Round ${round}`}
              </p>

              <div className="relative flex-1">
                {roundMatches.map((match) => {
                  const y = getYOffset(round, match.matchIndex);
                  return (
                    <div
                      key={match.id}
                      className="absolute left-0 right-0"
                      style={{ top: y, height: CARD_HEIGHT }}
                    >
                      <BracketMatch
                        match={match}
                        userId={userId}
                        onClick={onMatchClick ? () => onMatchClick(match.id) : undefined}
                      />
                    </div>
                  );
                })}

                {!isLast && (
                  <Connectors
                    round={round}
                    matchCount={roundMatches.length}
                    nextRound={rounds.sorted[colIdx + 1]?.[1] || []}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

function Connectors({
  round,
  matchCount,
  nextRound,
}: {
  round: number;
  matchCount: number;
  nextRound: BracketMatchData[];
}) {
  const pairs = Math.floor(matchCount / 2);
  const connectorWidth = 36;

  return (
    <div
      className="absolute top-0 bottom-0"
      style={{ left: '100%', marginLeft: 8, width: connectorWidth }}
    >
      {Array.from({ length: pairs }).map((_, pairIdx) => {
        const topY = getYOffset(round, pairIdx * 2);
        const bottomY = getYOffset(round, pairIdx * 2 + 1);
        const midY = (topY + bottomY) / 2 + CARD_HEIGHT / 2;
        const topCenter = topY + CARD_HEIGHT / 2;
        const bottomCenter = bottomY + CARD_HEIGHT / 2;

        return (
          <div key={pairIdx} className="absolute inset-0 pointer-events-none">
            <div
              className="absolute bg-white/10"
              style={{ left: 0, top: topCenter, width: 8, height: 1 }}
            />
            <div
              className="absolute bg-white/10"
              style={{ left: 0, top: topCenter, width: 1, height: bottomCenter - topCenter }}
            />
            <div
              className="absolute bg-white/10"
              style={{ left: 0, top: bottomCenter, width: 8, height: 1 }}
            />
            {nextRound[pairIdx] && (
              <div
                className="absolute bg-white/10"
                style={{ left: 8, top: midY - 0.5, width: connectorWidth - 8, height: 1 }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
