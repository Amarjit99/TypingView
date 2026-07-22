'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { GameOverlay, GameStats } from './GameOverlay';
import { useAudio } from '@/components/game/GameAudioProvider';

interface FallingLetter {
  id: number;
  char: string;
  x: number;
  y: number;
  speed: number;
  special: 'normal' | 'golden' | 'red' | 'green';
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

interface LetterRainProps {
  gameId: string;
  duration: number;
  onComplete: (stats: GameStats) => void;
}

export function LetterRain({ gameId, duration, onComplete }: LetterRainProps) {
  const [letters, setLetters] = useState<FallingLetter[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [missedCount, setMissedCount] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({ score: 0, wpm: 0, accuracy: 0 });
  const [correctCount, setCorrectCount] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [flashEffect, setFlashEffect] = useState<string | null>(null);
  const audio = useAudio();
  const containerRef = useRef<HTMLDivElement>(null);
  const lettersRef = useRef<FallingLetter[]>([]);
  const lastFrameRef = useRef(0);
  const letterIdRef = useRef(0);
  const gameStateRef = useRef({ score: 0, lives: 3, timeLeft: duration });
  const spawnRateRef = useRef(1000);

  useEffect(() => {
    gameStateRef.current = { score, lives, timeLeft };
  }, [score, lives, timeLeft]);

  const spawnLetter = useCallback(() => {
    const specialRoll = Math.random();
    let special: FallingLetter['special'] = 'normal';
    if (specialRoll < 0.08) special = 'golden';
    else if (specialRoll < 0.12) special = 'red';
    else if (specialRoll < 0.16) special = 'green';

    const char = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    const id = ++letterIdRef.current;
    const container = containerRef.current;
    const maxX = container ? container.offsetWidth - 40 : 500;

    const letter: FallingLetter = {
      id,
      char,
      x: 20 + Math.random() * (maxX - 20),
      y: -20,
      speed: 0.8 + Math.random() * 1.2,
      special,
    };
    lettersRef.current = [...lettersRef.current, letter];
    setLetters([...lettersRef.current]);
  }, []);

  const endGame = useCallback((victory: boolean) => {
    const wpm = totalKeystrokes > 0 ? Math.floor((correctCount / 5) / ((duration - gameStateRef.current.timeLeft) / 60)) : 0;
    const accuracy = totalKeystrokes > 0 ? Math.round((correctCount / totalKeystrokes) * 100) : 100;
    setFinalStats({
      score: gameStateRef.current.score,
      wpm: Math.max(0, wpm),
      accuracy,
      xpEarned: Math.floor(gameStateRef.current.score / 10),
      coinsEarned: Math.floor(gameStateRef.current.score / 50),
    });
    setIsVictory(victory);
    setShowOverlay(true);
  }, [correctCount, totalKeystrokes, duration]);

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
    const interval = setInterval(() => {
      spawnLetter();
      spawnRateRef.current = Math.max(300, spawnRateRef.current - 5);
    }, spawnRateRef.current);
    return () => clearInterval(interval);
  }, [spawnLetter]);

  useEffect(() => {
    let animFrame: number;
    const tick = (timestamp: number) => {
      if (!lastFrameRef.current) lastFrameRef.current = timestamp;
      const delta = (timestamp - lastFrameRef.current) / 16.67;
      lastFrameRef.current = timestamp;

      const gs = gameStateRef.current;
      if (gs.lives <= 0 || gs.timeLeft <= 0) return;

      let missed = false;
      lettersRef.current = lettersRef.current
        .map((l) => ({ ...l, y: l.y + l.speed * delta }))
        .filter((l) => {
          if (l.y > 420) {
            if (l.special !== 'red') {
              missed = true;
            }
            return false;
          }
          return true;
        });

      if (missed) {
        gameStateRef.current.lives -= 0.5;
        setLives(Math.max(0, gameStateRef.current.lives));
        setMissedCount((mc) => mc + 1);
        audio.playWrong();
        if (gameStateRef.current.lives <= 0) {
          endGame(false);
          return;
        }
      }

      setLetters([...lettersRef.current]);
      animFrame = requestAnimationFrame(tick);
    };
    animFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrame);
  }, [audio, endGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showOverlay) return;
      const key = e.key.toUpperCase();
      if (key.length !== 1 || !ALPHABET.includes(key)) return;

