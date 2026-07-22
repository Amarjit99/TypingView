'use client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Swords, Gift, UserMinus, Zap, Crown } from 'lucide-react';
import { cn, formatWpm } from '@/lib/utils';
import { motion } from 'framer-motion';

interface FriendCardProps {
  friend: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
    level: number;
    averageWpm?: number;
    bestWpm?: number;
    characterClass?: string;
    isOnline?: boolean;
  };
  onChallenge?: (friendId: string) => void;
  onGift?: (friendId: string) => void;
  onRemove?: (friendId: string) => void;
  index?: number;
}

const classColors: Record<string, string> = {
  KEYBOARD_KNIGHT: 'from-cyan-500 to-blue-600',
  SPEED_SORCERER: 'from-purple-500 to-pink-600',
  ACCURACY_ARCHER: 'from-green-500 to-emerald-600',
  COMBO_NINJA: 'from-orange-500 to-red-600',
};

export function FriendCard({ friend, onChallenge, onGift, onRemove, index = 0 }: FriendCardProps) {
  const avatarLetter = (friend.displayName || friend.username)[0].toUpperCase();
  const gradient = classColors[friend.characterClass || 'KEYBOARD_KNIGHT'] || 'from-cyan-500 to-blue-600';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card className="group bg-[#0d0d2b] border-white/5 hover:border-purple-500/30 hover:shadow-[0_0_30px_rgba(124,58,237,0.1)] transition-all duration-300">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="relative shrink-0">
              <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-lg font-bold`}>
                {avatarLetter}
              </div>
              <span
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#0d0d2b]',
                  friend.isOnline ? 'bg-green-500' : 'bg-gray-500',
                )}
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-white truncate">
                  {friend.displayName || friend.username}
                </p>
                {friend.averageWpm && friend.averageWpm >= 80 && (
                  <Crown className="h-3.5 w-3.5 text-yellow-400 shrink-0" />
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="text-yellow-400/80">Lv.{friend.level}</span>
                {friend.averageWpm ? (
                  <span className="flex items-center gap-0.5">
                    <Zap className="h-3 w-3 text-cyan-400" />
                    {formatWpm(friend.averageWpm)}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {onChallenge && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                  onClick={() => onChallenge(friend.id)}
                  title="Challenge"
                >
                  <Swords className="h-4 w-4" />
                </Button>
              )}
              {onGift && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-yellow-400 hover:text-yellow-300 hover:bg-yellow-500/10"
                  onClick={() => onGift(friend.id)}
                  title="Send Gift"
                >
                  <Gift className="h-4 w-4" />
                </Button>
              )}
              {onRemove && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  onClick={() => onRemove(friend.id)}
                  title="Remove Friend"
                >
                  <UserMinus className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
