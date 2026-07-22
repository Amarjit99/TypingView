'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { GameOverlay, GameStats } from './GameOverlay';
import { useAudio } from '@/components/game/GameAudioProvider';
import { Lightbulb, Sparkles, Clock, Zap } from 'lucide-react';

interface Question {
  category: string;
  question: string;
  options: string[];
  correctAnswer: string;
}

const CATEGORIES = ['Geography', 'Science', 'History', 'Gaming', 'Movies'] as const;

const QUESTIONS: Question[] = [
  { category: 'Geography', question: 'What is the capital of France?', options: ['London', 'Paris', 'Berlin', 'Madrid'], correctAnswer: 'Paris' },
  { category: 'Geography', question: 'Which is the largest continent?', options: ['Africa', 'Europe', 'Asia', 'America'], correctAnswer: 'Asia' },
  { category: 'Geography', question: 'What river flows through London?', options: ['Seine', 'Danube', 'Thames', 'Rhine'], correctAnswer: 'Thames' },
  { category: 'Geography', question: 'Which country has the most people?', options: ['India', 'China', 'USA', 'Indonesia'], correctAnswer: 'India' },
  { category: 'Geography', question: 'What is the smallest country?', options: ['Monaco', 'Vatican', 'San Marino', 'Malta'], correctAnswer: 'Vatican' },
  { category: 'Geography', question: 'Which desert is the largest?', options: ['Gobi', 'Sahara', 'Kalahari', 'Arabian'], correctAnswer: 'Sahara' },
  { category: 'Geography', question: 'Mount Everest is in which range?', options: ['Alps', 'Andes', 'Himalayas', 'Rockies'], correctAnswer: 'Himalayas' },
  { category: 'Geography', question: 'Which ocean is the deepest?', options: ['Atlantic', 'Indian', 'Pacific', 'Arctic'], correctAnswer: 'Pacific' },
  { category: 'Science', question: 'What planet is known as the Red Planet?', options: ['Venus', 'Jupiter', 'Mars', 'Saturn'], correctAnswer: 'Mars' },
  { category: 'Science', question: 'What gas do plants absorb?', options: ['Oxygen', 'Nitrogen', 'CO2', 'Helium'], correctAnswer: 'CO2' },
  { category: 'Science', question: 'What is H2O commonly called?', options: ['Salt', 'Sugar', 'Water', 'Acid'], correctAnswer: 'Water' },
  { category: 'Science', question: 'What force keeps us on the ground?', options: ['Magnetism', 'Gravity', 'Friction', 'Inertia'], correctAnswer: 'Gravity' },
  { category: 'Science', question: 'What is the speed of light approx?', options: ['300k m/s', '150k m/s', '500k m/s', '1M m/s'], correctAnswer: '300k m/s' },
  { category: 'Science', question: 'Which blood type is universal donor?', options: ['A+', 'B+', 'AB+', 'O-'], correctAnswer: 'O-' },
  { category: 'Science', question: 'What element is needed for fire?', options: ['Nitrogen', 'Oxygen', 'Hydrogen', 'Carbon'], correctAnswer: 'Oxygen' },
  { category: 'History', question: 'Who discovered America in 1492?', options: ['Magellan', 'Columbus', 'Vasco', 'Cook'], correctAnswer: 'Columbus' },
  { category: 'History', question: 'Which empire built the Colosseum?', options: ['Greek', 'Persian', 'Roman', 'Egyptian'], correctAnswer: 'Roman' },
  { category: 'History', question: 'What year did WWII end?', options: ['1943', '1944', '1945', '1946'], correctAnswer: '1945' },
  { category: 'History', question: 'Who was the first US president?', options: ['Adams', 'Jefferson', 'Washington', 'Franklin'], correctAnswer: 'Washington' },
  { category: 'History', question: 'The Great Wall is in which country?', options: ['Japan', 'India', 'China', 'Mongolia'], correctAnswer: 'China' },
  { category: 'History', question: 'Which ship sank on its maiden voyage?', options: ['Lusitania', 'Titanic', 'Andrea', 'Britannic'], correctAnswer: 'Titanic' },
  { category: 'History', question: 'Who painted the Mona Lisa?', options: ['Raphael', 'Michelangelo', 'Da Vinci', 'Donatello'], correctAnswer: 'Da Vinci' },
  { category: 'Gaming', question: 'Which game features a plumber named Mario?', options: ['Sonic', 'Mega Man', 'Super Mario', 'Zelda'], correctAnswer: 'Super Mario' },
  { category: 'Gaming', question: 'What does FPS stand for in gaming?', options: ['Fast Play', 'First Person', 'Frame Rate', 'Final Phase'], correctAnswer: 'First Person' },
  { category: 'Gaming', question: 'Which game has a battle royale mode called "Battle Royale"?', options: ['Minecraft', 'Fortnite', 'Roblox', 'COD'], correctAnswer: 'Fortnite' },
  { category: 'Gaming', question: 'What is the best-selling game console?', options: ['PS2', 'PS4', 'Switch', 'Xbox 360'], correctAnswer: 'PS2' },
  { category: 'Gaming', question: 'In chess, which piece moves in an L-shape?', options: ['Rook', 'Bishop', 'Knight', 'Queen'], correctAnswer: 'Knight' },
  { category: 'Gaming', question: 'What year was the first iPhone released?', options: ['2005', '2006', '2007', '2008'], correctAnswer: '2007' },
  { category: 'Movies', question: 'Which movie features a character named Forrest Gump?', options: ['Cast Away', 'Forrest Gump', 'Big', 'Philadelphia'], correctAnswer: 'Forrest Gump' },
  { category: 'Movies', question: 'What color pill does Neo take?', options: ['Blue', 'Green', 'Red', 'Yellow'], correctAnswer: 'Red' },
  { category: 'Movies', question: 'Who directed Jurassic Park?', options: ['Cameron', 'Spielberg', 'Nolan', 'Tarantino'], correctAnswer: 'Spielberg' },
  { category: 'Movies', question: 'Which film won the first Oscar?', options: ['Wings', 'Sunrise', 'The Jazz Singer', 'Metropolis'], correctAnswer: 'Wings' },
  { category: 'Movies', question: 'What is the highest-grossing film?', options: ['Avatar', 'Avengers', 'Titanic', 'Star Wars'], correctAnswer: 'Avatar' },
  { category: 'Movies', question: 'Which actor played Iron Man?', options: ['Evans', 'Hemsworth', 'Downey', 'Pratt'], correctAnswer: 'Downey' },
  { category: 'Movies', question: 'What fictional city does Batman protect?', options: ['Metropolis', 'Gotham', 'Star City', 'Central'], correctAnswer: 'Gotham' },
];

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

