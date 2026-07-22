import { UserRole, AuthProvider, KeyboardLayout } from './enums';

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  passwordHash: string;
  role: UserRole;
  isEmailVerified: boolean;
  isMfaEnabled: boolean;
  mfaSecret?: string;
  avatarUrl?: string;
  bio?: string;
  keyboardLayout: KeyboardLayout;
  provider: AuthProvider;
  providerId?: string;
  lastLoginAt?: Date;
  xp: number;
  coins: number;
  level: number;
  streak: number;
  longestStreak: number;
  totalLessonsCompleted: number;
  totalTimeTyped: number;
  averageWpm: number;
  averageAccuracy: number;
  bestWpm: number;
  bestAccuracy: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  role: UserRole;
  xp: number;
  coins: number;
  level: number;
  streak: number;
  totalLessonsCompleted: number;
  totalTimeTyped: number;
  averageWpm: number;
  averageAccuracy: number;
  bestWpm: number;
  bestAccuracy: number;
  createdAt: Date;
}

export interface CreateUserDto {
  email: string;
  username: string;
  password: string;
  displayName?: string;
  provider?: AuthProvider;
  providerId?: string;
}

export interface UpdateUserDto {
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  keyboardLayout?: KeyboardLayout;
}

export type UpdateUserInput = UpdateUserDto;
export type UpdateSettingsInput = Partial<UserSettings>;

export interface UserSettings {
  id: string;
  userId: string;
  keyboardLayout: KeyboardLayout;
  theme: 'light' | 'dark' | 'system';
  fontSize: number;
  fontFamily: string;
  soundEnabled: boolean;
  soundVolume: number;
  showTimer: boolean;
  showWpm: boolean;
  showAccuracy: boolean;
  showLiveWpm: boolean;
  showHeatmap: boolean;
  focusMode: boolean;
  language: string;
  reducedMotion: boolean;
  highContrast: boolean;
}
