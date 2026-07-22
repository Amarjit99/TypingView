'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { bossApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RpgHud } from '@/components/game/RpgHud';
import { useBattleEffects, BattleEffectsRenderer } from '@/components/game/BattleEffects';
import {
  Skull, Heart, Shield, Zap, Timer, Sword, Trophy,
  ArrowLeft, RefreshCw, ScrollText, Sparkles, Swords,
} from 'lucide-react';
import { toast } from 'sonner';

interface BattleLogEntry {
  id: number;
  text: string;
  type: 'player_attack' | 'boss_attack' | 'combo' | 'critical' | 'ability' | 'system' | 'heal';
  timestamp: number;
}

interface Ability {
  id: string;
  label: string;
  icon: string;
  duration: number;
  cooldown: number;
  consumedItem: string;
  color: string;
}

interface ActiveStatus {
  id: string;
  type: string;
  label: string;
  symbol: string;
  color: string;
  remaining: number;
  duration: number;
}

const ABILITIES: Ability[] = [
  { id: 'power_strike', label: 'Power Strike', icon: '⚔️', duration: 10, cooldown: 30, consumedItem: 'FRENZY', color: '#f59e0b' },
  { id: 'shield', label: 'Shield', icon: '🛡️', duration: 15, cooldown: 40, consumedItem: 'SHIELD', color: '#00d4ff' },
  { id: 'berserk', label: 'Berserk', icon: '🔥', duration: 10, cooldown: 45, consumedItem: 'FRENZY', color: '#ff3366' },
  { id: 'freeze', label: 'Freeze', icon: '❄️', duration: 5, cooldown: 35, consumedItem: 'SLOW_MO', color: '#60a5fa' },
  { id: 'speed_boost', label: 'Speed Boost', icon: '💨', duration: 20, cooldown: 50, consumedItem: 'FRENZY', color: '#00d4ff' },
  { id: 'heal', label: 'Heal', icon: '💊', duration: 0, cooldown: 25, consumedItem: 'POTION', color: '#22c55e' },
];

const STATUS_CONFIG: Record<string, { symbol: string; color: string }> = {
  power_strike: { symbol: '⚔️', color: '#f59e0b' },
  shield: { symbol: '🛡️', color: '#00d4ff' },
  berserk: { symbol: '🔥', color: '#ff3366' },
  freeze: { symbol: '❄️', color: '#60a5fa' },
  speed_boost: { symbol: '💨', color: '#00d4ff' },
};

const BOSS_PHASES = [
  { threshold: 1.0, label: 'Phase 1', speedMultiplier: 1.0, wordDifficulty: 'normal' },
  { threshold: 0.75, label: 'Phase 2', speedMultiplier: 1.2, wordDifficulty: 'medium' },
  { threshold: 0.50, label: 'Phase 3', speedMultiplier: 1.5, wordDifficulty: 'hard' },
  { threshold: 0.25, label: 'Final Phase', speedMultiplier: 2.0, wordDifficulty: 'hardest' },
];

function getMultiplier(streak: number): number {
  if (streak >= 20) return 5;
  if (streak >= 10) return 3;
  if (streak >= 5) return 2;
  return 1;
}

function getPhaseForHp(hpPercent: number) {
  if (hpPercent <= 0.25) return BOSS_PHASES[3];
  if (hpPercent <= 0.50) return BOSS_PHASES[2];
  if (hpPercent <= 0.75) return BOSS_PHASES[1];
  return BOSS_PHASES[0];
}

