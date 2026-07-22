'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn, formatWpm, formatAccuracy } from '@/lib/utils';
import { TypingTest, type TypingResult } from '@/components/typing/TypingTest';
import {
  GraduationCap,
  Sparkles,
  CheckCircle2,
  PlayCircle,
  Award,
  Layers,
  ChevronRight,
  RotateCcw,
  Zap,
  Target,
  Keyboard,
  Info,
} from 'lucide-react';

export interface AcademyLesson {
  id: string;
  module: number;
  moduleTitle: string;
  level: 'Beginner' | 'Elementary' | 'Intermediate' | 'Advanced';
  title: string;
  description: string;
  text: string;
  fingerGuide: string;
  focusKeys: string[];
}

const ACADEMY_LESSONS: AcademyLesson[] = [
  // MODULE 1: ABSOLUTE BEGINNER (Alphabet & Home Row)
  {
    id: 'lesson-1',
    module: 1,
    moduleTitle: 'Module 1: Absolute Beginner',
    level: 'Beginner',
    title: 'Lesson 1: Alphabet Warmup (A to Z)',
    description: 'Learn the position of all 26 letters of the English alphabet from A to Z.',
    text: 'a b c d e f g h i j k l m n o p q r s t u v w x y z',
    fingerGuide: 'Type each letter carefully. Pay attention to key locations across the rows.',
    focusKeys: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z'],
  },
  {
    id: 'lesson-2',
    module: 1,
    moduleTitle: 'Module 1: Absolute Beginner',
    level: 'Beginner',
    title: 'Lesson 2: Home Row Anchor (a s d f  j k l ;)',
    description: 'Rest your left hand on ASDF and right hand on JKL;. This is home base.',
    text: 'asdf jkl; asdf jkl; fjdksla; a s d f j k l ; ff jj dd kk',
    fingerGuide: 'Left Pinky on A, Ring on S, Middle on D, Index on F. Right Index on J, Middle on K, Ring on L, Pinky on ;',
    focusKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
  },
  {
    id: 'lesson-3',
    module: 1,
    moduleTitle: 'Module 1: Absolute Beginner',
    level: 'Beginner',
    title: 'Lesson 3: Home Row Words',
    description: 'Build your first real English words using only the home row keys.',
    text: 'fall flask glad lads dads salad alas ask add all a dad',
    fingerGuide: 'Keep your wrist relaxed and return fingers to home row after every keypress.',
    focusKeys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  },
  {
    id: 'lesson-4',
    module: 1,
    moduleTitle: 'Module 1: Absolute Beginner',
    level: 'Beginner',
    title: 'Lesson 4: Index Reaches (G & H)',
    description: 'Reach your left index finger to G and right index finger to H.',
    text: 'fg hj fghj flag flash glad half ash gas dash shall',
    fingerGuide: 'Reach left index to G and right index to H, then snap back to F and J.',
    focusKeys: ['g', 'h', 'f', 'j'],
  },

  // MODULE 2: ELEMENTARY (Top & Bottom Rows)
  {
    id: 'lesson-5',
    module: 2,
    moduleTitle: 'Module 2: Elementary Rows',
    level: 'Elementary',
    title: 'Lesson 5: Top Row Left (Q W E R T)',
    description: 'Master reaching up with your left hand fingers to the top row.',
    text: 'qwer tqwer wet red tree water great read write tread',
    fingerGuide: 'Left Pinky reaches to Q, Ring to W, Middle to E, Index to R and T.',
    focusKeys: ['q', 'w', 'e', 'r', 't'],
  },
  {
    id: 'lesson-6',
    module: 2,
    moduleTitle: 'Module 2: Elementary Rows',
    level: 'Elementary',
    title: 'Lesson 6: Top Row Right (Y U I O P)',
    description: 'Reach up with your right hand fingers to Y, U, I, O, and P.',
    text: 'yuio pyuio you pour port quiet type point group your',
    fingerGuide: 'Right Index reaches Y & U, Middle to I, Ring to O, Pinky to P.',
    focusKeys: ['y', 'u', 'i', 'o', 'p'],
  },
  {
    id: 'lesson-7',
    module: 2,
    moduleTitle: 'Module 2: Elementary Rows',
    level: 'Elementary',
    title: 'Lesson 7: Bottom Row Left (Z X C V B)',
    description: 'Reach down with your left hand fingers to the bottom row.',
    text: 'zxcv bzxcv cab cat car back vocal cave brave beach',
    fingerGuide: 'Left Pinky down to Z, Ring to X, Middle to C, Index to V and B.',
    focusKeys: ['z', 'x', 'c', 'v', 'b'],
  },
  {
    id: 'lesson-8',
    module: 2,
    moduleTitle: 'Module 2: Elementary Rows',
    level: 'Elementary',
    title: 'Lesson 8: Bottom Row Right (N M , . /)',
    description: 'Reach down with your right hand fingers to N, M, comma, and period.',
    text: 'nm,. /nm,. man moon plan common sum. gain main train.',
    fingerGuide: 'Right Index down to N & M, Middle to comma, Ring to period, Pinky to slash.',
    focusKeys: ['n', 'm', ',', '.', '/'],
  },

  // MODULE 3: INTERMEDIATE (Numbers & Shift)
  {
    id: 'lesson-9',
    module: 3,
    moduleTitle: 'Module 3: Numbers & Symbols',
    level: 'Intermediate',
    title: 'Lesson 9: Number Row (1 2 3 4 5 6 7 8 9 0)',
    description: 'Learn touch typing numbers across the top number row.',
    text: '12345 67890 2026 typing speed 100% 24/7 top 10 rank',
    fingerGuide: 'Reach straight up from home row to the corresponding number above each finger.',
    focusKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  },
  {
    id: 'lesson-10',
    module: 3,
    moduleTitle: 'Module 3: Numbers & Symbols',
    level: 'Intermediate',
    title: 'Lesson 10: Shift Key & Capital Letters',
    description: 'Use the opposite Shift key to capitalize letters smoothly.',
    text: 'The Quick Brown Fox Jumps Over The Lazy Dog TypingKing',
    fingerGuide: 'Hold opposite Shift: use Right Shift for left-hand letters, Left Shift for right-hand letters.',
    focusKeys: ['Shift', 'A-Z'],
  },
  {
    id: 'lesson-11',
    module: 3,
    moduleTitle: 'Module 3: Numbers & Symbols',
    level: 'Intermediate',
    title: 'Lesson 11: Punctuation & Sentences (! ? " \' - :)',
    description: 'Type full sentences with exclamation marks, questions, and quotes.',
    text: 'Hello, world! Are you ready? "Practice brings speed," she said.',
    fingerGuide: 'Use pinky fingers for Shift + 1 (!), Shift + / (?), and quote keys.',
    focusKeys: ['!', '?', '"', "'", '-', ':'],
  },

  // MODULE 4: ADVANCED MASTERY
  {
    id: 'lesson-12',
    module: 4,
    moduleTitle: 'Module 4: Advanced Mastery',
    level: 'Advanced',
    title: 'Lesson 12: High-Frequency English Words',
    description: 'Master the top 30 most common English words for rapid real-world typing.',
    text: 'the be to of and a in that have I it for not on with he as you do at this but his by from',
    fingerGuide: 'Build muscle memory for whole word patterns rather than individual letters.',
    focusKeys: ['Words'],
  },
  {
    id: 'lesson-13',
    module: 4,
    moduleTitle: 'Module 4: Advanced Mastery',
    level: 'Advanced',
    title: 'Lesson 13: Tricky Combinations & Pangrams',
    description: 'Pangrams contain every single letter of the English alphabet.',
    text: 'sphinx of black quartz judge my vow. pack my box with five dozen liquor jugs.',
    fingerGuide: 'Maintain smooth rhythm and continuous motion across difficult finger jumps.',
    focusKeys: ['Pangram'],
  },
  {
    id: 'lesson-14',
    module: 4,
    moduleTitle: 'Module 4: Advanced Mastery',
    level: 'Advanced',
    title: 'Lesson 14: Code & Symbol Typing',
    description: 'Essential symbols for developers: curly braces, arrows, and operators.',
    text: 'const isWinner = (wpm >= 100 && accuracy >= 98); return isWinner;',
    fingerGuide: 'Use right pinky for brackets, equals, and semicolons.',
    focusKeys: ['{', '}', '(', ')', ';', '=', '>'],
  },
  {
    id: 'lesson-15',
    module: 4,
    moduleTitle: 'Module 4: Advanced Mastery',
    level: 'Advanced',
    title: 'Lesson 15: Graduation Speed Test',
    description: 'Prove your touch typing mastery across full paragraph text.',
    text: 'Touch typing is a skill that empowers you to communicate at the speed of thought. By mastering finger placement and proper technique, your hands float effortlessly over the keys. Congratulations on completing the Typing Academy!',
    fingerGuide: 'Combine speed, accuracy, and rhythm. Aim for 50+ WPM to graduate!',
    focusKeys: ['Mastery'],
  },
];

