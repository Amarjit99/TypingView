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
  Shield, Zap, Target, Wind, Flame, Star, Lock, Check,
  Sword, Sparkles, ChevronRight, Crown, Gem,
} from 'lucide-react';

const classIcons: Record<string, any> = {
  KEYBOARD_KNIGHT: Shield,
  SPEED_SORCERER: Wind,
  ACCURACY_ARCHER: Target,
  COMBO_NINJA: Flame,
};

const classColors: Record<string, string> = {
  KEYBOARD_KNIGHT: 'from-blue-600 to-indigo-700',
  SPEED_SORCERER: 'from-purple-600 to-pink-700',
  ACCURACY_ARCHER: 'from-emerald-600 to-teal-700',
  COMBO_NINJA: 'from-orange-600 to-red-700',
};

const classEmojis: Record<string, string> = {
  KEYBOARD_KNIGHT: '⚔️',
  SPEED_SORCERER: '🔮',
  ACCURACY_ARCHER: '🏹',
  COMBO_NINJA: '🥷',
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0 },
};

export default function CharactersPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: charactersData, isLoading: charsLoading } = useQuery({
    queryKey: ['game-characters'],
    queryFn: () => gameApi.getCharacters(),
  });

  const { data: myCharData, isLoading: myCharLoading } = useQuery({
    queryKey: ['my-character'],
    queryFn: () => gameApi.getMyCharacter(),
  });

  const { data: inventory } = useQuery({
    queryKey: ['game-inventory'],
    queryFn: () => gameApi.getInventory(),
  });

  const selectMutation = useMutation({
    mutationFn: (classId: string) => gameApi.selectCharacter(classId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-character'] });
      toast.success('Class selected!');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to select class'),
  });

  const characters = charactersData?.data || [];
  const myCharacter = myCharData?.data;
  const userGold = inventory?.data?.gold || 0;
  const userGems = inventory?.data?.gems || 0;

  if (charsLoading || myCharLoading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-72 mt-2" />
          </div>
          <Skeleton className="h-8 w-32" />
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Choose Your Class</h1>
          <p className="text-muted-foreground">Each class grants unique abilities and stat bonuses</p>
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

      <motion.div variants={container} initial="hidden" animate="show" className="grid md:grid-cols-2 gap-6">
        {characters.map((cls: any) => {
          const Icon = classIcons[cls.name] || Shield;
          const isActive = myCharacter?.id === cls.id;
          const gradient = classColors[cls.name] || 'from-gray-600 to-gray-700';
          const emoji = classEmojis[cls.name] || '🎮';
          const isSelected = selectedId === cls.id;

          return (
            <motion.div key={cls.id} variants={item} layoutId={cls.id}>
              <Card
                className={`relative overflow-hidden cursor-pointer transition-all duration-300 h-full ${
                  isActive ? 'game-border-glow ring-2 ring-primary/50' : 'hover:border-primary/30'
                } ${isSelected ? 'scale-[1.02]' : ''}`}
                onClick={() => setSelectedId(isSelected ? null : cls.id)}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-[0.07]`} />
                <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-white/5 to-transparent rounded-bl-full" />

                <CardContent className="p-0">
                  <div className="p-6 pb-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} shadow-lg shadow-black/20`}>
                          <span className="text-3xl">{emoji}</span>
                        </div>
                        <div>
                          <CardTitle className="text-lg">{cls.displayName}</CardTitle>
                          <CardDescription className="text-xs">{cls.name.replace(/_/g, ' ')}</CardDescription>
                        </div>
                      </div>
                      {isActive && (
                        <Badge variant="premium" className="gap-1 text-xs">
                          <Check className="h-3 w-3" />
                          Active
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">{cls.description}</p>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="rounded-lg bg-muted/30 p-3">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                          <Zap className="h-3 w-3" />
                          Base WPM
                        </div>
                        <p className="text-lg font-bold font-mono">+{cls.baseWpm}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 p-3">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                          <Target className="h-3 w-3" />
                          Accuracy
                        </div>
                        <p className="text-lg font-bold font-mono">+{cls.baseAccuracy}%</p>
                      </div>
                    </div>

                    <div className="rounded-lg bg-primary/5 border border-primary/10 p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Sparkles className="h-4 w-4 text-primary" />
                        <span className="text-sm font-semibold">{cls.abilityName}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{cls.abilityDescription}</p>
                      <div className="flex items-center gap-2 mt-2 text-[11px] text-muted-foreground">
                        <Flame className="h-3 w-3" />
                        Cooldown: {cls.abilityCooldown}s
                        <span className="mx-1">·</span>
                        <Star className="h-3 w-3" />
                        Unlocks at level {cls.unlockLevel}
                      </div>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isSelected && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-border px-6 py-4 flex items-center gap-3">
                          <Button
                            variant={isActive ? 'outline' : 'gradient'}
                            size="lg"
                            className="flex-1"
                            disabled={isActive || selectMutation.isPending}
                            onClick={(e) => {
                              e.stopPropagation();
                              selectMutation.mutate(cls.id);
                            }}
                          >
                            {isActive ? (
                              <>Current Class <Check className="h-4 w-4 ml-1" /></>
                            ) : (
                              <>Select Class <ChevronRight className="h-4 w-4 ml-1" /></>
                            )}
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