interface TypingTriviaProps {
  gameId: string;
  duration: number;
  onComplete: (stats: GameStats) => void;
}

type SpecialEvent = 'NONE' | 'BONUS_ROUND' | 'TIME_FREEZE';

export function TypingTrivia({ gameId, duration, onComplete }: TypingTriviaProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [typedInput, setTypedInput] = useState('');
  const [showOverlay, setShowOverlay] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({
    score: 0, wpm: 0, accuracy: 0,
  });
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [questionResults, setQuestionResults] = useState<boolean[]>([]);
  const [specialEvent, setSpecialEvent] = useState<SpecialEvent>('NONE');
  const [showingResult, setShowingResult] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const audio = useAudio();
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const shuffled = shuffleArray(QUESTIONS).slice(0, 10);
    setQuestions(shuffled);
  }, []);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const isBonusRound = specialEvent === 'BONUS_ROUND';

  const advanceQuestion = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (currentIndex + 1 >= totalQuestions) {
      const accuracy = totalKeystrokes > 0
        ? Math.round((correctKeystrokes / totalKeystrokes) * 100)
        : 0;
      setFinalStats({
        score,
        wpm: 0,
        accuracy,
        xpEarned: Math.floor(score / 10),
        coinsEarned: Math.floor(score / 50),
      });
      setIsVictory(score > 0);
      setShowOverlay(true);
      return;
    }

    setCurrentIndex((i) => i + 1);
    setTypedInput('');
    setShowingResult(false);
    setLastCorrect(null);
    setFeedbackText('');

    const eventRoll = Math.random();
    if (eventRoll < 0.15) {
      setSpecialEvent('BONUS_ROUND');
      setFeedbackText('BONUS ROUND! 2x points!');
    } else if (eventRoll < 0.25) {
      setSpecialEvent('TIME_FREEZE');
      setTimeLeft(20);
      setFeedbackText('TIME FREEZE! +5 seconds!');
    } else {
      setSpecialEvent('NONE');
      setTimeLeft(15);
    }
  }, [currentIndex, totalQuestions, score, totalKeystrokes, correctKeystrokes]);

  useEffect(() => {
    if (showOverlay) {
      onComplete(finalStats);
    }
  }, [showOverlay, finalStats, onComplete]);

  useEffect(() => {
    if (!currentQuestion || showingResult) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          audio.playWrong();
          setStreak(0);
          setIncorrectCount((c) => c + 1);
          setQuestionResults((r) => [...r, false]);
          setLastCorrect(false);
          setFeedbackText('Time\'s up!');
          setShowingResult(true);
          setTimeout(advanceQuestion, 1500);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentQuestion, showingResult, advanceQuestion, audio]);

  useEffect(() => {
    if (currentQuestion) {
      inputRef.current?.focus();
    }
  }, [currentQuestion]);

  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (showingResult || !currentQuestion) return;

    const val = e.target.value;
    setTypedInput(val);
    setTotalKeystrokes((k) => k + 1);

    const trimmed = val.trim();
    if (trimmed.length === 0) return;

    const match = currentQuestion.options.find(
      (opt) => normalize(opt) === normalize(trimmed),
    );

    if (match && normalize(match) === normalize(currentQuestion.correctAnswer)) {
      if (timerRef.current) clearInterval(timerRef.current);
      setCorrectKeystrokes((k) => k + 1);
      audio.playCorrect();

      const points = isBonusRound ? 200 : 100;
      const streakBonus = Math.min(streak, 10) * 10;
      const totalPoints = points + streakBonus;

      setScore((s) => s + totalPoints);
      setStreak((s) => {
        const newStreak = s + 1;
        setMaxStreak((ms) => Math.max(ms, newStreak));
        return newStreak;
      });
      setCorrectCount((c) => c + 1);
      setQuestionResults((r) => [...r, true]);
      setLastCorrect(true);

      if (isBonusRound) {
        setFeedbackText(`CORRECT! 2x BONUS! +${totalPoints} pts`);
      } else {
        setFeedbackText(`CORRECT! +${totalPoints} pts (streak x${Math.min(streak + 1, 10)})`);
      }
      setShowingResult(true);
      setTimeout(advanceQuestion, 1200);
    } else if (match) {
      if (timerRef.current) clearInterval(timerRef.current);
      audio.playWrong();
      setStreak(0);
      setIncorrectCount((c) => c + 1);
      setQuestionResults((r) => [...r, false]);
      setLastCorrect(false);
      setFeedbackText(`Wrong! The answer was: ${currentQuestion.correctAnswer}`);
      setScore((s) => Math.max(0, s - 20));
      setShowingResult(true);
      setTimeout(advanceQuestion, 2000);
    }
  };

  if (!currentQuestion) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <p className="text-muted-foreground">Loading questions...</p>
      </div>
    );
  }

  const progress = ((currentIndex + (showingResult ? 1 : 0)) / totalQuestions) * 100;

  return (
    <>
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between w-full px-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-yellow-400" />
            <span className="text-sm font-medium text-white">Typing Trivia</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Score</p>
              <p className="font-bold font-mono text-yellow-400">{score}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Streak</p>
              <p className={`font-bold font-mono ${streak >= 5 ? 'text-purple-400' : streak >= 3 ? 'text-cyan-400' : 'text-white'}`}>
                x{streak}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Time</p>
              <p className={`font-bold font-mono ${timeLeft <= 5 ? 'text-red-400 animate-pulse' : timeLeft <= 10 ? 'text-yellow-400' : 'text-white'}`}>
                {timeLeft}s
              </p>
            </div>
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #f59e0b, #7c3aed)',
            }}
          />
        </div>

        <div className="w-full rounded-xl border border-white/5 bg-gradient-to-br from-[#1a1a0a] to-[#0d0d2b] p-6">
          {specialEvent === 'BONUS_ROUND' && (
            <div className="flex items-center justify-center gap-2 mb-4 px-3 py-1.5 rounded-lg bg-yellow-500/10 border border-yellow-500/30 animate-pulse">
              <Sparkles className="h-4 w-4 text-yellow-400" />
              <span className="text-xs font-bold text-yellow-400 uppercase tracking-wider">Bonus Round! 2x Points!</span>
              <Sparkles className="h-4 w-4 text-yellow-400" />
            </div>
          )}
          {specialEvent === 'TIME_FREEZE' && (
            <div className="flex items-center justify-center gap-2 mb-4 px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
              <Clock className="h-4 w-4 text-cyan-400" />
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Time Freeze! Extra Time!</span>
            </div>
          )}

          <div className="text-center space-y-3">
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                {currentQuestion.category} · Q{currentIndex + 1}/{totalQuestions}
              </span>
            </div>
            <p className="text-lg font-medium text-white">{currentQuestion.question}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-5">
            {currentQuestion.options.map((option) => {
              const isCorrectAnswer = normalize(option) === normalize(currentQuestion.correctAnswer);
              const isSelected = showingResult && normalize(typedInput.trim()) === normalize(option);
              let optionStyle = 'bg-white/5 border-white/10 text-muted-foreground';

              if (showingResult) {
                if (isCorrectAnswer) {
                  optionStyle = 'bg-green-500/10 border-green-500/40 text-green-400';
                } else if (isSelected) {
                  optionStyle = 'bg-red-500/10 border-red-500/40 text-red-400';
                }
              } else if (normalize(typedInput.trim()) === normalize(option)) {
                optionStyle = 'bg-cyan-500/10 border-cyan-500/40 text-cyan-400';
              }

              return (
                <div
                  key={option}
                  className={`px-3 py-2.5 rounded-lg border font-mono text-sm font-medium transition-all duration-200 ${optionStyle}`}
                >
                  {option}
                </div>
              );
            })}
          </div>

          {showingResult && feedbackText && (
            <div className={`mt-4 text-center text-sm font-bold ${lastCorrect ? 'text-green-400' : 'text-red-400'}`}>
              {feedbackText}
            </div>
          )}
        </div>

        <div className="w-full relative">
          <input
            ref={inputRef}
            type="text"
            value={typedInput}
            onChange={handleInputChange}
            disabled={showingResult}
            autoFocus
            placeholder="Type the correct answer..."
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-lg text-center placeholder:text-muted-foreground focus:outline-none focus:border-yellow-500/50 focus:ring-1 focus:ring-yellow-500/20 disabled:opacity-50"
          />
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-400" />
            <span>Correct: {correctCount}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            <span>Wrong: {incorrectCount}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="h-3 w-3 text-purple-400" />
            <span>Streak: x{streak}</span>
          </div>
        </div>

        <div className="flex gap-1.5">
          {questionResults.map((result, i) => (
            <span
              key={i}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                result ? 'bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.5)]' : 'bg-red-400/60'
              }`}
            />
          ))}
          {Array.from({ length: totalQuestions - questionResults.length }).map((_, i) => (
            <span key={`empty-${i}`} className="w-2.5 h-2.5 rounded-full bg-white/10" />
          ))}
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
