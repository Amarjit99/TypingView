'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, Zap, Target, Sword, Sparkles } from 'lucide-react';
import { ParticleBackground } from './ParticleBackground';
import { cn } from '@/lib/utils';

interface OnboardingFlowProps {
  currentStep: number;
  totalSteps: number;
  onNext: () => void;
  onComplete: () => void;
  onSkip: () => void;
}

const classes = [
  { id: 'KEYBOARD_KNIGHT', name: 'Keyboard Knight', icon: Sword, desc: 'Balanced stats for the versatile typist', color: 'from-cyan-400 to-blue-500', stats: { wpm: '+10%', accuracy: '+10%', combo: '+5%' } },
  { id: 'SPEED_SORCERER', name: 'Speed Sorcerer', icon: Zap, desc: 'Blazing fast typing with raw power', color: 'from-yellow-400 to-orange-500', stats: { wpm: '+25%', accuracy: '-5%', combo: '+10%' } },
  { id: 'ACCURACY_ARCHER', name: 'Accuracy Archer', icon: Target, desc: 'Precision strikes with every keystroke', color: 'from-green-400 to-emerald-500', stats: { wpm: '+5%', accuracy: '+25%', combo: '+5%' } },
  { id: 'COMBO_NINJA', name: 'Combo Ninja', icon: Zap, desc: 'Chain streaks for massive bonuses', color: 'from-purple-400 to-pink-500', stats: { wpm: '+15%', accuracy: '+5%', combo: '+25%' } },
];

const homeRowKeys = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];

