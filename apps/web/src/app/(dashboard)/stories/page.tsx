'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { storyApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  BookOpen,
  BookHeart,
  PlayCircle,
  RefreshCw,
  Layers,
  Sparkles,
} from 'lucide-react';

const difficultyVariant = (difficulty: string) => {
  switch (difficulty.toLowerCase()) {
    case 'beginner':
      return 'success' as const;
    case 'easy':
      return 'secondary' as const;
    case 'medium':
      return 'warning' as const;
    case 'hard':
      return 'destructive' as const;
    case 'expert':
      return 'premium' as const;
    default:
      return 'outline' as const;
  }
};

const containerVariants: any = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants: any = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' },
  },
};

function StoryCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-0">
        <Skeleton className="h-44 w-full rounded-t-xl rounded-b-none" />
        <div className="p-4 space-y-3">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <div className="flex gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="rounded-full bg-muted p-4 mb-4">
        <BookHeart className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-1">No stories available</h3>
      <p className="text-sm text-muted-foreground max-w-sm">
        Stories are being written. Check back soon for new immersive typing adventures.
      </p>
    </div>
  );
}

export default function StoriesPage() {
  const { data: storiesData, isLoading: storiesLoading } = useQuery({
    queryKey: ['stories'],
    queryFn: () => storyApi.list(),
  });

  const stories = storiesData?.data?.data ?? [];

  const loading = storiesLoading;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookHeart className="h-6 w-6 text-primary" />
            Story Mode
          </h1>
          <p className="text-muted-foreground">
            Type your way through immersive stories. Each keystroke advances the plot.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <StoryCardSkeleton key={i} />
          ))}
        </div>
      ) : stories.length === 0 ? (
        <EmptyState />
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {stories.map((story: any) => {
            const progress = story.progress ?? 0;
            const completedChapters = story.completedChapters ?? 0;
            const totalChapters = story.chapterCount ?? story.chapters?.length ?? 1;
            const isInProgress = progress > 0 && progress < 100;
            const isCompleted = progress >= 100;

            return (
              <motion.div key={story._id || story.id} variants={cardVariants}>
                <Card className="overflow-hidden flex flex-col h-full group transition-shadow hover:shadow-md">
                  <div className="relative h-44 bg-gradient-to-br from-emerald-500/20 via-teal-500/20 to-cyan-500/20 flex items-center justify-center overflow-hidden">
                    {story.coverImage ? (
                      <img
                        src={story.coverImage}
                        alt={story.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground/40">
                        <BookOpen className="h-14 w-14" />
                        <span className="text-xs font-medium uppercase tracking-wider">
                          {story.genre || 'Story'}
                        </span>
                      </div>
                    )}
                    <Badge
                      variant={difficultyVariant(story.difficulty)}
                      className="absolute top-3 right-3"
                    >
                      {story.difficulty}
                    </Badge>
                  </div>

                  <CardHeader className="pb-2">
                    <CardTitle className="text-base leading-snug line-clamp-2">
                      {story.title}
                    </CardTitle>
                    {story.genre && (
                      <CardDescription className="flex items-center gap-1.5">
                        <Sparkles className="h-3 w-3" />
                        {story.genre}
                      </CardDescription>
                    )}
                  </CardHeader>

                  <CardContent className="pb-2 space-y-3 flex-1">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" />
                        {completedChapters}/{totalChapters} chapters
                      </span>
                    </div>

                    {(isInProgress || isCompleted) && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{isCompleted ? 'Completed' : 'Progress'}</span>
                          <span>{Math.round(progress)}%</span>
                        </div>
                        <Progress value={progress} />
                      </div>
                    )}
                  </CardContent>

                  <CardFooter className="pt-2">
                    {isCompleted ? (
                      <Button
                        variant="outline"
                        className="w-full gap-1.5"
                        asChild
                      >
                        <a href={`/stories/${story._id || story.id}`}>
                          <RefreshCw className="h-4 w-4" />
                          Replay Story
                        </a>
                      </Button>
                    ) : isInProgress ? (
                      <Button
                        variant="default"
                        className="w-full gap-1.5"
                        asChild
                      >
                        <a href={`/stories/${story._id || story.id}`}>
                          <PlayCircle className="h-4 w-4" />
                          Continue Reading
                        </a>
                      </Button>
                    ) : (
                      <Button
                        variant="default"
                        className="w-full gap-1.5"
                        asChild
                      >
                        <a href={`/stories/${story._id || story.id}`}>
                          <BookOpen className="h-4 w-4" />
                          Start Story
                        </a>
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
