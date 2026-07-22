'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Clock, Lock, Sparkles, Coins, Gem, Zap, Star, Shield, Sword, Ghost, Eye, Scroll, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useAudio } from '@/components/game/GameAudioProvider';

type ChestRarity = 'wooden' | 'silver' | 'golden' | 'legendary';
type ChestState = 'idle' | 'opening' | 'opened' | 'collected';

interface ChestItem {
  id: string;
  name: string;
  icon: string;
  amount: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

interface ChestReward {
  items: ChestItem[];
  gold: number;
  gems: number;
  skin?: string;
}

interface ChestConfig {
  id: ChestRarity;
  name: string;
  cost: { type: 'free' | 'gold'; amount: number };
  cooldownHours: number;
  levelRequired: number;
  colors: { primary: string; secondary: string; accent: string; lid: string; body: string; glow: string };
  rewards: {
    powerUps: { name: string; icon: any; rarity: ChestItem['rarity']; count: [number, number] }[];
    goldRange: [number, number];
    gemRange: [number, number];
    skinChance: number;
  };
}

const CHEST_CONFIGS: ChestConfig[] = [
  {
    id: 'wooden',
    name: 'Wooden Chest',
    cost: { type: 'free', amount: 0 },
    cooldownHours: 4,
    levelRequired: 1,
    colors: {
      primary: '#92400e',
      secondary: '#78350f',
      accent: '#f59e0b',
      lid: '#b45309',
      body: '#78350f',
      glow: 'rgba(245, 158, 11, 0.3)',
    },
    rewards: {
      powerUps: [
        { name: 'Slow Motion', icon: Zap, rarity: 'common', count: [1, 2] },
        { name: 'Focus', icon: Eye, rarity: 'common', count: [1, 2] },
        { name: 'Shield', icon: Shield, rarity: 'common', count: [1, 1] },
      ],
      goldRange: [10, 25],
      gemRange: [1, 3],
      skinChance: 0,
    },
  },
  {
    id: 'silver',
    name: 'Silver Chest',
    cost: { type: 'gold', amount: 100 },
    cooldownHours: 0,
    levelRequired: 5,
    colors: {
      primary: '#94a3b8',
      secondary: '#64748b',
      accent: '#e2e8f0',
      lid: '#cbd5e1',
      body: '#64748b',
      glow: 'rgba(148, 163, 184, 0.3)',
    },
    rewards: {
      powerUps: [
        { name: 'Time Freeze', icon: Clock, rarity: 'rare', count: [1, 2] },
        { name: 'Word Skip', icon: Scroll, rarity: 'rare', count: [1, 1] },
        { name: 'Double Damage', icon: Sword, rarity: 'rare', count: [1, 2] },
      ],
      goldRange: [50, 100],
      gemRange: [5, 10],
      skinChance: 0.15,
    },
  },
  {
    id: 'golden',
    name: 'Golden Chest',
    cost: { type: 'gold', amount: 500 },
    cooldownHours: 0,
    levelRequired: 15,
    colors: {
      primary: '#f59e0b',
      secondary: '#b45309',
      accent: '#fef3c7',
      lid: '#fbbf24',
      body: '#d97706',
      glow: 'rgba(245, 158, 11, 0.5)',
    },
    rewards: {
      powerUps: [
        { name: 'Ghost Mode', icon: Ghost, rarity: 'epic', count: [1, 2] },
        { name: 'Precision', icon: Star, rarity: 'epic', count: [1, 1] },
        { name: 'Berserker', icon: Sword, rarity: 'epic', count: [1, 1] },
      ],
      goldRange: [150, 300],
      gemRange: [15, 30],
      skinChance: 1,
    },
  },
  {
    id: 'legendary',
    name: 'Legendary Chest',
    cost: { type: 'gold', amount: 2000 },
    cooldownHours: 0,
    levelRequired: 25,
    colors: {
      primary: '#a855f7',
      secondary: '#7c3aed',
      accent: '#fbbf24',
      lid: '#c084fc',
      body: '#9333ea',
      glow: 'rgba(168, 85, 247, 0.5)',
    },
    rewards: {
      powerUps: [
        { name: 'Omniscience', icon: Crown, rarity: 'legendary', count: [1, 1] },
        { name: 'Temporal Rift', icon: Clock, rarity: 'legendary', count: [1, 1] },
        { name: 'Phoenix Strike', icon: Sparkles, rarity: 'legendary', count: [1, 1] },
      ],
      goldRange: [500, 1000],
      gemRange: [50, 100],
      skinChance: 1,
    },
  },
];

const STORAGE_KEY = 'typequest-chest-state';

interface ChestStateData {
  woodenLastOpened: number | null;
  gold: number;
  gems: number;
  level: number;
}

function loadChestState(): ChestStateData {
  if (typeof window === 'undefined') {
    return { woodenLastOpened: null, gold: 500, gems: 0, level: 1 };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { woodenLastOpened: null, gold: 500, gems: 0, level: 1 };
}

function saveChestState(state: ChestStateData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

let rewardIdCounter = 0;

function generateReward(config: ChestConfig): ChestReward {
  const powerUp = config.rewards.powerUps[Math.floor(Math.random() * config.rewards.powerUps.length)];
  const count = powerUp.count[0] + Math.floor(Math.random() * (powerUp.count[1] - powerUp.count[0] + 1));
  const goldAmount = config.rewards.goldRange[0] + Math.floor(Math.random() * (config.rewards.goldRange[1] - config.rewards.goldRange[0] + 1));
  const gemAmount = config.rewards.gemRange[0] + Math.floor(Math.random() * (config.rewards.gemRange[1] - config.rewards.gemRange[0] + 1));

  const items: ChestItem[] = [
    {
      id: `reward-${++rewardIdCounter}`,
      name: `${powerUp.name} x${count}`,
      icon: 'Zap',
      amount: `x${count}`,
      rarity: powerUp.rarity,
    },
    {
      id: `reward-${++rewardIdCounter}`,
      name: `${goldAmount} Gold`,
      icon: 'Coins',
      amount: `+${goldAmount}`,
      rarity: 'common',
    },
    {
      id: `reward-${++rewardIdCounter}`,
      name: `${gemAmount} Gems`,
      icon: 'Gem',
      amount: `+${gemAmount}`,
      rarity: gemAmount > 50 ? 'legendary' : gemAmount > 20 ? 'epic' : 'rare',
    },
  ];

  let skin: string | undefined;
  if (config.rewards.skinChance > 0) {
    const skinRoll = Math.random();
    if (skinRoll < config.rewards.skinChance) {
      const skinNames = ['Shadow Strike', 'Crystal', 'Inferno', 'Frozen', 'Celestial'];
      skin = `${skinNames[Math.floor(Math.random() * skinNames.length)]} Skin`;
      items.push({
        id: `reward-${++rewardIdCounter}`,
        name: skin,
        icon: 'Star',
        amount: 'New!',
        rarity: config.id === 'legendary' ? 'legendary' : 'epic',
      });
    }
  }

  return { items, gold: goldAmount, gems: gemAmount, skin };
}

const RARITY_GLOW: Record<ChestItem['rarity'], string> = {
  common: 'shadow-[0_0_10px_rgba(255,255,255,0.1)]',
  rare: 'shadow-[0_0_10px_rgba(59,130,246,0.3)]',
  epic: 'shadow-[0_0_15px_rgba(168,85,247,0.4)]',
  legendary: 'shadow-[0_0_20px_rgba(255,215,0,0.5)]',
};

const RARITY_BORDER: Record<ChestItem['rarity'], string> = {
  common: 'border-white/10',
  rare: 'border-blue-500/30',
  epic: 'border-purple-500/40',
  legendary: 'border-yellow-500/50',
};

const RARITY_TEXT: Record<ChestItem['rarity'], string> = {
  common: 'text-white',
  rare: 'text-blue-300',
  epic: 'text-purple-300',
  legendary: 'text-yellow-300',
};

function RarityIcon({ rarity, className }: { rarity: ChestItem['rarity']; className?: string }) {
  const colors: Record<string, string> = {
    common: 'text-white/50',
    rare: 'text-blue-400',
    epic: 'text-purple-400',
    legendary: 'text-yellow-400',
  };
  const sizes: Record<string, number> = {
    common: 16,
    rare: 18,
    epic: 20,
    legendary: 22,
  };
  return <Sparkles className={`${colors[rarity]} ${className || ''}`} style={{ width: sizes[rarity], height: sizes[rarity] }} />;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

interface ConfettiPiece {
  id: number;
  x: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
}

const PARTICLE_COLORS = ['#00d4ff', '#7c3aed', '#ffd700', '#22ff66', '#ff3366', '#ffaa00'];

export default function ChestPage() {
  const audio = useAudio();
  const [chestState, setChestState] = useState<ChestStateData>(loadChestState);
  const [openingChest, setOpeningChest] = useState<ChestRarity | null>(null);
  const [chestStates, setChestStates] = useState<Record<ChestRarity, ChestState>>({
    wooden: 'idle',
    silver: 'idle',
    golden: 'idle',
    legendary: 'idle',
  });
  const [currentReward, setCurrentReward] = useState<ChestReward | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const [showCollectAll, setShowCollectAll] = useState(false);
  const [showRewardModal, setShowRewardModal] = useState(false);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const rewardContainerRef = useRef<HTMLDivElement>(null);
  const particleIdRef = useRef(0);
  const confettiIdRef = useRef(0);

  useEffect(() => {
    saveChestState(chestState);
  }, [chestState]);

  useEffect(() => {
    if (!chestState.woodenLastOpened) return;
    const tick = () => {
      const elapsed = Date.now() - chestState.woodenLastOpened!;
      const remaining = Math.max(0, 4 * 3600000 - elapsed);
      setCooldownRemaining(remaining);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [chestState.woodenLastOpened]);

  const canOpen = useCallback((config: ChestConfig) => {
    if (config.id === 'wooden') {
      if (chestState.woodenLastOpened) {
        const elapsed = Date.now() - chestState.woodenLastOpened;
        if (elapsed < config.cooldownHours * 3600000) return false;
      }
      return true;
    }
    if (config.cost.type === 'gold' && chestState.gold < config.cost.amount) return false;
    if (chestState.level < config.levelRequired) return false;
    return true;
  }, [chestState]);

  const spawnParticles = useCallback((container: HTMLElement) => {
    const rect = container.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const newParticles: Particle[] = [];
    for (let i = 0; i < 30; i++) {
      const angle = (Math.PI * 2 * i) / 30 + (Math.random() - 0.5) * 0.5;
      const speed = 80 + Math.random() * 120;
      newParticles.push({
        id: ++particleIdRef.current,
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80,
        size: 3 + Math.random() * 4,
        color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
        life: 1,
      });
    }
    setParticles(newParticles);
  }, []);

  const spawnConfetti = useCallback(() => {
    const pieces: ConfettiPiece[] = [];
    for (let i = 0; i < 60; i++) {
      pieces.push({
        id: ++confettiIdRef.current,
        x: Math.random() * window.innerWidth,
        vx: (Math.random() - 0.5) * 8,
        vy: -6 - Math.random() * 8,
        size: 4 + Math.random() * 6,
        color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10,
      });
    }
    setConfetti(pieces);
    setTimeout(() => setConfetti([]), 4000);
  }, []);

  useEffect(() => {
    if (particles.length === 0) return;
    const interval = setInterval(() => {
      setParticles((prev) => {
        const next = prev.map((p) => ({
          ...p,
          x: p.x + p.vx * 0.016,
          y: p.y + p.vy * 0.016,
          vy: p.vy + 200 * 0.016,
          life: p.life - 0.02,
        })).filter((p) => p.life > 0);
        return next;
      });
    }, 16);
    return () => clearInterval(interval);
  }, [particles.length > 0]);

  useEffect(() => {
    if (confetti.length === 0) return;
    const interval = setInterval(() => {
      setConfetti((prev) => {
        const next = prev.map((c) => ({
          ...c,
          x: c.x + c.vx * 0.016,
          vy: c.vy + 200 * 0.016,
          y: c.y + c.vy * 0.016,
          rotation: c.rotation + c.rotationSpeed,
        })).filter((c) => c.y < window.innerHeight + 50);
        return next;
      });
    }, 16);
    return () => clearInterval(interval);
  }, [confetti.length > 0]);

  const handleOpen = useCallback((config: ChestConfig) => {
    if (chestStates[config.id] === 'opening' || chestStates[config.id] === 'opened') return;

    if (config.id === 'wooden' && chestState.woodenLastOpened) {
      const elapsed = Date.now() - chestState.woodenLastOpened;
      if (elapsed < config.cooldownHours * 3600000) {
        const remaining = Math.ceil((config.cooldownHours * 3600000 - elapsed) / 60000);
        toast.error(`Cooldown: ${Math.floor(remaining / 60)}h ${remaining % 60}m remaining`);
        return;
      }
    }

    if (config.cost.type === 'gold' && chestState.gold < config.cost.amount) {
      toast.error(`Need ${config.cost.amount} gold to open ${config.name}`);
      return;
    }

    if (chestState.level < config.levelRequired) {
      toast.error(`Need level ${config.levelRequired} to open ${config.name}`);
      return;
    }

    setOpeningChest(config.id);
    setChestStates((prev) => ({ ...prev, [config.id]: 'opening' }));

    const reward = generateReward(config);
    setCurrentReward(reward);

    setTimeout(() => {
      setChestStates((prev) => ({ ...prev, [config.id]: 'opened' }));
      setShowRewardModal(true);

      setChestState((prev) => ({
        ...prev,
        ...(config.id === 'wooden' ? { woodenLastOpened: Date.now() } : {}),
        gold: prev.gold + reward.gold - (config.cost.type === 'gold' ? config.cost.amount : 0),
        gems: prev.gems + reward.gems,
        level: prev.level,
      }));

      setOpeningChest(null);

      const cards = document.querySelectorAll('[data-chest-card]');
      cards.forEach((card) => {
        if (card instanceof HTMLElement) spawnParticles(card);
      });

      const isEpicOrBetter = reward.items.some((i) => i.rarity === 'epic' || i.rarity === 'legendary');
      if (isEpicOrBetter) {
        spawnConfetti();
      }

      audio?.playVictory();

      toast.success(`Opened ${config.name}!`, {
        description: `+${reward.gold} Gold, +${reward.gems} Gems`,
      });
    }, 2000);
  }, [chestStates, chestState, audio, spawnParticles, spawnConfetti]);

  const handleCollect = useCallback(() => {
    setShowRewardModal(false);
    setChestStates((prev) => ({ ...prev, wooden: 'idle', silver: 'idle', golden: 'idle', legendary: 'idle' }));
    setCurrentReward(null);
  }, []);

  const formatCooldown = (ms: number) => {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  const getChestDescription = (config: ChestConfig) => {
    if (config.id === 'wooden') return 'Common power-ups, 10-25 gold, 1-3 gems';
    if (config.id === 'silver') return 'Rare power-ups, 50-100 gold, 5-10 gems';
    if (config.id === 'golden') return 'Epic power-ups, 150-300 gold, 15-30 gems, guaranteed skin';
    return 'Legendary power-up, 500+ gold, 50+ gems, legendary skin';
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Gift className="h-6 w-6 text-[--season-primary,#00d4ff]" />
            Treasure Chests
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Open chests for power-ups, gold, gems, and exclusive skins!
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-yellow-500" />
            <span className="font-semibold text-yellow-400">{chestState.gold}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Gem className="h-4 w-4 text-purple-400" />
            <span className="font-semibold text-purple-400">{chestState.gems}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Crown className="h-4 w-4 text-[--season-primary,#00d4ff]" />
            <span className="font-semibold text-[--season-primary,#00d4ff]">Lv.{chestState.level}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CHEST_CONFIGS.map((config) => {
          const state = chestStates[config.id];
          const locked = chestState.level < config.levelRequired;
          const affordable = config.cost.type !== 'gold' || chestState.gold >= config.cost.amount;
          const showLock = locked || (!affordable && config.cost.type === 'gold');
          const isOpeningState = state === 'opening';
          const isOpenedState = state === 'opened';
          const isIdle = state === 'idle';
          const canOpenChest = canOpen(config) && !locked && affordable && isIdle;

          let cooldownText = '';
          if (config.id === 'wooden' && config.cooldownHours > 0) {
            if (chestState.woodenLastOpened) {
              const elapsed = Date.now() - chestState.woodenLastOpened;
              const remaining = config.cooldownHours * 3600000 - elapsed;
              if (remaining > 0) cooldownText = formatCooldown(remaining);
            }
          }

          return (
            <div key={config.id} data-chest-card className="relative">
              <motion.div
                className="relative overflow-hidden rounded-xl border bg-card/50 backdrop-blur-sm p-5 cursor-pointer select-none"
                style={{
                  borderColor: `${config.colors.primary}40`,
                  boxShadow: `0 0 20px ${config.colors.glow}`,
                }}
                whileHover={canOpenChest ? { scale: 1.03, y: -4 } : {}}
                whileTap={canOpenChest ? { scale: 0.97 } : {}}
                onClick={() => canOpenChest && handleOpen(config)}
              >
                {showLock && (
                  <div className="absolute inset-0 z-10 bg-black/60 backdrop-blur-[2px] rounded-xl flex items-center justify-center">
                    <div className="text-center">
                      <Lock className="h-8 w-8 mx-auto text-muted-foreground mb-1" />
                      <p className="text-xs text-muted-foreground">
                        {locked ? `Level ${config.levelRequired}+` : `Need ${config.cost.amount} Gold`}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-col items-center text-center">
                  <div className="relative mb-3" style={{ width: 96, height: 80 }}>
                    <motion.div
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 w-20 h-14 rounded-b-lg"
                      style={{
                        background: `linear-gradient(135deg, ${config.colors.body}, ${config.colors.secondary})`,
                        border: `2px solid ${config.colors.primary}60`,
                        boxShadow: `inset 0 2px 4px ${config.colors.accent}40`,
                      }}
                      animate={isOpeningState ? { scale: [1, 1.05, 1] } : {}}
                      transition={{ duration: 0.3 }}
                    >
                      <div
                        className="absolute inset-1 rounded-b-md opacity-30"
                        style={{
                          background: `repeating-linear-gradient(0deg, transparent, transparent 4px, ${config.colors.accent} 4px, ${config.colors.accent} 5px)`,
                        }}
                      />
                    </motion.div>

                    <motion.div
                      className="absolute bottom-10 left-1/2 -translate-x-1/2 w-20 h-10 rounded-t-lg origin-bottom"
                      style={{
                        background: `linear-gradient(135deg, ${config.colors.lid}, ${config.colors.primary})`,
                        border: `2px solid ${config.colors.accent}60`,
                        borderBottom: 'none',
                        boxShadow: `inset 0 -2px 4px ${config.colors.accent}40`,
                      }}
                      animate={
                        isOpeningState
                          ? {
                              rotateX: [0, 180],
                              y: [0, -20],
                              opacity: [1, 0],
                            }
                          : isOpenedState
                          ? { rotateX: 180, y: -20, opacity: 0.5 }
                          : { rotateX: 0, y: 0, opacity: 1 }
                      }
                      transition={{ duration: 1, ease: 'easeInOut' }}
                      style={{ transformStyle: 'preserve-3d', perspective: 200 }}
                    >
                      <div
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                        style={{ background: config.colors.accent, boxShadow: `0 0 6px ${config.colors.accent}` }}
                      />
                    </motion.div>

                    <AnimatePresence>
                      {isOpeningState && (
                        <motion.div
                          className="absolute inset-0 flex items-center justify-center"
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                        >
                          {[0, 1, 2].map((i) => (
                            <motion.div
                              key={i}
                              className="absolute w-2 h-2 rounded-full"
                              style={{ background: config.colors.accent }}
                              animate={{
                                y: [0, -40 - i * 20, 0],
                                opacity: [1, 0, 1],
                                scale: [1, 0.3, 1],
                              }}
                              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
                            />
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <AnimatePresence>
                      {isOpenedState && (
                        <motion.div
                          className="absolute -top-2 left-1/2 -translate-x-1/2"
                          initial={{ opacity: 0, scale: 0, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                        >
                          <Sparkles className="h-5 w-5" style={{ color: config.colors.accent }} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <h3 className="font-bold text-sm mb-0.5" style={{ color: config.colors.accent }}>
                    {config.name}
                  </h3>

                  <p className="text-[10px] text-muted-foreground mb-2 line-clamp-2">
                    {getChestDescription(config)}
                  </p>

                  {config.cost.type === 'gold' && (
                    <div className="flex items-center gap-1 text-xs mb-2">
                      <Coins className="h-3 w-3 text-yellow-500" />
                      <span className={chestState.gold >= config.cost.amount ? 'text-yellow-400' : 'text-red-400'}>
                        {config.cost.amount} Gold
                      </span>
                    </div>
                  )}

                  {config.id === 'wooden' && (
                    <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {cooldownText ? (
                        <span className="text-orange-400">{cooldownText}</span>
                      ) : chestState.woodenLastOpened ? (
                        <span className="text-green-400">Ready!</span>
                      ) : (
                        <span>Free</span>
                      )}
                    </div>
                  )}

                  {config.levelRequired > 1 && (
                    <div className="text-[10px] text-muted-foreground mt-1">
                      {chestState.level >= config.levelRequired ? (
                        <span className="text-green-400">Unlocked</span>
                      ) : (
                        <span className="text-red-400">Level {config.levelRequired}+</span>
                      )}
                    </div>
                  )}

                  <div className="mt-2 w-full">
                    {isOpeningState ? (
                      <div className="flex items-center justify-center gap-2 py-1.5">
                        <motion.div
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: config.colors.accent }}
                          animate={{ opacity: [0, 1, 0] }}
                          transition={{ duration: 0.8, repeat: Infinity, delay: 0 }}
                        />
                        <motion.div
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: config.colors.accent }}
                          animate={{ opacity: [0, 1, 0] }}
                          transition={{ duration: 0.8, repeat: Infinity, delay: 0.2 }}
                        />
                        <motion.div
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: config.colors.accent }}
                          animate={{ opacity: [0, 1, 0] }}
                          transition={{ duration: 0.8, repeat: Infinity, delay: 0.4 }}
                        />
                      </div>
                    ) : !showLock ? (
                      <span className="text-xs font-medium" style={{ color: config.colors.accent }}>
                        {isOpenedState ? 'Opened ✓' : canOpenChest ? 'Open Chest' : config.cost.type === 'free' ? 'Free' : 'Purchase'}
                      </span>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* Particle layer */}
      <div className="fixed inset-0 pointer-events-none z-50" aria-hidden="true">
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              background: p.color,
              opacity: p.life,
              boxShadow: `0 0 6px ${p.color}`,
            }}
          />
        ))}
      </div>

      {/* Confetti layer */}
      <div className="fixed inset-0 pointer-events-none z-50" aria-hidden="true">
        {confetti.map((c) => (
          <div
            key={c.id}
            className="absolute"
            style={{
              left: c.x,
              top: c.y,
              width: c.size,
              height: c.size * 0.6,
              background: c.color,
              transform: `rotate(${c.rotation}deg)`,
              borderRadius: 2,
              opacity: c.y < 0 ? 1 : Math.max(0, 1 - (c.y / window.innerHeight) * 0.5),
              boxShadow: `0 0 4px ${c.color}80`,
            }}
          />
        ))}
      </div>

      {/* Reward Modal */}
      <AnimatePresence>
        {showRewardModal && currentReward && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={handleCollect}
          >
            <motion.div
              ref={rewardContainerRef}
              initial={{ scale: 0.5, y: 60, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.5, y: 60, opacity: 0 }}
              transition={{ type: 'spring', damping: 15, stiffness: 200 }}
              className="bg-card border border-white/10 p-6 rounded-2xl max-w-sm w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center mb-5">
                <motion.div
                  className="mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-3"
                  style={{
                    background: 'linear-gradient(135deg, #00d4ff, #7c3aed)',
                    boxShadow: '0 0 30px rgba(0, 212, 255, 0.3)',
                  }}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', damping: 12, stiffness: 150, delay: 0.1 }}
                >
                  <Gift className="h-8 w-8 text-white" />
                </motion.div>
                <motion.h3
                  className="text-xl font-bold"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  Treasures Found!
                </motion.h3>
                <motion.p
                  className="text-sm text-muted-foreground mt-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  The chest revealed its contents
                </motion.p>
              </div>

              <div className="space-y-2 mb-5">
                {currentReward.items.map((item, i) => (
                  <motion.div
                    key={item.id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${RARITY_BORDER[item.rarity]} ${RARITY_GLOW[item.rarity]}`}
                    style={{
                      background: item.rarity === 'legendary'
                        ? 'linear-gradient(135deg, rgba(255,215,0,0.08), rgba(168,85,247,0.08))'
                        : item.rarity === 'epic'
                        ? 'rgba(168,85,247,0.06)'
                        : item.rarity === 'rare'
                        ? 'rgba(59,130,246,0.06)'
                        : 'rgba(255,255,255,0.03)',
                    }}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.15 }}
                  >
                    <div className="flex items-center gap-2.5">
                      <RarityIcon rarity={item.rarity} />
                      <div>
                        <p className={`text-sm font-medium ${RARITY_TEXT[item.rarity]}`}>
                          {item.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground capitalize">{item.rarity}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-bold ${RARITY_TEXT[item.rarity]}`}>
                      {item.amount}
                    </span>
                  </motion.div>
                ))}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
              >
                <Button
                  variant="gradient"
                  className="w-full gap-2"
                  onClick={handleCollect}
                >
                  <Sparkles className="h-4 w-4" />
                  Collect All
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