function KeyboardVisual({ pressedKeys }: { pressedKeys: Set<string> }) {
  const rows = [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  ];

  return (
    <div className="inline-flex flex-col gap-1.5 p-4 rounded-xl bg-white/5">
      {rows.map((row, ri) => (
        <div key={ri} className="flex gap-1.5 justify-center">
          {row.map((key) => {
            const isHomeRow = homeRowKeys.includes(key);
            const isPressed = pressedKeys.has(key);
            return (
              <motion.div
                key={key}
                animate={isPressed ? { scale: 0.9, y: 2 } : { scale: 1, y: 0 }}
                className={cn(
                  'w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-xs font-mono font-bold transition-colors',
                  isPressed
                    ? 'bg-gd-primary text-gd-background shadow-lg shadow-gd-primary/50'
                    : isHomeRow
                      ? 'bg-gd-primary/20 text-gd-primary border border-gd-primary/40'
                      : 'bg-white/5 text-gd-muted-foreground border border-white/10',
                )}
              >
                {key}
              </motion.div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function TypingTest({ onComplete }: { onComplete: () => void }) {
  const text = 'The quick brown fox jumps over the lazy dog';
  const [input, setInput] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [showResult, setShowResult] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      if (!startTime && val.length === 1) setStartTime(Date.now());

      setInput(val);

      if (startTime) {
        const elapsed = (Date.now() - startTime) / 1000 / 60;
        if (elapsed > 0) {
          const chars = val.split('').filter((c, i) => c === text[i]).length;
          const acc = val.length > 0 ? (chars / val.length) * 100 : 100;
          const wpmCalc = Math.round((chars / 5) / elapsed);
          setWpm(Math.max(0, wpmCalc));
          setAccuracy(Math.round(acc));
        }
      }

      if (val.length >= text.length) {
        setShowResult(true);
      }
    },
    [startTime, text],
  );

  if (showResult) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-4">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.2 }}>
          <Sparkles className="h-12 w-12 text-gd-accent mx-auto" />
        </motion.div>
        <h3 className="text-2xl font-bold text-gd-accent">Typing Test Complete!</h3>
        <div className="flex gap-6 justify-center">
          <div className="text-center">
            <p className="text-3xl font-bold text-gd-primary">{wpm}</p>
            <p className="text-xs text-gd-muted-foreground">WPM</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-gd-success">{accuracy}%</p>
            <p className="text-xs text-gd-muted-foreground">Accuracy</p>
          </div>
        </div>
        <button onClick={onComplete} className="btn-game text-base px-8 py-3">
          Continue <ChevronRight className="h-4 w-4" />
        </button>
      </motion.div>
    );
  }

  const charStatuses = text.split('').map((char, i) => {
    if (i >= input.length) return 'pending';
    return input[i] === char ? 'correct' : 'incorrect';
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-center gap-6 text-sm">
        <div className="text-center">
          <p className="text-2xl font-bold font-mono text-gd-primary">{wpm}</p>
          <p className="text-xs text-gd-muted-foreground">WPM</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold font-mono text-gd-success">{accuracy}%</p>
          <p className="text-xs text-gd-muted-foreground">Accuracy</p>
        </div>
      </div>

      <div className="glass-strong rounded-xl p-6 max-w-xl mx-auto">
        <p className="text-lg font-mono leading-relaxed tracking-wide select-none">
          {text.split('').map((char, i) => (
            <span
              key={i}
              className={cn(
                charStatuses[i] === 'correct' && 'text-gd-success',
                charStatuses[i] === 'incorrect' && 'text-gd-error',
                charStatuses[i] === 'pending' && 'text-gd-muted-foreground/40',
              )}
            >
              {char}
            </span>
          ))}
        </p>
      </div>

      <input
        ref={inputRef}
        type="text"
        value={input}
        onChange={handleChange}
        className="w-full max-w-xl mx-auto block bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-center font-mono text-lg text-gd-foreground outline-none focus:border-gd-primary/50 transition-colors"
        placeholder="Type the text above..."
        autoFocus
      />

      {input.length > 0 && input.length < text.length && (
        <div className="w-full max-w-xl mx-auto bg-white/5 rounded-full h-1.5 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-gd-primary to-gd-secondary rounded-full transition-all duration-300"
            style={{ width: `${(input.length / text.length) * 100}%` }}
          />
        </div>
      )}

      {input.length >= Math.floor(text.length * 0.5) && input.length < text.length && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-sm text-gd-accent">
          {input.length >= Math.floor(text.length * 0.75) ? 'Almost there! Just a little more!' : 'Great start! Keep going!'}
        </motion.p>
      )}
    </div>
  );
}

function ClassSelector({ onSelect }: { onSelect: (classId: string) => void }) {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 max-w-2xl mx-auto">
        {classes.map((cls) => {
          const Icon = cls.icon;
          const isSelected = selected === cls.id;
          return (
            <motion.button
              key={cls.id}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setSelected(cls.id)}
              className={cn(
                'relative rounded-xl p-4 text-left transition-all border',
                isSelected
                  ? 'border-gd-primary/60 bg-gd-primary/10 shadow-lg shadow-gd-primary/20'
                  : 'border-white/10 bg-white/5 hover:bg-white/10',
              )}
            >
              <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br mb-3', cls.color)}>
                <Icon className="h-5 w-5 text-white" />
              </div>
              <h4 className="font-bold text-sm text-gd-foreground">{cls.name}</h4>
              <p className="text-xs text-gd-muted-foreground mt-1">{cls.desc}</p>
              <div className="flex gap-2 mt-2 text-[10px] font-mono">
                <span className="text-gd-primary">W:{cls.stats.wpm}</span>
                <span className="text-gd-success">A:{cls.stats.accuracy}</span>
                <span className="text-gd-accent">C:{cls.stats.combo}</span>
              </div>
              {isSelected && (
                <motion.div layoutId="check" className="absolute top-2 right-2 w-5 h-5 rounded-full bg-gd-primary flex items-center justify-center">
                  <svg className="w-3 h-3 text-gd-background" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                </motion.div>
              )}
            </motion.button>
          );
        })}
      </div>
      {selected && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <button onClick={() => onSelect(selected)} className="btn-game text-base px-8 py-3">
            Your journey begins! <ChevronRight className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </div>
  );
}

const hubHighlights = [
  { label: 'Arena', desc: 'Battle other players in real-time', x: '15%', y: '25%' },
  { label: 'Adventures', desc: 'Complete quests and level up', x: '40%', y: '25%' },
  { label: 'Bosses', desc: 'Face epic typing challenges', x: '65%', y: '25%' },
  { label: 'Shop', desc: 'Gear up with power-ups and skins', x: '15%', y: '55%' },
  { label: 'Practice', desc: 'Hone your skills', x: '40%', y: '55%' },
];

export function OnboardingFlow({ currentStep, totalSteps, onNext, onComplete, onSkip }: OnboardingFlowProps) {
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (currentStep !== 1) return;
    const handler = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (homeRowKeys.includes(key)) {
        setPressedKeys((prev) => new Set(prev).add(key));
      }
    };
    const clear = setInterval(() => setPressedKeys(new Set()), 2000);
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      clearInterval(clear);
    };
  }, [currentStep]);

  const stepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <motion.div key="welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center space-y-8">
            <ParticleBackground particleCount={80} color="#00d4ff" />
            <div className="relative">
              <motion.h1
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 100, delay: 0.2 }}
                className="text-6xl sm:text-8xl font-black tracking-tighter text-gd-foreground"
              >
                <span className="text-gradient text-glow">TYPEQUEST</span>
              </motion.h1>
              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-lg sm:text-xl text-gd-muted-foreground mt-4"
              >
                Master the keyboard. Conquer the arena.
              </motion.p>
            </div>
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.8 }}>
              <button onClick={onNext} className="btn-game text-base px-10 py-3.5 text-lg">
                Ready for your quest?
              </button>
              <p className="text-xs text-gd-muted-foreground mt-3">5-step tutorial • ~3 minutes</p>
            </motion.div>
          </motion.div>
        );

      case 1:
        return (
          <motion.div key="keyboard" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="text-center space-y-6">
            <h2 className="text-3xl font-bold text-gd-foreground">Know Your Weapon</h2>
            <p className="text-gd-muted-foreground text-sm max-w-md mx-auto">
              Place your fingers on the <span className="text-gd-primary font-bold">home row</span>:<br />
              <span className="font-mono text-lg text-gd-primary">A S D F &nbsp; J K L ;</span>
            </p>
            <KeyboardVisual pressedKeys={pressedKeys} />
            <div className="flex justify-center gap-6 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-gd-primary/40 border border-gd-primary/60" />
                <span className="text-gd-muted-foreground">Home row</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-gd-primary shadow-gd-primary/50" />
                <span className="text-gd-muted-foreground">Pressed</span>
              </div>
            </div>
            <p className="text-xs text-gd-muted-foreground">Press any home row key to see it light up</p>
            <button onClick={onNext} className="btn-game text-sm px-6 py-2 mt-2">
              Got it <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        );

      case 2:
        return (
          <motion.div key="typing" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-2xl mx-auto text-center space-y-4">
            <h2 className="text-3xl font-bold text-gd-foreground">The First Test</h2>
            <p className="text-sm text-gd-muted-foreground">Type the sentence below to prove your skills</p>
            <TypingTest onComplete={() => onNext()} />
          </motion.div>
        );

      case 3:
        return (
          <motion.div key="class" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-2xl mx-auto text-center space-y-4">
            <h2 className="text-3xl font-bold text-gd-foreground">Choose Your Path</h2>
            <p className="text-sm text-gd-muted-foreground">Pick a class that matches your typing style</p>
            <ClassSelector onSelect={(_id: string) => onNext()} />
          </motion.div>
        );

      case 4:
        return (
          <motion.div key="hub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 text-center">
            <h2 className="text-3xl font-bold text-gd-foreground">Your Quest Begins</h2>
            <p className="text-sm text-gd-muted-foreground">Here&apos;s what awaits you in TypeQuest</p>
            <div className="relative w-full max-w-lg mx-auto aspect-video rounded-xl bg-gradient-to-br from-gd-card to-gd-background border border-white/10 overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="grid grid-cols-2 gap-3 p-6 w-full">
                  {hubHighlights.map((item, i) => (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.15 }}
                      className={cn(
                        'glass rounded-xl p-3 text-left',
                        i === 0 && 'col-span-2',
                      )}
                    >
                      <p className="font-bold text-sm text-gd-foreground">{item.label}</p>
                      <p className="text-xs text-gd-muted-foreground">{item.desc}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
              <button onClick={onComplete} className="btn-game text-base px-10 py-3.5 text-lg animate-pulse-glow">
                GO ADVENTURE! <Sparkles className="h-5 w-5" />
              </button>
            </motion.div>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'rgba(5, 5, 20, 0.97)' }}
    >
      <button
        onClick={onSkip}
        className="absolute top-4 right-4 rounded-full p-2 hover:bg-white/10 text-gd-muted-foreground hover:text-gd-foreground transition-colors z-10"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="absolute top-4 left-4 flex items-center gap-2 z-10">
        <span className="text-xs text-gd-muted-foreground">
          Step {currentStep + 1} / {totalSteps}
        </span>
        <div className="flex gap-1">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'w-1.5 h-1.5 rounded-full transition-all',
                i <= currentStep ? 'bg-gd-primary' : 'bg-white/10',
                i === currentStep && 'w-3',
              )}
            />
          ))}
        </div>
      </div>

      <div className="relative z-[1] w-full max-w-2xl">
        <AnimatePresence mode="wait">{stepContent()}</AnimatePresence>
      </div>
    </motion.div>
  );
}
