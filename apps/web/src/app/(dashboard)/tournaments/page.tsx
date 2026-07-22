'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { tournamentApi, getAccessToken } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';
import { CreateTournamentModal } from '@/components/game/CreateTournamentModal';
import {
  Trophy, Users, Clock, Swords, Plus, LogIn, Medal,
  Coins, CalendarDays, ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';

interface Tournament {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
  maxPlayers: number;
  minPlayers: number;
  entryFee: number;
  prizePool: number;
  prizeDistribution: { rank: number; gold: number }[];
  startDate: string;
  registrationEnd: string;
  createdBy: string;
  registered: number;
  _count: { participants: number };
}

interface MyTournament {
  id: string;
  name: string;
  status: string;
  type: string;
  startDate: string;
  _count: { participants: number };
  participants?: { eliminatedAt?: string }[];
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; variant: 'destructive' | 'warning' | 'success' | 'secondary' }> = {
    REGISTRATION: { label: 'Registration', variant: 'destructive' },
    IN_PROGRESS: { label: 'In Progress', variant: 'warning' },
    COMPLETED: { label: 'Completed', variant: 'success' },
  };
  const c = config[status] || { label: status, variant: 'secondary' as const };
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

function CountdownTimer({ targetDate }: { targetDate: string }) {
  const [remaining, setRemaining] = useState('');

  useState(() => {
    function update() {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff <= 0) return setRemaining('Started');
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setRemaining(d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`);
    }
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  });

  return (
    <span className="flex items-center gap-1 text-xs font-medium">
      <Clock className="h-3 w-3" /> Starts in: {remaining}
    </span>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-5">
            <div className="space-y-3">
              <Skeleton className="h-5 w-24 rounded" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-1/2" />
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
      <Trophy className="mb-4 h-16 w-16 text-muted-foreground/20" />
      <h3 className="mb-1 text-lg font-semibold">No Tournaments</h3>
      <p className="max-w-sm text-sm text-muted-foreground">
        There are no active tournaments right now. Check back later or create one!
      </p>
    </div>
  );
}

export default function TournamentsPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [myUserId, setMyUserId] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useState(() => {
    const token = getAccessToken();
    if (!token) return;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setMyUserId(payload.sub || payload.id || '');
      setIsAdmin(payload.role === 'ADMIN' || payload.role === 'SUPER_ADMIN');
    } catch { /* ignore */ }
  });

  const { data: activeData, isLoading: activeLoading } = useQuery({
    queryKey: ['tournaments', 'active'],
    queryFn: () => tournamentApi.getActive(),
  });

  const { data: myData, isLoading: myLoading } = useQuery({
    queryKey: ['tournaments', 'my'],
    queryFn: () => tournamentApi.getMy(),
  });

  const joinMutation = useMutation({
    mutationFn: (id: string) => tournamentApi.join(id),
    onSuccess: () => {
      toast.success('Joined tournament!');
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to join'),
  });

  const leaveMutation = useMutation({
    mutationFn: (id: string) => tournamentApi.leave(id),
    onSuccess: () => {
      toast.success('Left tournament');
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to leave'),
  });

  const activeTournaments: Tournament[] = activeData?.data?.data || [];
  const myTournaments: MyTournament[] = myData?.data?.data || [];

  const isLoading = activeLoading || myLoading;

  function getMyStatus(tournament: Tournament) {
    const regEnd = new Date(tournament.registrationEnd);
    const canRegister = tournament.status === 'REGISTRATION' && new Date() < regEnd;
    const isRegistered = myTournaments.some((t) => t.id === tournament.id);
    return { canRegister, isRegistered };
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-6 w-6 text-yellow-500" />
            Tournaments
          </h1>
          <p className="text-sm text-muted-foreground">Compete in typing tournaments for glory and rewards</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setCreateOpen(true)} className="gap-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
            <Plus className="h-4 w-4" />
            Create Tournament
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {activeTournaments.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <Swords className="h-5 w-5 text-primary" />
                Active & Upcoming
              </h2>
              <div className="space-y-4">
                {activeTournaments.map((t) => {
                  const { canRegister, isRegistered } = getMyStatus(t);
                  const isCreator = t.createdBy === myUserId;

                  return (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <Card className="border-white/5">
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0 flex-1">
                              <div className="mb-2 flex items-center gap-2">
                                <StatusBadge status={t.status} />
                                {t.entryFee > 0 && (
                                  <Badge variant="premium" className="text-[10px]">
                                    <Coins className="h-3 w-3 mr-1" />
                                    {t.entryFee} Entry
                                  </Badge>
                                )}
                              </div>
                              <h3 className="text-lg font-semibold truncate">{t.name}</h3>
                              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{t.description}</p>
                              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Users className="h-3.5 w-3.5" />
                                  {t.registered}/{t.maxPlayers} players
                                </span>
                                {t.prizePool > 0 && (
                                  <span className="flex items-center gap-1">
                                    <Coins className="h-3.5 w-3.5 text-yellow-500" />
                                    Prize: {t.prizePool}
                                  </span>
                                )}
                                {t.status === 'REGISTRATION' && <CountdownTimer targetDate={t.startDate} />}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2 shrink-0">
                              {t.status === 'REGISTRATION' && canRegister && !isRegistered && (
                                <Button
                                  size="sm"
                                  className="h-8 gap-1.5 text-xs"
                                  onClick={() => joinMutation.mutate(t.id)}
                                  disabled={joinMutation.isPending}
                                >
                                  <LogIn className="h-3.5 w-3.5" />
                                  Register
                                </Button>
                              )}
                              {t.status === 'REGISTRATION' && isRegistered && !isCreator && (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  className="h-8 gap-1.5 text-xs"
                                  onClick={() => leaveMutation.mutate(t.id)}
                                  disabled={leaveMutation.isPending}
                                >
                                  Leave
                                </Button>
                              )}
                              <Link href={`/tournaments/${t.id}`}>
                                <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                                  View Bracket
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          )}

          {activeTournaments.length === 0 && <EmptyState />}

          {myTournaments.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <Medal className="h-5 w-5 text-yellow-500" />
                My Tournaments
              </h2>
              <Card className="border-white/5">
                <CardContent className="p-4 space-y-2">
                  {myTournaments.map((t) => {
                    const isEliminated = t.participants?.some((p) => p.eliminatedAt);
                    const statusText =
                      t.status === 'COMPLETED'
                        ? isEliminated
                          ? 'Eliminated'
                          : 'Finished'
                        : t.status === 'IN_PROGRESS'
                          ? 'In Progress'
                          : 'Registered';
                    return (
                      <Link key={t.id} href={`/tournaments/${t.id}`}>
                        <div className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-white/[0.03] transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <Trophy className="h-4 w-4 shrink-0 text-yellow-500" />
                            <span className="text-sm font-medium truncate">{t.name}</span>
                            <Badge variant="outline" className="text-[10px] px-1 shrink-0">
                              {statusText}
                            </Badge>
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                        </div>
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>
            </section>
          )}
        </>
      )}

      <CreateTournamentModal open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
