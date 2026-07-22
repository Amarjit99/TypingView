'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { notificationApi, socialApi, achievementApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { socketClient } from '@/lib/socket';
import { getAccessToken } from '@/lib/api';
import Link from 'next/link';
import {
  Bell, BellRing, CheckCheck, Trophy, Swords, Gift, Flame,
  MessageSquare, Info, Star, Zap, UserPlus, Sparkles, ExternalLink,
} from 'lucide-react';

interface Notification {
  id: string;
  _id?: string;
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
  };
}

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
  achievement: 'text-yellow-500 bg-yellow-500/10',
  challenge: 'text-red-500 bg-red-500/10',
  gift: 'text-purple-500 bg-purple-500/10',
  streak: 'text-orange-500 bg-orange-500/10',
  message: 'text-indigo-500 bg-indigo-500/10',
  social: 'text-emerald-500 bg-emerald-500/10',
  system: 'text-blue-500 bg-blue-500/10',
  xp: 'text-purple-500 bg-purple-500/10',
  alert: 'text-red-500 bg-red-500/10',
  upgrade: 'text-orange-500 bg-orange-500/10',
};

function getTypeConfig(type?: string) {
  const icon = TYPE_ICONS[type || ''] || Bell;
  const color = TYPE_COLORS[type || ''] || 'text-muted-foreground bg-muted';
  return { icon, color };
}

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

export function NotificationsDropdown() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: countData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: () => notificationApi.getUnreadCount(),
    refetchInterval: 30000,
  });

  const { data: listData, isLoading: listLoading } = useQuery({
    queryKey: ['notifications-list'],
    queryFn: () => notificationApi.list({ limit: 5 }),
    enabled: open,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
    },
  });

  const unreadCount = countData?.data?.data?.count ?? 0;
  const notifications: Notification[] = listData?.data?.data?.notifications || listData?.data?.data || [];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    const socket = socketClient.connectChat(token);
    socket.on('notification', () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-count'] });
      if (open) queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
    });
    return () => {
      socket.off('notification');
    };
  }, [queryClient, open]);

  const handleNotificationClick = useCallback((notif: Notification) => {
    const notifId = notif._id || notif.id;
    if (!notif.read) {
      markReadMutation.mutate(notifId);
    }
    if (notif.link) {
      window.location.href = notif.link;
    }
    setOpen(false);
  }, [markReadMutation]);

  const handleAction = useCallback((e: React.MouseEvent, action: string, id: string) => {
    e.stopPropagation();
    if (action === 'claimAchievement') achievementApi.claim(id).then(() => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });
    if (action === 'acceptChallenge') socialApi.acceptChallenge(id).then(() => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });
    if (action === 'declineChallenge') socialApi.declineChallenge(id).then(() => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });
  }, [queryClient]);

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-lg p-2 hover:bg-white/5 transition-colors"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
      >
        {unreadCount > 0 ? (
          <BellRing className="h-4 w-4 text-[#ff3366]" />
        ) : (
          <Bell className="h-4 w-4" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#ff3366] text-[10px] font-bold text-white shadow-[0_0_8px_rgba(255,51,102,0.5)]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-white/10 bg-[#0d0d2b] text-popover-foreground shadow-2xl overflow-hidden z-50 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <BellRing className="h-4 w-4 text-[#00d4ff]" />
                Notifications
                {unreadCount > 0 && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-[#00d4ff]/10 text-[#00d4ff] border-[#00d4ff]/20">
                    {unreadCount} new
                  </Badge>
                )}
              </h3>
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllReadMutation.mutate()}
                  disabled={markAllReadMutation.isPending}
                  className="text-xs text-primary hover:underline disabled:opacity-50 flex items-center gap-1"
                >
                  <CheckCheck className="h-3 w-3" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              {listLoading ? (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex gap-3">
                      <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center px-4">
                  <div className="rounded-full bg-white/5 p-3 mb-3">
                    <Bell className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium">No notifications</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    You're all caught up!
                  </p>
                </div>
              ) : (
                notifications.map((notif) => {
                  const notifId = notif._id || notif.id;
                  const { icon: Icon, color } = getTypeConfig(notif.type);
                  const meta = notif.metadata;

                  return (
                    <div
                      key={notifId}
                      className={cn(
                        'w-full text-left flex items-start gap-3 px-4 py-3 transition-colors border-b border-white/5 last:border-0 relative',
                        !notif.read ? 'bg-[#00d4ff]/[0.03]' : 'hover:bg-white/[0.03]',
                      )}
                    >
                      <button
                        onClick={() => handleNotificationClick(notif)}
                        className="absolute inset-0 z-0"
                        aria-label="View notification"
                      />
                      <div className={cn('rounded-full p-1.5 shrink-0 mt-0.5 relative z-10', color)}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0 relative z-10">
                        <div className="flex items-start justify-between gap-2">
                          <p className={cn(
                            'text-sm leading-snug',
                            !notif.read ? 'font-semibold text-foreground' : 'text-muted-foreground',
                          )}>
                            {notif.title}
                          </p>
                          {!notif.read && (
                            <span className="h-2 w-2 rounded-full bg-[#00d4ff] shrink-0 mt-1.5 shadow-[0_0_6px_#00d4ff]" />
                          )}
                        </div>
                        {notif.message && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                            {notif.message}
                          </p>
                        )}
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          {formatRelativeTime(notif.createdAt)}
                        </p>
                        <div className="flex items-center gap-1.5 mt-2 relative z-20">
                          {notif.type === 'achievement' && meta?.achievementId && (
                            <Button size="sm" variant="gradient" className="text-[10px] h-6 px-2 py-0"
                              onClick={(e) => handleAction(e, 'claimAchievement', meta.achievementId!)}>
                              <Trophy className="h-2.5 w-2.5 mr-1" />
                              Claim
                            </Button>
                          )}
                          {notif.type === 'challenge' && meta?.challengeId && (
                            <>
                              <Button size="sm" variant="gradient" className="text-[10px] h-6 px-2 py-0"
                                onClick={(e) => handleAction(e, 'acceptChallenge', meta.challengeId!)}>
                                <Swords className="h-2.5 w-2.5 mr-1" />
                                Accept
                              </Button>
                              <Button size="sm" variant="ghost" className="text-[10px] h-6 px-2 py-0 text-muted-foreground hover:text-foreground"
                                onClick={(e) => handleAction(e, 'declineChallenge', meta.challengeId!)}>
                                Decline
                              </Button>
                            </>
                          )}
                          {notif.type === 'gift' && meta?.giftId && (
                            <Button size="sm" variant="gradient" className="text-[10px] h-6 px-2 py-0"
                              onClick={(e) => handleAction(e, 'claimAchievement', meta.giftId!)}>
                              <Gift className="h-2.5 w-2.5 mr-1" />
                              Accept
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="border-t border-white/5 px-4 py-2.5 bg-white/[0.02]">
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-1.5 text-sm text-[#00d4ff] hover:text-[#00d4ff]/80 transition-colors w-full py-1 font-medium"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View all notifications
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