const FINGER_MAP: Record<string, string> = {
  q: 'Left Pinky', a: 'Left Pinky', z: 'Left Pinky', 1: 'Left Pinky',
  w: 'Left Ring', s: 'Left Ring', x: 'Left Ring', 2: 'Left Ring',
  e: 'Left Middle', d: 'Left Middle', c: 'Left Middle', 3: 'Left Middle',
  r: 'Left Index', f: 'Left Index', v: 'Left Index', t: 'Left Index', g: 'Left Index', b: 'Left Index', 4: 'Left Index', 5: 'Left Index',
  y: 'Right Index', h: 'Right Index', n: 'Right Index', u: 'Right Index', j: 'Right Index', m: 'Right Index', 6: 'Right Index', 7: 'Right Index',
  i: 'Right Middle', k: 'Right Middle', ',': 'Right Middle', 8: 'Right Middle',
  o: 'Right Ring', l: 'Right Ring', '.': 'Right Ring', 9: 'Right Ring',
  p: 'Right Pinky', ';': 'Right Pinky', '/': 'Right Pinky', 0: 'Right Pinky', "'": 'Right Pinky', '[': 'Right Pinky', ']': 'Right Pinky',
  ' ': 'Thumbs (Spacebar)',
};

export default function CoursesPage() {
  const [selectedLesson, setSelectedLesson] = useState<AcademyLesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [lessonResult, setLessonResult] = useState<TypingResult | null>(null);
  const [activeModuleFilter, setActiveModuleFilter] = useState<number | 0>(0);

  const handleLessonComplete = useCallback((result: TypingResult) => {
    setLessonResult(result);
    if (selectedLesson && result.accuracy >= 80) {
      setCompletedLessons((prev) => new Set([...Array.from(prev), selectedLesson.id]));
    }
  }, [selectedLesson]);

  const handleNextLesson = useCallback(() => {
    if (!selectedLesson) return;
    const currentIndex = ACADEMY_LESSONS.findIndex((l) => l.id === selectedLesson.id);
    if (currentIndex < ACADEMY_LESSONS.length - 1) {
      setSelectedLesson(ACADEMY_LESSONS[currentIndex + 1]);
      setLessonResult(null);
    } else {
      setSelectedLesson(null);
      setLessonResult(null);
    }
  }, [selectedLesson]);

  const filteredLessons = useMemo(() => {
    if (activeModuleFilter === 0) return ACADEMY_LESSONS;
    return ACADEMY_LESSONS.filter((l) => l.module === activeModuleFilter);
  }, [activeModuleFilter]);

  const progressPercent = Math.round((completedLessons.size / ACADEMY_LESSONS.length) * 100);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-2xl p-6 sm:p-8 bg-gradient-to-r from-[#00d4ff]/15 via-[#7c3aed]/15 to-[#ffd700]/15 border border-white/10 backdrop-blur-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00d4ff]/10 border border-[#00d4ff]/30 text-[#00d4ff] text-xs font-semibold">
              <GraduationCap className="h-4 w-4" />
              Learn Touch Typing From Scratch
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Typing Academy
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base max-w-2xl">
              From absolute zero (A-Z alphabet drills & home row) to advanced touch typing mastery. Step-by-step guided lessons with real-time finger placement guidance.
            </p>
          </div>

          {/* PROGRESS CARD */}
          <div className="w-full md:w-64 glass rounded-xl p-4 border border-white/10 shrink-0">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-muted-foreground font-medium">Academy Progress</span>
              <span className="font-bold text-[#00d4ff]">{completedLessons.size} / {ACADEMY_LESSONS.length}</span>
            </div>
            <Progress value={progressPercent} className="h-2 mb-2" />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{progressPercent}% Completed</span>
              <span className="text-[#ffd700] flex items-center gap-1 font-semibold">
                <Award className="h-3 w-3" /> {completedLessons.size * 50} XP
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* LESSON RUNNER MODAL / VIEW */}
      {selectedLesson && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="space-y-6"
        >
          <Card className="glass-strong border-primary/30 shadow-[0_0_30px_rgba(0,212,255,0.1)]">
            <CardHeader className="flex flex-row items-center justify-between border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="text-xs text-[#00d4ff] border-[#00d4ff]/30">
                    {selectedLesson.moduleTitle}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {selectedLesson.level}
                  </Badge>
                </div>
                <CardTitle className="text-xl font-bold">{selectedLesson.title}</CardTitle>
                <CardDescription className="mt-1 text-sm">{selectedLesson.description}</CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setSelectedLesson(null); setLessonResult(null); }}
                className="text-muted-foreground hover:text-foreground"
              >
                Close Lesson ×
              </Button>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
              {/* FINGER PLACEMENT GUIDE BANNER */}
              <div className="p-4 rounded-xl bg-[#00d4ff]/5 border border-[#00d4ff]/20 flex items-start gap-3">
                <Info className="h-5 w-5 text-[#00d4ff] shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <span className="font-semibold text-[#00d4ff]">Finger Placement Tip:</span>
                  <p className="text-muted-foreground text-xs leading-relaxed">{selectedLesson.fingerGuide}</p>
                </div>
              </div>

              {!lessonResult ? (
                <TypingTest
                  text={selectedLesson.text}
                  mode="quote"
                  onComplete={handleLessonComplete}
                />
              ) : (
                /* LESSON RESULT SCREEN */
                <div className="space-y-6 text-center py-4">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="inline-flex p-3 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mb-2">
                    <CheckCircle2 className="h-10 w-10" />
                  </motion.div>
                  <h3 className="text-2xl font-bold">Lesson Complete!</h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Great job! You finished {selectedLesson.title} with {formatWpm(Math.round(lessonResult.wpm))} WPM and {formatAccuracy(lessonResult.accuracy)} accuracy.
                  </p>

                  <div className="grid grid-cols-3 gap-4 max-w-md mx-auto py-2">
                    <div className="glass p-3 rounded-xl text-center">
                      <div className="text-xl font-bold text-[#00d4ff]">{Math.round(lessonResult.wpm)}</div>
                      <div className="text-xs text-muted-foreground">Speed (WPM)</div>
                    </div>
                    <div className="glass p-3 rounded-xl text-center">
                      <div className="text-xl font-bold text-emerald-400">{lessonResult.accuracy.toFixed(1)}%</div>
                      <div className="text-xs text-muted-foreground">Accuracy</div>
                    </div>
                    <div className="glass p-3 rounded-xl text-center">
                      <div className="text-xl font-bold text-[#ffd700]">+50</div>
                      <div className="text-xs text-muted-foreground">XP Earned</div>
                    </div>
                  </div>

                  <div className="flex justify-center gap-3 pt-2">
                    <Button variant="outline" onClick={() => setLessonResult(null)} className="gap-2">
                      <RotateCcw className="h-4 w-4" /> Repeat Lesson
                    </Button>
                    <Button onClick={handleNextLesson} className="btn-game gap-2">
                      Next Lesson <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* MODULE FILTER TABS */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {[
          { id: 0, label: 'All 15 Lessons' },
          { id: 1, label: 'Module 1: Absolute Beginner' },
          { id: 2, label: 'Module 2: Elementary Rows' },
          { id: 3, label: 'Module 3: Numbers & Symbols' },
          { id: 4, label: 'Module 4: Advanced Mastery' },
        ].map((mod) => (
          <Button
            key={mod.id}
            variant={activeModuleFilter === mod.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveModuleFilter(mod.id)}
            className={activeModuleFilter === mod.id ? 'bg-[#00d4ff] text-[#0a0a1a] font-bold' : ''}
          >
            {mod.label}
          </Button>
        ))}
      </div>

      {/* LESSON CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLessons.map((lesson, idx) => {
          const isCompleted = completedLessons.has(lesson.id);
          const isSelected = selectedLesson?.id === lesson.id;

          return (
            <motion.div
              key={lesson.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <Card
                className={cn(
                  'glass hover:border-primary/50 transition-all duration-300 flex flex-col h-full cursor-pointer relative overflow-hidden',
                  isCompleted && 'border-emerald-500/30 bg-emerald-500/[0.03]',
                  isSelected && 'border-[#00d4ff] ring-1 ring-[#00d4ff]/50',
                )}
                onClick={() => { setSelectedLesson(lesson); setLessonResult(null); }}
              >
                {isCompleted && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 text-emerald-400 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                  </div>
                )}

                <CardHeader className="pb-2">
                  <div className="text-[11px] font-semibold text-[#00d4ff] uppercase tracking-wider mb-1">
                    {lesson.moduleTitle}
                  </div>
                  <CardTitle className="text-base font-bold line-clamp-1">{lesson.title}</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
                    {lesson.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3 flex-1 pb-2">
                  {/* Focus Keys Pills */}
                  <div className="flex flex-wrap gap-1">
                    <span className="text-[10px] text-muted-foreground mr-1 self-center">Focus:</span>
                    {lesson.focusKeys.slice(0, 6).map((k) => (
                      <span key={k} className="px-1.5 py-0.5 rounded text-[11px] font-mono bg-white/5 border border-white/10 text-[#00d4ff]">
                        {k}
                      </span>
                    ))}
                    {lesson.focusKeys.length > 6 && (
                      <span className="text-[10px] text-muted-foreground self-center">+{lesson.focusKeys.length - 6} more</span>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="pt-2 border-t border-white/5">
                  <Button
                    size="sm"
                    className={cn('w-full gap-2 text-xs font-semibold', isCompleted ? 'variant-outline text-emerald-400 border-emerald-500/30' : 'btn-game')}
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    {isCompleted ? 'Replay Lesson' : 'Start Lesson'}
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
