'use client';
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { multiplayerApi } from '@/lib/api';
import { socketClient } from '@/lib/socket';
import { getAccessToken } from '@/lib/api';
import { formatTime, getInitials } from '@/lib/utils';
import { motion } from 'framer-motion';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Swords, Plus, Search, Users, Clock, Globe, Lock, Trophy,
  Gamepad2, Target, X, Loader2, LogIn,
} from 'lucide-react';

type MatchType = 'race' | 'accuracy' | 'zen';
type MatchStatus = 'waiting' | 'in-progress' | 'completed';
type Visibility = 'public' | 'private';

interface Match {
  id: string;
  type: MatchType;
  status: MatchStatus;
  visibility: Visibility;
  maxPlayers: number;
  playerCount: number;
  duration: number;
  minWpm: number;
  maxWpm: number;
  players: { userId: string; username: string; displayName?: string; avatar?: string; wpm?: number }[];
  createdAt: string;
}

interface Tournament {
  id: string;
  name: string;
  status: 'upcoming' | 'active' | 'completed';
  startTime: string;
  prize: string;
  playerCount: number;
  maxPlayers: number;
}

const matchTypeConfig = {
  race: { label: 'Race', icon: Swords, color: 'from-indigo-500 to-purple-500' },
  accuracy: { label: 'Accuracy', icon: Target, color: 'from-emerald-500 to-teal-500' },
  zen: { label: 'Zen', icon: Gamepad2, color: 'from-orange-500 to-red-500' },
};

const statusBadgeVariant: Record<MatchStatus, 'default' | 'success' | 'warning'> = {
  waiting: 'default',
  'in-progress': 'success',
  completed: 'warning',
};

