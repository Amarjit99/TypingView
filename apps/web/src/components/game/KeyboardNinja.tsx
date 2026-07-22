'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { GameOverlay, GameStats } from './GameOverlay';
import { useAudio } from '@/components/game/GameAudioProvider';

interface Target {
  id: number;
  letter: string;
  x: number;
  y: number;
  special: 'normal' | 'star' | 'skull';
  active: boolean;
  hit: boolean;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

interface KeyboardNinjaProps {
  gameId: string;
  duration: number;
  onComplete: (stats: GameStats) => void;
}

export function KeyboardNinja({ gameId, duration, onComplete }: KeyboardNinjaProps) {
  const [targets, setTargets] = useState<Target[]>([]);
  const [currentTarget, setCurrentTarget] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({ score: 0, wpm: 0, accuracy: 0 });
  const [correctCount, setCorrectCount] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [flashTarget, setFlashTarget] = useState<number | null>(null);
  const audio = useAudio();
  const containerRef = useRef<HTMLDivElement>(null);
  const targetsRef = useRef<Target[]>([]);
  const gameStateRef = useRef({ score: 0, lives: 3, timeLeft: duration });
  const targetIdRef = useRef(0);

  useEffect(() => {
    gameStateRef.current = { score, lives, timeLeft };
  }, [score, lives, timeLeft]);

  const spawnTarget = useCallback(() => {
    const specialRoll = Math.random();
    let special: Target['special'] = 'normal';
    if (specialRoll < 0.1) special = 'star';
    else if (specialRoll < 0.15) special = 'skull';

    const letter = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    const id = ++targetIdRef.current;
    const container = containerRef.current;
    const maxX = container ? container.offsetWidth - 60 : 400;
    const maxY = container ? container.offsetHeight - 60 : 300;

    const target: Target = {
      id,
      letter,
      x: 30 + Math.random() * (maxX - 30),
      y: 30 + Math.random() * (maxY - 30),
      special,
      active: true,
      hit: false,
    };
    targetsRef.current = [...targetsRef.current, target];
    setTargets([...targetsRef.current]);
  }, []);

  const endGame = useCallback((victory: boolean) => {
    const wpm = totalKeystrokes > 0 ? Math.floor((correctCount / 5) / ((duration - gameStateRef.current.timeLeft) / 60)) : 0;
    const accuracy = totalKeystrokes > 0 ? Math.round((correctCount / totalKeystrokes) * 100) : 100;
    setFinalStats({
      score: gameStateRef.current.score,
      wpm: Math.max(0, wpm),
      accuracy,
      combo: maxCombo,
      xpEarned: Math.floor(gameStateRef.current.score / 10),
      coinsEarned: Math.floor(gameStateRef.current.score / 50),
    });
    setIsVictory(victory);
    setShowOverlay(true);
  }, [correctCount, totalKeystrokes, duration, maxCombo]);

  useEffect(() => {
    if (showOverlay) {
      onComplete(finalStats);
    }
  }, [showOverlay, finalStats, onComplete]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          endGame(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [endGame]);

  useEffect(() => {
    const interval = setInterval(spawnTarget, 1500);
    return () => clearInterval(interval);
  }, [spawnTarget]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showOverlay) return;
      const key = e.key.toUpperCase();
      if (key.length !== 1 || !ALPHABET.includes(key)) return;

      setTotalKeystrokes((k) => k + 1);

      const sortedTargets = [...targetsRef.current].sort((a, b) => a.id - b.id);
      const match = sortedTargets.find((t) => t.letter === key && t.active);

      if (match) {
        audio.playCorrect();
        setCorrectCount((c) => c + 1);

        if (match.special === 'star') {
          setScore((s) => s + 50);
          audio.playPowerUp();
        } else if (match.special === 'skull') {
          setLives((l) => {
            const newL = l - 1;
            if (newL <= 0) endGame(false);
            return Math.max(0, newL);
          });
          audio.playWrong();
        } else {
          setCombo((c) => {
            const newCombo = c + 1;
            setMaxCombo((mc) => Math.max(mc, newCombo));
            const multiplier = Math.min(newCombo, 8);
            setScore((s) => s + 10 * multiplier);
            return newCombo;
          });
        }

        targetsRef.current = targetsRef.current.map((t) =>
          t.id === match.id ? { ...t, active: false, hit: true } : t,
        );
        setTargets([...targetsRef.current]);
        setFlashTarget(match.id);
        setTimeout(() => setFlashTarget(null), 200);

        setTimeout(() => {
          targetsRef.current = targetsRef.current.filter((t) => t.id !== match.id);
          setTargets([...targetsRef.current]);
        }, 300);
      } else {
        audio.playWrong();
        setCombo(0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [audio, endGame, showOverlay]);

  const getSpecialStyle = (special: Target['special'], active: boolean) => {
    if (!active) return 'opacity-30 scale-50';
    switch (special) {
      case 'star':
        return 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400 shadow-[0_0_20px_rgba(255,215,0,0.4)] animate-pulse';
      case 'skull':
        return 'bg-red-500/20 border-red-500/40 text-red-400 shadow-[0_0_20px_rgba(255,51,102,0.4)] animate-pulse';
      default:
        return 'bg-white/5 border-white/10 text-white';
    }
  };

  return (
    <>
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between w-full px-2">
          <div className="flex gap-1">
            {Array.from({ length: 3 }, (_, i) => (
              <span
                key={i}
                className={`text-2xl transition-all ${i < lives ? 'opacity-100 scale-100' : 'opacity-30 scale-75 grayscale'}`}
              >
                ❤️
              </span>
            ))}
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Score</p>
              <p className="font-bold text-yellow-400 font-mono">{score}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Combo</p>
              <p className={`font-bold font-mono ${combo > 3 ? 'text-purple-400' : combo > 0 ? 'text-cyan-400' : 'text-white'}`}>
                x{Math.min(combo, 8)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Time</p>
              <p className={`font-bold font-mono ${timeLeft <= 10 ? 'text-red-400' : 'text-white'}`}>{timeLeft}s</p>
            </div>
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative w-full h-[420px] rounded-xl border border-white/5 bg-gradient-to-b from-[#1a0a0a] to-[#1a0a2e] overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,51,102,0.03),transparent_70%)]" />

          {targets.map((target) => (
            <div
              key={target.id}
              className={`absolute w-12 h-12 rounded-full flex items-center justify-center font-mono text-lg font-bold border-2 transition-all duration-200 ${getSpecialStyle(target.special, target.active)} ${
                flashTarget === target.id ? 'scale-150 opacity-0' : ''
              }`}
              style={{ left: target.x, top: target.y }}
            >
              {target.special === 'star' ? '⭐' : target.special === 'skull' ? '💀' : target.letter}
            </div>
          ))}

          {targets.filter((t) => t.active).length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-muted-foreground text-sm">Press the matching letters!</p>
            </div>
          )}
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Type the letters as they appear on screen
        </div>
      </div>

      <GameOverlay
        isOpen={showOverlay}
        isVictory={isVictory}
        stats={finalStats}
        onRestart={() => window.location.reload()}
        onExit={() => (window.location.href = '/mini-games')}
      />
    </>
  );
}
