'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { gameApi } from '@/lib/api';
import { toast } from 'sonner';
import {
  ShoppingBag, Sparkles, Shield, Wind, Target, Flame, Gem, Crown,
  Clock, Star, Zap, Lock, Check, Sword, Palette, Timer,
} from 'lucide-react';

const tabs = [
  { id: 'FEATURED', label: 'Featured', icon: Sparkles },
  { id: 'SKIN', label: 'Skins', icon: Palette },
  { id: 'POWER_UP', label: 'Power-ups', icon: Zap },
  { id: 'CHARACTER_CLASS', label: 'Characters', icon: Sword },
  { id: 'BOOSTER', label: 'Boosters', icon: Timer },
];

const rarityConfig: Record<string, { label: string; color: string; border: string }> = {
  COMMON: { label: 'Common', color: 'text-gray-400', border: 'border-gray-500/30' },
  UNCOMMON: { label: 'Uncommon', color: 'text-green-400', border: 'border-green-500/30' },
  RARE: { label: 'Rare', color: 'text-blue-400', border: 'border-blue-500/30' },
  EPIC: { label: 'Epic', color: 'text-purple-400', border: 'border-purple-500/30' },
  LEGENDARY: { label: 'Legendary', color: 'text-orange-400', border: 'border-orange-500/30' },
};

const typeIcons: Record<string, any> = {
  SKIN: Palette,
  POWER_UP: Zap,
  CHARACTER_CLASS: Sword,
  BOOSTER: Timer,
};

const container = {
  hidden: { opacity: 0 },
  show: { transition: { staggerChildren: 0.05 } },
};

const shopItemAnim = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const MOCK_SHOP_FALLBACK = [
  {
    id: 'shop-1',
    name: 'Cyberpunk Neon Theme',
    description: 'Glowing laser key effects and a dark futuristic neon background for your typing test.',
    type: 'SKIN',
    rarity: 'LEGENDARY',
    price: 1500,
    currency: 'GOLD',
    icon: 'Palette',
  },
  {
    id: 'shop-2',
    name: 'Dragon Flame Particle Trail',
    description: 'Emits intense flame particles whenever your typing speed exceeds 80 WPM.',
    type: 'POWER_UP',
    rarity: 'EPIC',
    price: 800,
    currency: 'GOLD',
    icon: 'Flame',
  },
  {
    id: 'shop-3',
    name: 'Keyboard Master Title',
    description: 'Equip the exclusive Keyboard Master badge on your user profile and leaderboard entries.',
    type: 'CHARACTER_CLASS',
    rarity: 'RARE',
    price: 500,
    currency: 'GOLD',
    icon: 'Sword',
  },
  {
    id: 'shop-4',
    name: '2x XP Booster (1 Hour)',
    description: 'Doubles all XP gained from practice mode, academy lessons, and arena matches for 60 minutes.',
    type: 'BOOSTER',
    rarity: 'UNCOMMON',
    price: 250,
    currency: 'GOLD',
    icon: 'Timer',
  },
];

