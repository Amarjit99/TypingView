'use client';

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from 'react';
import { UnlockScreen } from './UnlockScreen';
import { AchievementPopup } from './AchievementPopup';
import { LevelUpEffect } from './LevelUpEffect';

interface UnlockItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  type: 'skin' | 'class' | 'battlePass' | 'weapon' | 'title';
  onEquip?: () => void;
  onShare?: () => void;
}

interface AchievementData {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward?: number;
  goldReward?: number;
  rarity?: 'common' | 'rare' | 'epic' | 'legendary';
  onClaim?: () => void;
}

interface LevelUpReward {
  type: 'ability' | 'stat' | 'class' | 'item';
  label: string;
  value?: string;
}

interface QueuedEvent {
  type: 'levelUp' | 'unlock' | 'achievement';
  data: any;
  priority: number;
  id: number;
}

interface FireworksConfig {
  count?: number;
  colors?: string[];
  duration?: number;
  intensity?: number;
}

interface CelebrationContextType {
  showFireworks: (config?: FireworksConfig) => void;
  showUnlock: (item: UnlockItem) => void;
  showAchievement: (achievement: AchievementData) => void;
  showLevelUp: (level: number, rewards?: LevelUpReward[], xpBoost?: number) => void;
  queueCelebration: (type: string, data: any) => void;
}

const CelebrationContext = createContext<CelebrationContextType | null>(null);

let eventIdCounter = 0;

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<QueuedEvent[]>([]);
  const [currentEvent, setCurrentEvent] = useState<QueuedEvent | null>(null);
  const [achievementQueue, setAchievementQueue] = useState<AchievementData[]>([]);
  const processingRef = useRef(false);

  const processQueue = useCallback(() => {
    if (processingRef.current) return;
    if (queue.length === 0) return;

    processingRef.current = true;
    const sorted = [...queue].sort((a, b) => b.priority - a.priority || a.id - b.id);
    const next = sorted[0];
    setQueue((prev) => prev.filter((e) => e.id !== next.id));
    setCurrentEvent(next);
  }, [queue]);

  const handleCurrentDone = useCallback(() => {
    setCurrentEvent(null);
    processingRef.current = false;
    processQueue();
  }, [processQueue]);

  const enqueue = useCallback((type: QueuedEvent['type'], data: any, priority: number) => {
    const id = ++eventIdCounter;
    setQueue((prev) => [...prev, { type, data, priority, id }]);
    if (!processingRef.current) {
      setTimeout(processQueue, 50);
    }
  }, [processQueue]);

  const showFireworks = useCallback((config?: FireworksConfig) => {
    enqueue('achievement', { type: 'fireworks', config }, 0);
  }, [enqueue]);

  const showUnlock = useCallback((item: UnlockItem) => {
    enqueue('unlock', item, 2);
  }, [enqueue]);

  const showAchievement = useCallback((achievement: AchievementData) => {
    enqueue('achievement', achievement, 1);
  }, [enqueue]);

  const showLevelUp = useCallback((level: number, rewards?: LevelUpReward[], xpBoost?: number) => {
    enqueue('levelUp', { level, rewards, xpBoost }, 3);
  }, [enqueue]);

  const queueCelebration = useCallback((type: string, data: any) => {
    switch (type) {
      case 'levelUp':
        showLevelUp(data.level, data.rewards, data.xpBoost);
        break;
      case 'unlock':
        showUnlock(data);
        break;
      case 'achievement':
        showAchievement(data);
        break;
      default:
        break;
    }
  }, [showLevelUp, showUnlock, showAchievement]);

  return (
    <CelebrationContext.Provider value={{ showFireworks, showUnlock, showAchievement, showLevelUp, queueCelebration }}>
      {children}

      {currentEvent?.type === 'levelUp' && (
        <LevelUpEffect
          level={currentEvent.data.level}
          rewards={currentEvent.data.rewards}
          xpBoost={currentEvent.data.xpBoost}
          onContinue={handleCurrentDone}
        />
      )}

      {currentEvent?.type === 'unlock' && (
        <UnlockScreen
          item={currentEvent.data}
          onContinue={handleCurrentDone}
        />
      )}

      {currentEvent?.type === 'achievement' && (
        <AchievementPopup
          queue={achievementQueue}
          onDismiss={(id) => {
            setAchievementQueue((prev) => prev.filter((a) => a.id !== id));
            if (achievementQueue.length <= 1) {
              handleCurrentDone();
            }
          }}
        />
      )}

      {currentEvent?.type === 'achievement' && currentEvent.data.type !== 'fireworks' && (
        <AchievementAdder
          achievement={currentEvent.data}
          onAdd={() => {
            setAchievementQueue((prev) => [...prev, currentEvent.data]);
          }}
        />
      )}
    </CelebrationContext.Provider>
  );
}

function AchievementAdder({ achievement, onAdd }: { achievement: AchievementData; onAdd: () => void }) {
  const addedRef = useRef(false);
  if (!addedRef.current) {
    addedRef.current = true;
    setTimeout(onAdd, 0);
  }
  return null;
}

export function useCelebration(): CelebrationContextType {
  const ctx = useContext(CelebrationContext);
  if (!ctx) {
    throw new Error('useCelebration must be used within a CelebrationProvider');
  }
  return ctx;
}