function QuickPlaySection({ onJoinRandom }: { onJoinRandom: () => void }) {
  const { data: matches, isLoading } = useQuery({
    queryKey: ['matches', 'quick'],
    queryFn: () => multiplayerApi.listMatches({ status: 'waiting', limit: 3 }),
    refetchInterval: 10000,
  });

  const available = matches?.data?.data?.matches || [];

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-pink-500/5" />
      <CardContent className="p-6 relative">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 p-4">
            <Swords className="h-8 w-8 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold">Quick Play</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Jump into a random match and test your typing skills against others
            </p>
            {!isLoading && available.length > 0 && (
              <p className="text-xs text-muted-foreground mt-2">
                {available.length} match{available.length !== 1 ? 'es' : ''} available now
              </p>
            )}
          </div>
          <Button size="lg" className="shrink-0 gap-2" onClick={onJoinRandom}>
            <Gamepad2 className="h-4 w-4" />
            Join Random
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function CreateMatchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const queryClient = useQueryClient();
  const [type, setType] = useState<MatchType>('race');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [duration, setDuration] = useState(60);
  const [minWpm, setMinWpm] = useState(0);
  const [maxWpm, setMaxWpm] = useState(200);

  const createMutation = useMutation({
    mutationFn: () => multiplayerApi.createMatch({ type, visibility, maxPlayers, duration, minWpm, maxWpm }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      onOpenChange(false);
    },
  });

  const types: { value: MatchType; label: string; icon: any; desc: string }[] = [
    { value: 'race', label: 'Race', icon: Swords, desc: 'First to finish wins' },
    { value: 'accuracy', label: 'Accuracy', icon: Target, desc: 'Highest accuracy wins' },
    { value: 'zen', label: 'Zen', icon: Gamepad2, desc: 'No pressure, just type' },
  ];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 rounded-xl">
          <Dialog.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
            <X className="h-4 w-4" />
          </Dialog.Close>

          <Dialog.Title className="text-lg font-semibold leading-none tracking-tight">Create Match</Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">Customize your match settings</Dialog.Description>

          <div className="space-y-4 mt-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Match Type</label>
              <div className="grid grid-cols-3 gap-2">
                {types.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setType(t.value)}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 transition-colors ${
                      type === t.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-input hover:bg-accent'
                    }`}
                  >
                    <t.icon className="h-5 w-5" />
                    <span className="text-xs font-medium">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Visibility</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`flex items-center gap-2 flex-1 rounded-lg border p-3 transition-colors ${
                    visibility === 'public' ? 'border-primary bg-primary/10 text-primary' : 'border-input hover:bg-accent'
                  }`}
                >
                  <Globe className="h-4 w-4" />
                  <span className="text-sm">Public</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`flex items-center gap-2 flex-1 rounded-lg border p-3 transition-colors ${
                    visibility === 'private' ? 'border-primary bg-primary/10 text-primary' : 'border-input hover:bg-accent'
                  }`}
                >
                  <Lock className="h-4 w-4" />
                  <span className="text-sm">Private</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Max Players</label>
                <select
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {[2, 4, 6, 8].map((n) => (
                    <option key={n} value={n}>{n} players</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Duration</label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {[30, 60, 120, 180].map((n) => (
                    <option key={n} value={n}>{formatTime(n)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">WPM Range</label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={minWpm}
                  onChange={(e) => setMinWpm(Number(e.target.value))}
                  className="w-full"
                  min={0}
                  max={maxWpm}
                />
                <span className="text-muted-foreground">to</span>
                <Input
                  type="number"
                  placeholder="Max"
                  value={maxWpm}
                  onChange={(e) => setMaxWpm(Number(e.target.value))}
                  className="w-full"
                  min={minWpm}
                  max={300}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Dialog.Close asChild>
              <Button variant="outline">Cancel</Button>
            </Dialog.Close>
            <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Match
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PrivateMatchJoin() {
  const [code, setCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const handleJoin = async () => {
    if (!code.trim()) return;
    setIsJoining(true);
    try {
      await multiplayerApi.joinMatch(code.trim());
    } catch {
      // handled by interceptor
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Lock className="h-4 w-4 text-primary" />
          Private Match
        </CardTitle>
        <CardDescription>Enter a room code to join a private match</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2">
          <Input
            placeholder="Enter room code..."
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            className="uppercase"
            maxLength={8}
          />
          <Button onClick={handleJoin} disabled={!code.trim() || isJoining}>
            {isJoining ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function MatchesList() {
  const { data, isLoading } = useQuery({
    queryKey: ['matches', 'all'],
    queryFn: () => multiplayerApi.listMatches({ status: 'waiting' }),
    refetchInterval: 15000,
  });

  const matches: Match[] = data?.data?.data?.matches || [];

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-9 w-24 rounded-md" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No matches available</p>
          <p className="text-xs text-muted-foreground mt-1">Create a match or check back later</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {matches.map((match, i) => {
        const cfg = matchTypeConfig[match.type];
        return (
          <motion.div
            key={match.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="hover:bg-accent/50 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className={`rounded-lg bg-gradient-to-br ${cfg.color} p-2.5`}>
                    <cfg.icon className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium capitalize">{cfg.label}</span>
                      <Badge variant={statusBadgeVariant[match.status]}>
                        {match.status === 'in-progress' ? 'In Progress' : match.status === 'completed' ? 'Completed' : 'Waiting'}
                      </Badge>
                      {match.visibility === 'private' && (
                        <Lock className="h-3 w-3 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {match.playerCount}/{match.maxPlayers}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(match.duration)}
                      </span>
                      {match.minWpm > 0 && (
                        <span>{match.minWpm}-{match.maxWpm} wpm</span>
                      )}
                    </div>
                    {match.players.length > 0 && (
                      <div className="flex items-center gap-1 mt-2">
                        {match.players.slice(0, 5).map((p) => (
                          <Avatar key={p.userId} className="h-6 w-6 border-2 border-background -ml-1 first:ml-0">
                            {p.avatar ? <AvatarImage src={p.avatar} /> : null}
                            <AvatarFallback className="text-[10px]">{getInitials(p.displayName || p.username)}</AvatarFallback>
                          </Avatar>
                        ))}
                        {match.players.length > 5 && (
                          <span className="text-[10px] text-muted-foreground ml-1">+{match.players.length - 5}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <MatchActionButton match={match} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function MatchActionButton({ match }: { match: Match }) {
  const queryClient = useQueryClient();
  const joinMutation = useMutation({
    mutationFn: () => multiplayerApi.joinMatch(match.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
    },
  });

  if (match.status !== 'waiting') return null;

  return (
    <Button
      size="sm"
      className="shrink-0"
      onClick={() => joinMutation.mutate()}
      disabled={joinMutation.isPending}
    >
      {joinMutation.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        'Join'
      )}
    </Button>
  );
}

function CurrentMatchCard() {
  const { data, isLoading } = useQuery({
    queryKey: ['current-match'],
    queryFn: () => multiplayerApi.listMatches({ status: 'in-progress', mine: true }),
    refetchInterval: 5000,
  });

  const match: Match | null = data?.data?.data?.matches?.[0] || null;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-5 w-40 mb-2" />
          <Skeleton className="h-3 w-60" />
        </CardContent>
      </Card>
    );
  }

  if (!match) return null;

  const cfg = matchTypeConfig[match.type];

  return (
    <Card className="border-primary/50 bg-primary/5">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`rounded-lg bg-gradient-to-br ${cfg.color} p-2`}>
              <cfg.icon className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium flex items-center gap-2">
                Current Match
                <Badge variant="success" className="animate-pulse">Live</Badge>
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {cfg.label} · {match.playerCount} players · {formatTime(match.duration)}
              </p>
            </div>
          </div>
          <Button size="sm" variant="outline" asChild>
            <a href={`/multiplayer/${match.id}`}>Rejoin</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function TournamentSection() {
  const { data, isLoading } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => multiplayerApi.listMatches({ tournament: true }),
  });

  const tournaments: Tournament[] = data?.data?.data?.tournaments || [];

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-5 w-48 mb-2" />
              <Skeleton className="h-3 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (tournaments.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Trophy className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm font-medium">No tournaments</p>
          <p className="text-xs text-muted-foreground">Check back soon for upcoming events</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {tournaments.map((t) => (
        <Card key={t.id} className="hover:bg-accent/50 transition-colors">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 p-2.5">
                  <Trophy className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    <Users className="h-3 w-3 inline mr-1" />
                    {t.playerCount}/{t.maxPlayers} registered · {t.prize}
                  </p>
                </div>
              </div>
              <Badge variant={t.status === 'active' ? 'success' : 'default'}>
                {t.status === 'upcoming' ? 'Upcoming' : 'Active'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function MultiplayerPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [isQuickJoining, setIsQuickJoining] = useState(false);
  const queryClient = useQueryClient();

  const handleQuickJoin = useCallback(async () => {
    setIsQuickJoining(true);
    try {
      const res = await multiplayerApi.listMatches({ status: 'waiting', limit: 1 });
      const matches = res?.data?.data?.matches || [];
      if (matches.length > 0) {
        await multiplayerApi.joinMatch(matches[0].id);
      }
    } catch {
      // handled by interceptor
    } finally {
      setIsQuickJoining(false);
    }
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (token) {
      const socket = socketClient.connectTyping(token);
      const invalidate = () => queryClient.invalidateQueries({ queryKey: ['matches'] });
      socket.on('match:update', invalidate);
      socket.on('match:created', invalidate);
      socket.on('match:joined', invalidate);
      return () => {
        socket.off('match:update', invalidate);
        socket.off('match:created', invalidate);
        socket.off('match:joined', invalidate);
      };
    }
  }, [queryClient]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Multiplayer</h1>
          <p className="text-muted-foreground">Compete with typists from around the world</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Match
        </Button>
      </div>

      <CurrentMatchCard />

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <QuickPlaySection onJoinRandom={handleQuickJoin} />
          <div>
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Search className="h-4 w-4 text-primary" />
              Available Matches
            </h2>
            <MatchesList />
          </div>
        </div>

        <div className="space-y-4">
          <PrivateMatchJoin />
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="h-4 w-4 text-primary" />
                Tournaments
              </CardTitle>
              <CardDescription>Compete for top prizes</CardDescription>
            </CardHeader>
            <CardContent className="p-0 px-6 pb-6">
              <TournamentSection />
            </CardContent>
          </Card>
        </div>
      </div>

      <CreateMatchDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
