'use client';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { adventureApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  BookOpen, Lock, Star, ChevronRight, Compass,
  Map, Sword, Sparkles, Crown, Scroll, Shield,
  Swords, Zap,
} from 'lucide-react';

function StoryNode({
  story,
  index,
  total,
  selected,
  onSelect,
}: {
  story: any;
  index: number;
  total: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const isLocked = !story.unlocked;
  const isCompleted = story.completed;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.06, type: 'spring', stiffness: 100 }}
      className="relative flex flex-col items-center"
    >
      <button
        onClick={isLocked ? undefined : onSelect}
        className={cn(
          'relative group cursor-pointer transition-all duration-300',
          isLocked && 'cursor-not-allowed opacity-50',
          selected && 'scale-110',
        )}
      >
        <div
          className={cn(
            'w-20 h-20 md:w-24 md:h-24 rounded-2xl border-2 flex flex-col items-center justify-center transition-all duration-300 relative overflow-hidden',
            isLocked && 'border-gray-700 bg-gray-800/50',
            isCompleted && 'border-emerald-500/50 bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.15)]',
            !isLocked && !isCompleted && 'border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 hover:shadow-[0_0_25px_rgba(0,212,255,0.2)]',
            selected && 'ring-2 ring-cyan-400 shadow-[0_0_30px_rgba(0,212,255,0.3)]',
          )}
        >
          {isLocked ? (
            <Lock className="h-8 w-8 text-gray-500" />
          ) : (
            <>
              <BookOpen className={cn('h-6 w-6 md:h-7 md:w-7', isCompleted ? 'text-emerald-400' : 'text-cyan-400')} />
              <div className="flex items-center gap-0.5 mt-1">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={cn('h-2.5 w-2.5', s <= (story.stars || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600')}
                  />
                ))}
              </div>
            </>
          )}
        </div>
        <p className={cn(
          'text-[10px] md:text-xs font-medium mt-1.5 text-center max-w-24 truncate px-1',
          isLocked ? 'text-gray-500' : isCompleted ? 'text-emerald-300' : 'text-white',
        )}>
          {story.title}
        </p>
      </button>

      {index < total - 1 && (
        <div className="absolute -right-16 md:-right-20 top-1/2 -translate-y-1/2 z-0 hidden md:block">
          <svg width="48" height="4" className="text-gray-700">
            <line x1="0" y1="2" x2="48" y2="2" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
          </svg>
        </div>
      )}
    </motion.div>
  );
}