export default function BossBattlePage() {
  const params = useParams();
  const router = useRouter();
  const bossId = params.id as string;

  const [battleState, setBattleState] = useState<'idle' | 'countdown' | 'fighting' | 'victory' | 'defeat'>('idle');
  const [countdown, setCountdown] = useState(3);
  const [timeLeft, setTimeLeft] = useState(0);
  const [bossHp, setBossHp] = useState(0);
  const [bossMaxHp, setBossMaxHp] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [playerMaxHp] = useState(100);
  const [playerMana, setPlayerMana] = useState(80);
  const [playerMaxMana] = useState(100);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [streak, setStreak] = useState(0);
  const [currentInput, setCurrentInput] = useState('');
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [correctChars, setCorrectChars] = useState(0);
  const [incorrectChars, setIncorrectChars] = useState(0);
  const [damageDealt, setDamageDealt] = useState(0);
  const [showRewards, setShowRewards] = useState(false);
  const [battleResults, setBattleResults] = useState<any>(null);
  const [battleId, setBattleId] = useState<string | null>(null);
  const [totalCorrectWords, setTotalCorrectWords] = useState(0);
  const [currentWave, setCurrentWave] = useState(1);
  const [totalWaves] = useState(3);

  const [battleLog, setBattleLog] = useState<BattleLogEntry[]>([]);
  const [activeStatuses, setActiveStatuses] = useState<ActiveStatus[]>([]);
  const [abilityCooldowns, setAbilityCooldowns] = useState<Record<string, number>>({});
  const [isShielded, setIsShielded] = useState(false);
  const [isBerserk, setIsBerserk] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);
  const [isSpeedBoosted, setIsSpeedBoosted] = useState(false);
  const [powerStrikeActive, setPowerStrikeActive] = useState(false);
  const [bossAttackCountdown, setBossAttackCountdown] = useState(0);
  const [retryCost] = useState(50);

  const inputRef = useRef<HTMLInputElement>(null);
  const logEndRef = useRef<HTMLDivElement>(null);
  const logIdRef = useRef(0);
  const effects = useBattleEffects();

  const { data: bossData, isLoading } = useQuery({
    queryKey: ['boss', bossId],
    queryFn: () => bossApi.getById(bossId),
  });

  const startMutation = useMutation({
    mutationFn: () => bossApi.startBattle(bossId),
    onSuccess: (res) => {
      const data = res?.data?.data || res?.data;
      setBattleId(data.battle?.id || null);
      setBossHp(data.boss?.hp || 100);
      setBossMaxHp(data.boss?.hp || 100);
      setTimeLeft(data.boss?.timeLimit || 120);
      setCurrentWave(1);
      resetBattleState();
      startCountdown();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to start battle');
    },
  });

  const submitMutation = useMutation({
    mutationFn: (resultData: any) => bossApi.submitBattle(bossId, resultData),
    onSuccess: (res) => {
      const data = res?.data?.data || res?.data;
      setBattleResults(data);
      if (data.isVictory) {
        setBattleState('victory');
        setTimeout(() => setShowRewards(true), 800);
        effects.damageNumber('VICTORY!', 300, 100, 'critical');
        effects.particleBurst(400, 300, 30);
      }
    },
    onError: () => {
      toast.error('Failed to submit battle result');
    },
  });

  const boss: any = bossData?.data?.data || bossData;

  const bossPhase = useMemo(() => {
    if (!boss || bossMaxHp === 0) return BOSS_PHASES[0];
    return getPhaseForHp(Math.max(0.01, bossHp / bossMaxHp));
  }, [bossHp, bossMaxHp, boss]);

  const words = useMemo(() => {
    const base = boss?.textContent?.split(' ') || [
      'The ancient guardian emerges from the shadows its eyes burning with arcane fire',
      'You must type with precision and speed to overcome this formidable foe',
      'Every correct keystroke weakens the beast while mistakes give it power',
      'Focus your mind and let your fingers dance across the keyboard',
      'The fate of the kingdom rests upon your ability to type true',
    ].join(' ').split(' ');

    if (bossPhase.wordDifficulty === 'medium' || bossPhase.wordDifficulty === 'hard' || bossPhase.wordDifficulty === 'hardest') {
      const lengthMultiplier = bossPhase.wordDifficulty === 'hardest' ? 2 : bossPhase.wordDifficulty === 'hard' ? 1.5 : 1.2;
      return base.map((w: string) => {
        const len = Math.max(3, Math.round(w.length * lengthMultiplier));
        if (w.length >= len) return w;
        return w + w.slice(-1).repeat(len - w.length);
      });
    }
    return base;
  }, [boss, bossPhase.wordDifficulty]);

  const isBattleActive = battleState === 'fighting';

  const addLog = useCallback((text: string, type: BattleLogEntry['type']) => {
    const id = ++logIdRef.current;
    setBattleLog((prev) => [...prev.slice(-49), { id, text, type, timestamp: Date.now() }]);
  }, []);

  const resetBattleState = () => {
    setPlayerHp(100);
    setDamageDealt(0);
    setWpm(0);
    setAccuracy(100);
    setStreak(0);
    setCurrentInput('');
    setCurrentWordIndex(0);
    setTypedChars(0);
    setCorrectChars(0);
    setIncorrectChars(0);
    setShowRewards(false);
    setBattleResults(null);
    setBattleLog([]);
    setActiveStatuses([]);
    setAbilityCooldowns({});
    setIsShielded(false);
    setIsBerserk(false);
    setIsFrozen(false);
    setIsSpeedBoosted(false);
    setPowerStrikeActive(false);
    setBossAttackCountdown(0);
    setTotalCorrectWords(0);
    setPlayerMana(80);

  };

  const startCountdown = () => {
    setBattleState('countdown');
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setBattleState('fighting');
          addLog('⚔️ Battle begins! Type to attack!', 'system');
          setTimeout(() => inputRef.current?.focus(), 100);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    if (!isBattleActive || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isBattleActive]);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [battleLog]);

  useEffect(() => {
    if (!isBattleActive) return;
    const interval = setInterval(() => {
      setAbilityCooldowns((prev) => {
        const next: Record<string, number> = {};
        let changed = false;
        for (const [k, v] of Object.entries(prev)) {
          if (v > 0) {
            next[k] = v - 1;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isBattleActive]);

  useEffect(() => {
    if (!isBattleActive) return;
    setBossAttackCountdown((prev) => {
      const interval = boss?.attackInterval ? Math.max(5, boss.attackInterval) : 15;
      if (prev <= 0) return interval;
      return prev;
    });
  }, [isBattleActive, battleState]);

  const handleTimeUp = () => {
    const elapsed = (boss?.timeLimit || 120) - timeLeft;
    const finalWpm = Math.round((correctChars / 5) / (Math.max(elapsed, 1) / 60));
    const finalAccuracy = typedChars > 0 ? Math.round((correctChars / typedChars) * 100) : 0;
    submitMutation.mutate({
      battleId,
      wpm: finalWpm,
      accuracy: finalAccuracy,
      damage: damageDealt,
      duration: elapsed,
    });
    setBattleState('defeat');
    addLog('⏰ Time\'s up! You were defeated...', 'system');
  };

  const bossAttack = useCallback(() => {
    if (!isBattleActive) return;
    if (isShielded) {
      addLog('🛡️ Shield block! 0 damage taken.', 'system');
      effects.damageNumber('BLOCKED!', 200, 150, 'heal');
      effects.flashEffect('#00d4ff');
      return;
    }

    const baseAtk = boss?.attack || 5;
    const dmg = baseAtk;

    setPlayerHp((prev) => {
      const newHp = Math.max(0, prev - dmg);
      if (newHp <= 0) {
        const elapsed = (boss?.timeLimit || 120) - timeLeft;
        const finalWpm = Math.round((correctChars / 5) / (Math.max(elapsed, 1) / 60));
        const finalAccuracy = typedChars > 0 ? Math.round((correctChars / typedChars) * 100) : 0;
        submitMutation.mutate({
          battleId,
          wpm: finalWpm,
          accuracy: finalAccuracy,
          damage: damageDealt,
          duration: elapsed,
        });
        setBattleState('defeat');
        addLog('💀 You have been defeated!', 'system');
      }
      return newHp;
    });

    addLog(`💀 ${boss?.name || 'Boss'} attacks! You take ${dmg} damage.`, 'boss_attack');
    effects.damageNumber(`${dmg}`, 200, 120, 'damage');
    effects.screenShake(6);
    effects.flashEffect('#ff0000');
    effects.particleBurst(250, 200, 8);
  }, [isBattleActive, isShielded, boss, battleId, damageDealt, correctChars, typedChars, timeLeft]);

  useEffect(() => {
    if (!isBattleActive || !boss?.attackInterval) return;
    const interval = setInterval(() => {
      bossAttack();
    }, (boss.attackInterval || 15) * 1000);
    return () => clearInterval(interval);
  }, [isBattleActive, bossAttack, boss?.attackInterval]);

  useEffect(() => {
    if (!isBattleActive || !boss) return;
    const interval = setInterval(() => {
      bossAttack();
    }, 15000);
    return () => clearInterval(interval);
  }, [isBattleActive, boss]);

  const damageBoss = useCallback((baseDmg: number) => {
    const mult = getMultiplier(streak);
    const isCrit = Math.random() < 0.05;
    const powerBonus = powerStrikeActive ? 3 : 1;
    const defReduction = Math.max(1, boss?.defense || 0);
    let dmg = Math.max(1, Math.floor((baseDmg * mult * powerBonus) / defReduction));
    if (isCrit) {
      dmg = Math.floor(dmg * 2.5);
      effects.criticalHit();
      effects.flashEffect('#ffd700');
      addLog(`⚔️ CRITICAL HIT! You dealt ${dmg} damage!`, 'critical');
    }

    if (mult > 1) {
      addLog(`🔥 ${streak}x Combo! Bonus damage: +${Math.floor(dmg * (mult - 1) / mult)}`, 'combo');
    }

    setBossHp((prev) => {
      const newHp = Math.max(0, prev - dmg);
      if (newHp <= 0) {
        const elapsed = (boss?.timeLimit || 120) - timeLeft;
        const finalWpm = Math.round((correctChars / 5) / (Math.max(elapsed, 1) / 60));
        const finalAccuracy = typedChars > 0 ? Math.round((correctChars / typedChars) * 100) : 0;
        submitMutation.mutate({
          battleId,
          wpm: finalWpm,
          accuracy: finalAccuracy,
          damage: damageDealt + dmg,
          duration: elapsed,
        });
        setBattleState('victory');
        setTimeout(() => setShowRewards(true), 800);
        addLog('🏆 Boss defeated! Victory!', 'system');
      }
      return newHp;
    });

    setDamageDealt((prev) => prev + dmg);
    effects.damageNumber(`${dmg}`, 500, 100, isCrit ? 'critical' : 'damage');
    effects.screenShake(3);
    effects.particleBurst(550, 200, 6, '#ff3366');

    if (isCrit) {
      effects.flashEffect('#ffd700');
    }
  }, [boss, streak, powerStrikeActive, battleId, damageDealt, correctChars, typedChars, timeLeft]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isBattleActive) return;
    const value = e.target.value;
    setCurrentInput(value);
    setTypedChars((prev) => prev + 1);

    const targetWord = words[currentWordIndex] || '';
    if (value.endsWith(' ') || value.length >= targetWord.length + 1) {
      const word = value.trim();
      if (word === targetWord) {
        setCurrentWordIndex((prev) => prev + 1);
        setCorrectChars((prev) => prev + targetWord.length);
        setStreak((prev) => prev + 1);
        setTotalCorrectWords((prev) => prev + 1);
        setPlayerMana((prev) => Math.min(playerMaxMana, prev + 2));

        const speedMult = isSpeedBoosted ? 1.2 : 1;
        const berserkMult = isBerserk ? 2 : 1;
        const wordDmg = Math.max(1, Math.floor((targetWord.length / 2) * speedMult * berserkMult));

        if (streak + 1 >= 5 && (streak + 1) % 5 === 0) {
          effects.comboDisplay(streak + 1);
          addLog(`🔥 ${streak + 1}x Combo!`, 'combo');
        }

        damageBoss(wordDmg);

        if (streak + 1 >= 5 && (streak + 1) % 5 === 0) {
          addLog(`⚔️ You dealt ${Math.floor(wordDmg * getMultiplier(streak + 1))} damage!`, 'player_attack');
        }
      } else {
        setStreak(0);
        setIncorrectChars((prev) => prev + word.length);
        setCurrentWordIndex((prev) => prev + 1);
        const baseAtk = boss?.attack || 5;
        setPlayerHp((prev) => {
          const newHp = Math.max(0, prev - (isShielded ? 0 : baseAtk));
          if (!isShielded) {
            addLog(`💀 ${boss?.name || 'Boss'} counterattacks! You take ${baseAtk} damage.`, 'boss_attack');
            effects.damageNumber(`${baseAtk}`, 200, 120, 'damage');
            effects.screenShake(4);
            if (newHp <= 0) {
              const elapsed = (boss?.timeLimit || 120) - timeLeft;
              const finalWpm = Math.round((correctChars / 5) / (Math.max(elapsed, 1) / 60));
              const finalAccuracy = typedChars > 0 ? Math.round((correctChars / typedChars) * 100) : 0;
              submitMutation.mutate({
                battleId,
                wpm: finalWpm,
                accuracy: finalAccuracy,
                damage: damageDealt,
                duration: elapsed,
              });
              setBattleState('defeat');
              addLog('💀 You have been defeated!', 'system');
            }
          } else {
            addLog('🛡️ Shield blocks the counterattack!', 'system');
          }
          return newHp;
        });
      }
      setCurrentInput('');
    }

    const elapsed = Math.max(1, (boss?.timeLimit || 120) - timeLeft);
    if (elapsed > 0) {
      setWpm(Math.round((correctChars / 5) / (elapsed / 60)));
    }
    if (typedChars > 0) {
      setAccuracy(Math.round((correctChars / typedChars) * 100));
    }
  };

  const activateAbility = useCallback((ability: Ability) => {
    if (abilityCooldowns[ability.id] > 0) return;

    setAbilityCooldowns((prev) => ({ ...prev, [ability.id]: ability.cooldown }));
    addLog(`✨ Activated: ${ability.label}!`, 'ability');

    switch (ability.id) {
      case 'power_strike':
        setPowerStrikeActive(true);
        setActiveStatuses((prev) => [...prev, { id: ability.id, type: ability.id, label: ability.label, symbol: '⚔️', color: ability.color, remaining: ability.duration, duration: ability.duration }]);
        effects.flashEffect('#f59e0b');
        effects.damageNumber('POWER STRIKE!', 300, 150, 'critical');
        setTimeout(() => { setPowerStrikeActive(false); addLog('⚔️ Power Strike has worn off.', 'system'); }, ability.duration * 1000);
        break;
      case 'shield':
        setIsShielded(true);
        setActiveStatuses((prev) => [...prev, { id: ability.id, type: ability.id, label: ability.label, symbol: '🛡️', color: ability.color, remaining: ability.duration, duration: ability.duration }]);
        effects.flashEffect('#00d4ff');
        effects.damageNumber('SHIELD UP!', 200, 150, 'heal');
        setTimeout(() => { setIsShielded(false); addLog('🛡️ Shield has expired.', 'system'); }, ability.duration * 1000);
        break;
      case 'berserk':
        setIsBerserk(true);
        setActiveStatuses((prev) => [...prev, { id: ability.id, type: ability.id, label: ability.label, symbol: '🔥', color: ability.color, remaining: ability.duration, duration: ability.duration }]);
        effects.flashEffect('#ff3366');
        effects.damageNumber('BERSERK!', 300, 150, 'critical');
        setTimeout(() => { setIsBerserk(false); addLog('🔥 Berserk has worn off.', 'system'); }, ability.duration * 1000);
        break;
      case 'freeze': {
        setIsFrozen(true);
        setActiveStatuses((prev) => [...prev, { id: ability.id, type: ability.id, label: ability.label, symbol: '❄️', color: ability.color, remaining: ability.duration, duration: ability.duration }]);
        effects.flashEffect('#60a5fa');
        effects.damageNumber('FROZEN!', 300, 150, 'heal');
        const frozenUntil = Date.now() + ability.duration * 1000;
        const interval = setInterval(() => {
          if (Date.now() >= frozenUntil) {
            clearInterval(interval);
            setIsFrozen(false);
            addLog('❄️ Freeze has expired.', 'system');
          }
        }, 1000);
        break;
      }
      case 'speed_boost':
        setIsSpeedBoosted(true);
        setActiveStatuses((prev) => [...prev, { id: ability.id, type: ability.id, label: ability.label, symbol: '💨', color: ability.color, remaining: ability.duration, duration: ability.duration }]);
        effects.flashEffect('#00d4ff');
        effects.damageNumber('SPEED BOOST!', 300, 150, 'heal');
        setTimeout(() => { setIsSpeedBoosted(false); addLog('💨 Speed Boost has worn off.', 'system'); }, ability.duration * 1000);
        break;
      case 'heal': {
        const healAmt = Math.floor(playerMaxHp * 0.25);
        setPlayerHp((prev) => Math.min(playerMaxHp, prev + healAmt));
        effects.damageNumber(`+${healAmt}`, 200, 150, 'heal');
        effects.flashEffect('#22c55e');
        addLog(`💊 Healed for ${healAmt} HP!`, 'heal');
        break;
      }
    }
  }, [abilityCooldowns, playerMaxHp]);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStatuses((prev) => {
        return prev.map((s) => {
          if (s.remaining > 0) return { ...s, remaining: s.remaining - 1 };
          return s;
        }).filter((s) => s.remaining > 0);
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const startBattle = () => {
    startMutation.mutate();
  };

  const bossHpPercent = bossMaxHp > 0 ? (bossHp / bossMaxHp) * 100 : 0;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-4">
        <Skeleton className="h-8 w-48 bg-white/5" />
        <Skeleton className="h-64 rounded-xl bg-white/5" />
      </div>
    );
  }

  if (!boss) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Skull className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <p className="text-lg font-medium">Boss not found</p>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/bosses')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Bosses
        </Button>
      </div>
    );
  }

  return (
    <BattleEffectsRenderer effects={effects}>
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="sm" onClick={() => router.push('/bosses')}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          {(battleState === 'fighting' || battleState === 'countdown') && (
            <div className="flex items-center gap-2 text-sm">
              <Timer className="h-4 w-4 text-red-400" />
              <span className={cn('font-mono font-bold', timeLeft <= 10 ? 'text-red-400' : 'text-white')}>
                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
              </span>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {battleState === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              <div className="relative overflow-hidden rounded-2xl border border-red-500/20 bg-gradient-to-br from-[#1a0a0a] to-[#0d0d2b] p-8 text-center">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,50,50,0.08),transparent_70%)]" />
                <div className="relative">
                  <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-red-500/10 border-2 border-red-500/30 mb-4">
                    <Skull className="h-12 w-12 text-red-400" />
                  </div>
                  <h1 className="text-3xl font-bold text-white mb-1">{boss.name}</h1>
                  <p className="text-lg text-red-300/80 italic mb-4">"{boss.title}"</p>
                  <p className="text-sm text-muted-foreground max-w-lg mx-auto mb-6">{boss.description}</p>

                  <div className="grid grid-cols-4 gap-3 max-w-lg mx-auto mb-6">
                    <div className="rounded-lg bg-white/5 p-3">
                      <Shield className="h-5 w-5 text-red-400 mx-auto mb-1" />
                      <p className="text-xs text-muted-foreground">HP</p>
                      <p className="text-lg font-bold text-white">{boss.hp}</p>
                    </div>
                    <div className="rounded-lg bg-white/5 p-3">
                      <Sword className="h-5 w-5 text-orange-400 mx-auto mb-1" />
                      <p className="text-xs text-muted-foreground">Attack</p>
                      <p className="text-lg font-bold text-white">{boss.attack}</p>
                    </div>
                    <div className="rounded-lg bg-white/5 p-3">
                      <Shield className="h-5 w-5 text-blue-400 mx-auto mb-1" />
                      <p className="text-xs text-muted-foreground">Defense</p>
                      <p className="text-lg font-bold text-white">{boss.defense}</p>
                    </div>
                    <div className="rounded-lg bg-white/5 p-3">
                      <Timer className="h-5 w-5 text-yellow-400 mx-auto mb-1" />
                      <p className="text-xs text-muted-foreground">Time</p>
                      <p className="text-lg font-bold text-white">{boss.timeLimit}s</p>
                    </div>
                  </div>

                  <Button
                    size="lg"
                    className="bg-red-600 hover:bg-red-500 text-white px-8 py-6 text-lg font-bold rounded-xl shadow-[0_0_30px_rgba(255,50,50,0.3)]"
                    onClick={startBattle}
                    disabled={startMutation.isPending}
                  >
                    {startMutation.isPending ? 'Entering Battle...' : 'Start Battle'}
                    <Sword className="h-5 w-5 ml-2" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-white/5 bg-[#0d0d2b] p-4">
                  <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-yellow-400" /> Rewards
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">XP</span>
                      <span className="text-yellow-400 font-medium">+{boss.rewardXp}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Gold</span>
                      <span className="text-orange-400 font-medium">+{boss.rewardGold}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Gems</span>
                      <span className="text-purple-400 font-medium">+{boss.rewardGems}</span>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-white/5 bg-[#0d0d2b] p-4">
                  <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                    <Zap className="h-4 w-4 text-blue-400" /> Requirements
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Min WPM</span>
                      <span className="text-white font-medium">{boss.minWpm} wpm</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Min Accuracy</span>
                      <span className="text-white font-medium">{boss.minAccuracy}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {battleState === 'countdown' && (
            <motion.div
              key="countdown"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center py-32"
            >
              <motion.div
                key={countdown}
                initial={{ scale: 2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="text-8xl font-bold text-red-400"
              >
                {countdown}
              </motion.div>
            </motion.div>
          )}

          {battleState === 'fighting' && (
            <motion.div
              key="fighting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center gap-2 text-xs mb-1">
                <Swords className="h-4 w-4 text-red-400" />
                <span className="font-bold text-white">BOSS BATTLE: {boss.name}</span>
                <span className="text-muted-foreground">|</span>
                <span className="text-muted-foreground">Wave {currentWave}/{totalWaves}</span>
                <span className="text-muted-foreground">|</span>
                <span className={cn('font-medium', bossPhase.label === 'Final Phase' ? 'text-red-400' : 'text-yellow-400')}>
                  {bossPhase.label}
                </span>
              </div>

              <RpgHud
                player={{
                  name: 'Keyboard Knight',
                  level: 27,
                  hp: playerHp,
                  maxHp: playerMaxHp,
                  mana: playerMana,
                  maxMana: playerMaxMana,
                  attack: 12,
                  defense: 8,
                  streak,
                }}
                boss={{
                  name: boss.name,
                  level: boss.level || 15,
                  hp: bossHp,
                  maxHp: bossMaxHp,
                  defense: boss.defense || 0,
                }}
              />

              <div className="rounded-xl border border-white/5 bg-[#0d0d2b]/80 p-3 max-h-28 overflow-y-auto">
                <div className="space-y-0.5 text-xs">
                  {battleLog.slice(-5).map((entry) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={cn(
                        'py-0.5',
                        entry.type === 'player_attack' && 'text-green-400',
                        entry.type === 'boss_attack' && 'text-red-400',
                        entry.type === 'combo' && 'text-orange-400',
                        entry.type === 'critical' && 'text-yellow-400 font-bold',
                        entry.type === 'ability' && 'text-purple-400',
                        entry.type === 'system' && 'text-muted-foreground',
                        entry.type === 'heal' && 'text-green-400',
                      )}
                    >
                      {entry.text}
                    </motion.div>
                  ))}
                  <div ref={logEndRef} />
                </div>
              </div>

              <div className="relative">
                <div className="rounded-xl border border-white/5 bg-[#0d0d2b] p-4">
                  <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                    <Sword className="h-3.5 w-3.5 text-orange-400" />
                    Type to attack:
                    {powerStrikeActive && <span className="text-yellow-400 font-bold">⚡ Power Strike Active!</span>}
                    {isBerserk && <span className="text-red-400 font-bold">🔥 Berserk Active!</span>}
                    {isSpeedBoosted && <span className="text-cyan-400 font-bold">💨 Speed Boost Active!</span>}
                  </p>
                  <div className="text-lg leading-relaxed font-mono mb-4 p-4 rounded-lg bg-black/30 min-h-[80px]">
                    {words.slice(currentWordIndex, currentWordIndex + 8).map((word: string, i: number) => {
                      const isCurrent = i === 0;
                      return (
                        <span
                          key={i}
                          className={cn(
                            'mr-2 px-1 rounded transition-all',
                            isCurrent
                              ? 'bg-yellow-500/20 text-yellow-300 border-b-2 border-yellow-400'
                              : 'text-muted-foreground/60',
                          )}
                        >
                          {isCurrent ? currentInput || word : word}
                        </span>
                      );
                    })}
                  </div>

                  <div className="relative">
                    <input
                      ref={inputRef}
                      type="text"
                      value={currentInput}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-white/10 bg-black/50 px-4 py-3 text-lg font-mono text-white placeholder-muted-foreground/50 focus:border-yellow-500/50 focus:outline-none focus:ring-1 focus:ring-yellow-500/20"
                      placeholder="Type here..."
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                    />
                  </div>

                  <div className="flex items-center gap-3 mt-3 text-xs">
                    <span className="text-cyan-400 font-mono font-medium">{wpm} wpm</span>
                    <span className="text-muted-foreground">|</span>
                    <span className={cn('font-mono font-medium', accuracy >= 95 ? 'text-green-400' : accuracy >= 80 ? 'text-yellow-400' : 'text-red-400')}>
                      {accuracy}%
                    </span>
                    <span className="text-muted-foreground">|</span>
                    <span className={cn('font-mono font-medium', streak >= 20 ? 'text-purple-400' : streak >= 10 ? 'text-orange-400' : streak >= 5 ? 'text-yellow-400' : 'text-muted-foreground')}>
                      🔥 {streak}
                      {streak >= 5 && <span className="ml-1">x{getMultiplier(streak)}</span>}
                    </span>
                    <span className="text-muted-foreground">|</span>
                    <span className="text-muted-foreground font-mono">
                      DMG: {damageDealt}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-2">
                {ABILITIES.map((ability) => {
                  const cd = abilityCooldowns[ability.id] || 0;
                  const isOnCooldown = cd > 0;
                  return (
                    <button
                      key={ability.id}
                      onClick={() => activateAbility(ability)}
                      disabled={isOnCooldown}
                      className={cn(
                        'relative rounded-lg border px-2 py-2 text-center text-xs font-medium transition-all',
                        isOnCooldown
                          ? 'border-white/5 bg-white/5 text-muted-foreground cursor-not-allowed'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/10 hover:border-white/20 text-white',
                      )}
                      title={ability.label}
                    >
                      <span className="block text-base mb-0.5">{ability.icon}</span>
                      <span className="block">{ability.label}</span>
                      {isOnCooldown && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 rounded-lg bg-black/50 flex items-center justify-center"
                        >
                          <span className="text-xs font-mono text-yellow-400 font-bold">{cd}s</span>
                        </motion.div>
                      )}
                    </button>
                  );
                })}
              </div>

              {activeStatuses.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {activeStatuses.map((status) => (
                    <motion.div
                      key={status.id}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border"
                      style={{
                        background: `${status.color}15`,
                        borderColor: `${status.color}30`,
                        color: status.color,
                      }}
                    >
                      <span>{status.symbol}</span>
                      <span>{status.label}</span>
                      <span className="font-mono text-[10px] opacity-70">{status.remaining}s</span>
                    </motion.div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-red-500/20 text-red-400 hover:bg-red-500/10"
                  onClick={() => {
                    const elapsed = (boss?.timeLimit || 120) - timeLeft;
                    submitMutation.mutate({
                      battleId,
                      wpm: Math.round((correctChars / 5) / (Math.max(elapsed, 1) / 60)),
                      accuracy: typedChars > 0 ? Math.round((correctChars / typedChars) * 100) : 0,
                      damage: damageDealt,
                      duration: elapsed,
                    });
                    setBattleState('defeat');
                    addLog('🏳️ You surrendered.', 'system');
                  }}
                >
                  <Sword className="h-3 w-3 mr-1" /> Surrender
                </Button>
              </div>
            </motion.div>
          )}

          {(battleState === 'victory' || battleState === 'defeat') && (
            <motion.div
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <div
                className={cn(
                  'relative overflow-hidden rounded-2xl border p-8 text-center',
                  battleState === 'victory'
                    ? 'border-yellow-500/30 bg-gradient-to-br from-[#1a1a0a] to-[#0d0d2b]'
                    : 'border-red-500/20 bg-gradient-to-br from-[#1a0a0a] to-[#0d0d2b]',
                )}
              >
                <div
                  className={cn(
                    'absolute inset-0',
                    battleState === 'victory'
                      ? 'bg-[radial-gradient(ellipse_at_center,rgba(255,215,0,0.1),transparent_70%)]'
                      : 'bg-[radial-gradient(ellipse_at_center,rgba(255,50,50,0.08),transparent_70%)]',
                  )}
                />

                <div className="relative">
                  {battleState === 'victory' ? (
                    <>
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                        className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-500/10 border-2 border-yellow-500/30 mb-4"
                      >
                        <Trophy className="h-10 w-10 text-yellow-400" />
                      </motion.div>
                      <motion.h1
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="text-4xl font-bold text-yellow-400 mb-2"
                      >
                        BOSS DEFEATED!
                      </motion.h1>
                      <motion.p
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="text-muted-foreground mb-4"
                      >
                        You have vanquished {boss.name}!
                      </motion.p>
                    </>
                  ) : (
                    <>
                      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-500/10 border-2 border-red-500/30 mb-4">
                        <Skull className="h-10 w-10 text-red-400" />
                      </div>
                      <h1 className="text-4xl font-bold text-red-400 mb-2">You Were Defeated!</h1>
                      <p className="text-muted-foreground mb-4">{boss.name} was too strong... Try again!</p>
                    </>
                  )}

                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="grid grid-cols-4 gap-3 max-w-lg mx-auto mb-6"
                  >
                    <div className="rounded-lg bg-white/5 p-3">
                      <p className="text-xs text-muted-foreground">WPM</p>
                      <p className="text-lg font-bold text-white">{wpm}</p>
                    </div>
                    <div className="rounded-lg bg-white/5 p-3">
                      <p className="text-xs text-muted-foreground">Accuracy</p>
                      <p className="text-lg font-bold text-white">{accuracy}%</p>
                    </div>
                    <div className="rounded-lg bg-white/5 p-3">
                      <p className="text-xs text-muted-foreground">Damage</p>
                      <p className="text-lg font-bold text-white">{damageDealt}</p>
                    </div>
                    <div className="rounded-lg bg-white/5 p-3">
                      <p className="text-xs text-muted-foreground">Max Streak</p>
                      <p className="text-lg font-bold text-white">{streak}</p>
                    </div>
                  </motion.div>

                  {showRewards && battleResults?.rewards && (
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.8 }}
                      className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4 max-w-sm mx-auto mb-6"
                    >
                      <h3 className="text-sm font-medium text-yellow-400 mb-3 flex items-center gap-2 justify-center">
                        <Sparkles className="h-4 w-4" /> Rewards Earned
                      </h3>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground flex items-center gap-1">
                            <Zap className="h-3.5 w-3.5 text-yellow-400" /> XP
                          </span>
                          <span className="text-yellow-400 font-bold">+{battleResults.rewards.xp}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground flex items-center gap-1">
                            <Trophy className="h-3.5 w-3.5 text-orange-400" /> Gold
                          </span>
                          <span className="text-orange-400 font-bold">+{battleResults.rewards.gold}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground flex items-center gap-1">
                            <ScrollText className="h-3.5 w-3.5 text-purple-400" /> Gems
                          </span>
                          <span className="text-purple-400 font-bold">+{battleResults.rewards.gems}</span>
                        </div>
                        {battleResults.rewards.items && battleResults.rewards.items.length > 0 && (
                          <div className="pt-2 border-t border-yellow-500/20">
                            <p className="text-xs text-yellow-400/70 mb-1">Bonus Loot:</p>
                            {battleResults.rewards.items.map((item: any, i: number) => (
                              <div key={i} className="flex items-center justify-between text-xs">
                                <span className="text-white">{item.name}</span>
                                <span className="text-purple-400">x{item.quantity || 1}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  <div className="flex gap-3 justify-center">
                    <Button
                      variant="outline"
                      onClick={() => router.push('/bosses')}
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" /> Boss List
                    </Button>
                    <Button
                      className={cn(
                        battleState === 'victory'
                          ? 'bg-yellow-600 hover:bg-yellow-500'
                          : 'bg-red-600 hover:bg-red-500',
                      )}
                      onClick={() => {
                        setBattleState('idle');
                        setBossHp(bossMaxHp);
                        resetBattleState();
                        startBattle();
                      }}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" /> Try Again
                    </Button>
                    {battleState === 'defeat' && (
                      <Button
                        variant="outline"
                        className="border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/10"
                        onClick={() => {
                          if (boss.rewardGold && boss.rewardGold > 0) {
                            toast.error(`Not enough gold! Retry costs ${retryCost} gold.`);
                          } else {
                            setBattleState('idle');
                            setBossHp(bossMaxHp);
                            resetBattleState();
                            startBattle();
                          }
                        }}
                      >
                        <Trophy className="h-4 w-4 mr-2" /> Retry ({retryCost}g)
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {battleLog.length > 0 && (
                <div className="rounded-xl border border-white/5 bg-[#0d0d2b]/80 p-4">
                  <h3 className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                    <ScrollText className="h-3 w-3" />
                    Battle Log
                  </h3>
                  <div className="space-y-0.5 text-xs max-h-32 overflow-y-auto">
                    {battleLog.map((entry) => (
                      <div
                        key={entry.id}
                        className={cn(
                          'py-0.5',
                          entry.type === 'player_attack' && 'text-green-400/80',
                          entry.type === 'boss_attack' && 'text-red-400/80',
                          entry.type === 'combo' && 'text-orange-400/80',
                          entry.type === 'critical' && 'text-yellow-400 font-bold',
                          entry.type === 'ability' && 'text-purple-400/80',
                          entry.type === 'system' && 'text-muted-foreground/60',
                          entry.type === 'heal' && 'text-green-400/80',
                        )}
                      >
                        {entry.text}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </BattleEffectsRenderer>
  );
}
