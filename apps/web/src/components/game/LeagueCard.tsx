'use client';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Crown, Zap, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatNumber } from '@/lib/utils';

interface LeagueCardProps {
  league: {
    id: string;
    name: string;
    description: string;
    code: string;
    maxMembers: number;
    isPublic: boolean;
    status: string;
    members?: any[];
    season?: any[];
    _count?: { members: number };
  };
  userRank?: number;
  userXp?: number;
}

export function LeagueCard({ league, userRank, userXp }: LeagueCardProps) {
  const memberCount = league.members?.length ?? league._count?.members ?? 0;
  const activeSeason = league.season?.[0];
  const isActive = league.status === 'ACTIVE';

  return (
    <Link href={`/guilds/${league.id}`} className="block">
      <Card
        className={cn(
          'group relative overflow-hidden transition-all duration-300 hover:scale-[1.02] cursor-pointer',
          'bg-[#0d0d2b] border-white/5 hover:border-purple-500/30 hover:shadow-[0_0_30px_rgba(124,58,237,0.1)]',
        )}
      >
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="rounded-lg p-2.5 bg-purple-500/10 border border-purple-500/20">
              <Shield className="h-5 w-5 text-purple-400" />
            </div>
            <div className="flex items-center gap-2">
              {league.isPublic ? (
                <Badge variant="secondary" className="text-[10px] bg-green-500/10 text-green-400 border-green-500/20">
                  Public
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20">
                  Private
                </Badge>
              )}
              {isActive && (
                <Badge variant="secondary" className="text-[10px] bg-yellow-500/10 text-yellow-400 border-yellow-500/20">
                  Active
                </Badge>
              )}
            </div>
          </div>

          <h3 className="text-lg font-bold text-white mb-1 group-hover:text-purple-300 transition-colors">
            {league.name}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{league.description}</p>

          {activeSeason && (
            <div className="rounded-lg bg-white/5 border border-white/5 px-3 py-2 mb-3">
              <div className="flex items-center gap-1.5 text-xs">
                <Zap className="h-3 w-3 text-yellow-400" />
                <span className="text-muted-foreground">Season:</span>
                <span className="text-white font-medium">{activeSeason.name}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              <span>
                {memberCount}/{league.maxMembers} members
              </span>
            </div>
            {userRank !== undefined && userRank > 0 && (
              <div className="flex items-center gap-1 text-xs">
                <Crown className="h-3 w-3 text-yellow-400" />
                <span className="text-yellow-400 font-medium">#{userRank}</span>
              </div>
            )}
          </div>

          {userXp !== undefined && userXp > 0 && (
            <div className="mt-2 pt-2 border-t border-white/5 flex items-center gap-1.5 text-xs">
              <Zap className="h-3 w-3 text-purple-400" />
              <span className="text-purple-400/80">{formatNumber(userXp)} XP earned</span>
            </div>
          )}

          <div className="mt-3 flex items-center gap-1.5">
            <code className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-muted-foreground font-mono">
              {league.code}
            </code>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
