'use client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Swords, Crosshair, Skull, Clock, Trophy, X, Check, Zap, Coins } from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import { motion } from 'framer-motion';

interface ChallengeCardProps {
  challenge: {
    id: string;
    type: string;
    status: string;
    wager: number;
    fromUserWpm?: number | null;
    fromUserAccuracy?: number | null;
    toUserWpm?: number | null;
    toUserAccuracy?: number | null;
    fromUserId: string;
    fromUser: { id: string; username: string; displayName?: string; avatarUrl?: string; level: number };
    toUser: { id: string; username: string; displayName?: string; avatarUrl?: string; level: number };
    winnerId?: string | null;
    expiresAt: string;
    createdAt: string;
  };
  currentUserId: string;
  onAccept?: (id: string) => void;
  onDecline?: (id: string) => void;
  onSubmitResult?: (id: string) => void;
  index?: number;
}

const typeConfig: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  WPM_RACE: { label: 'WPM Race', icon: Zap, color: 'text-cyan-400' },
  ACCURACY_BATTLE: { label: 'Accuracy Battle', icon: Crosshair, color: 'text-green-400' },
  BOSS_RUSH: { label: 'Boss Rush', icon: Skull, color: 'text-red-400' },
};

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  ACCEPTED: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  COMPLETED: 'bg-green-500/10 text-green-400 border-green-500/20',
  DECLINED: 'bg-red-500/10 text-red-400 border-red-500/20',
  CANCELLED: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
};

export function ChallengeCard({ challenge, currentUserId, onAccept, onDecline, onSubmitResult, index = 0 }: ChallengeCardProps) {
  const config = typeConfig[challenge.type] || typeConfig.WPM_RACE;
  const Icon = config.icon;
  const isFromUser = challenge.fromUserId === currentUserId;
  const opponent = isFromUser ? challenge.toUser : challenge.fromUser;
  const opponentLevel = opponent.level;
  const isPending = challenge.status === 'PENDING';
  const isAccepted = challenge.status === 'ACCEPTED';
  const isCompleted = challenge.status === 'COMPLETED';
  const isIncoming = !isFromUser && isPending;
  const isAcceptedIncoming = !isFromUser && isAccepted;
  const hasSubmitted = isFromUser ? challenge.fromUserWpm !== null : challenge.toUserWpm !== null;
  const isWaitingForOpponent = isAccepted && !hasSubmitted;
  const isWaitingForMe = isAccepted && !hasSubmitted;
  const mySubmitted = isFromUser ? challenge.fromUserWpm !== null : challenge.toUserWpm !== null;
  const opponentSubmitted = isFromUser ? challenge.toUserWpm !== null : challenge.fromUserWpm !== null;

  const myWpm = isFromUser ? challenge.fromUserWpm : challenge.toUserWpm;
  const myAccuracy = isFromUser ? challenge.fromUserAccuracy : challenge.toUserAccuracy;
  const opponentWpm = isFromUser ? challenge.toUserWpm : challenge.fromUserWpm;
  const opponentAccuracy = isFromUser ? challenge.fromUserAccuracy : challenge.toUserAccuracy;

  const iWon = challenge.winnerId === currentUserId;
  const iLost = challenge.winnerId && challenge.winnerId !== currentUserId;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (index || 0) * 0.05 }}
    >
      <Card className="bg-[#0d0d2b] border-white/5 hover:border-purple-500/30 transition-all duration-300">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className={`rounded-lg p-2 bg-white/5 border border-white/10 ${config.color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-white">{config.label}</h4>
                <p className="text-[10px] text-muted-foreground">{formatDate(challenge.createdAt)}</p>
              </div>
            </div>
            <Badge variant="secondary" className={cn('text-[10px]', statusColors[challenge.status])}>
              {challenge.status}
            </Badge>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-white/5 border border-white/5 px-3 py-2.5 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-xs font-bold shrink-0">
                {opponent.displayName?.[0] || opponent.username[0]}
              </div>
              <div>
                <p className="text-xs font-medium text-white">{opponent.displayName || opponent.username}</p>
                <p className="text-[10px] text-muted-foreground">Lv.{opponentLevel}</p>
              </div>
            </div>
            <Swords className="h-4 w-4 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-xs font-bold shrink-0">
                {(challenge.fromUser.displayName || challenge.fromUser.username)[0]}
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-white">{isFromUser ? 'You' : challenge.fromUser.displayName || challenge.fromUser.username}</p>
                <p className="text-[10px] text-muted-foreground">Lv.{isFromUser ? challenge.fromUser.level : challenge.toUser.level}</p>
              </div>
            </div>
          </div>

          {challenge.wager > 0 && (
            <div className="flex items-center gap-1.5 mb-3 text-xs text-yellow-400/80">
              <Coins className="h-3.5 w-3.5" />
              <span>{challenge.wager} gold wagered</span>
            </div>
          )}

          {isCompleted && myWpm !== null && opponentWpm !== null && (
            <div className="rounded-lg bg-white/5 border border-white/5 p-3 mb-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">You</span>
                <span className="text-cyan-400 font-medium">{myWpm} wpm</span>
                <span className="text-muted-foreground">/</span>
                <span className="text-green-400 font-medium">{myAccuracy?.toFixed(1)}%</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Opponent</span>
                <span className="text-cyan-400 font-medium">{opponentWpm} wpm</span>
                <span className="text-muted-foreground">/</span>
                <span className="text-green-400 font-medium">{opponentAccuracy?.toFixed(1)}%</span>
              </div>
              {iWon && (
                <div className="flex items-center gap-1 text-xs text-yellow-400 font-medium pt-1 border-t border-white/5">
                  <Trophy className="h-3 w-3" /> You won!
                </div>
              )}
              {iLost && (
                <div className="flex items-center gap-1 text-xs text-red-400 font-medium pt-1 border-t border-white/5">
                  <Trophy className="h-3 w-3" /> Opponent won
                </div>
              )}
            </div>
          )}

          {isPending && (
            <div className="flex items-center gap-1.5 mb-3 text-[10px] text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>Expires {formatDate(challenge.expiresAt)}</span>
            </div>
          )}

          {isAccepted && !isCompleted && (
            <div className="mb-3">
              {mySubmitted && !opponentSubmitted && (
                <p className="text-xs text-yellow-400">Waiting for opponent to submit results...</p>
              )}
              {!mySubmitted && (
                <p className="text-xs text-cyan-400">Ready to submit your result!</p>
              )}
            </div>
          )}

          <div className="flex gap-2">
            {isIncoming && onAccept && (
              <Button size="sm" className="flex-1 bg-green-600 hover:bg-green-700 text-xs" onClick={() => onAccept(challenge.id)}>
                <Check className="h-3.5 w-3.5 mr-1" /> Accept
              </Button>
            )}
            {isIncoming && onDecline && (
              <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => onDecline(challenge.id)}>
                <X className="h-3.5 w-3.5 mr-1" /> Decline
              </Button>
            )}
            {isAcceptedIncoming && onSubmitResult && (
              <Button size="sm" className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-xs" onClick={() => onSubmitResult(challenge.id)}>
                <Zap className="h-3.5 w-3.5 mr-1" /> Submit Result
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
