import { Difficulty, KeyboardLayout } from './enums';

export interface Course {
  id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  category: string;
  thumbnailUrl?: string;
  estimatedHours: number;
  totalLessons: number;
  order: number;
  isPublished: boolean;
  tags: string[];
  prerequisites?: string[];
  learningObjectives: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CourseEnrollment {
  id: string;
  userId: string;
  courseId: string;
  course: Course;
  progress: number;
  startedAt: Date;
  completedAt?: Date;
  currentLessonIndex: number;
  isCompleted: boolean;
  certificateEarned: boolean;
}

export interface CourseLesson {
  id: string;
  courseId: string;
  title: string;
  description: string;
  order: number;
  difficulty: Difficulty;
  content: CourseLessonContent;
  xpReward: number;
  coinReward: number;
  requiredAccuracy: number;
  requiredWpm: number;
  isLocked: boolean;
}

export interface CourseLessonContent {
  instruction?: string;
  text: string;
  focusKeys?: string[];
  warmupText?: string;
  tips?: string[];
  practiceWords?: string[];
}