export default function ShopPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('FEATURED');
  const [confirmItem, setConfirmItem] = useState<string | null>(null);

  const { data: shopData, isLoading } = useQuery({
    queryKey: ['shop-items', activeTab],
    queryFn: () => {
      if (activeTab === 'FEATURED') return gameApi.getFeaturedItems();
      return gameApi.getShopItems(activeTab === 'BOOSTER' ? undefined : activeTab);
    },
  });

  const rawItems = shopData?.data?.data || shopData?.data || [];
  const fetchedItems = Array.isArray(rawItems) ? rawItems : [];
  const items: any[] = fetchedItems.length > 0 ? fetchedItems : MOCK_SHOP_FALLBACK;

  const { data: inventory } = useQuery({
    queryKey: ['game-inventory'],
    queryFn: () => gameApi.getInventory(),
  });

  const purchaseMutation = useMutation({
    mutationFn: (itemId: string) => gameApi.purchaseItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop-items'] });
      queryClient.invalidateQueries({ queryKey: ['game-inventory'] });
      toast.success('Item purchased!');
      setConfirmItem(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Purchase failed');
      setConfirmItem(null);
    },
  });

  const userGold = inventory?.data?.gold || 0;
  const userGems = inventory?.data?.gems || 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Game Shop</h1>
          <p className="text-muted-foreground">Spend your gold and gems on exclusive items</p>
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

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {items.map((item: any) => {
            const Icon = typeIcons[item.type] || ShoppingBag;
            const rarity = rarityConfig[item.rarity] || rarityConfig.COMMON;
            const isLimited = item.isLimited && item.limitedEndsAt;
            const endsAt = isLimited ? new Date(item.limitedEndsAt) : null;
            const timeLeft = endsAt ? Math.max(0, Math.floor((endsAt.getTime() - Date.now()) / 1000)) : 0;

            return (
              <motion.div key={item.id} variants={shopItemAnim} layout>
                <Card className={`relative overflow-hidden h-full ${rarity.border} hover:border-primary/30 transition-colors`}>
                  {isLimited && (
                    <div className="absolute top-2 right-2 z-10">
                      <Badge variant="warning" className="text-[10px] gap-1">
                        <Clock className="h-3 w-3" />
                        {timeLeft > 86400
                          ? `${Math.floor(timeLeft / 86400)}d`
                          : timeLeft > 3600
                          ? `${Math.floor(timeLeft / 3600)}h`
                          : `${Math.floor(timeLeft / 60)}m`}
                      </Badge>
                    </div>
                  )}

                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${rarity.border} bg-muted/30`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant="outline" className={`text-[10px] ${rarity.color} ${rarity.border}`}>
                        {rarity.label}
                      </Badge>
                    </div>

                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1">{item.description}</p>

                    <div className="mt-3 space-y-1">
                      {item.priceGold > 0 && (
                        <div className="flex items-center gap-1.5 text-xs">
                          <Gem className="h-3 w-3 text-yellow-500" />
                          <span className="font-medium text-yellow-500">{item.priceGold.toLocaleString()} gold</span>
                        </div>
                      )}
                      {item.priceGems > 0 && (
                        <div className="flex items-center gap-1.5 text-xs">
                          <Crown className="h-3 w-3 text-purple-400" />
                          <span className="font-medium text-purple-400">{item.priceGems.toLocaleString()} gems</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3">
                      <AnimatePresence mode="wait">
                        {confirmItem === item.id ? (
                          <motion.div
                            key="confirm"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="flex gap-2"
                          >
                            <Button
                              variant="destructive"
                              size="sm"
                              className="flex-1 text-xs"
                              onClick={() => setConfirmItem(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="default"
                              size="sm"
                              className="flex-1 text-xs"
                              disabled={purchaseMutation.isPending}
                              onClick={() => purchaseMutation.mutate(item.id)}
                            >
                              {purchaseMutation.isPending ? '...' : 'Confirm'}
                            </Button>
                          </motion.div>
                        ) : (
                          <motion.div key="buy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <Button
                              variant="gradient"
                              size="sm"
                              className="w-full text-xs"
                              onClick={() => setConfirmItem(item.id)}
                              disabled={
                                (item.priceGold > 0 && userGold < item.priceGold) ||
                                (item.priceGems > 0 && userGems < item.priceGems)
                              }
                            >
                              {item.priceGold > 0 && userGold < item.priceGold ||
                               item.priceGems > 0 && userGems < item.priceGems ? (
                                <><Lock className="h-3 w-3 mr-1" /> Cannot Afford</>
                              ) : (
                                <><ShoppingBag className="h-3 w-3 mr-1" /> Purchase</>
                              )}
                            </Button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {!isLoading && items.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20">
          <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mb-4" />
          <p className="text-lg font-medium">Shop is empty</p>
          <p className="text-sm text-muted-foreground">Check back later for new items</p>
        </div>
      )}
    </div>
  );
}
