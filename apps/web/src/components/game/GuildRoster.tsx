'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Crown, Shield, Star, Sword, ChevronDown, ChevronUp, LogOut } from 'lucide-react';
import { formatNumber } from '@/lib/utils';

interface Member {
  id: string;
  userId: string;
  role: string;
  wpm: number;
  accuracy: number;
  xpEarned: number;
  goldEarned: number;
  joinedAt: string;
  title?: string | null;
  user?: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
    level?: number;
  };
}

interface GuildRosterProps {
  members: Member[];
  currentUserId?: string;
  isLeaderOrOfficer?: boolean;
  onRoleChange?: (userId: string, role: string) => void;
  onKick?: (userId: string) => void;
}

const roleColors: Record<string, string> = {
  LEADER: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  OFFICER: 'text-red-400 bg-red-500/10 border-red-500/20',
  MEMBER: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  RECRUIT: 'text-muted-foreground bg-white/5 border-white/10',
};

const roleIcons: Record<string, React.ReactNode> = {
  LEADER: <Crown className="h-3 w-3" />,
  OFFICER: <Shield className="h-3 w-3" />,
  MEMBER: <Sword className="h-3 w-3" />,
  RECRUIT: <Star className="h-3 w-3" />,
};

export function GuildRoster({ members, currentUserId, isLeaderOrOfficer, onRoleChange, onKick }: GuildRosterProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const roleOrder = ['LEADER', 'OFFICER', 'MEMBER', 'RECRUIT'];
  const sorted = [...members].sort((a, b) => {
    const aIdx = roleOrder.indexOf(a.role);
    const bIdx = roleOrder.indexOf(b.role);
    if (aIdx !== bIdx) return aIdx - bIdx;
    return b.xpEarned - a.xpEarned;
  });

  const canManage = (role: string) => isLeaderOrOfficer && role !== 'LEADER';

  return (
    <div className="space-y-1">
      {sorted.map((member) => {
        const isExpanded = expandedId === member.id;
        const isSelf = member.userId === currentUserId;

        return (
          <div
            key={member.id}
            className={`rounded-lg border transition-all ${isSelf ? 'border-purple-500/20 bg-purple-500/5' : 'border-white/5 hover:bg-white/5'}`}
          >
            <button
              onClick={() => setExpandedId(isExpanded ? null : member.id)}
              className="w-full flex items-center gap-3 p-3 text-left"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center text-xs font-bold shrink-0">
                {(member.user?.displayName || member.user?.username || '?')[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate">
                    {member.user?.displayName || member.user?.username}
                  </span>
                  {isSelf && (
                    <Badge variant="secondary" className="text-[8px] px-1 py-0">
                      You
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant="secondary" className={`text-[9px] px-1.5 py-0 flex items-center gap-0.5 ${roleColors[member.role] || roleColors.MEMBER}`}>
                    {roleIcons[member.role] || null}
                    {member.role}
                  </Badge>
                  {member.title && (
                    <span className="text-[10px] text-muted-foreground italic">&ldquo;{member.title}&rdquo;</span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-xs text-purple-400">
                  <span>{formatNumber(member.xpEarned)} XP</span>
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {member.wpm > 0 ? `${member.wpm} wpm` : '-'}
                </div>
              </div>
              {isLeaderOrOfficer && canManage(member.role) && (
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
              )}
            </button>

            {isExpanded && isLeaderOrOfficer && canManage(member.role) && (
              <div className="px-3 pb-3 pt-0 border-t border-white/5 mt-1">
                <div className="flex items-center gap-2 pt-2">
                  {onRoleChange && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRoleChange(member.userId, 'OFFICER')}
                        className="text-xs h-7 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        disabled={member.role === 'OFFICER'}
                      >
                        <Shield className="h-3 w-3 mr-1" />
                        Officer
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRoleChange(member.userId, 'MEMBER')}
                        className="text-xs h-7 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                        disabled={member.role === 'MEMBER'}
                      >
                        <Sword className="h-3 w-3 mr-1" />
                        Member
                      </Button>
                    </>
                  )}
                  {onKick && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onKick(member.userId)}
                      className="text-xs h-7 text-red-400 hover:text-red-300 hover:bg-red-500/10 ml-auto"
                    >
                      <LogOut className="h-3 w-3 mr-1" />
                      Kick
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
