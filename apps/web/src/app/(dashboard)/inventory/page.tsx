'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { gameApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import {
  Gem, Crown, Zap, Shield, Wind, Target, Flame,
  Sparkles, Timer, Clock, Package, Backpack,
  Sword, Palette, Star, TrendingUp,
} from 'lucide-react';

const typeIcons: Record<string, any> = {
  SLOW_MO: Clock,
  DOUBLE_XP: TrendingUp,
  SHIELD: Shield,
  FRENZY: Flame,
  PRECISION: Target,
  COMBO_BOOST: Wind,
};

const typeColors: Record<string, string> = {
  SLOW_MO: 'from-blue-500 to-cyan-500',
  DOUBLE_XP: 'from-purple-500 to-pink-500',
  SHIELD: 'from-green-500 to-emerald-500',
  FRENZY: 'from-orange-500 to-red-500',
  PRECISION: 'from-yellow-500 to-amber-500',
  COMBO_BOOST: 'from-indigo-500 to-violet-500',
};

const container = {
  hidden: { opacity: 0 },
  show: { transition: { staggerChildren: 0.05 } },
};

const itemAnim = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { opacity: 1, scale: 1 },
};

export default function InventoryPage() {
  const { user } = useAppSelector((state) => state.auth);

  const { data: inventoryData, isLoading } = useQuery({
    queryKey: ['game-inventory'],
    queryFn: () => gameApi.getInventory(),
  });

  const inventory = inventoryData?.data;

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 mt-2" />
        <div className="grid md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const powerUps = inventory?.powerUps || [];
  const skins = inventory?.skins || [];
  const characters = inventory?.characters || [];
  const equippedSkins = skins.filter((s: any) => s.isEquipped);
  const activeCharacter = characters.find((c: any) => c.isActive);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="text-muted-foreground">Manage your items and currency</p>
        </div>
        <Badge variant="premium" className="text-sm px-4 py-1.5">
          <Sparkles className="h-3.5 w-3.5 mr-1.5" />
          Level {user?.level || 1}
        </Badge>
      </div>

      {/* Wallet Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="glass">
          <CardContent className="p-4 lg:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Gold</p>
                <p className="text-2xl font-bold text-yellow-500">{inventory?.gold?.toLocaleString() || 0}</p>
              </div>
              <div className="rounded-lg bg-yellow-500/10 p-2.5">
                <Gem className="h-5 w-5 text-yellow-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4 lg:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Gems</p>
                <p className="text-2xl font-bold text-purple-400">{inventory?.gems?.toLocaleString() || 0}</p>
              </div>
              <div className="rounded-lg bg-purple-500/10 p-2.5">
                <Crown className="h-5 w-5 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4 lg:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Power-ups</p>
                <p className="text-2xl font-bold">{powerUps.length}</p>
              </div>
              <div className="rounded-lg bg-primary/10 p-2.5">
                <Zap className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4 lg:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Skins Owned</p>
                <p className="text-2xl font-bold">{skins.length}</p>
              </div>
              <div className="rounded-lg bg-secondary/10 p-2.5">
                <Palette className="h-5 w-5 text-secondary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Loadout */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Package className="h-4 w-4 text-primary" />
            Active Loadout
          </CardTitle>
          <CardDescription className="text-xs">Your currently equipped items</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-lg bg-muted/30 p-3 text-center">
              <Sword className="h-5 w-5 mx-auto mb-1.5 text-primary" />
              <p className="text-xs font-medium">Class</p>
              <p className="text-[11px] text-muted-foreground truncate">
                {activeCharacter?.displayName || 'None selected'}
              </p>
            </div>
            {['KEYBOARD', 'AVATAR', 'EFFECT'].map((type) => {
              const eq = equippedSkins.find((s: any) => s.type === type);
              return (
                <div key={type} className="rounded-lg bg-muted/30 p-3 text-center">
                  <Palette className="h-5 w-5 mx-auto mb-1.5 text-muted-foreground" />
                  <p className="text-xs font-medium">{type.charAt(0) + type.slice(1).toLowerCase()}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {eq?.name || 'None'}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Power-ups Grid */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Zap className="h-4 w-4 text-primary" />
            Power-ups
          </CardTitle>
          <CardDescription className="text-xs">Your collected power-ups</CardDescription>
        </CardHeader>
        <CardContent>
          {powerUps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <p className="text-sm font-medium">No power-ups yet</p>
              <p className="text-xs text-muted-foreground mt-1">Visit the shop to get power-ups</p>
            </div>
          ) : (
            <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {powerUps.map((up: any) => {
                const Icon = typeIcons[up.type] || Zap;
                const gradient = typeColors[up.type] || 'from-gray-500 to-gray-600';
                return (
                  <motion.div key={up.id} variants={itemAnim}>
                    <Card className="relative overflow-hidden h-full">
                      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-[0.08]`} />
                      <CardContent className="p-3 relative">
                        <div className="flex items-start justify-between mb-2">
                          <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${gradient} shadow-sm`}>
                            <Icon className="h-4 w-4 text-white" />
                          </div>
                          <Badge variant="secondary" className="text-[10px] px-1.5">
                            x{up.quantity || 1}
                          </Badge>
                        </div>
                        <p className="text-xs font-semibold truncate">{up.name}</p>
                        <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">{up.description}</p>
                        {up.expiresAt && (
                          <div className="flex items-center gap-1 mt-1.5 text-[10px] text-orange-400">
                            <Timer className="h-3 w-3" />
                            Expires {new Date(up.expiresAt).toLocaleDateString()}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Characters */}
      {characters.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sword className="h-4 w-4 text-primary" />
              Characters
            </CardTitle>
            <CardDescription className="text-xs">Your unlocked character classes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {characters.map((c: any) => (
                <Badge
                  key={c.id}
                  variant={c.isActive ? 'premium' : 'outline'}
                  className="text-xs gap-1"
                >
                  {c.isActive && <Star className="h-3 w-3" />}
                  {c.displayName}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Skins */}
      {skins.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Palette className="h-4 w-4 text-primary" />
              Skins
            </CardTitle>
            <CardDescription className="text-xs">Your collected skins</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {skins.map((s: any) => (
                <div
                  key={s.id}
                  className={`flex items-center gap-2 rounded-lg p-2 text-xs ${
                    s.isEquipped ? 'bg-primary/10 border border-primary/30' : 'bg-muted/30'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5 shrink-0" style={{ color: s.colorPrimary }} />
                  <span className="truncate">{s.name}</span>
                  {s.isEquipped && <Star className="h-3 w-3 text-primary shrink-0" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
