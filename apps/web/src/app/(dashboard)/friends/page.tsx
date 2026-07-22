'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { FriendCard } from '@/components/game/FriendCard';
import { ChallengeCard } from '@/components/game/ChallengeCard';
import { GiftModal } from '@/components/game/GiftModal';
import { StatComparison } from '@/components/game/StatComparison';
import { chatApi, socialApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Swords, Gift, BarChart3, Search, UserPlus,
  Clock, Check, X, Trophy, Mail, Send, Coins,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Tab = 'friends' | 'challenges' | 'gifts' | 'compare';

const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'challenges', label: 'Challenges', icon: Swords },
  { id: 'gifts', label: 'Gifts', icon: Gift },
  { id: 'compare', label: 'Compare', icon: BarChart3 },
];

export default function FriendsPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState<Tab>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftTargetId, setGiftTargetId] = useState<string | null>(null);
  const [compareUserId, setCompareUserId] = useState('');
  const queryClient = useQueryClient();

  const { data: friendsData, isLoading: friendsLoading } = useQuery({
    queryKey: ['friends'],
    queryFn: () => chatApi.getFriends(),
  });

  const { data: challengesData, isLoading: challengesLoading } = useQuery({
    queryKey: ['friend-challenges'],
    queryFn: () => socialApi.getMyChallenges(),
  });

  const { data: giftsData, isLoading: giftsLoading } = useQuery({
    queryKey: ['gifts'],
    queryFn: () => socialApi.getGiftHistory(),
  });

  const { data: compareData, isLoading: compareLoading } = useQuery({
    queryKey: ['compare', compareUserId],
    queryFn: () => socialApi.compareStats(compareUserId),
    enabled: !!compareUserId,
  });

  const addFriendMutation = useMutation({
    mutationFn: (receiverId: string) => chatApi.sendFriendRequest(receiverId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      setSearchQuery('');
    },
  });

  const acceptChallengeMutation = useMutation({
    mutationFn: (id: string) => socialApi.acceptChallenge(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['friend-challenges'] }),
  });

  const declineChallengeMutation = useMutation({
    mutationFn: (id: string) => socialApi.declineChallenge(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['friend-challenges'] }),
  });

  const sendGiftMutation = useMutation({
    mutationFn: (data: { toUserId: string; type: string; refId?: string; quantity: number; message?: string }) =>
      socialApi.sendGift(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gifts'] });
      setShowGiftModal(false);
      setGiftTargetId(null);
    },
  });

  const declineGiftMutation = useMutation({
    mutationFn: (giftId: string) => socialApi.declineGift(giftId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['gifts'] }),
  });

  const friends: any[] = friendsData?.data?.data || friendsData?.data || [];
  const friendsList: any[] = friends.filter((f: any) => f.status === 'ACCEPTED');
  const pendingRequests: any[] = friends.filter((f: any) => f.status === 'PENDING');

  const challenges: any = challengesData?.data?.data || challengesData?.data || {};
  const challengesList = {
    incoming: challenges.incoming || [],
    outgoing: challenges.outgoing || [],
    active: challenges.active || [],
    past: challenges.past || [],
  };

  const gifts: any = giftsData?.data?.data || giftsData?.data || {};
  const giftsList = {
    sent: gifts.sent || [],
    received: gifts.received || [],
  };

  const friendOptions = friendsList.map((f: any) => {
    const friendUser = f.userId === user?.id ? f.friend : f.user;
    return { id: friendUser?.id || '', username: friendUser?.username || '', displayName: friendUser?.displayName || '' };
  });

  const handleChallenge = (friendId: string) => {
    setActiveTab('challenges');
  };

  const handleGift = (friendId: string) => {
    setGiftTargetId(friendId);
    setShowGiftModal(true);
  };

  const handleSendGift = (data: { toUserId: string; type: string; refId?: string; quantity: number; message?: string }) => {
    sendGiftMutation.mutate(data);
  };

  const handleCompare = (userId: string) => {
    setCompareUserId(userId);
    setActiveTab('compare');
  };

  const TabIcon = tabs.find((t) => t.id === activeTab)?.icon || Users;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-purple-500/10 p-2.5 border border-purple-500/20">
            <Users className="h-6 w-6 text-purple-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Friends</h1>
            <p className="text-sm text-muted-foreground">Connect, compete, and share with your friends</p>
          </div>
        </div>
      </div>

      <div className="flex gap-1 rounded-lg bg-white/5 p-1 border border-white/5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all flex-1 justify-center',
                activeTab === tab.id
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-muted-foreground hover:text-white hover:bg-white/5',
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'friends' && (
          <motion.div key="friends" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Users className="h-5 w-5 text-purple-400" />
                    Friends ({friendsList.length})
                  </h2>
                </div>

                {friendsLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 rounded-lg bg-white/5" />
                    ))}
                  </div>
                ) : friendsList.length > 0 ? (
                  <div className="space-y-2">
                    {friendsList.map((f: any, i: number) => {
                      const friendUser = f.userId === user?.id ? f.friend : f.user;
                      return (
                        <FriendCard
                          key={f.id}
                          friend={{ ...friendUser, isOnline: true }}
                          onChallenge={handleChallenge}
                          onGift={handleGift}
                          index={i}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <Card className="bg-[#0d0d2b] border-white/5">
                    <CardContent className="p-8 text-center">
                      <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                      <p className="text-sm font-medium text-muted-foreground">No friends yet</p>
                      <p className="text-xs text-muted-foreground/70 mt-1">Search for users to add friends</p>
                    </CardContent>
                  </Card>
                )}

                {pendingRequests.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-white flex items-center gap-2 mb-3">
                      <Mail className="h-4 w-4 text-yellow-400" />
                      Pending Requests ({pendingRequests.length})
                    </h3>
                    <div className="space-y-2">
                      {pendingRequests.map((req: any) => {
                        const sender = req.sender || req.user;
                        return (
                          <Card key={req.id} className="bg-[#0d0d2b] border-white/5">
                            <CardContent className="p-3 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center text-xs font-bold">
                                  {(sender?.displayName || sender?.username || '?')[0]}
                                </div>
                                <span className="text-sm text-white">{sender?.displayName || sender?.username}</span>
                              </div>
                              <Badge variant="secondary" className="text-[10px] bg-yellow-500/10 text-yellow-400">
                                Pending
                              </Badge>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <Card className="bg-[#0d0d2b] border-white/5">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <UserPlus className="h-4 w-4 text-blue-400" />
                      Add Friend
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter username"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-white/5 border-white/10"
                      />
                      <Button
                        onClick={() => {
                          if (searchQuery.trim()) addFriendMutation.mutate(searchQuery.trim());
                        }}
                        disabled={!searchQuery.trim() || addFriendMutation.isPending}
                        className="bg-blue-600 hover:bg-blue-700 shrink-0"
                      >
                        <Search className="h-4 w-4" />
                      </Button>
                    </div>
                    {addFriendMutation.isError && (
                      <p className="text-xs text-red-400 mt-2">
                        {(addFriendMutation.error as any)?.response?.data?.message || 'Failed to send request'}
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-[#0d0d2b] border-white/5">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-yellow-400" />
                      How it Works
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { icon: Search, text: 'Search for users by username', color: 'text-blue-400' },
                      { icon: Swords, text: 'Challenge friends to typing duels', color: 'text-cyan-400' },
                      { icon: Gift, text: 'Send gifts like gold, gems, and skins', color: 'text-yellow-400' },
                      { icon: BarChart3, text: 'Compare your stats side-by-side', color: 'text-green-400' },
                    ].map((item, i) => {
                      const Icon = item.icon;
                      return (
                        <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                          <Icon className={cn('h-3.5 w-3.5 mt-0.5 shrink-0', item.color)} />
                          <p>{item.text}</p>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'challenges' && (
          <motion.div key="challenges" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
            {challengesLoading ? (
              <div className="grid gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-40 rounded-lg bg-white/5" />
                ))}
              </div>
            ) : (
              <>
                {challengesList.incoming.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-3">
                      <Mail className="h-5 w-5 text-yellow-400" />
                      Incoming Challenges
                    </h2>
                    <div className="grid gap-3 md:grid-cols-2">
                      {challengesList.incoming.map((c: any, i: number) => (
                        <ChallengeCard
                          key={c.id}
                          challenge={c}
                          currentUserId={user?.id || ''}
                          onAccept={(id) => acceptChallengeMutation.mutate(id)}
                          onDecline={(id) => declineChallengeMutation.mutate(id)}
                          index={i}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {challengesList.active.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-3">
                      <Clock className="h-5 w-5 text-blue-400" />
                      Active Challenges
                    </h2>
                    <div className="grid gap-3 md:grid-cols-2">
                      {challengesList.active.map((c: any, i: number) => (
                        <ChallengeCard
                          key={c.id}
                          challenge={c}
                          currentUserId={user?.id || ''}
                          index={i}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {challengesList.outgoing.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-3">
                      <Send className="h-5 w-5 text-purple-400" />
                      Outgoing Challenges
                    </h2>
                    <div className="grid gap-3 md:grid-cols-2">
                      {challengesList.outgoing.map((c: any, i: number) => (
                        <ChallengeCard
                          key={c.id}
                          challenge={c}
                          currentUserId={user?.id || ''}
                          index={i}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {challengesList.past.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-3">
                      <Trophy className="h-5 w-5 text-yellow-400" />
                      Past Challenges
                    </h2>
                    <div className="grid gap-3 md:grid-cols-2">
                      {challengesList.past.map((c: any, i: number) => (
                        <ChallengeCard
                          key={c.id}
                          challenge={c}
                          currentUserId={user?.id || ''}
                          index={i}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {challengesList.incoming.length === 0 &&
                  challengesList.active.length === 0 &&
                  challengesList.outgoing.length === 0 &&
                  challengesList.past.length === 0 && (
                    <Card className="bg-[#0d0d2b] border-white/5">
                      <CardContent className="p-8 text-center">
                        <Swords className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                        <p className="text-sm font-medium text-muted-foreground">No challenges yet</p>
                        <p className="text-xs text-muted-foreground/70 mt-1">
                          Go to the Friends tab and challenge someone!
                        </p>
                      </CardContent>
                    </Card>
                  )}
              </>
            )}
          </motion.div>
        )}

        {activeTab === 'gifts' && (
          <motion.div key="gifts" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Gift className="h-5 w-5 text-yellow-400" />
                Gifts
              </h2>
              <Button
                onClick={() => {
                  setGiftTargetId(null);
                  setShowGiftModal(true);
                }}
                className="bg-yellow-600 hover:bg-yellow-700"
              >
                <Send className="h-4 w-4 mr-2" />
                Send Gift
              </Button>
            </div>

            {giftsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-lg bg-white/5" />
                ))}
              </div>
            ) : (
              <>
                {giftsList.received.filter((g: any) => g.status === 'SENT').length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-white flex items-center gap-2 mb-3">
                      <Mail className="h-4 w-4 text-green-400" />
                      Received Gifts
                    </h3>
                    <div className="space-y-2">
                      {giftsList.received
                        .filter((g: any) => g.status === 'SENT')
                        .map((gift: any) => (
                          <Card key={gift.id} className="bg-[#0d0d2b] border-white/5 hover:border-yellow-500/30 transition-all animate-fade-in">
                            <CardContent className="p-4 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="rounded-lg p-2 bg-yellow-500/10 border border-yellow-500/20">
                                  <Gift className="h-4 w-4 text-yellow-400" />
                                </div>
                                <div>
                                  <p className="text-sm text-white font-medium">
                                    {gift.type} x{gift.quantity}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    From {gift.fromUser?.displayName || gift.fromUser?.username}
                                  </p>
                                  {gift.message && (
                                    <p className="text-[10px] text-muted-foreground/70 italic mt-0.5">
                                      &ldquo;{gift.message}&rdquo;
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  className="h-8 bg-green-600 hover:bg-green-700 text-xs"
                                  onClick={() => declineGiftMutation.mutate(gift.id)}
                                >
                                  <Check className="h-3 w-3 mr-1" /> Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs"
                                  onClick={() => declineGiftMutation.mutate(gift.id)}
                                >
                                  <X className="h-3 w-3 mr-1" /> Decline
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                    </div>
                  </div>
                )}

                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <h3 className="text-sm font-medium text-white flex items-center gap-2 mb-3">
                      <Send className="h-4 w-4 text-blue-400" />
                      Sent ({giftsList.sent.length})
                    </h3>
                    {giftsList.sent.length > 0 ? (
                      <div className="space-y-2">
                        {giftsList.sent.map((gift: any) => (
                          <Card key={gift.id} className="bg-[#0d0d2b] border-white/5">
                            <CardContent className="p-3 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="rounded-lg p-1.5 bg-white/5">
                                  <Gift className="h-3.5 w-3.5 text-muted-foreground" />
                                </div>
                                <div>
                                  <p className="text-xs text-white">{gift.type} x{gift.quantity}</p>
                                  <p className="text-[10px] text-muted-foreground">
                                    To {gift.toUser?.displayName || gift.toUser?.username}
                                  </p>
                                </div>
                              </div>
                              <Badge variant="secondary" className={cn(
                                'text-[10px]',
                                gift.status === 'SENT' && 'bg-yellow-500/10 text-yellow-400',
                                gift.status === 'DECLINED' && 'bg-red-500/10 text-red-400',
                              )}>
                                {gift.status}
                              </Badge>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <Card className="bg-[#0d0d2b] border-white/5">
                        <CardContent className="p-6 text-center">
                          <Send className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                          <p className="text-xs text-muted-foreground">No gifts sent yet</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-white flex items-center gap-2 mb-3">
                      <Mail className="h-4 w-4 text-purple-400" />
                      Received ({giftsList.received.filter((g: any) => g.status !== 'SENT').length})
                    </h3>
                    {giftsList.received.filter((g: any) => g.status !== 'SENT').length > 0 ? (
                      <div className="space-y-2">
                        {giftsList.received
                          .filter((g: any) => g.status !== 'SENT')
                          .map((gift: any) => (
                            <Card key={gift.id} className="bg-[#0d0d2b] border-white/5">
                              <CardContent className="p-3 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="rounded-lg p-1.5 bg-white/5">
                                    <Gift className="h-3.5 w-3.5 text-muted-foreground" />
                                  </div>
                                  <div>
                                    <p className="text-xs text-white">{gift.type} x{gift.quantity}</p>
                                    <p className="text-[10px] text-muted-foreground">
                                      From {gift.fromUser?.displayName || gift.fromUser?.username}
                                    </p>
                                  </div>
                                </div>
                                <Badge variant="secondary" className={cn(
                                  'text-[10px]',
                                  gift.status === 'ACCEPTED' && 'bg-green-500/10 text-green-400',
                                  gift.status === 'DECLINED' && 'bg-red-500/10 text-red-400',
                                )}>
                                  {gift.status}
                                </Badge>
                              </CardContent>
                            </Card>
                          ))}
                      </div>
                    ) : (
                      <Card className="bg-[#0d0d2b] border-white/5">
                        <CardContent className="p-6 text-center">
                          <Mail className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                          <p className="text-xs text-muted-foreground">No gifts received yet</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}

        {activeTab === 'compare' && (
          <motion.div key="compare" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
            <div className="flex items-center gap-3">
              <Input
                placeholder="Enter friend's user ID or username to compare"
                value={compareUserId}
                onChange={(e) => setCompareUserId(e.target.value)}
                className="bg-white/5 border-white/10 max-w-md"
              />
              <Button
                onClick={() => {
                  if (compareUserId.trim()) queryClient.invalidateQueries({ queryKey: ['compare'] });
                }}
                disabled={!compareUserId.trim()}
                className="bg-green-600 hover:bg-green-700"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Compare
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {friendsList.map((f: any) => {
                const friendUser = f.userId === user?.id ? f.friend : f.user;
                return (
                  <Card
                    key={f.id}
                    className="bg-[#0d0d2b] border-white/5 hover:border-green-500/30 cursor-pointer transition-all"
                    onClick={() => handleCompare(friendUser?.id)}
                  >
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-sm font-bold shrink-0">
                        {(friendUser?.displayName || friendUser?.username || '?')[0]}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-white font-medium">{friendUser?.displayName || friendUser?.username}</p>
                        <p className="text-[10px] text-muted-foreground">Lv.{friendUser?.level}</p>
                      </div>
                      <BarChart3 className="h-4 w-4 text-green-400" />
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {compareUserId && compareLoading && (
              <div className="space-y-4">
                <Skeleton className="h-16 rounded-lg bg-white/5" />
                <Skeleton className="h-64 rounded-lg bg-white/5" />
              </div>
            )}

            {compareData?.data?.data && !compareLoading && (
              <StatComparison
                me={compareData.data.data.me}
                them={compareData.data.data.them}
                comparisons={compareData.data.data.comparisons}
                insights={compareData.data.data.insights}
                achievements={compareData.data.data.achievements}
              />
            )}

            {compareUserId && !compareLoading && !compareData && (
              <Card className="bg-[#0d0d2b] border-white/5">
                <CardContent className="p-8 text-center">
                  <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <p className="text-sm font-medium text-muted-foreground">Enter a user ID to compare stats</p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <GiftModal
        open={showGiftModal}
        onClose={() => {
          setShowGiftModal(false);
          setGiftTargetId(null);
        }}
        onSend={handleSendGift}
        friends={
          giftTargetId
            ? friendOptions.filter((f: any) => f.id === giftTargetId)
            : friendOptions
        }
        isSending={sendGiftMutation.isPending}
      />
    </div>
  );
}
