import { SubscriptionTier } from './enums';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  logoUrl?: string;
  website?: string;
  description: string;
  industry?: string;
  size?: string;
  subscriptionTier: SubscriptionTier;
  isVerified: boolean;
  isActive: boolean;
  settings: OrganizationSettings;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationSettings {
  maxTeachers: number;
  maxStudents: number;
  allowSocialLogin: boolean;
  requireMfa: boolean;
  sessionTimeout: number;
  ipWhitelist: string[];
  features: Record<string, boolean>;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'TEACHER' | 'STUDENT';
  joinedAt: Date;
  invitedBy?: string;
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  permissions: string[];
}

export interface TeacherDashboardData {
  totalStudents: number;
  activeStudents: number;
  averageClassWpm: number;
  averageClassAccuracy: number;
  studentPerformance: StudentPerformance[];
  recentActivity: RecentActivity[];
  assignments: Assignment[];
}

export interface StudentPerformance {
  userId: string;
  username: string;
  displayName: string;
  wpm: number;
  accuracy: number;
  improvement: number;
  lessonsCompleted: number;
  lastActive: Date;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  courseId?: string;
  lessonIds: string[];
  assignedTo: string[];
  dueDate?: Date;
  isRequired: boolean;
  createdAt: Date;
}

export interface RecentActivity {
  userId: string;
  username: string;
  action: string;
  timestamp: Date;
  details?: string;
}
