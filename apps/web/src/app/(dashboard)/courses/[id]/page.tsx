'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { courseApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  BookOpen, Clock, PlayCircle, BookMarked, Target,
  ChevronRight, CheckCircle2, Circle, AlertCircle,
  RefreshCw, GraduationCap, BarChart3, Users,
} from 'lucide-react';

const difficultyVariant = (d: string) => {
  switch (d?.toLowerCase()) {
    case 'beginner': return 'success' as const;
    case 'easy': return 'secondary' as const;
    case 'medium': return 'warning' as const;
    case 'hard': return 'destructive' as const;
    case 'expert': return 'premium' as const;
    default: return 'outline' as const;
  }
};

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = params.id as string;

  const { data: courseData, isLoading: courseLoading, error: courseError, refetch: refetchCourse } = useQuery({
    queryKey: ['course', id],
    queryFn: () => courseApi.getById(id),
    enabled: !!id,
  });

  const { data: enrollmentsData, isLoading: enrollmentsLoading } = useQuery({
    queryKey: ['course-enrollments'],
    queryFn: () => courseApi.getEnrollments(),
  });

  const enrollMutation = useMutation({
    mutationFn: () => courseApi.enroll(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['course', id] });
      toast.success('Enrolled in course!');
    },
    onError: () => {
      toast.error('Failed to enroll. Please try again.');
    },
  });

  const course = courseData?.data?.data;
  const enrollments = enrollmentsData?.data?.data ?? [];
  const enrollment = enrollments.find(
    (e: any) => (e.courseId === id || e.course?._id === id || e.course === id),
  );

  const isEnrolled = !!enrollment;
  const progress = enrollment?.progress ?? 0;
  const lessons = course?.lessons ?? [];
  const lessonCount = course?.lessonCount ?? lessons.length ?? 0;
  const completedLessons = enrollment?.completedLessons ?? 0;

  if (courseLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="grid gap-3 mt-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (courseError) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
          <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
        </motion.div>
        <h2 className="text-xl font-semibold mb-2">Course not found</h2>
        <p className="text-muted-foreground mb-6">
          This course might have been removed or the link is invalid.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => refetchCourse()} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
          <Button onClick={() => router.push('/courses')} className="gap-2">
            <BookOpen className="h-4 w-4" />
            Browse Courses
          </Button>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="rounded-full bg-muted p-4 mb-4">
          <BookOpen className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-1">No course data</h3>
        <p className="text-sm text-muted-foreground">Unable to load course details.</p>
        <Button variant="outline" onClick={() => refetchCourse()} className="mt-4 gap-2">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <button onClick={() => router.push('/courses')} className="hover:text-foreground transition-colors">
            Courses
          </button>
          <span>/</span>
          <span className="text-foreground font-medium truncate">{course.title}</span>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid lg:grid-cols-3 gap-6"
      >
        <div className="lg:col-span-2 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-2xl">{course.title}</CardTitle>
                    {course.description && (
                      <CardDescription className="text-base">{course.description}</CardDescription>
                    )}
                  </div>
                  <Badge variant={difficultyVariant(course.difficulty)} className="shrink-0">
                    {course.difficulty}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  {course.estimatedTime && (
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4" />
                      {course.estimatedTime}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4" />
                    {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}
                  </span>
                  {course.difficulty && (
                    <span className="flex items-center gap-1.5">
                      <BarChart3 className="h-4 w-4" />
                      {course.difficulty}
                    </span>
                  )}
                  {enrollment && (
                    <span className="flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4" />
                      {Math.round(progress)}% complete
                    </span>
                  )}
                </div>

                {isEnrolled && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <p className="text-xs text-muted-foreground">
                      {completedLessons} of {lessonCount} lessons completed
                    </p>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  {isEnrolled ? (
                    <Button size="lg" className="gap-2 flex-1" asChild>
                      <a href={`/practice?course=${id}&lesson=${enrollment?.nextLesson || lessons[0]?._id || ''}`}>
                        <PlayCircle className="h-5 w-5" />
                        {progress > 0 ? 'Continue Learning' : 'Start Course'}
                      </a>
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      className="gap-2 flex-1"
                      disabled={enrollMutation.isPending}
                      onClick={() => enrollMutation.mutate()}
                    >
                      <BookMarked className="h-5 w-5" />
                      {enrollMutation.isPending ? 'Enrolling...' : 'Enroll Now'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {course.learningObjectives && course.learningObjectives.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    Learning Objectives
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {course.learningObjectives.map((obj: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  Course Lessons
                </CardTitle>
                <CardDescription>
                  {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'} to complete
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-1">
                {lessons.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No lessons available yet.</p>
                ) : (
                  lessons.map((lesson: any, i: number) => {
                    const lessonId = lesson._id || lesson.id;
                    const lessonProgress = enrollment?.lessons?.find(
                      (l: any) => l.lessonId === lessonId || l.lesson === lessonId,
                    );
                    const isCompleted = lessonProgress?.completed ?? enrollment?.completedLessonIds?.includes(lessonId) ?? false;
                    const isCurrent = !isCompleted && (i === 0 || lessons[i - 1] && enrollment?.completedLessonIds?.includes(lessons[i - 1]._id || lessons[i - 1].id));

                    return (
                      <div
                        key={lessonId || i}
                        className={cn(
                          'flex items-center gap-3 rounded-lg p-3 transition-colors',
                          isCompleted && 'bg-emerald-500/5',
                          isCurrent && 'bg-primary/5 border border-primary/20',
                          !isCompleted && !isCurrent && 'hover:bg-muted',
                        )}
                      >
                        <div className="shrink-0">
                          {isCompleted ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground/40" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={cn(
                            'text-sm font-medium',
                            isCompleted && 'text-muted-foreground line-through',
                          )}>
                            {lesson.title || `Lesson ${i + 1}`}
                          </p>
                          {lesson.description && (
                            <p className="text-xs text-muted-foreground truncate">{lesson.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {lesson.difficulty && (
                            <Badge variant={difficultyVariant(lesson.difficulty)} className="text-[10px] px-1.5 py-0">
                              {lesson.difficulty}
                            </Badge>
                          )}
                          {isCompleted ? (
                            <Badge variant="success" className="text-[10px] px-1.5 py-0">Done</Badge>
                          ) : isCurrent || !isEnrolled ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              asChild
                            >
                              <a href={isEnrolled ? `/practice?course=${id}&lesson=${lessonId}` : '#'}>
                                <ChevronRight className="h-4 w-4" />
                              </a>
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="space-y-4">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Course Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Difficulty</span>
                  <Badge variant={difficultyVariant(course.difficulty)} className="text-xs">
                    {course.difficulty}
                  </Badge>
                </div>
                {course.estimatedTime && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estimated Time</span>
                    <span className="font-medium">{course.estimatedTime}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Lessons</span>
                  <span className="font-medium">{lessonCount}</span>
                </div>
                {course.category && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Category</span>
                    <span className="font-medium">{course.category}</span>
                  </div>
                )}
                {course.enrolledCount !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Enrolled</span>
                    <span className="font-medium flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {course.enrolledCount}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
