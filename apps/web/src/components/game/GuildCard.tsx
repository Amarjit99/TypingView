'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Users, Crown, TrendingUp } from 'lucide-react';
import { formatNumber } from '@/lib/utils';

interface GuildCardProps {
  guild: {
    id: string;
    name: string;
    tag: string;
    level: number;
    memberCount: number;
    maxMembers: number;
    rank: number;
    xp: number;
    wins: number;
    losses: number;
    isOpen: boolean;
    description?: string;
    colorPrimary?: string;
  };
  onClick?: () => void;
}

export function GuildCard({ guild, onClick }: GuildCardProps) {
  const winRate = guild.wins + guild.losses > 0
    ? Math.round((guild.wins / (guild.wins + guild.losses)) * 100)
    : 0;

  return (
    <Card
      className="bg-[#0d0d2b] border-white/5 hover:border-purple-500/30 transition-all duration-200 cursor-pointer group"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center text-lg font-bold shrink-0"
            style={{ backgroundColor: `${guild.colorPrimary || '#6366f1'}20`, color: guild.colorPrimary || '#6366f1', border: `1px solid ${guild.colorPrimary || '#6366f1'}40` }}
          >
            {guild.tag.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-white truncate group-hover:text-purple-400 transition-colors">
                {guild.name}
              </h3>
              {guild.isOpen ? (
                <Badge variant="secondary" className="text-[8px] px-1.5 py-0 bg-green-500/10 text-green-400 border-green-500/20">
                  Open
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[8px] px-1.5 py-0 bg-blue-500/10 text-blue-400 border-blue-500/20">
                  Invite
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1.5">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Crown className="h-3 w-3 text-yellow-400" />
                <span>Lv.{guild.level}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Users className="h-3 w-3" />
                <span>{guild.memberCount}/{guild.maxMembers}</span>
              </div>
              {guild.rank > 0 && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <TrendingUp className="h-3 w-3 text-blue-400" />
                  <span>#{guild.rank}</span>
                </div>
              )}
            </div>
            {guild.description && (
              <p className="text-xs text-muted-foreground/70 mt-1.5 line-clamp-1">{guild.description}</p>
            )}
            <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
              <span>{formatNumber(guild.xp)} XP</span>
              <span>{winRate}% Win Rate</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
