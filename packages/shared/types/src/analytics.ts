export interface UserAnalytics {
  userId: string;
  totalSessions: number;
  totalTimeTyped: number;
  totalCharsTyped: number;
  averageWpm: number;
  averageAccuracy: number;
  bestWpm: number;
  bestAccuracy: number;
  wpmHistory: DataPoint[];
  accuracyHistory: DataPoint[];
  dailyActivity: DailyActivity[];
  weeklyActivity: WeeklyActivity[];
  monthlyActivity: MonthlyActivity[];
  weakKeys: WeakKeyAnalytic[];
  strongKeys: StrongKeyAnalytic[];
  fingerUsage: FingerUsage[];
  improvementRate: number;
  consistencyScore: number;
}

export interface DataPoint {
  date: string;
  value: number;
  label?: string;
}

export interface DailyActivity {
  date: string;
  sessions: number;
  timeTyped: number;
  lessonsCompleted: number;
  xpEarned: number;
}

export interface WeeklyActivity {
  week: string;
  year: number;
  sessions: number;
  averageWpm: number;
  averageAccuracy: number;
  totalTime: number;
  xpEarned: number;
}

export interface MonthlyActivity {
  month: string;
  year: number;
  sessions: number;
  averageWpm: number;
  averageAccuracy: number;
  totalTime: number;
  xpEarned: number;
  lessonsCompleted: number;
}

export interface WeakKeyAnalytic {
  key: string;
  accuracy: number;
  errorCount: number;
  totalCount: number;
  avgSpeed: number;
  trend: string;
}

export interface StrongKeyAnalytic {
  key: string;
  accuracy: number;
  avgSpeed: number;
  consistency: number;
}

export interface FingerUsage {
  finger: string;
  hand: string;
  usagePercentage: number;
  accuracy: number;
  avgSpeed: number;
}

export interface PerformanceReport {
  period: string;
  startDate: Date;
  endDate: Date;
  summary: ReportSummary;
  trends: ReportTrend[];
  recommendations: string[];
}

export interface ReportSummary {
  totalSessions: number;
  totalTime: number;
  averageWpm: number;
  averageAccuracy: number;
  improvement: number;
  consistencyScore: number;
  bestSession: {
    date: Date;
    wpm: number;
    accuracy: number;
  };
}

export interface ReportTrend {
  metric: string;
  direction: 'up' | 'down' | 'stable';
  percentage: number;
  period: string;
}

export interface AdminAnalytics {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  totalSessions: number;
  averageWpm: number;
  averageAccuracy: number;
  totalRevenue: number;
  activeSubscriptions: number;
  userGrowth: DataPoint[];
  revenueGrowth: DataPoint[];
  popularLessons: PopularItem[];
  peakUsageHours: PeakHour[];
}

export interface PopularItem {
  id: string;
  name: string;
  count: number;
  type: string;
}

export interface PeakHour {
  hour: number;
  sessions: number;
  dayOfWeek: number;
}
