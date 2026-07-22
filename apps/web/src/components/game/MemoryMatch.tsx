'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { GameOverlay, GameStats } from './GameOverlay';
import { useAudio } from '@/components/game/GameAudioProvider';

interface Card {
  id: number;
  word: string;
  flipped: boolean;
  matched: boolean;
}

const WORD_PAIRS = [
  'apple', 'house', 'stone', 'flame', 'crane',
  'beach', 'dream', 'tiger', 'cloud', 'dance',
  'eagle', 'faith', 'globe', 'heart', 'ivory',
  'jolly', 'knife', 'lemon', 'mouse', 'noble',
  'ocean', 'peace', 'queen', 'robot', 'sword',
  'table', 'umbra', 'voice', 'water', 'yacht',
];

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

interface MemoryMatchProps {
  gameId: string;
  duration: number;
  onComplete: (stats: GameStats) => void;
}

export function MemoryMatch({ gameId, duration, onComplete }: MemoryMatchProps) {
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedCards, setFlippedCards] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [totalPairs] = useState(8);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [typedInput, setTypedInput] = useState('');
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({ score: 0, wpm: 0, accuracy: 0 });
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [wrongMatchPenalty, setWrongMatchPenalty] = useState(0);
  const [hintText, setHintText] = useState('Type a word to flip a card');
  const audio = useAudio();
  const cardsRef = useRef<Card[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const isProcessingRef = useRef(false);

  useEffect(() => {
    const selected = shuffleArray(WORD_PAIRS).slice(0, totalPairs);
    const cardPairs: Card[] = shuffleArray(
      selected.flatMap((word, i) => [
        { id: i * 2, word, flipped: false, matched: false },
        { id: i * 2 + 1, word, flipped: false, matched: false },
      ]),
    );
    cardsRef.current = cardPairs;
    setCards(cardPairs);
  }, [totalPairs]);

  const endGame = useCallback((victory: boolean) => {
    const accuracy = totalKeystrokes > 0 ? Math.round((correctKeystrokes / totalKeystrokes) * 100) : 100;
    const finalScore = Math.max(0, score);
    setFinalStats({
      score: finalScore,
      wpm: 0,
      accuracy,
      xpEarned: Math.floor(finalScore / 10),
      coinsEarned: Math.floor(finalScore / 50),
    });
    setIsVictory(victory);
    setShowOverlay(true);
  }, [score, totalKeystrokes, correctKeystrokes]);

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
          endGame(matchedPairs >= totalPairs);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [endGame, matchedPairs, totalPairs]);

  useEffect(() => {
    if (matchedPairs >= totalPairs && totalPairs > 0) {
      endGame(true);
    }
  }, [matchedPairs, totalPairs, endGame]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTypedInput(val);
    setTotalKeystrokes((k) => k + 1);

    const trimmed = val.trim().toLowerCase();
    if (trimmed.length === 0) return;

    const currentCards = cardsRef.current;
    const matchCard = currentCards.find(
      (c) => c.word === trimmed && !c.flipped && !c.matched,
    );

    if (matchCard) {
      setCorrectKeystrokes((k) => k + 1);
      audio.playCorrect();

      const flipped = [matchCard.id];
      cardsRef.current = currentCards.map((c) =>
        c.id === matchCard.id ? { ...c, flipped: true } : c,
      );
      setCards([...cardsRef.current]);
      setFlippedCards((prev) => {
        const newFlipped = [...prev, matchCard.id];

        if (newFlipped.length === 2) {
          const [firstId, secondId] = newFlipped;
          const first = cardsRef.current.find((c) => c.id === firstId);
          const second = cardsRef.current.find((c) => c.id === secondId);

          if (first && second && first.word === second.word) {
            cardsRef.current = cardsRef.current.map((c) =>
              c.id === firstId || c.id === secondId ? { ...c, matched: true } : c,
            );
            setCards([...cardsRef.current]);
            setMatchedPairs((p) => p + 1);
            setScore((s) => s + 100);
            setTimeLeft((t) => t + 5);
            setHintText('Match found! +5 seconds');
            setFlippedCards([]);
            audio.playPowerUp();
          } else {
            setScore((s) => s - 20);
            setWrongMatchPenalty((p) => p + 1);
            setTimeLeft((t) => Math.max(1, t - 3));
            setHintText('Wrong match! -3 seconds');
            setTimeout(() => {
              cardsRef.current = cardsRef.current.map((c) =>
                c.id === firstId || c.id === secondId ? { ...c, flipped: false } : c,
              );
              setCards([...cardsRef.current]);
              setFlippedCards([]);
            }, 800);
          }

          isProcessingRef.current = true;
          setTimeout(() => {
            isProcessingRef.current = false;
          }, 900);

          return [];
        }

        return newFlipped;
      });

      setTypedInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setTypedInput('');
      inputRef.current?.blur();
    }
  };

  const getCardStyle = (card: Card) => {
    if (card.matched) {
      return 'bg-green-500/10 border-green-500/30 text-green-400 opacity-70 scale-95';
    }
    if (card.flipped) {
      return 'bg-white/10 border-cyan-500/50 text-white scale-105 shadow-[0_0_20px_rgba(0,212,255,0.2)]';
    }
    return 'bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:border-white/20 cursor-default';
  };

  const gridCols = totalPairs <= 8 ? 'grid-cols-4' : 'grid-cols-4 sm:grid-cols-6';

  return (
    <>
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between w-full px-2">
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Pairs</p>
            <p className="font-bold font-mono text-white">{matchedPairs}/{totalPairs}</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Score</p>
              <p className={`font-bold font-mono ${score < 0 ? 'text-red-400' : 'text-yellow-400'}`}>{score}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Time</p>
              <p className={`font-bold font-mono ${timeLeft <= 10 ? 'text-red-400' : 'text-white'}`}>{timeLeft}s</p>
            </div>
          </div>
        </div>

        <div className={`grid ${gridCols} gap-2 w-full max-w-lg`}>
          {cards.map((card) => (
            <div
              key={card.id}
              className={`aspect-square rounded-xl border flex items-center justify-center font-mono text-sm font-bold transition-all duration-300 ${getCardStyle(card)} ${flippedCards.includes(card.id) ? 'animate-in zoom-in-50' : ''}`}
            >
              {card.matched ? (
                <span className="text-green-400">✓</span>
              ) : card.flipped ? (
                <span className="text-cyan-400">{card.word}</span>
              ) : (
                <span className="text-xs opacity-30">?</span>
              )}
            </div>
          ))}
        </div>

        <div className="w-full max-w-md space-y-2">
          <input
            ref={inputRef}
            type="text"
            value={typedInput}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            autoFocus
            placeholder="Type word to flip card..."
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-lg text-center placeholder:text-muted-foreground focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20"
          />
          <p className="text-center text-xs text-muted-foreground">{hintText}</p>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-green-500/60" /> Match (+100, +5s)</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-500/60" /> Wrong (-20, -3s)</span>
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