function StoryDetailModal({ story, onClose, onBegin }: { story: any; onClose: () => void; onBegin: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-[#0a0a1a] border border-white/10 rounded-2xl p-6 max-w-lg w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-white">{story.title}</h2>
            <p className="text-sm text-muted-foreground mt-1">{story.genre} · Level {story.level}</p>
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((s) => (
              <Star key={s} className={cn('h-4 w-4', s <= (story.stars || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600')} />
            ))}
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{story.description}</p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white/5 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Chapters</p>
            <p className="text-lg font-bold text-white">{story.totalChapters}</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Progress</p>
            <p className="text-lg font-bold text-cyan-400">{story.progress}%</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Target WPM</p>
            <p className="text-lg font-bold text-orange-400">{story.wpmGoal || 60}</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Target Acc</p>
            <p className="text-lg font-bold text-emerald-400">{story.accuracyGoal || 90}%</p>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4 p-3 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-xl border border-yellow-500/20">
          <Crown className="h-5 w-5 text-yellow-400" />
          <div className="text-sm">
            <span className="text-yellow-300 font-semibold">{story.xpReward || 100} XP</span>
            <span className="text-muted-foreground"> · </span>
            <span className="text-yellow-300 font-semibold">{story.goldReward || 50} Gold</span>
            <span className="text-muted-foreground"> rewards</span>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">Close</Button>
          <Button onClick={onBegin} className="flex-1 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 gap-2">
            <Sword className="h-4 w-4" />
            {story.completed ? 'Continue' : 'Begin Adventure'}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

const MOCK_ADVENTURE_STORIES = [
  {
    id: 'adv-1',
    title: '1: Cyber Kingdom',
    genre: 'Sci-Fi',
    level: 1,
    unlocked: true,
    completed: true,
    stars: 3,
    progress: 100,
    wpmGoal: 40,
    accuracyGoal: 90,
    xpReward: 150,
    goldReward: 50,
    totalChapters: 5,
    description: 'Enter the Cyber Kingdom where neon lights illuminate the path to typing mastery. Beat the first speed challenge to advance!',
  },
  {
    id: 'adv-2',
    title: '2: Neon Overdrive',
    genre: 'Cyberpunk',
    level: 2,
    unlocked: true,
    completed: false,
    stars: 2,
    progress: 60,
    wpmGoal: 50,
    accuracyGoal: 92,
    xpReward: 250,
    goldReward: 100,
    totalChapters: 6,
    description: 'Race through city streets at breakneck typing speeds. High precision required to dodge obstacles.',
  },
  {
    id: 'adv-3',
    title: '3: Dragon\'s Lair',
    genre: 'Fantasy',
    level: 3,
    unlocked: true,
    completed: false,
    stars: 0,
    progress: 0,
    wpmGoal: 65,
    accuracyGoal: 95,
    xpReward: 400,
    goldReward: 200,
    totalChapters: 8,
    description: 'Face the ancient dragon in a test of continuous typing flow. Keep your streak alive to unleash special combos!',
  },
  {
    id: 'adv-4',
    title: '4: Space Odyssey',
    genre: 'Sci-Fi',
    level: 4,
    unlocked: false,
    completed: false,
    stars: 0,
    progress: 0,
    wpmGoal: 75,
    accuracyGoal: 96,
    xpReward: 600,
    goldReward: 350,
    totalChapters: 10,
    description: 'Navigate deep space anomalies where fast fingers and zero mistakes are the only way home.',
  },
  {
    id: 'adv-5',
    title: '5: Shadow Realm',
    genre: 'Dark Fantasy',
    level: 5,
    unlocked: false,
    completed: false,
    stars: 0,
    progress: 0,
    wpmGoal: 85,
    accuracyGoal: 98,
    xpReward: 850,
    goldReward: 500,
    totalChapters: 12,
    description: 'Deep in the shadow realm, boss monsters test your muscle memory under intense pressure.',
  },
  {
    id: 'adv-6',
    title: '6: Final Citadel',
    genre: 'Legendary',
    level: 6,
    unlocked: false,
    completed: false,
    stars: 0,
    progress: 0,
    wpmGoal: 100,
    accuracyGoal: 99,
    xpReward: 1500,
    goldReward: 1000,
    totalChapters: 15,
    description: 'The ultimate typing fortress. Only true typing grandmasters can conquer the Final Citadel.',
  },
];

export default function AdventurePage() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const [selectedStory, setSelectedStory] = useState<any>(null);
  const [currentRealm, setCurrentRealm] = useState(0);

  const { data: mapData, isLoading } = useQuery({
    queryKey: ['adventure-map', user?.id],
    queryFn: () => adventureApi.getMap(),
    enabled: !!user?.id,
  });

  const fetchedStories: any[] = (mapData as any)?.data || [];
  const stories: any[] = fetchedStories.length > 0 ? fetchedStories : MOCK_ADVENTURE_STORIES;

  const realmSize = 4;
  const realms = useMemo(() => {
    const result = [];
    for (let i = 0; i < stories.length; i += realmSize) {
      result.push(stories.slice(i, i + realmSize));
    }
    return result;
  }, [stories]);

  const currentStories = realms[currentRealm] || [];
  const totalCompleted = stories.filter((s: any) => s.completed).length;
  const totalStories = stories.length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <Map className="h-8 w-8 text-cyan-400" />
          <div>
            <h1 className="text-3xl font-black bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">Adventure Map</h1>
            <p className="text-muted-foreground text-sm">Type your way through epic stories and earn legendary rewards</p>
          </div>
        </div>
      </motion.div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <Skeleton className="w-24 h-24 rounded-2xl" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      ) : stories.length === 0 ? (
        <Card className="bg-[#0a0a1a]/80 border-white/5">
          <CardContent className="p-12 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
              <Scroll className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            </motion.div>
            <h3 className="text-xl font-bold mb-2">No adventures yet</h3>
            <p className="text-muted-foreground max-w-md mx-auto">Stories are being written. Check back soon for new typing adventures!</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {realms.map((realm, i) => (
              <Button
                key={i}
                variant={currentRealm === i ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCurrentRealm(i)}
                className={cn(
                  'gap-2 whitespace-nowrap',
                  currentRealm === i && 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40',
                )}
              >
                <Compass className="h-3.5 w-3.5" />
                Realm {i + 1}
                <Badge variant="outline" className="text-[10px] px-1">
                  {realm.filter((s: any) => s.completed).length}/{realm.length}
                </Badge>
              </Button>
            ))}
          </div>

          <Card className="bg-[#0a0a1a]/80 border-white/5 backdrop-blur relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,212,255,0.05)_0%,transparent_60%)] pointer-events-none" />
            <CardContent className="p-8 md:p-12">
              <div className="flex items-center justify-center gap-4 md:gap-8 lg:gap-12 flex-wrap">
                <AnimatePresence mode="popLayout">
                  {currentStories.map((story: any, i: number) => (
                    <StoryNode
                      key={story.id}
                      story={story}
                      index={i}
                      total={currentStories.length}
                      selected={selectedStory?.id === story.id}
                      onSelect={() => setSelectedStory(story)}
                    />
                  ))}
                </AnimatePresence>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0a0a1a]/80 border-white/5">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Map className="h-4 w-4 text-cyan-400" />
                  Map Progress
                </p>
                <span className="text-sm font-bold text-white">{totalCompleted}/{totalStories} complete</span>
              </div>
              <Progress value={totalStories > 0 ? (totalCompleted / totalStories) * 100 : 0} className="h-2 bg-white/5" />
              <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Sword className="h-3.5 w-3.5 text-emerald-400" /> {totalCompleted} Completed</span>
                <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5 text-cyan-400" /> {totalStories - totalCompleted} Remaining</span>
                <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-yellow-400" /> {stories.reduce((s: number, st: any) => s + (st.stars || 0), 0)} Stars</span>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <AnimatePresence>
        {selectedStory && (
          <StoryDetailModal
            story={selectedStory}
            onClose={() => setSelectedStory(null)}
            onBegin={() => {
              setSelectedStory(null);
              router.push(`/adventure/${selectedStory.id}`);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
