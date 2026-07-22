'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { storyCreatorApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, formatNumber } from '@/lib/utils';
import {
  Search, Play, Heart, Star, Clock, Filter, BookOpen,
} from 'lucide-react';

const difficultyColors: Record<string, string> = {
  EASY: 'text-green-500 bg-green-500/10 border-green-500/20',
  NORMAL: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
  HARD: 'text-orange-500 bg-orange-500/10 border-orange-500/20',
  EXPERT: 'text-red-500 bg-red-500/10 border-red-500/20',
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

export default function BrowseStoriesPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [sort, setSort] = useState<'newest' | 'popular' | 'top_rated'>('newest');

  const { data, isLoading } = useQuery({
    queryKey: ['browse-user-stories', genre, difficulty, sort, search],
    queryFn: () => storyCreatorApi.getPublished({
      genre: genre || undefined,
      difficulty: difficulty || undefined,
      sort,
      search: search || undefined,
    }),
  });

  const stories = data?.data?.data?.stories ?? [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" />
          Community Stories
        </h1>
        <p className="text-muted-foreground">Discover typing stories created by the community. Play, rate, and enjoy!</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search stories by title or description..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="h-9 rounded-md border border-input bg-background px-3 text-sm min-w-[130px]"
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
        >
          <option value="">All Genres</option>
          <option value="FANTASY">Fantasy</option>
          <option value="SCI-FI">Sci-Fi</option>
          <option value="MYSTERY">Mystery</option>
          <option value="ROMANCE">Romance</option>
          <option value="HORROR">Horror</option>
          <option value="COMEDY">Comedy</option>
          <option value="ADVENTURE">Adventure</option>
        </select>
        <select
          className="h-9 rounded-md border border-input bg-background px-3 text-sm min-w-[120px]"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="NORMAL">Normal</option>
          <option value="HARD">Hard</option>
          <option value="EXPERT">Expert</option>
        </select>
        <select
          className="h-9 rounded-md border border-input bg-background px-3 text-sm min-w-[130px]"
          value={sort}
          onChange={(e) => setSort(e.target.value as any)}
        >
          <option value="newest">Newest</option>
          <option value="popular">Most Popular</option>
          <option value="top_rated">Top Rated</option>
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
                <div className="flex gap-3">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-9 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : stories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="rounded-full bg-muted p-4 mb-4">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-1">No stories found</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            {search || genre || difficulty
              ? 'Try adjusting your filters or search terms.'
              : 'No community stories have been published yet. Be the first!'}
          </p>
        </div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {stories.map((story: any) => (
            <motion.div key={story.id} variants={cardVariants}>
              <Card className="h-full flex flex-col group transition-shadow hover:shadow-md">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base line-clamp-2">{story.title}</CardTitle>
                    <Badge variant="outline" className={cn('text-xs shrink-0', difficultyColors[story.difficulty] || '')}>
                      {story.difficulty}
                    </Badge>
                  </div>
                  <CardDescription className="flex items-center gap-1.5 text-xs flex-wrap">
                    <span>By {story.author?.displayName || story.author?.username || 'Unknown'}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1"><Filter className="h-3 w-3" />{story.genre}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-2 flex-1">
                  <p className="text-sm text-muted-foreground line-clamp-2">{story.description}</p>
                  <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatNumber(story.plays)} plays</span>
                    <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{formatNumber(story.likes)}</span>
                    <span className="flex items-center gap-1"><Star className="h-3 w-3" />{story.rating?.toFixed(1) || '0.0'}</span>
                    <span>{story.wordCount} words</span>
                  </div>
                </CardContent>
                <CardFooter className="pt-2">
                  <Button
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={() => {
                      storyCreatorApi.incrementPlays(story.id);
                      router.push(`/stories/${story.id}`);
                    }}
                  >
                    <Play className="h-4 w-4" /> Play Story
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {data?.data?.data?.pagination && (
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          Page {data.data.data.pagination.page} of {data.data.data.pagination.totalPages} ({data.data.data.pagination.total} stories)
        </div>
      )}
    </div>
  );
}
