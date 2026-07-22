'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ProfilePreview } from '@/components/game/ProfilePreview';
import { profileCustomizationApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { cn } from '@/lib/utils';
import {
  Image, Frame, CheckCircle2, Lock,
  Sparkles, Palette, Square,
} from 'lucide-react';

const rarityConfig: Record<string, { label: string; color: string; bg: string; border: string }> = {
  COMMON: { label: 'Common', color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/30' },
  UNCOMMON: { label: 'Uncommon', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  RARE: { label: 'Rare', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  EPIC: { label: 'Epic', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
  LEGENDARY: { label: 'Legendary', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' },
};

type Tab = 'banners' | 'frames';

function SkeletonPage() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-10 w-48 rounded-lg" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
      </div>
    </div>
  );
}

export default function ProfileCustomizePage() {
  const queryClient = useQueryClient();
  const { user: authUser } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState<Tab>('banners');

  const { data: bannersData, isLoading: bannersLoading } = useQuery({
    queryKey: ['profile-banners'],
    queryFn: () => profileCustomizationApi.getBanners(),
  });

  const { data: framesData, isLoading: framesLoading } = useQuery({
    queryKey: ['profile-frames'],
    queryFn: () => profileCustomizationApi.getFrames(),
  });

  const { data: equippedData } = useQuery({
    queryKey: ['profile-equipped'],
    queryFn: () => profileCustomizationApi.getEquipped(),
  });

  const equipBannerMutation = useMutation({
    mutationFn: (bannerId: string) => profileCustomizationApi.equipBanner(bannerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile-banners'] });
      queryClient.invalidateQueries({ queryKey: ['profile-equipped'] });
    },
  });

  const equipFrameMutation = useMutation({
    mutationFn: (frameId: string) => profileCustomizationApi.equipFrame(frameId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile-frames'] });
      queryClient.invalidateQueries({ queryKey: ['profile-equipped'] });
    },
  });

  const banners = bannersData?.data || [];
  const frames = framesData?.data || [];
  const equipped = equippedData?.data;
  const isLoading = bannersLoading || framesLoading;

  if (isLoading) return <SkeletonPage />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 max-w-5xl mx-auto pb-8">
      <div className="flex items-center gap-2">
        <Palette className="h-5 w-5 text-[#00d4ff]" />
        <h1 className="text-xl font-bold">Profile Customize</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="game-border bg-gd-card overflow-hidden">
          <CardHeader className="pb-2 border-b border-white/5">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sparkles className="h-4 w-4 text-[#ffd700]" />
              Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <ProfilePreview
              username={authUser?.username}
              displayName={authUser?.displayName}
              avatarUrl={authUser?.avatarUrl}
              level={authUser?.level}
              characterClass={(authUser as any)?.characterClass}
              banner={equipped?.banner || null}
              frame={equipped?.frame || null}
              className="border border-white/10"
            />
            <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Image className="h-3.5 w-3.5" />
                <span>Banner: <span className="text-white">{equipped?.banner?.name || 'None'}</span></span>
              </div>
              <div className="flex items-center gap-1">
                <Square className="h-3.5 w-3.5" />
                <span>Frame: <span className="text-white">{equipped?.frame?.name || 'None'}</span></span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <div className="flex gap-1 bg-white/5 rounded-lg p-1 w-fit">
        <button
          onClick={() => setActiveTab('banners')}
          className={cn(
            'flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md transition-all duration-200',
            activeTab === 'banners'
              ? 'bg-[#00d4ff] text-black shadow-[0_0_12px_rgba(0,212,255,0.3)]'
              : 'text-muted-foreground hover:text-white hover:bg-white/5',
          )}
        >
          <Image className="h-3.5 w-3.5" />
          Banners
        </button>
        <button
          onClick={() => setActiveTab('frames')}
          className={cn(
            'flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md transition-all duration-200',
            activeTab === 'frames'
              ? 'bg-[#00d4ff] text-black shadow-[0_0_12px_rgba(0,212,255,0.3)]'
              : 'text-muted-foreground hover:text-white hover:bg-white/5',
          )}
        >
          <Frame className="h-3.5 w-3.5" />
          Frames
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'banners' && (
          <motion.div
            key="banners"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
          >
            {banners.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                <Image className="h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-medium">No banners available</p>
              </div>
            ) : (
              banners.map((banner: any, i: number) => {
                const rarity = rarityConfig[banner.rarity] || rarityConfig.COMMON;
                const isEquipped = banner.isEquipped;

                return (
                  <motion.div
                    key={banner.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <Card className={cn(
                      'game-border bg-gd-card overflow-hidden h-full',
                      isEquipped && 'ring-2 ring-[#00d4ff]',
                    )}>
                      <div
                        className="h-20 relative"
                        style={{
                          background: banner.imageUrl
                            ? `url(${banner.imageUrl}) center/cover`
                            : banner.gradient || 'linear-gradient(135deg, #1a1a2e, #16213e)',
                        }}
                      >
                        {!banner.unlocked && (
                          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                            <Lock className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                        {isEquipped && (
                          <div className="absolute top-1 right-1">
                            <Badge variant="success" className="text-[8px] h-4 px-1.5">
                              <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" /> Equipped
                            </Badge>
                          </div>
                        )}
                      </div>
                      <CardContent className="p-3 space-y-2">
                        <div>
                          <p className="text-sm font-medium truncate">{banner.name}</p>
                          <Badge variant="outline" className={cn('text-[8px] mt-0.5 border-white/10', rarity.color)}>
                            {rarity.label}
                          </Badge>
                        </div>
                        {banner.unlocked ? (
                          <Button
                            variant={isEquipped ? 'secondary' : 'default'}
                            size="sm"
                            className="w-full h-7 text-[10px]"
                            onClick={() => equipBannerMutation.mutate(banner.id)}
                            disabled={isEquipped || equipBannerMutation.isPending}
                          >
                            {isEquipped ? 'Equipped' : 'Equip'}
                          </Button>
                        ) : (
                          <div className="text-[10px] text-muted-foreground text-center py-1.5 border border-white/5 rounded-md">
                            <Lock className="h-3 w-3 inline mr-0.5" />
                            {banner.unlockCondition || 'Locked'}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        )}

        {activeTab === 'frames' && (
          <motion.div
            key="frames"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
          >
            {frames.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                <Frame className="h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-medium">No frames available</p>
              </div>
            ) : (
              frames.map((frame: any, i: number) => {
                const rarity = rarityConfig[frame.rarity] || rarityConfig.COMMON;
                const isEquipped = frame.isEquipped;

                return (
                  <motion.div
                    key={frame.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <Card className={cn(
                      'game-border bg-gd-card h-full',
                      isEquipped && 'ring-2 ring-[#00d4ff]',
                    )}>
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center"
                              style={{
                                border: `2px ${frame.borderStyle === 'dashed' ? 'dashed' : frame.borderStyle === 'double' ? 'double' : 'solid'} ${frame.borderColor || '#444'}`,
                                boxShadow: frame.glowColor ? `0 0 8px ${frame.glowColor}` : 'none',
                              }}
                            >
                              <Square className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="text-sm font-medium truncate">{frame.name}</p>
                              <Badge variant="outline" className={cn('text-[8px] border-white/10', rarity.color)}>
                                {rarity.label}
                              </Badge>
                            </div>
                          </div>
                          {isEquipped && (
                            <Badge variant="success" className="text-[8px] h-4 px-1.5">
                              <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />
                            </Badge>
                          )}
                        </div>

                        <div
                          className="h-12 rounded-lg flex items-center justify-center text-[10px] text-muted-foreground"
                          style={{
                            border: `2px ${frame.borderStyle === 'dashed' ? 'dashed' : frame.borderStyle === 'double' ? 'double' : 'solid'} ${frame.borderColor || '#444'}`,
                            boxShadow: frame.glowColor ? `0 0 10px ${frame.glowColor}` : 'none',
                          }}
                        >
                          {frame.borderStyle === 'glowing' ? 'Glowing' : frame.borderStyle} border
                        </div>

                        {frame.unlocked ? (
                          <Button
                            variant={isEquipped ? 'secondary' : 'default'}
                            size="sm"
                            className="w-full h-7 text-[10px]"
                            onClick={() => equipFrameMutation.mutate(frame.id)}
                            disabled={isEquipped || equipFrameMutation.isPending}
                          >
                            {isEquipped ? 'Equipped' : 'Equip'}
                          </Button>
                        ) : (
                          <div className="text-[10px] text-muted-foreground text-center py-1.5 border border-white/5 rounded-md">
                            <Lock className="h-3 w-3 inline mr-0.5" />
                            {frame.unlockCondition || 'Locked'}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
