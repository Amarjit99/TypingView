'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { notificationApi, socialApi, achievementApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { socketClient } from '@/lib/socket';
import { getAccessToken } from '@/lib/api';
import { useAudio } from '@/components/game/GameAudioProvider';
import Link from 'next/link';
import {
  Bell, BellRing, CheckCheck, Trophy, Swords, Gift, Flame,
  MessageSquare, Info, Star, Zap, UserPlus, Sparkles, Filter,
  ChevronDown, ExternalLink, Volume2,
} from 'lucide-react';

type FilterType = 'all' | 'unread' | 'achievement' | 'social' | 'system';

interface Notification {
  id: string;
  _id?: string;
  userId?: string;
  title: string;
  message: string;
  type?: string;
  read: boolean;
  createdAt: string;
  link?: string;
  icon?: string;
  metadata?: {
    achievementId?: string;
    challengeId?: string;
    giftId?: string;
    reward?: { xp?: number; gold?: number; item?: string };
  };
}

const FILTER_ICONS: Record<FilterType, any> = {
  all: Bell,
  unread: BellRing,
  achievement: Trophy,
  social: UserPlus,
  system: Info,
};

const FILTER_TABS: { key: FilterType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'achievement', label: 'Achievements' },
  { key: 'social', label: 'Social' },
  { key: 'system', label: 'System' },
];

const TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  achievement: Trophy,
  challenge: Swords,
  gift: Gift,
  streak: Flame,
  message: MessageSquare,
  social: UserPlus,
  system: Info,
  xp: Zap,
  alert: Sparkles,
  upgrade: Star,
};

const TYPE_COLORS: Record<string, string> = {
  achievement: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20',
  challenge: 'text-red-500 bg-red-500/10 border-red-500/20',
  gift: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
  streak: 'text-orange-500 bg-orange-500/10 border-orange-500/20',
  message: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
  social: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
  system: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
  xp: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
  alert: 'text-red-500 bg-red-500/10 border-red-500/20',
  upgrade: 'text-orange-500 bg-orange-500/10 border-orange-500/20',
};

