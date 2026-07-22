export interface Story {
  id: string;
  title: string;
  description: string;
  genre: string;
  chapters: StoryChapter[];
  coverImageUrl?: string;
  totalChapters: number;
  totalWords: number;
  difficulty: string;
  isPublished: boolean;
  author: string;
  tags: string[];
  rating: number;
  completedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoryChapter {
  id: string;
  storyId: string;
  title: string;
  content: string;
  chapterNumber: number;
  wordCount: number;
  xpReward: number;
  coinReward: number;
  isLocked: boolean;
  requiredAccuracy?: number;
  requiredWpm?: number;
  summary?: string;
  characters?: string[];
  locations?: string[];
}

export interface StoryProgress {
  id: string;
  userId: string;
  storyId: string;
  currentChapter: number;
  isCompleted: boolean;
  chaptersCompleted: number[];
  startedAt: Date;
  completedAt?: Date;
  totalTimeSpent: number;
  averageWpm: number;
  averageAccuracy: number;
}

export interface StoryBook {
  id: string;
  title: string;
  author: string;
  description: string;
  coverImageUrl?: string;
  content: string;
  difficulty: string;
  wordCount: number;
  isPublished: boolean;
  genre: string;
  source?: string;
  license?: string;
}
