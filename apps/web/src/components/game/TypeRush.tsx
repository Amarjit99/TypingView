'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { GameOverlay, GameStats } from './GameOverlay';
import { useAudio } from '@/components/game/GameAudioProvider';

interface RushWord {
  id: number;
  text: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  special: 'normal' | 'bomb' | 'golden' | 'freeze';
  life: number;
  opacity: number;
}

const WORD_LIST = [
  'keyboard', 'typing', 'speed', 'accuracy', 'combo', 'ninja', 'blade',
  'thunder', 'storm', 'blaze', 'crystal', 'shadow', 'phantom', 'strike',
  'fury', 'swift', 'brave', 'power', 'light', 'flash', 'stone', 'flame',
];

const SPECIAL_WORDS = ['BOMB', 'GOLDEN', 'FREEZE'];

const GAME_WIDTH = 600;
const GAME_HEIGHT = 400;

interface TypeRushProps {
  gameId: string;
  duration: number;
  onComplete: (stats: GameStats) => void;
}

export function TypeRush({ gameId, duration, onComplete }: TypeRushProps) {
  const [words, setWords] = useState<RushWord[]>([]);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [isFrozen, setIsFrozen] = useState(false);
  const [goldenTimer, setGoldenTimer] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({ score: 0, wpm: 0, accuracy: 0 });
  const [typedCount, setTypedCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [comboBounce, setComboBounce] = useState(false);
  const [slicedWord, setSlicedWord] = useState<{ id: number; text: string; x: number; y: number } | null>(null);
  const audio = useAudio();
  const wordIdRef = useRef(0);
  const wordsRef = useRef<RushWord[]>([]);
  const gameStateRef = useRef({ score: 0, lives: 3, frozen: false, golden: false, timeLeft: duration });
  const lastFrameRef = useRef(0);
  const spawnIntervalRef = useRef(1500);

  useEffect(() => {
    gameStateRef.current = { score, lives, frozen: isFrozen, golden: goldenTimer > 0, timeLeft };
  }, [score, lives, isFrozen, goldenTimer, timeLeft]);

  const spawnWord = useCallback(() => {
    const isSpecial = Math.random() < 0.18;
    let text = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
    let special: RushWord['special'] = 'normal';
    if (isSpecial) {
      const specials: RushWord['special'][] = ['bomb', 'golden', 'freeze'];
      special = specials[Math.floor(Math.random() * specials.length)];
      text = special.toUpperCase();
    }
    const id = ++wordIdRef.current;
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.5 + Math.random() * 1;
    const newWord: RushWord = {
      id,
      text: text.toUpperCase(),
      x: 30 + Math.random() * (GAME_WIDTH - 120),
      y: 30 + Math.random() * (GAME_HEIGHT - 60),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      special,
      life: 1,
      opacity: 1,
    };
    wordsRef.current = [...wordsRef.current, newWord];
    setWords([...wordsRef.current]);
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
    const interval = setInterval(() => {
      spawnWord();
      spawnIntervalRef.current = Math.max(500, spawnIntervalRef.current - 10);
    }, spawnIntervalRef.current);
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

      const speedMult = gs.frozen ? 0.1 : 1;

      wordsRef.current = wordsRef.current
        .map((w) => ({
          ...w,
          x: w.x + w.vx * delta * speedMult,
          y: w.y + w.vy * delta * speedMult,
          life: w.life - 0.003 * delta,
        }))
        .filter((w) => {
          if (w.x < -80) return false;
          if (w.x > GAME_WIDTH + 80) return false;
          if (w.y < -80) return false;
          if (w.y > GAME_HEIGHT + 80) return false;
          if (w.life <= 0) return false;
          return true;
        })
        .map((w) => ({
          ...w,
          x: Math.max(5, Math.min(GAME_WIDTH - 65, w.x)),
          y: Math.max(5, Math.min(GAME_HEIGHT - 25, w.y)),
          vx: w.x <= 5 || w.x >= GAME_WIDTH - 65 ? -w.vx : w.vx,
          vy: w.y <= 5 || w.y >= GAME_HEIGHT - 25 ? -w.vy : w.vy,
        }));

      setWords([...wordsRef.current]);
      animFrame = requestAnimationFrame(tick);
    };
    animFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrame);
  }, []);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase();
    setInput(e.target.value);
    setTotalKeystrokes((k) => k + 1);

    if (val.length === 0) return;

    const match = wordsRef.current.find((w) => w.text === val);
    if (match) {
      setCorrectCount((c) => c + 1);
      setTypedCount((t) => t + 1);
      setInput('');

      if (match.special === 'bomb') {
        audio.playWrong();
        setLives((l) => {
          const newL = l - 2;
          if (newL <= 0) endGame(false);
          return Math.max(0, newL);
        });
        setCombo(0);
        wordsRef.current = wordsRef.current.filter((w) => w.id !== match.id);
        setWords([...wordsRef.current]);
        setSlicedWord({ id: match.id, text: match.text, x: match.x, y: match.y });
        setTimeout(() => setSlicedWord(null), 300);
        return;
      }

      if (match.special === 'golden') {
        setGoldenTimer(5);
        setTimeout(() => setGoldenTimer(0), 5000);
        audio.playPowerUp();
      }

      if (match.special === 'freeze') {
        setIsFrozen(true);
        setTimeout(() => setIsFrozen(false), 3000);
        audio.playPowerUp();
      }

      const multiplier = goldenTimer > 0 ? 2 : 1;
      setCombo((c) => {
        const newCombo = c + 1;
        setMaxCombo((mc) => Math.max(mc, newCombo));
        const comboMult = Math.min(newCombo, 8);
        setScore((s) => s + 10 * comboMult * multiplier);
        setComboBounce(true);
        setTimeout(() => setComboBounce(false), 200);
        return newCombo;
      });

      audio.playCorrect();
      wordsRef.current = wordsRef.current.filter((w) => w.id !== match.id);
      setWords([...wordsRef.current]);
      setSlicedWord({ id: match.id, text: match.text, x: match.x, y: match.y });
      setTimeout(() => setSlicedWord(null), 300);
    }
  };

  const getWordStyle = (word: RushWord) => {
    const base = 'absolute px-3 py-1.5 rounded-lg font-mono text-sm font-bold border transition-all duration-150';
    switch (word.special) {
      case 'bomb':
        return `${base} bg-red-500/20 border-red-500/40 text-red-400 shadow-[0_0_20px_rgba(255,51,102,0.4)]`;
      case 'golden':
        return `${base} bg-yellow-500/20 border-yellow-500/40 text-yellow-400 shadow-[0_0_20px_rgba(255,215,0,0.4)]`;
      case 'freeze':
        return `${base} bg-blue-500/20 border-blue-500/40 text-blue-400 shadow-[0_0_20px_rgba(0,150,255,0.4)]`;
      default:
        return `${base} bg-white/5 border-white/10 text-white`;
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
              <p className={`font-bold font-mono ${goldenTimer > 0 ? 'text-yellow-400 animate-pulse' : 'text-yellow-400'}`}>
                {goldenTimer > 0 ? 'x2 ' : ''}{score}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Combo</p>
              <p className={`font-bold font-mono transition-all ${comboBounce ? 'scale-125' : 'scale-100'} ${combo > 5 ? 'text-purple-400' : combo > 2 ? 'text-cyan-400' : 'text-white'}`}>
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
          className="relative w-full h-[420px] rounded-xl border border-white/5 bg-gradient-to-b from-[#0d0d2b] to-[#1a0a2e] overflow-hidden"
          style={{ maxWidth: GAME_WIDTH }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,215,0,0.03),transparent_70%)]" />

          {isFrozen && (
            <div className="absolute inset-0 bg-blue-500/5 border-2 border-blue-400/20 rounded-xl z-10 pointer-events-none">
              <p className="absolute top-2 left-1/2 -translate-x-1/2 text-blue-400 text-xs font-bold pixel-text">FROZEN</p>
            </div>
          )}

          {goldenTimer > 0 && (
            <div className="absolute top-2 right-2 z-10 bg-yellow-500/20 border border-yellow-500/40 rounded-lg px-2 py-1 text-yellow-400 text-xs font-bold">
              GOLDEN {goldenTimer}s
            </div>
          )}

          {words.map((word) => (
            <div
              key={word.id}
              className={getWordStyle(word)}
              style={{
                left: word.x,
                top: word.y,
                opacity: word.life < 0.3 ? word.life / 0.3 : 1,
              }}
            >
              {word.special === 'bomb' ? '💣 ' : word.special === 'golden' ? '💰 ' : word.special === 'freeze' ? '❄️ ' : ''}
              {word.text}
            </div>
          ))}

          {slicedWord && (
            <div
              className="absolute pointer-events-none z-20"
              style={{ left: slicedWord.x, top: slicedWord.y }}
            >
              <div className="animate-ping text-lg font-bold text-white opacity-50">
                {slicedWord.text.split('').map((c, i) => (
                  <span
                    key={i}
                    className="inline-block"
                    style={{
                      animation: `slice-${i} 0.3s ease-out forwards`,
                      transform: `rotate(${(i - slicedWord.text.length / 2) * 15}deg)`,
                    }}
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {words.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-muted-foreground text-sm">Type words to slice them!</p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-500/60" /> Bomb (lose 2)</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-yellow-500/60" /> Golden (x2)</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-blue-500/60" /> Freeze</span>
        </div>

        <div className="w-full max-w-md">
          <input
            type="text"
            value={input}
            onChange={handleInput}
            autoFocus
            placeholder="Type to slice..."
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-lg text-center placeholder:text-muted-foreground focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20"
          />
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
