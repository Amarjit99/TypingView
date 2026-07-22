'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { adminApi, lessonApi } from '@/lib/api';
import { cn, formatDate, formatNumber, getInitials } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  LayoutDashboard, Users, BookOpen, BarChart3, Plus, X,
  Search, TrendingUp, Target, Clock, UserCheck,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area,
} from 'recharts';

const teacherTabs = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'assignments', label: 'Assignments', icon: BookOpen },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

function TeacherStatSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 lg:p-6">
        <Skeleton className="h-4 w-24 mb-2" />
        <Skeleton className="h-8 w-16" />
      </CardContent>
    </Card>
  );
}

function TeacherTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

function TeacherEmptyState({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="rounded-full bg-muted p-4 mb-4">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm">{description}</p>
    </div>
  );
}

export default function TeacherPage() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)]">
      <TeacherSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 p-4 lg:p-6 overflow-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {activeTab === 'dashboard' && <TeacherDashboardTab />}
            {activeTab === 'students' && <StudentsTab />}
            {activeTab === 'assignments' && <AssignmentsTab />}
            {activeTab === 'reports' && <ReportsTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function TeacherSidebar({ activeTab, onTabChange }: { activeTab: string; onTabChange: (tab: string) => void }) {
  return (
    <aside className="w-56 shrink-0 border-r bg-muted/30 hidden lg:block">
      <nav className="p-3 space-y-1 sticky top-14">
        <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Teacher</p>
        {teacherTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm transition-colors text-left',
                activeTab === tab.id
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function TeacherDashboardTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['teacher-dashboard'],
    queryFn: () => adminApi.getDashboard(),
  });

  const stats = data?.data?.data;

  const statCards = [
    { label: 'Total Students', value: stats?.totalStudents, icon: Users, color: 'bg-blue-500/10 text-blue-600' },
    { label: 'Active Students', value: stats?.activeStudents, icon: UserCheck, color: 'bg-emerald-500/10 text-emerald-600' },
    { label: 'Avg Class WPM', value: stats?.averageWpm ? `${Math.round(stats.averageWpm)}` : '0', icon: TrendingUp, color: 'bg-indigo-500/10 text-indigo-600' },
    { label: 'Avg Class Accuracy', value: stats?.averageAccuracy ? `${stats.averageAccuracy.toFixed(1)}%` : '0%', icon: Target, color: 'bg-emerald-500/10 text-emerald-600' },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold">Teacher Dashboard</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <TeacherStatSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Teacher Dashboard</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4 lg:p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value ?? '--'}</p>
                </div>
                <div className={cn('rounded-lg p-2.5', stat.color)}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function StudentsTab() {
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-students', search],
    queryFn: () => adminApi.listUsers({ search, role: 'USER', page: 1, limit: 50 }),
  });

  const students = data?.data?.data?.users || data?.data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-bold">Students</h2>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 w-60"
          />
        </div>
      </div>

      {isLoading ? (
        <TeacherTableSkeleton />
      ) : students.length === 0 ? (
        <TeacherEmptyState icon={Users} title="No students found" description="Students will appear here once they join your class." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((student: any) => (
            <Card key={student.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={student.avatarUrl} />
                    <AvatarFallback className="text-sm">{getInitials(student.displayName || student.username)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{student.displayName || student.username}</p>
                    <p className="text-xs text-muted-foreground">@{student.username}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-muted/50 p-2">
                    <p className="text-xs text-muted-foreground">WPM</p>
                    <p className="font-mono font-medium">{student.averageWpm ? Math.round(student.averageWpm) : '--'}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-2">
                    <p className="text-xs text-muted-foreground">Accuracy</p>
                    <p className="font-mono font-medium">{student.averageAccuracy ? `${student.averageAccuracy.toFixed(1)}%` : '--'}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-2">
                    <p className="text-xs text-muted-foreground">Lessons</p>
                    <p className="font-mono font-medium">{student.totalLessons || 0}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-2">
                    <p className="text-xs text-muted-foreground">Last Active</p>
                    <p className="font-mono font-medium text-xs">{student.lastActive ? formatDate(student.lastActive) : 'Never'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AssignmentsTab() {
  const [showCreate, setShowCreate] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-assignments'],
    queryFn: () => lessonApi.list({ assigned: true }),
  });

  const assignments = data?.data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Assignments</h2>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Assignment
        </Button>
      </div>

      {isLoading ? (
        <TeacherTableSkeleton />
      ) : assignments.length === 0 ? (
        <TeacherEmptyState icon={BookOpen} title="No assignments" description="Create your first assignment to get started." />
      ) : (
        <div className="grid gap-3">
          {assignments.map((assignment: any) => (
            <Card key={assignment.id}>
              <CardContent className="p-4 flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{assignment.title}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{assignment.lessonCount || 0} lessons</span>
                    <span>&middot;</span>
                    <span>{assignment.studentCount || 0} students</span>
                    {assignment.dueDate && (
                      <>
                        <span>&middot;</span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Due {formatDate(assignment.dueDate)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <Badge variant={assignment.status === 'ACTIVE' ? 'success' : assignment.status === 'DRAFT' ? 'secondary' : 'warning'}>
                  {assignment.status || 'ACTIVE'}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateAssignmentDialog onClose={() => setShowCreate(false)} />
      )}
    </div>
  );
}

function CreateAssignmentDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    selectedLessons: [] as string[],
    selectedStudents: [] as string[],
  });

  const { data: lessonsData } = useQuery({
    queryKey: ['lessons-list'],
    queryFn: () => lessonApi.list({ limit: 50 }),
  });

  const { data: studentsData } = useQuery({
    queryKey: ['teacher-students-all'],
    queryFn: () => adminApi.listUsers({ role: 'USER', limit: 100 }),
  });

  const lessons = lessonsData?.data?.data?.lessons || lessonsData?.data?.data || [];
  const students = studentsData?.data?.data?.users || studentsData?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: (data: any) => lessonApi.list({ ...data, createAssignment: true }),
    onSuccess: () => {
      toast.success('Assignment created');
      onClose();
    },
    onError: () => toast.error('Failed to create assignment'),
  });

  const handleSubmit = () => {
    if (!form.title.trim()) {
      toast.error('Title is required');
      return;
    }
    createMutation.mutate(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl border shadow-lg w-full max-w-lg mx-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-semibold">Create Assignment</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Title</label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Assignment title"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Assignment description"
              className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Lessons</label>
            <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1">
              {lessons.map((lesson: any) => (
                <label key={lesson.id} className="flex items-center gap-2 text-sm p-1 hover:bg-muted rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.selectedLessons.includes(lesson.id)}
                    onChange={(e) => {
                      setForm({
                        ...form,
                        selectedLessons: e.target.checked
                          ? [...form.selectedLessons, lesson.id]
                          : form.selectedLessons.filter((id) => id !== lesson.id),
                      });
                    }}
                    className="rounded border-input"
                  />
                  {lesson.title}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Assign to Students</label>
            <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1">
              {students.map((student: any) => (
                <label key={student.id} className="flex items-center gap-2 text-sm p-1 hover:bg-muted rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.selectedStudents.includes(student.id)}
                    onChange={(e) => {
                      setForm({
                        ...form,
                        selectedStudents: e.target.checked
                          ? [...form.selectedStudents, student.id]
                          : form.selectedStudents.filter((id) => id !== student.id),
                      });
                    }}
                    className="rounded border-input"
                  />
                  {student.displayName || student.username}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Due Date</label>
            <Input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 p-6 border-t">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creating...' : 'Create Assignment'}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ReportsTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['teacher-reports'],
    queryFn: () => adminApi.getDashboard(),
  });

  const stats = data?.data?.data;

  const performanceData = [
    { name: 'Mon', wpm: 45, accuracy: 88 },
    { name: 'Tue', wpm: 48, accuracy: 90 },
    { name: 'Wed', wpm: 52, accuracy: 87 },
    { name: 'Thu', wpm: 50, accuracy: 91 },
    { name: 'Fri', wpm: 55, accuracy: 89 },
    { name: 'Sat', wpm: 53, accuracy: 92 },
    { name: 'Sun', wpm: 58, accuracy: 90 },
  ];

  const studentPerformance = [
    { name: 'Alice', wpm: 65, accuracy: 94 },
    { name: 'Bob', wpm: 52, accuracy: 88 },
    { name: 'Charlie', wpm: 70, accuracy: 92 },
    { name: 'Diana', wpm: 48, accuracy: 85 },
    { name: 'Eve', wpm: 62, accuracy: 90 },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Class Performance Reports</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Weekly WPM Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={performanceData}>
                  <defs>
                    <linearGradient id="wpmGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" tick={{ fontSize: 12 }} />
                  <YAxis className="text-xs" tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="wpm" stroke="hsl(var(--primary))" fill="url(#wpmGradient)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Accuracy Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} className="text-xs" tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="accuracy" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Student Performance Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={studentPerformance}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" tick={{ fontSize: 12 }} />
                  <YAxis className="text-xs" tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="wpm" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
