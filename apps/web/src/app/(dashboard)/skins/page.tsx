'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { gameApi } from '@/lib/api';
import { toast } from 'sonner';
import {
  Keyboard, User, Sparkles, Wind, Check, Lock, Gem, Crown,
  Eye, EyeOff, Palette, Sword,
} from 'lucide-react';

const tabs = [
  { id: 'KEYBOARD', label: 'Keyboard Skins', icon: Keyboard },
  { id: 'AVATAR', label: 'Avatars', icon: User },
  { id: 'EFFECT', label: 'Effects', icon: Sparkles },
  { id: 'TRAIL', label: 'Typing Trails', icon: Wind },
];

const rarityConfig: Record<string, { label: string; color: string; border: string; bg: string }> = {
  COMMON: {
    label: 'Common',
    color: 'text-gray-400',
    border: 'border-gray-500/30',
    bg: 'bg-gray-500/10',
  },
  UNCOMMON: {
    label: 'Uncommon',
    color: 'text-green-400',
    border: 'border-green-500/30',
    bg: 'bg-green-500/10',
  },
  RARE: {
    label: 'Rare',
    color: 'text-blue-400',
    border: 'border-blue-500/30',
    bg: 'bg-blue-500/10',
  },
  EPIC: {
    label: 'Epic',
    color: 'text-purple-400',
    border: 'border-purple-500/30',
    bg: 'bg-purple-500/10',
  },
  LEGENDARY: {
    label: 'Legendary',
    color: 'text-orange-400',
    border: 'border-orange-500/30',
    bg: 'bg-orange-500/10',
  },
};

const container = {
  hidden: { opacity: 0 },
  show: { transition: { staggerChildren: 0.05 } },
};

const skinItem = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { opacity: 1, scale: 1 },
};

export default function SkinsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('KEYBOARD');
  const [previewId, setPreviewId] = useState<string | null>(null);

  const { data: skinsData, isLoading } = useQuery({
    queryKey: ['game-skins', activeTab],
    queryFn: () => gameApi.getSkins(activeTab),
  });

  const { data: mySkinsData } = useQuery({
    queryKey: ['my-skins'],
    queryFn: () => gameApi.getMySkins(),
  });

  const { data: inventory } = useQuery({
    queryKey: ['game-inventory'],
    queryFn: () => gameApi.getInventory(),
  });

  const equipMutation = useMutation({
    mutationFn: (skinId: string) => gameApi.equipSkin(skinId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-skins'] });
      toast.success('Skin equipped!');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to equip'),
  });

  const allSkins = skinsData?.data || [];
  const mySkins = mySkinsData?.data || [];
  const mySkinIds = new Set(mySkins.map((s: any) => s.id));
  const equippedSkinIds = new Set(mySkins.filter((s: any) => s.isEquipped).map((s: any) => s.id));
  const userGold = inventory?.data?.gold || 0;
  const userGems = inventory?.data?.gems || 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Skins & Loadout</h1>
          <p className="text-muted-foreground">Customize your typing experience</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-lg bg-yellow-500/10 px-3 py-2">
            <Gem className="h-4 w-4 text-yellow-500" />
            <span className="text-sm font-bold text-yellow-500">{userGold}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-purple-500/10 px-3 py-2">
            <Crown className="h-4 w-4 text-purple-400" />
            <span className="text-sm font-bold text-purple-400">{userGems}</span>
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-primary text-primary-foreground shadow-lg'
                  : 'bg-muted/30 text-muted-foreground hover:bg-muted/50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Preview Area */}
      <AnimatePresence mode="wait">
        {previewId && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="glass mb-4">
              <CardContent className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 border border-primary/20">
                    <Palette className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold">Preview Mode</p>
                    <p className="text-sm text-muted-foreground">Viewing skin details</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setPreviewId(null)}>
                  <EyeOff className="h-4 w-4 mr-1" /> Close
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Skin Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {allSkins.map((skin: any) => {
            const owned = mySkinIds.has(skin.id);
            const equipped = equippedSkinIds.has(skin.id);
            const rarity = rarityConfig[skin.rarity] || rarityConfig.COMMON;

            return (
              <motion.div key={skin.id} variants={skinItem} layout>
                <Card
                  className={`relative overflow-hidden cursor-pointer transition-all duration-200 h-full ${
                    equipped ? 'ring-2 ring-primary/50 game-border-glow' : rarity.border
                  } hover:scale-[1.02]`}
                  onClick={() => setPreviewId(previewId === skin.id ? null : skin.id)}
                >
                  <div className={`absolute inset-0 ${rarity.bg} opacity-30`} />
                  <div
                    className="absolute top-0 right-0 w-24 h-24 rounded-bl-full opacity-20"
                    style={{ background: `linear-gradient(135deg, ${skin.colorPrimary}22, ${skin.colorSecondary}22)` }}
                  />

                  <CardContent className="p-4 relative">
                    <div className="flex items-center justify-between mb-3">
                      <Badge variant="outline" className={`text-[10px] ${rarity.color} ${rarity.border}`}>
                        {rarity.label}
                      </Badge>
                      {equipped && (
                        <Badge variant="premium" className="text-[10px] gap-0.5">
                          <Check className="h-2.5 w-2.5" /> Equipped
                        </Badge>
                      )}
                    </div>

                    <div
                      className="flex h-16 w-16 mx-auto items-center justify-center rounded-xl mb-3"
                      style={{
                        background: `linear-gradient(135deg, ${skin.colorPrimary}33, ${skin.colorSecondary}33)`,
                        border: `1px solid ${skin.colorPrimary}44`,
                      }}
                    >
                      <Palette
                        className="h-7 w-7"
                        style={{ color: skin.colorPrimary }}
                      />
                    </div>

                    <p className="text-sm font-semibold text-center truncate">{skin.name}</p>
                    <p className="text-[11px] text-muted-foreground text-center line-clamp-2 mt-1">{skin.description}</p>

                    {!owned && (
                      <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                        <Lock className="h-3 w-3" />
                        <span>Locked</span>
                      </div>
                    )}

                    <div className="mt-3">
                      {owned ? (
                        <Button
                          variant={equipped ? 'outline' : 'default'}
                          size="sm"
                          className="w-full text-xs"
                          disabled={equipped || equipMutation.isPending}
                          onClick={(e) => {
                            e.stopPropagation();
                            equipMutation.mutate(skin.id);
                          }}
                        >
                          {equipped ? 'Equipped' : 'Equip'}
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" className="w-full text-xs" disabled>
                          <Lock className="h-3 w-3 mr-1" /> Locked
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {!isLoading && allSkins.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20">
          <Palette className="h-16 w-16 text-muted-foreground/30 mb-4" />
          <p className="text-lg font-medium">No skins available</p>
          <p className="text-sm text-muted-foreground">Check back later for new skins</p>
        </div>
      )}
    </div>
  );
}
