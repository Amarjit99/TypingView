'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn, getInitials, truncate } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  Search, Users, BookOpen, BookMarked, FileText, ChevronRight,
  Loader2, X, Filter, Clock, ArrowRight, Star,
} from 'lucide-react';

interface SearchUser {
  id: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  level: number;
  xp?: number;
}

interface SearchLesson {
  id: string;
  title: string;
  description?: string;
  type: string;
  difficulty: string;
  wordCount: number;
  estimatedDuration?: number;
}

interface SearchCourse {
  id: string;
  title: string;
  description?: string;
  difficulty: string;
  category?: string;
  thumbnailUrl?: string;
  totalLessons: number;
  estimatedHours?: number;
}

interface SearchStory {
  id: string;
  title: string;
  description?: string;
  genre?: string;
  difficulty: string;
  coverImageUrl?: string;
  author?: string;
  totalChapters: number;
}

interface SearchResults {
  query: string;
  results: {
    users?: SearchUser[];
    lessons?: SearchLesson[];
    courses?: SearchCourse[];
    stories?: SearchStory[];
  };
  total: number;
}

const difficultyColors: Record<string, string> = {
  beginner: 'bg-green-500/10 text-green-600 dark:text-green-400',
  intermediate: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
  advanced: 'bg-red-500/10 text-red-600 dark:text-red-400',
  expert: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
};

function ResultSection({
  title,
  icon: Icon,
  children,
  count,
}: {
  title: string;
  icon: any;
  children: React.ReactNode;
  count: number;
}) {
  if (count === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="font-medium text-sm">{title}</h3>
        <Badge variant="outline" className="text-[10px]">{count}</Badge>
      </div>
      <div className="space-y-2">{children}</div>
    </motion.div>
  );
}

function UserResult({ user }: { user: SearchUser }) {
  const router = useRouter();

  return (
    <button
      onClick={() => router.push(`/profile/${user.username}`)}
      className="w-full flex items-center gap-3 rounded-lg border p-3 hover:bg-accent/50 transition-colors text-left"
    >
      <Avatar className="h-10 w-10">
        {user.avatarUrl ? <AvatarImage src={user.avatarUrl} /> : null}
        <AvatarFallback>{getInitials(user.displayName || user.username)}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{user.displayName || user.username}</p>
        <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
        {user.bio && <p className="text-xs text-muted-foreground truncate mt-0.5">{user.bio}</p>}
      </div>
      <div className="text-right shrink-0">
        <Badge variant="secondary" className="text-[10px]">Level {user.level}</Badge>
      </div>
    </button>
  );
}

