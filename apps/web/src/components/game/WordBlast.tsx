'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { GameOverlay, GameStats } from './GameOverlay';
import { useAudio } from '@/components/game/GameAudioProvider';

interface FallingWord {
  id: number;
  text: string;
  x: number;
  y: number;
  speed: number;
  special: 'normal' | 'gold' | 'frozen' | 'bomb';
  typed: number;
}

const WORD_LIST = [
  'keyboard', 'typing', 'speed', 'accuracy', 'combo', 'blaster', 'quest',
  'adventure', 'battle', 'castle', 'dragon', 'engine', 'falcon', 'galaxy',
  'helmet', 'island', 'jungle', 'knight', 'laser', 'master', 'ninja',
  'oracle', 'pixel', 'quantum', 'ranger', 'shadow', 'titan', 'ultra',
  'vortex', 'wizard', 'xenon', 'yellow', 'zenith', 'alpha', 'bravo',
  'cipher', 'delta', 'echo', 'fury', 'gamma', 'hazard', 'inferno',
];

const SPECIAL_WORDS = ['GOLD', 'FROZEN', 'BOMB'];

interface WordBlastProps {
  gameId: string;
  duration: number;
  onComplete: (stats: GameStats) => void;
}

export function WordBlast({ gameId, duration, onComplete }: WordBlastProps) {
  const [words, setWords] = useState<FallingWord[]>([]);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isFrozen, setIsFrozen] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({ score: 0, wpm: 0, accuracy: 0 });
  const [typedCount, setTypedCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const audio = useAudio();
  const containerRef = useRef<HTMLDivElement>(null);
  const wordIdRef = useRef(0);
  const lastFrameRef = useRef(0);
  const wordsRef = useRef<FallingWord[]>([]);
  const gameStateRef = useRef({ score: 0, lives: 3, frozen: false, timeLeft: duration });

  useEffect(() => {
    gameStateRef.current = { score, lives, frozen: isFrozen, timeLeft };
  }, [score, lives, isFrozen, timeLeft]);

  const spawnWord = useCallback(() => {
    const isSpecial = Math.random() < 0.15;
    let text = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
    let special: FallingWord['special'] = 'normal';
    if (isSpecial) {
      const specials: FallingWord['special'][] = ['gold', 'frozen', 'bomb'];
      special = specials[Math.floor(Math.random() * specials.length)];
      text = special === 'gold' ? 'GOLD' : special === 'frozen' ? 'FROZEN' : 'BOMB';
    }
    const id = ++wordIdRef.current;
    const newWord: FallingWord = {
      id,
      text: text.toUpperCase(),
      x: 40 + Math.random() * 500,
      y: -30,
      speed: 0.6 + Math.random() * 0.8,
      special,
      typed: 0,
    };
    wordsRef.current = [...wordsRef.current, newWord];
    setWords([...wordsRef.current]);
  }, []);

  const destroyVisible = useCallback(() => {
    audio.playPowerUp();
    wordsRef.current = [];
    setWords([]);
    setScore((s) => s + 100);
  }, [audio]);

  const endGame = useCallback((victory: boolean) => {
    const wpm = gameStateRef.current.score > 0 ? Math.floor((typedCount / 5) / ((duration - gameStateRef.current.timeLeft) / 60)) : 0;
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
  }, [typedCount, correctCount, totalKeystrokes, duration]);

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
    const interval = setInterval(spawnWord, 1200);
    return () => clearInterval(interval);
  }, [spawnWord]);

  useEffect(() => {
    let animFrame: number;
    const tick = (timestamp: number) => {
      if (!lastFrameRef.current) lastFrameRef.current = timestamp;
      const delta = (timestamp - lastFrameRef.current) / 16.67;
      lastFrameRef.current = timestamp;

      const gs = gameStateRef.current;
      if (gs.lives <= 0 || gs.timeLeft <= 0) return;

      const speedMult = gs.frozen ? 0.3 : 1;
      let hitBottom = false;

      wordsRef.current = wordsRef.current
        .map((w) => ({ ...w, y: w.y + w.speed * delta * speedMult }))
        .filter((w) => {
          if (w.y > 420) {
            hitBottom = true;
            return false;
          }
          return true;
        });

      if (hitBottom) {
        gameStateRef.current.lives -= 1;
        setLives(gameStateRef.current.lives);
        audio.playWrong();
        if (gameStateRef.current.lives <= 0) {
          endGame(false);
          return;
        }
      }

      setWords([...wordsRef.current]);
      animFrame = requestAnimationFrame(tick);
    };
    animFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrame);
  }, [audio, endGame]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase();
    setInput(e.target.value);
    setTotalKeystrokes((k) => k + 1);

    if (val.length === 0) return;

    const match = wordsRef.current.find((w) => w.text === val);
    if (match) {
      audio.playCorrect();
      setCorrectCount((c) => c + 1);
      setTypedCount((t) => t + 1);

      if (match.special === 'gold') {
        setScore((s) => s + 50);
        audio.playPowerUp();
      } else if (match.special === 'frozen') {
        setIsFrozen(true);
        setTimeout(() => setIsFrozen(false), 5000);
        setScore((s) => s + 25);
      } else if (match.special === 'bomb') {
        destroyVisible();
        return;
      } else {
        setScore((s) => s + 10);
      }

      wordsRef.current = wordsRef.current.filter((w) => w.id !== match.id);
      setWords([...wordsRef.current]);
      setInput('');
    }
  };

  const hearts = Array.from({ length: 3 }, (_, i) => i < lives);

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
              <p className="text-xs text-muted-foreground">Time</p>
              <p className={`font-bold font-mono ${timeLeft <= 10 ? 'text-red-400' : 'text-white'}`}>{timeLeft}s</p>
            </div>
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative w-full h-[420px] rounded-xl border border-white/5 bg-gradient-to-b from-[#0d0d2b] to-[#1a0a2e] overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,212,255,0.03),transparent_70%)]" />

          {isFrozen && (
            <div className="absolute inset-0 bg-blue-500/5 border-2 border-blue-400/20 rounded-xl z-10 pointer-events-none">
              <p className="absolute top-2 left-1/2 -translate-x-1/2 text-blue-400 text-xs font-bold pixel-text">FROZEN</p>
            </div>
          )}

          {words.map((word) => (
            <div
              key={word.id}
              className="absolute transition-none"
              style={{ left: word.x, top: word.y }}
            >
              <span
                className={`px-3 py-1.5 rounded-lg font-mono text-sm font-bold border ${
                  word.special === 'gold'
                    ? 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400 shadow-[0_0_15px_rgba(255,215,0,0.3)]'
                    : word.special === 'frozen'
                    ? 'bg-blue-500/20 border-blue-500/40 text-blue-400 shadow-[0_0_15px_rgba(0,150,255,0.3)]'
                    : word.special === 'bomb'
                    ? 'bg-red-500/20 border-red-500/40 text-red-400 shadow-[0_0_15px_rgba(255,51,102,0.3)]'
                    : 'bg-white/5 border-white/10 text-white'
                }`}
              >
                {word.special === 'gold' ? '💰 ' : word.special === 'frozen' ? '❄️ ' : word.special === 'bomb' ? '💣 ' : ''}
                {word.text}
              </span>
            </div>
          ))}

          {words.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-muted-foreground text-sm">Type the words before they fall!</p>
            </div>
          )}
        </div>

        <div className="w-full max-w-md">
          <input
            type="text"
            value={input}
            onChange={handleInput}
            autoFocus
            placeholder="Type here..."
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-lg text-center placeholder:text-muted-foreground focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20"
          />
        </div>
      </div>

      <GameOverlay
        isOpen={showOverlay}
        isVictory={isVictory}
        stats={finalStats}
        onRestart={() => window.location.reload()}
        onExit={() => window.location.href = '/mini-games'}
      />
    </>
  );
}
