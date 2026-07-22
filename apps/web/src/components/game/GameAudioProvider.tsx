'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useGameAudio } from '@/hooks/useGameAudio';

type GameAudioContextType = ReturnType<typeof useGameAudio>;

const GameAudioContext = createContext<GameAudioContextType | null>(null);

export function GameAudioProvider({ children }: { children: ReactNode }) {
  const audio = useGameAudio();
  return (
    <GameAudioContext.Provider value={audio}>
      {children}
    </GameAudioContext.Provider>
  );
}

export function useAudio(): GameAudioContextType {
  const ctx = useContext(GameAudioContext);
  if (!ctx) {
    throw new Error('useAudio must be used within a GameAudioProvider');
  }
  return ctx;
}
