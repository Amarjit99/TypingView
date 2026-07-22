'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { GameOverlay, GameStats } from './GameOverlay';
import { useAudio } from '@/components/game/GameAudioProvider';
import { Gauge, Zap, Target } from 'lucide-react';

const SAMPLE_TEXTS = [
  'The quick brown fox jumps over the lazy dog near the river bank at sunset.',
  'Programming is the art of telling another human what one wants the computer to do.',
  'In the beginning there was nothing, which exploded into everything we see today.',
  'The best way to predict the future is to invent it. Today is the tomorrow you planned.',
  'Success is not final and failure is not fatal. It is the courage to continue that counts.',
  'The only way to do great work is to love what you do. If you have not found it keep looking.',
  'Life is what happens when you are busy making other plans. Stay focused and keep moving.',
];

const WORLD_RECORD = 185;

interface SpeedRunProps {
  gameId: string;
  duration: number;
  onComplete: (stats: GameStats) => void;
}

export function SpeedRun({ gameId, duration, onComplete }: SpeedRunProps) {
  const [targetText] = useState(() => SAMPLE_TEXTS[Math.floor(Math.random() * SAMPLE_TEXTS.length)]);
  const [typed, setTyped] = useState('');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [personalBest, setPersonalBest] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({ score: 0, wpm: 0, accuracy: 0 });
  const audio = useAudio();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(`speedrun-pb-${gameId}`);
    if (saved) setPersonalBest(parseInt(saved, 10));
  }, [gameId]);

  const calculateWPM = useCallback((text: string, elapsedMs: number) => {
    const minutes = elapsedMs / 60000;
    const words = text.length / 5;
    return minutes > 0 ? Math.round(words / minutes) : 0;
  }, []);

  const calculateAccuracy = useCallback((typed: string, target: string) => {
    if (typed.length === 0) return 100;
    let correct = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === target[i]) correct++;
    }
    return Math.round((correct / typed.length) * 100);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (finished) return;

    const val = e.target.value;
    if (!started && val.length > 0) {
      setStarted(true);
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        const now = Date.now();
        const elapsedMs = now - startTimeRef.current;
        setElapsed(elapsedMs);
        setWpm(calculateWPM(val, elapsedMs));
      }, 100);
    }

    audio.playType();
    setTyped(val);
    setAccuracy(calculateAccuracy(val, targetText));

    if (val.length >= targetText.length) {
      finishGame(val);
    }
  };

  const finishGame = useCallback((finalTyped: string) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setFinished(true);
    const elapsedMs = Date.now() - startTimeRef.current;
    const finalWpm = calculateWPM(finalTyped, elapsedMs);
    const finalAcc = calculateAccuracy(finalTyped, targetText);
    const score = Math.floor(finalWpm * (finalAcc / 100) * 10);

    if (finalWpm > personalBest) {
      setPersonalBest(finalWpm);
      localStorage.setItem(`speedrun-pb-${gameId}`, String(finalWpm));
    }

    audio.playVictory();
    setFinalStats({
      score,
      wpm: finalWpm,
      accuracy: finalAcc,
      xpEarned: Math.floor(score / 5),
      coinsEarned: Math.floor(score / 25),
    });
    setIsVictory(true);
    setShowOverlay(true);
  }, [targetText, personalBest, gameId, calculateWPM, calculateAccuracy, audio]);

  useEffect(() => {
    if (showOverlay) {
      onComplete(finalStats);
    }
  }, [showOverlay, finalStats, onComplete]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const renderText = () => {
    return targetText.split('').map((char, i) => {
      let className = 'text-muted-foreground';
      if (i < typed.length) {
        className = typed[i] === char ? 'text-green-400' : 'text-red-400 bg-red-400/10 rounded';
      } else if (i === typed.length) {
        className = 'bg-white/10 rounded animate-pulse';
      }
      return (
        <span key={i} className={`${className} transition-colors duration-100`}>
          {char}
        </span>
      );
    });
  };

  const progress = targetText.length > 0 ? (typed.length / targetText.length) * 100 : 0;

  return (
    <>
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between w-full px-2">
          <div className="flex items-center gap-1.5">
            <Gauge className="h-4 w-4 text-cyan-400" />
            <span className="text-sm font-medium text-white">Speed Run</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Zap className="h-3 w-3" /> WPM
              </p>
              <p className={`font-bold font-mono ${wpm >= WORLD_RECORD ? 'text-yellow-400' : 'text-cyan-400'}`}>{wpm}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Target className="h-3 w-3" /> Accuracy
              </p>
              <p className={`font-bold font-mono ${accuracy < 90 ? 'text-red-400' : 'text-green-400'}`}>{accuracy}%</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Time</p>
              <p className="font-bold font-mono text-white">{(elapsed / 1000).toFixed(1)}s</p>
            </div>
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${Math.min(progress, 100)}%`,
              background: 'linear-gradient(90deg, #00d4ff, #7c3aed)',
            }}
          />
        </div>

        <div className="w-full rounded-xl border border-white/5 bg-gradient-to-b from-[#0d0d2b] to-[#1a0a2e] p-6 font-mono text-lg leading-relaxed">
          {renderText()}
        </div>

        <div className="w-full relative">
          <textarea
            ref={inputRef}
            value={typed}
            onChange={handleChange}
            disabled={finished}
            autoFocus
            placeholder={finished ? 'Race complete!' : 'Start typing here...'}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-base placeholder:text-muted-foreground focus:outline-none focus:border-cyan-500/50 resize-none h-24 disabled:opacity-50"
          />
        </div>

        <div className="flex items-center gap-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-green-400/20 border border-green-400/40" />
            <span>Correct</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-red-400/20 border border-red-400/40" />
            <span>Wrong</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-white/10 border border-white/20" />
            <span>Remaining</span>
          </div>
        </div>

        <div className="w-full rounded-lg bg-white/5 p-3 text-center">
          <p className="text-xs text-muted-foreground">
            World Record: <span className="text-yellow-400 font-bold">{WORLD_RECORD} WPM</span>
            {personalBest > 0 && (
              <> · Personal Best: <span className="text-cyan-400 font-bold">{personalBest} WPM</span></>
            )}
          </p>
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
