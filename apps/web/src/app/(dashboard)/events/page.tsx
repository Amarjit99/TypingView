'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { eventsApi } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';
import {
  CalendarDays, Users, Trophy, Clock, Zap, Target,
  ChevronDown, ChevronUp, LogIn, LogOut, Medal,
} from 'lucide-react';
import { toast } from 'sonner';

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
  leaderboard?: {
    id: string;
    userId: string;
    wpm: number;
    accuracy: number;
    score: number;
    rank: number;
    updatedAt: string;
  }[];
}

function CountdownTimer({ endDate }: { endDate: string }) {
  const [remaining, setRemaining] = useState('');

  useEffect(() => {
    function update() {
      const diff = new Date(endDate).getTime() - Date.now();
      if (diff <= 0) return setRemaining('Ended');
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`);
    }
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [endDate]);

  return (
    <span className="flex items-center gap-1 text-xs font-medium">
      <Clock className="h-3 w-3" /> {remaining}
    </span>
  );
}

const typeColors: Record<string, string> = {
  competition: 'bg-blue-500/10 text-blue-500',
  tournament: 'bg-purple-500/10 text-purple-500',
  holiday: 'bg-green-500/10 text-green-500',
  themed: 'bg-orange-500/10 text-orange-500',
};

function EventCard({
  event,
  isJoined,
  onToggleJoin,
  onExpand,
  expanded,
}: {
  event: EventItem;
  isJoined: boolean;
  onToggleJoin: (id: string, join: boolean) => void;
  onExpand: (id: string) => void;
  expanded: boolean;
}) {
  const now = new Date();
  const start = new Date(event.startDate);
  const end = new Date(event.endDate);
  const isActive = now >= start && now <= end;
  const isUpcoming = now < start;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-xl border bg-card transition-all',
        event.isFeatured && 'border-yellow-500/30',
        expanded && 'shadow-md',
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center gap-2">
              <Badge className={cn('text-[10px]', typeColors[event.type] || 'bg-gray-500/10 text-gray-500')}>
                {event.type}
              </Badge>
              {isActive && <Badge variant="success" className="text-[10px]">Active</Badge>}
              {isUpcoming && <Badge variant="secondary" className="text-[10px]">Upcoming</Badge>}
              {event.isFeatured && <Badge className="bg-yellow-500/10 text-yellow-500 text-[10px]">Featured</Badge>}
            </div>
            <h3 className="text-lg font-semibold truncate">{event.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{event.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" />
                {formatDate(event.startDate)} - {formatDate(event.endDate)}
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {event._count.participants}{event.maxParticipants ? ` / ${event.maxParticipants}` : ''}
              </span>
              {isActive && <CountdownTimer endDate={event.endDate} />}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <Button
              variant={isJoined ? 'destructive' : 'default'}
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => onToggleJoin(event.id, !isJoined)}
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

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-4 border-t pt-4">
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <Medal className="h-4 w-4" /> Leaderboard
                </h4>
                {event.leaderboard && event.leaderboard.length > 0 ? (
                  <div className="space-y-2">
                    {event.leaderboard.map((entry, i) => (
                      <div
                        key={entry.id}
                        className={cn(
                          'flex items-center justify-between rounded-lg px-3 py-2 text-sm',
                          i === 0 ? 'bg-yellow-500/10' : i === 1 ? 'bg-gray-300/10' : i === 2 ? 'bg-orange-500/10' : 'bg-muted/30',
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <span className={cn(
                            'flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold',
                            i === 0 ? 'bg-yellow-500 text-yellow-950' : i === 1 ? 'bg-gray-400 text-gray-950' : i === 2 ? 'bg-orange-500 text-orange-950' : 'bg-muted text-muted-foreground',
                          )}>
                            {entry.rank}
                          </span>
                          <span className="font-medium">User</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          <span>{entry.wpm} wpm</span>
                          <span>{entry.accuracy}%</span>
                          <span className="font-semibold">{entry.score} pts</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-4 text-center text-sm text-muted-foreground">No scores submitted yet</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </motion.div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-5">
            <div className="space-y-3">
              <Skeleton className="h-5 w-20 rounded" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <CalendarDays className="mb-4 h-16 w-16 text-muted-foreground/20" />
      <h3 className="mb-1 text-lg font-semibold">No Events</h3>
      <p className="max-w-sm text-sm text-muted-foreground">
        There are no events right now. Check back later for competitions, tournaments, and special events.
      </p>
    </div>
  );
}

export default function EventsPage() {
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set());

  const { data: activeData, isLoading: activeLoading } = useQuery({
    queryKey: ['events', 'active'],
    queryFn: () => eventsApi.getActive(),
  });

  const { data: allData, isLoading: allLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventsApi.list(),
  });

  const joinMutation = useMutation({
    mutationFn: ({ id, join }: { id: string; join: boolean }) =>
      join ? eventsApi.join(id) : eventsApi.leave(id),
    onSuccess: (_, vars) => {
      toast.success(vars.join ? 'Joined event!' : 'Left event');
      setJoinedIds((prev) => {
        const next = new Set(prev);
        vars.join ? next.add(vars.id) : next.delete(vars.id);
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Operation failed');
    },
  });

  const activeEvents: EventItem[] = activeData?.data?.data || activeData?.data || [];
  const allEvents: EventItem[] = allData?.data?.data?.items || allData?.data?.items || [];

  const handleToggleJoin = (id: string, shouldJoin: boolean) => {
    joinMutation.mutate({ id, join: shouldJoin });
  };

  const isLoading = activeLoading || allLoading;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Events & Competitions</h1>
        <p className="text-sm text-muted-foreground">Join competitions, tournaments, and special typing events</p>
      </div>

      {isLoading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {activeEvents.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <Zap className="h-5 w-5 text-yellow-500" /> Active Events
              </h2>
              <div className="space-y-4">
                {activeEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isJoined={joinedIds.has(event.id)}
                    onToggleJoin={handleToggleJoin}
                    onExpand={(id) => setExpandedId(expandedId === id ? null : id)}
                    expanded={expandedId === event.id}
                  />
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <CalendarDays className="h-5 w-5" /> All Events
            </h2>
            {allEvents.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="space-y-4">
                {allEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isJoined={joinedIds.has(event.id)}
                    onToggleJoin={handleToggleJoin}
                    onExpand={(id) => setExpandedId(expandedId === id ? null : id)}
                    expanded={expandedId === event.id}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