      setTotalKeystrokes((k) => k + 1);

      const match = lettersRef.current.find((l) => l.char === key);
      if (match) {
        setCorrectCount((c) => c + 1);

        if (match.special === 'golden') {
          audio.playPowerUp();
          setScore((s) => s + 30);
          setFlashEffect('golden');
        } else if (match.special === 'green') {
          audio.playCorrect();
          setLives((l) => Math.min(3, l + 0.5));
          setScore((s) => s + 10);
          setFlashEffect('green');
        } else {
          audio.playCorrect();
          setScore((s) => s + 10);
          setFlashEffect('normal');
        }

        setTimeout(() => setFlashEffect(null), 150);

        lettersRef.current = lettersRef.current.filter((l) => l.id !== match.id);
        setLetters([...lettersRef.current]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [audio, showOverlay]);

  const getLetterStyle = (letter: FallingLetter) => {
    switch (letter.special) {
      case 'golden':
        return 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400 shadow-[0_0_15px_rgba(255,215,0,0.4)]';
      case 'red':
        return 'bg-red-500/20 border-red-500/40 text-red-400 shadow-[0_0_15px_rgba(255,51,102,0.4)]';
      case 'green':
        return 'bg-green-500/20 border-green-500/40 text-green-400 shadow-[0_0_15px_rgba(34,255,102,0.4)]';
      default:
        return 'bg-white/5 border-white/10 text-white';
    }
  };

  const hearts = Array.from({ length: 3 }, (_, i) => i < Math.ceil(lives));

  return (
    <>
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between w-full px-2">
          <div className="flex gap-1">
            {hearts.map((alive, i) => (
              <span
                key={i}
                className={`text-2xl transition-all ${alive ? 'opacity-100 scale-100' : 'opacity-30 scale-75 grayscale'}`}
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
              <p className="text-xs text-muted-foreground">Missed</p>
              <p className={`font-bold font-mono ${missedCount > 7 ? 'text-red-400' : 'text-white'}`}>{missedCount}/10</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Time</p>
              <p className={`font-bold font-mono ${timeLeft <= 10 ? 'text-red-400' : 'text-white'}`}>{timeLeft}s</p>
            </div>
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${(lives / 3) * 100}%`,
              background: lives > 2 ? '#22ff66' : lives > 1 ? '#ffaa00' : '#ff3366',
            }}
          />
        </div>

        <div
          ref={containerRef}
          className="relative w-full h-[420px] rounded-xl border border-white/5 bg-gradient-to-b from-[#0d0d2b] to-[#1a0a2e] overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.03),transparent_70%)]" />

          {flashEffect && (
            <div
              className={`absolute inset-0 pointer-events-none z-20 transition-opacity duration-150 ${
                flashEffect === 'golden' ? 'bg-yellow-400/5' : flashEffect === 'green' ? 'bg-green-400/5' : 'bg-cyan-400/5'
              }`}
            />
          )}

          {letters.map((letter) => (
            <div
              key={letter.id}
              className={`absolute w-10 h-10 rounded-lg flex items-center justify-center font-mono text-base font-bold border transition-all ${getLetterStyle(letter)}`}
              style={{ left: letter.x, top: letter.y }}
            >
              {letter.special === 'golden' ? '✦' : letter.special === 'red' ? '⚠' : letter.special === 'green' ? '♥' : letter.char}
            </div>
          ))}

          {letters.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-muted-foreground text-sm">Type letters to destroy them!</p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-yellow-400/20 border border-yellow-400/40" />
            <span>Golden (+30)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-green-400/20 border border-green-400/40" />
            <span>Heal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-red-400/20 border border-red-400/40" />
            <span>Don&apos;t type!</span>
          </div>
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
