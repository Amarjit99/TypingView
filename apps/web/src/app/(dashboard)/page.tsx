'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useAppSelector } from '@/hooks/useAppSelector';
import { useQuery } from '@tanstack/react-query';
import { typingApi, analyticsApi, contentApi } from '@/lib/api';
import { DailyChallenges } from '@/components/game/DailyChallenges';
import { formatNumber, formatWpm, formatAccuracy, formatTime } from '@/lib/utils';
import Link from 'next/link';
import {
  Keyboard, TrendingUp, Target, Timer, Zap, Trophy, BookOpen,
  Users, Activity, Award, ChevronRight, Sparkles,
} from 'lucide-react';

function StatCard({ icon: Icon, label, value, subvalue, color }: any) {
  return (
    <Card className="glass">
      <CardContent className="p-4 lg:p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{value || '--'}</p>
            {subvalue && <p className="text-xs text-muted-foreground">{subvalue}</p>}
          </div>
          <div className={`rounded-lg p-2.5 ${color || 'bg-primary/10'}`}>
            <Icon className={`h-5 w-5 ${color ? 'text-white' : 'text-primary'}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function QuickAction({ href, icon: Icon, label, description }: any) {
  return (
    <Link href={href}>
      <Card className="glass cursor-pointer hover:bg-accent/50 transition-colors h-full">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="rounded-lg bg-primary/10 p-2.5">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">{label}</p>
            <p className="text-xs text-muted-foreground truncate">{description}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
        </CardContent>
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAppSelector((state) => state.auth);

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['typing-stats'],
    queryFn: () => typingApi.getStats(),
  });

  const { data: homeData } = useQuery({
    queryKey: ['home-content'],
    queryFn: () => contentApi.getHome(),
  });

  const stats = statsData?.data?.data;
  const home = homeData?.data?.data;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Welcome back, {user?.displayName || 'Typist'}!
          </h1>
          <p className="text-muted-foreground">Ready to improve your typing today?</p>
        </div>
        <Badge variant="premium" className="text-sm px-4 py-1.5">
          <Sparkles className="h-3.5 w-3.5 mr-1.5" />
          Level {user?.level || 1} · {formatNumber(user?.xp || 0)} XP
        </Badge>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4">
        <StatCard icon={Zap} label="WPM" value={statsLoading ? '--' : formatWpm(stats?.averageWpm || 0)} subvalue={`Best: ${formatWpm(stats?.bestWpm || 0)}`} color="bg-gradient-to-br from-indigo-500 to-purple-500" />
        <StatCard icon={Target} label="Accuracy" value={statsLoading ? '--' : formatAccuracy(stats?.averageAccuracy || 0)} subvalue={`Best: ${formatAccuracy(stats?.bestAccuracy || 0)}`} color="bg-gradient-to-br from-emerald-500 to-teal-500" />
        <StatCard icon={Timer} label="Total Time" value={statsLoading ? '--' : formatTime(stats?.totalTimeTyped || 0)} subvalue={`${formatNumber(stats?.totalLessons || 0)} lessons`} color="bg-gradient-to-br from-orange-500 to-red-500" />
        <StatCard icon={Activity} label="Streak" value={`${user?.streak || 0} days`} subvalue={`Best: ${user?.longestStreak || 0} days`} color="bg-gradient-to-br from-pink-500 to-rose-500" />
      </div>

      {/* Daily Challenges Widget */}
      <DailyChallenges />

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Quick Practice</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <QuickAction href="/practice" icon={Keyboard} label="Typing Test" description="Test your speed & accuracy" />
          <QuickAction href="/courses" icon={BookOpen} label="Courses" description="Structured learning path" />
          <QuickAction href="/multiplayer" icon={Users} label="Multiplayer" description="Compete with others" />
          <QuickAction href="/ai-coach" icon={Sparkles} label="AI Coach" description="Personalized guidance" />
        </div>
      </div>

      {/* Featured Content */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              Featured Lessons
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {home?.featuredLessons?.slice(0, 3).map((lesson: any) => (
              <Link key={lesson.id} href={`/practice?lesson=${lesson.id}`} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted transition-colors">
                <div>
                  <p className="text-sm font-medium">{lesson.title}</p>
                  <p className="text-xs text-muted-foreground">{lesson.type} · {lesson.difficulty}</p>
                </div>
                <Badge variant="outline" className="text-xs">{lesson.wordCount} words</Badge>
              </Link>
            ))}
            {(!home?.featuredLessons || home?.featuredLessons?.length === 0) && (
              <p className="text-sm text-muted-foreground text-center py-4">No featured lessons yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              Leaderboard Top 5
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {home?.leaderboard?.slice(0, 5).map((entry: any, i: number) => (
              <div key={entry.userId} className="flex items-center gap-3 p-2 rounded-lg">
                <span className={`w-6 text-center text-sm font-bold ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-orange-600' : 'text-muted-foreground'}`}>
                  #{i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{entry.displayName || entry.username}</p>
                </div>
                <span className="text-sm font-mono font-medium">{entry.wpm} wpm</span>
              </div>
            ))}
            {(!home?.leaderboard || home?.leaderboard?.length === 0) && (
              <p className="text-sm text-muted-foreground text-center py-4">No data yet</p>
            )}
            <Link href="/leaderboard" className="block text-center text-sm text-primary hover:underline pt-2">
              View full leaderboard
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
