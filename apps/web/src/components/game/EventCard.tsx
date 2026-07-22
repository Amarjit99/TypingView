'use client';

import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EventCountdown } from './EventCountdown';
import { cn, formatDate } from '@/lib/utils';
import {
  CalendarDays, Users, Trophy, Medal, LogIn, LogOut, ChevronDown, ChevronUp, Zap,
} from 'lucide-react';

interface EventItem {
  id: string;
  title: string;
  description: string;
  type: string;
  status: string;
  startDate: string;
  endDate: string;
  rewards: any;
  bannerUrl?: string;
  maxParticipants?: number;
  isFeatured: boolean;
  _count: { participants: number };
}

const typeThemes: Record<string, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  competition: { label: 'Competition', color: 'border-blue-500/30 bg-blue-500/5 text-blue-400', icon: Trophy },
  tournament: { label: 'Tournament', color: 'border-purple-500/30 bg-purple-500/5 text-purple-400', icon: Medal },
  holiday: { label: 'Holiday', color: 'border-green-500/30 bg-green-500/5 text-green-400', icon: CalendarDays },
  themed: { label: 'Themed', color: 'border-orange-500/30 bg-orange-500/5 text-orange-400', icon: Zap },
};

export function EventCard({
  event,
  isJoined,
  onToggleJoin,
  expanded,
  onExpand,
  joining,
}: {
  event: EventItem;
  isJoined: boolean;
  onToggleJoin: (id: string, join: boolean) => void;
  expanded: boolean;
  onExpand: (id: string) => void;
  joining?: boolean;
}) {
  const now = Date.now();
  const start = new Date(event.startDate).getTime();
  const end = new Date(event.endDate).getTime();
  const isActive = now >= start && now <= end;
  const isUpcoming = now < start;
  const theme = typeThemes[event.type] || typeThemes.competition;
  const ThemeIcon = theme.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-xl border transition-all duration-300',
        event.isFeatured && 'border-yellow-500/30 shadow-[0_0_20px_rgba(234,179,8,0.08)]',
        isActive && 'border-cyan-500/20',
        !event.isFeatured && !isActive && 'border-white/5',
      )}
    >
      {event.bannerUrl && (
        <div className="relative h-24 rounded-t-xl overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${event.bannerUrl})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </div>
      )}

      <CardContent className={cn('p-4', event.bannerUrl && 'rounded-b-xl')}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border', theme.color)}>
                <ThemeIcon className="h-3 w-3" />
                {theme.label}
              </span>
              {isActive && (
                <Badge className="bg-green-500/10 text-green-400 border-green-500/20 text-[10px]">Active</Badge>
              )}
              {isUpcoming && (
                <Badge variant="secondary" className="text-[10px]">Upcoming</Badge>
              )}
              {event.isFeatured && (
                <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/20 text-[10px]">Featured</Badge>
              )}
            </div>

            <h3 className="text-base font-semibold truncate">{event.title}</h3>
            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{event.description}</p>

            <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" />
                {formatDate(event.startDate)}
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {event._count.participants}{event.maxParticipants ? ` / ${event.maxParticipants}` : ''}
              </span>
              {isActive && <EventCountdown endDate={event.endDate} />}
              {isUpcoming && <EventCountdown endDate={event.startDate} startDate={event.startDate} />}
            </div>

            {event.rewards && Object.keys(event.rewards).length > 0 && (
              <div className="flex items-center gap-1.5 mt-2">
                <Trophy className="h-3 w-3 text-yellow-500" />
                <span className="text-[11px] text-yellow-500/80 font-medium">
                  {Object.entries(event.rewards as Record<string, any>).map(([k, v]) => {
                    if (typeof v === 'object' && v !== null) {
                      return `${k.replace(/([A-Z])/g, ' $1')}: ${v.gold || v.xp || ''}`;
                    }
                    return '';
                  }).filter(Boolean).join(' | ')}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <Button
              variant={isJoined ? 'destructive' : 'default'}
              size="sm"
              className={cn(
                'h-8 gap-1.5 text-xs whitespace-nowrap',
                !isJoined && 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-[0_0_12px_rgba(0,200,255,0.2)]',
              )}
              onClick={() => onToggleJoin(event.id, !isJoined)}
              disabled={joining}
            >
              {isJoined ? (
                <><LogOut className="h-3.5 w-3.5" /> Leave</>
              ) : (
                <><LogIn className="h-3.5 w-3.5" /> Join</>
              )}
            </Button>
            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => onExpand(event.id)}>
              {expanded ? <><ChevronUp className="h-3.5 w-3.5" /> Less</> : <><ChevronDown className="h-3.5 w-3.5" /> Details</>}
            </Button>
          </div>
        </div>
      </CardContent>
    </motion.div>
  );
}