function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const ACTION_MUTATIONS: Record<string, (id: string) => Promise<any>> = {
  claimAchievement: (id: string) => achievementApi.claim(id),
  acceptChallenge: (id: string) => socialApi.acceptChallenge(id),
  declineChallenge: (id: string) => socialApi.declineChallenge(id),
  acceptGift: (id: string) => Promise.resolve(console.log('accept gift', id)),
  declineGift: (id: string) => socialApi.declineGift(id),
  claimStreak: (id: string) => Promise.resolve(console.log('claim streak', id)),
};

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [newNotifSound, setNewNotifSound] = useState(true);
  const { playClick } = useAudio();
  const prevCountRef = useRef(0);

  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['notifications', activeFilter],
    queryFn: ({ pageParam = 1 }) =>
      notificationApi.list({
        limit: 20,
        page: pageParam,
        ...(activeFilter !== 'all' ? { type: activeFilter === 'unread' ? undefined : activeFilter, read: activeFilter === 'unread' ? false : undefined } : {}),
      }),
    getNextPageParam: (lastPage: any, pages) => {
      const data = lastPage?.data?.data;
      if (!data) return undefined;
      const total = data.total || data.count || 0;
      const loaded = pages.reduce((sum: number, p: any) => sum + (p?.data?.data?.notifications?.length || p?.data?.data?.length || 0), 0);
      return loaded < total ? pages.length + 1 : undefined;
    },
    initialPageParam: 1,
  });

  const { data: countData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: () => notificationApi.getUnreadCount(),
    refetchInterval: 30000,
  });

  const unreadCount = countData?.data?.data?.count ?? 0;

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
    },
  });

  const performAction = useCallback(async (action: string, id: string) => {
    const fn = ACTION_MUTATIONS[action];
    if (!fn) return;
    try {
      await fn(id);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch { /* ignore */ }
  }, [queryClient]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    const socket = socketClient.connectChat(token);
    socket.on('notification', () => {
      refetch();
      if (newNotifSound) playClick();
    });
    return () => {
      socket.off('notification');
    };
  }, [refetch, newNotifSound, playClick]);

  const notifications: Notification[] = data?.pages?.flatMap(
    (p: any) => p?.data?.data?.notifications || p?.data?.data || []
  ) ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <BellRing className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Notifications</h1>
            <p className="text-sm text-muted-foreground">
              {unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`
                : 'All caught up'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setNewNotifSound(!newNotifSound)}
            className={cn(
              'rounded-lg p-2 transition-colors',
              newNotifSound ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted',
            )}
            title={newNotifSound ? 'Sound on' : 'Sound off'}
          >
            <Volume2 className="h-4 w-4" />
          </button>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
            >
              <CheckCheck className="h-4 w-4 mr-1.5" />
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-2">
        {FILTER_TABS.map((tab) => {
          const Icon = FILTER_ICONS[tab.key];
          const isActive = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap border',
                isActive
                  ? 'bg-primary/10 text-primary border-primary/20'
                  : 'text-muted-foreground border-transparent hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-4 p-4 rounded-xl border bg-card">
              <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="rounded-full bg-destructive/10 p-4 mb-4">
            <Info className="h-8 w-8 text-destructive" />
          </div>
          <p className="text-lg font-medium">Failed to load notifications</p>
          <p className="text-sm text-muted-foreground mt-1">Please try again later</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="rounded-full bg-muted p-5 mb-4">
            <Bell className="h-10 w-10 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold">No notifications yet</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            {activeFilter === 'all'
              ? 'You\'re all caught up! Notifications about achievements, challenges, and events will appear here.'
              : `No ${activeFilter} notifications found. Try a different filter.`}
          </p>
          {activeFilter !== 'all' && (
            <Button variant="link" size="sm" className="mt-2" onClick={() => setActiveFilter('all')}>
              View all notifications
            </Button>
          )}
        </div>
      ) : (
        <AnimatePresence mode="popLayout">
          <div className="space-y-2">
            {notifications.map((notif) => {
              const notifId = notif._id || notif.id;
              const type = notif.type || 'system';
              const Icon = TYPE_ICONS[type] || Bell;
              const colorClass = TYPE_COLORS[type] || 'text-muted-foreground bg-muted border-muted';
              const meta = notif.metadata;

              return (
                <motion.div
                  key={notifId}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  onClick={() => {
                    if (!notif.read) markReadMutation.mutate(notifId);
                  }}
                  className={cn(
                    'relative flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer group',
                    notif.read
                      ? 'bg-card border-border hover:bg-accent/50'
                      : 'bg-primary/[0.03] border-primary/10 hover:bg-primary/[0.06]',
                  )}
                >
                  {!notif.read && (
                    <span className="absolute top-4 right-4 h-2 w-2 rounded-full bg-primary animate-pulse" />
                  )}

                  <div className={cn('rounded-lg p-2.5 shrink-0 border', colorClass)}>
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className={cn(
                          'text-sm',
                          !notif.read ? 'font-semibold' : 'font-medium text-muted-foreground',
                        )}>
                          {notif.title}
                        </h3>
                        {notif.message && (
                          <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">
                            {notif.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      {type === 'achievement' && (
                        <Button size="sm" variant="gradient" className="text-xs h-7 px-3"
                          onClick={(e) => { e.stopPropagation(); performAction('claimAchievement', meta?.achievementId || notifId); }}>
                          <Trophy className="h-3 w-3 mr-1" />
                          Claim Reward
                        </Button>
                      )}
                      {type === 'challenge' && (
                        <>
                          <Button size="sm" variant="gradient" className="text-xs h-7 px-3"
                            onClick={(e) => { e.stopPropagation(); performAction('acceptChallenge', meta?.challengeId || notifId); }}>
                            <Swords className="h-3 w-3 mr-1" />
                            Accept
                          </Button>
                          <Button size="sm" variant="outline" className="text-xs h-7 px-3 text-muted-foreground"
                            onClick={(e) => { e.stopPropagation(); performAction('declineChallenge', meta?.challengeId || notifId); }}>
                            Decline
                          </Button>
                        </>
                      )}
                      {type === 'gift' && (
                        <>
                          <Button size="sm" variant="gradient" className="text-xs h-7 px-3"
                            onClick={(e) => { e.stopPropagation(); performAction('acceptGift', meta?.giftId || notifId); }}>
                            <Gift className="h-3 w-3 mr-1" />
                            Accept
                          </Button>
                          <Button size="sm" variant="outline" className="text-xs h-7 px-3 text-muted-foreground"
                            onClick={(e) => { e.stopPropagation(); performAction('declineGift', meta?.giftId || notifId); }}>
                            Decline
                          </Button>
                        </>
                      )}
                      {type === 'streak' && (
                        <Button size="sm" variant="gradient" className="text-xs h-7 px-3"
                          onClick={(e) => { e.stopPropagation(); performAction('claimStreak', notifId); }}>
                          <Flame className="h-3 w-3 mr-1" />
                          Claim
                        </Button>
                      )}
                      {(type === 'system' || type === 'upgrade') && notif.link && (
                        <Link href={notif.link} onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" variant="outline" className="text-xs h-7 px-3">
                            <ExternalLink className="h-3 w-3 mr-1" />
                            View
                          </Button>
                        </Link>
                      )}
                      {type === 'social' && notif.link && (
                        <Link href={notif.link} onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" variant="outline" className="text-xs h-7 px-3">
                            <MessageSquare className="h-3 w-3 mr-1" />
                            View
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </AnimatePresence>
      )}

      {hasNextPage && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="gap-2"
          >
            {isFetchingNextPage ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            Load more
          </Button>
        </div>
      )}

      {notifications.length > 0 && !hasNextPage && (
        <p className="text-center text-xs text-muted-foreground pt-4 border-t border-border">
          No more notifications
        </p>
      )}
    </div>
  );
}
