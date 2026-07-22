'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { storyCreatorApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { cn, formatDate, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Plus, FileText, Eye, Edit3, Trash2, Send, BookOpen,
  Search, Filter, Clock, Heart, Star, Play,
} from 'lucide-react';

const difficultyColors: Record<string, string> = {
  EASY: 'text-green-500 bg-green-500/10',
  NORMAL: 'text-blue-500 bg-blue-500/10',
  HARD: 'text-orange-500 bg-orange-500/10',
  EXPERT: 'text-red-500 bg-red-500/10',
};

export default function StoryCreatorHubPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [browseSearch, setBrowseSearch] = useState('');
  const [browseGenre, setBrowseGenre] = useState('');
  const [browseSort, setBrowseSort] = useState<'newest' | 'popular' | 'top_rated'>('newest');

  const { data: myStoriesData, isLoading: myStoriesLoading } = useQuery({
    queryKey: ['my-stories'],
    queryFn: () => storyCreatorApi.getMine(),
  });

  const { data: publishedData, isLoading: publishedLoading } = useQuery({
    queryKey: ['published-stories', browseGenre, browseSort, browseSearch],
    queryFn: () => storyCreatorApi.getPublished({ genre: browseGenre || undefined, sort: browseSort, search: browseSearch || undefined }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => storyCreatorApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-stories'] });
      toast.success('Story deleted');
    },
    onError: () => toast.error('Failed to delete story'),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => storyCreatorApi.publish(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-stories'] });
      toast.success('Story published!');
    },
    onError: () => toast.error('Failed to publish story'),
  });

  const myStories = myStoriesData?.data?.data ?? [];
  const published = publishedData?.data?.data?.stories ?? [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            Story Creator
          </h1>
          <p className="text-muted-foreground">Create, publish, and share your typing stories with the community.</p>
        </div>
        <Button onClick={() => router.push('/story-creator/create')} className="gap-2">
          <Plus className="h-4 w-4" />
          Create New Story
        </Button>
      </div>

      <Tabs defaultValue="mine">
        <TabsList className="bg-white/5">
          <TabsTrigger value="mine" className="gap-2">
            <Edit3 className="h-4 w-4" />
            My Stories
          </TabsTrigger>
          <TabsTrigger value="browse" className="gap-2">
            <Eye className="h-4 w-4" />
            Browse Published
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mine" className="space-y-4">
          {myStoriesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
            </div>
          ) : myStories.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-1">No stories yet</h3>
                <p className="text-sm text-muted-foreground mb-4">Create your first typing story to share with the community.</p>
                <Button onClick={() => router.push('/story-creator/create')} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Story
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myStories.map((story: any) => (
                <motion.div
                  key={story.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card className="h-full flex flex-col">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base line-clamp-2">{story.title}</CardTitle>
                        <Badge variant={story.status === 'PUBLISHED' ? 'success' : 'secondary'} className="shrink-0">
                          {story.status}
                        </Badge>
                      </div>
                      <CardDescription className="flex items-center gap-2 flex-wrap">
                        <Badge className={cn('text-xs', difficultyColors[story.difficulty] || '')}>
                          {story.difficulty}
                        </Badge>
                        <span className="text-xs">{story.genre}</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pb-2 flex-1">
                      <p className="text-sm text-muted-foreground line-clamp-2">{story.description}</p>
                      <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Play className="h-3 w-3" />{story.plays}</span>
                        <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{story.likes}</span>
                        <span className="flex items-center gap-1"><Star className="h-3 w-3" />{story.rating}</span>
                        <span>{story.wordCount} words</span>
                      </div>
                    </CardContent>
                    <CardFooter className="gap-2 pt-2">
                      <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => router.push(`/story-creator/${story.id}/edit`)}>
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </Button>
                      {story.status !== 'PUBLISHED' && (
                        <Button size="sm" variant="default" className="flex-1 gap-1" onClick={() => publishMutation.mutate(story.id)}>
                          <Send className="h-3.5 w-3.5" /> Publish
                        </Button>
                      )}
                      <Button size="sm" variant="destructive" className="gap-1" onClick={() => { if (confirm('Delete this story?')) deleteMutation.mutate(story.id); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="browse" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search stories..."
                className="pl-9"
                value={browseSearch}
                onChange={(e) => setBrowseSearch(e.target.value)}
              />
            </div>
            <select
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              value={browseGenre}
              onChange={(e) => setBrowseGenre(e.target.value)}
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
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              value={browseSort}
              onChange={(e) => setBrowseSort(e.target.value as any)}
            >
              <option value="newest">Newest</option>
              <option value="popular">Most Plays</option>
              <option value="top_rated">Top Rated</option>
            </select>
          </div>

          {publishedLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
            </div>
          ) : published.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-1">No published stories found</h3>
                <p className="text-sm text-muted-foreground">Be the first to publish a story!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {published.map((story: any) => (
                <StoryCard key={story.id} story={story} onPlay={() => router.push(`/stories/${story.id}`)} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StoryCard({ story, onPlay }: { story: any; onPlay: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="h-full flex flex-col group transition-shadow hover:shadow-md">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base line-clamp-2">{story.title}</CardTitle>
            <Badge className={cn('text-xs shrink-0', difficultyColors[story.difficulty] || '')}>
              {story.difficulty}
            </Badge>
          </div>
          <CardDescription className="flex items-center gap-2 text-xs">
            <span>By {story.author?.displayName || story.author?.username || 'Unknown'}</span>
            <span>·</span>
            <span>{story.genre}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-2 flex-1">
          <p className="text-sm text-muted-foreground line-clamp-2">{story.description}</p>
          <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Play className="h-3 w-3" />{formatNumber(story.plays)}</span>
            <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{formatNumber(story.likes)}</span>
            <span className="flex items-center gap-1"><Star className="h-3 w-3" />{story.rating.toFixed(1)}</span>
            <span>{story.wordCount} words</span>
          </div>
        </CardContent>
        <CardFooter className="pt-2">
          <Button size="sm" className="w-full gap-1.5" onClick={onPlay}>
            <Play className="h-4 w-4" /> Play Story
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
