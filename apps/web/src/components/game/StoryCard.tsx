'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn, formatNumber, getInitials } from '@/lib/utils';
import { Play, Heart, Star, Clock, Filter } from 'lucide-react';
import { storyCreatorApi } from '@/lib/api';

const difficultyColors: Record<string, string> = {
  EASY: 'text-green-500 bg-green-500/10 border-green-500/20',
  NORMAL: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
  HARD: 'text-orange-500 bg-orange-500/10 border-orange-500/20',
  EXPERT: 'text-red-500 bg-red-500/10 border-red-500/20',
};

interface StoryCardProps {
  story: {
    id: string;
    title: string;
    description: string;
    genre: string;
    difficulty: string;
    wordCount: number;
    plays: number;
    likes: number;
    rating: number;
    author?: {
      id: string;
      username: string;
      displayName?: string;
      avatarUrl?: string;
    };
  };
  showPlay?: boolean;
  onPlay?: () => void;
  className?: string;
}

export function StoryCard({ story, showPlay = true, onPlay, className }: StoryCardProps) {
  const router = useRouter();

  const handlePlay = () => {
    if (onPlay) {
      onPlay();
    } else {
      storyCreatorApi.incrementPlays(story.id);
      router.push(`/stories/${story.id}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={cn('h-full flex flex-col group transition-shadow hover:shadow-md', className)}>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base line-clamp-2">{story.title}</CardTitle>
            <Badge variant="outline" className={cn('text-xs shrink-0', difficultyColors[story.difficulty] || '')}>
              {story.difficulty}
            </Badge>
          </div>
          <CardDescription className="flex items-center gap-2 text-xs flex-wrap">
            {story.author && (
              <span className="flex items-center gap-1.5">
                <Avatar className="h-5 w-5">
                  <AvatarFallback className="text-[9px]">{getInitials(story.author.displayName || story.author.username)}</AvatarFallback>
                </Avatar>
                {story.author.displayName || story.author.username}
              </span>
            )}
            <span>·</span>
            <span className="flex items-center gap-1"><Filter className="h-3 w-3" />{story.genre}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-2 flex-1">
          <p className="text-sm text-muted-foreground line-clamp-2">{story.description}</p>
          <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatNumber(story.plays)}</span>
            <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{formatNumber(story.likes)}</span>
            <span className="flex items-center gap-1"><Star className="h-3 w-3" />{story.rating?.toFixed(1) || '0.0'}</span>
            <span>{story.wordCount} words</span>
          </div>
        </CardContent>
        {showPlay && (
          <CardFooter className="pt-2">
            <Button size="sm" className="w-full gap-1.5" onClick={handlePlay}>
              <Play className="h-4 w-4" /> Play Story
            </Button>
          </CardFooter>
        )}
      </Card>
    </motion.div>
  );
}