function LessonResult({ lesson }: { lesson: SearchLesson }) {
  const router = useRouter();

  return (
    <button
      onClick={() => router.push(`/practice?lesson=${lesson.id}`)}
      className="w-full flex items-center gap-3 rounded-lg border p-3 hover:bg-accent/50 transition-colors text-left"
    >
      <div className="rounded-lg bg-primary/10 p-2 shrink-0">
        <BookOpen className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{lesson.title}</p>
        {lesson.description && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">{lesson.description}</p>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge variant="outline" className={cn('text-[10px]', difficultyColors[lesson.difficulty])}>
          {lesson.difficulty}
        </Badge>
        <span className="text-[10px] text-muted-foreground">{lesson.wordCount} words</span>
      </div>
    </button>
  );
}

function CourseResult({ course }: { course: SearchCourse }) {
  const router = useRouter();

  return (
    <button
      onClick={() => router.push(`/courses/${course.id}`)}
      className="w-full flex items-center gap-3 rounded-lg border p-3 hover:bg-accent/50 transition-colors text-left"
    >
      <div className="rounded-lg bg-primary/10 p-2 shrink-0">
        <BookMarked className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{course.title}</p>
        {course.description && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">{course.description}</p>
        )}
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[10px] text-muted-foreground">{course.totalLessons} lessons</span>
          {course.estimatedHours && (
            <span className="text-[10px] text-muted-foreground">~{course.estimatedHours}h</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge variant="outline" className={cn('text-[10px]', difficultyColors[course.difficulty])}>
          {course.difficulty}
        </Badge>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </button>
  );
}

function StoryResult({ story }: { story: SearchStory }) {
  const router = useRouter();

  return (
    <button
      onClick={() => router.push(`/stories/${story.id}`)}
      className="w-full flex items-center gap-3 rounded-lg border p-3 hover:bg-accent/50 transition-colors text-left"
    >
      <div className="rounded-lg bg-primary/10 p-2 shrink-0">
        <FileText className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{story.title}</p>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {story.author ? `by ${story.author}` : story.description || ''}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[10px] text-muted-foreground">{story.totalChapters} chapters</span>
          {story.genre && (
            <Badge variant="secondary" className="text-[9px]">{story.genre}</Badge>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge variant="outline" className={cn('text-[10px]', difficultyColors[story.difficulty])}>
          {story.difficulty}
        </Badge>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </button>
  );
}

function SearchInput({
  value,
  onChange,
  onClear,
  isLoading,
}: {
  value: string;
  onChange: (v: string) => void;
  onClear: () => void;
  isLoading: boolean;
}) {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        placeholder="Search users, lessons, courses, stories..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9 pr-10 h-12 text-base"
        autoFocus
      />
      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        {value && !isLoading && (
          <button onClick={onClear} className="p-0.5 hover:bg-accent rounded transition-colors">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedQuery(query), 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['search', debouncedQuery],
    queryFn: async () => {
      const res = await api.get('/search', { params: { q: debouncedQuery, limit: 10 } });
      return res.data.data as SearchResults;
    },
    enabled: debouncedQuery.trim().length >= 2,
  });

  const results = data?.results;
  const totalResults = data?.total || 0;
  const hasResults = totalResults > 0;
  const shouldSearch = debouncedQuery.trim().length >= 2;

  const handleClear = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    inputRef.current?.focus();
  }, []);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Search</h1>
        <p className="text-muted-foreground">Find lessons, courses, stories, and typists</p>
      </div>

      <SearchInput value={query} onChange={setQuery} onClear={handleClear} isLoading={isLoading} />

      {!shouldSearch && (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <Search className="h-16 w-16 text-muted-foreground/20" />
          <div>
            <h3 className="text-lg font-medium">Search across the platform</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Type at least 2 characters to search for users, lessons, courses, and stories
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-2">
            {['javascript', 'touch typing', 'creative writing', 'python'].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => setQuery(suggestion)}
                className="px-3 py-1.5 rounded-full border text-xs text-muted-foreground hover:bg-accent transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {isLoading && shouldSearch && (
        <div className="space-y-4">
          <Skeleton className="h-6 w-32" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      )}

      {isError && shouldSearch && (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm text-destructive">An error occurred while searching. Please try again.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => setQuery(query)}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && shouldSearch && !isError && !hasResults && (
        <Card>
          <CardContent className="p-12 text-center">
            <Search className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
            <h3 className="text-lg font-medium">No results found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              No results match &ldquo;{debouncedQuery}&rdquo;. Try different keywords or check your spelling.
            </p>
          </CardContent>
        </Card>
      )}

      {!isLoading && hasResults && results && (
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Found {totalResults} result{totalResults !== 1 ? 's' : ''} for &ldquo;{debouncedQuery}&rdquo;
          </p>

          <ResultSection title="Users" icon={Users} count={results.users?.length || 0}>
            {results.users?.map((user) => (
              <UserResult key={user.id} user={user} />
            ))}
          </ResultSection>

          <ResultSection title="Lessons" icon={BookOpen} count={results.lessons?.length || 0}>
            {results.lessons?.map((lesson) => (
              <LessonResult key={lesson.id} lesson={lesson} />
            ))}
          </ResultSection>

          <ResultSection title="Courses" icon={BookMarked} count={results.courses?.length || 0}>
            {results.courses?.map((course) => (
              <CourseResult key={course.id} course={course} />
            ))}
          </ResultSection>

          <ResultSection title="Stories" icon={FileText} count={results.stories?.length || 0}>
            {results.stories?.map((story) => (
              <StoryResult key={story.id} story={story} />
            ))}
          </ResultSection>
        </div>
      )}
    </div>
  );
}
