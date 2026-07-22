'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { adminApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  GraduationCap, Search, Plus, ChevronLeft, ChevronRight,
  Edit3, Trash2, X, BookOpen,
} from 'lucide-react';

const PAGE_SIZE = 10;

const levelOptions = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

const defaultForm = {
  title: '',
  description: '',
  level: 'BEGINNER',
  category: '',
  language: 'en',
  imageUrl: '',
  isPublished: false,
  lessonIds: [] as string[],
};

function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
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

const levelBadge: Record<string, 'default' | 'secondary' | 'warning' | 'success'> = {
  BEGINNER: 'success',
  INTERMEDIATE: 'warning',
  ADVANCED: 'default',
};

function DeleteConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  deleting,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  deleting: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl border shadow-lg w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Confirm Delete</h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mb-2">
            Are you sure you want to delete <strong>&ldquo;{title}&rdquo;</strong>? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="button" variant="destructive" onClick={onConfirm} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminCoursesPage() {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [form, setForm] = useState({ ...defaultForm });

  const queryClient = useQueryClient();

  const queryParams: any = { page, limit: PAGE_SIZE };
  if (search) queryParams.search = search;
  if (levelFilter !== 'ALL') queryParams.level = levelFilter;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-courses', search, levelFilter, page],
    queryFn: () => adminApi.getCourses(queryParams),
  });

  const { data: lessonsData } = useQuery({
    queryKey: ['admin-all-lessons-for-courses'],
    queryFn: () => adminApi.getLessons({ limit: 200 }),
  });

  const courses = data?.data?.data?.courses || data?.data?.data || [];
  const totalPages = Math.ceil((data?.data?.data?.total || courses.length) / PAGE_SIZE) || 1;
  const availableLessons = lessonsData?.data?.data?.lessons || lessonsData?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: (formData: any) => adminApi.createCourse(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success('Course created successfully');
      closeDialog();
    },
    onError: () => toast.error('Failed to create course'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data: formData }: { id: string; data: any }) => adminApi.updateCourse(id, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success('Course updated successfully');
      closeDialog();
    },
    onError: () => toast.error('Failed to update course'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteCourse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success('Course deleted');
      setDeleteTarget(null);
    },
    onError: () => toast.error('Failed to delete course'),
  });

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingCourse(null);
    setForm({ ...defaultForm });
  };

  const handleCreate = () => {
    setEditingCourse(null);
    setForm({ ...defaultForm });
    setDialogOpen(true);
  };

  const handleEdit = (course: any) => {
    setEditingCourse(course);
    setForm({
      title: course.title || '',
      description: course.description || '',
      level: course.level || 'BEGINNER',
      category: course.category || '',
      language: course.language || 'en',
      imageUrl: course.imageUrl || '',
      isPublished: course.isPublished || false,
      lessonIds: course.lessons?.map((l: any) => l.id || l) || [],
    });
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCourse) {
      updateMutation.mutate({ id: editingCourse.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const toggleLesson = (lessonId: string) => {
    setForm((prev) => ({
      ...prev,
      lessonIds: prev.lessonIds.includes(lessonId)
        ? prev.lessonIds.filter((id) => id !== lessonId)
        : [...prev.lessonIds, lessonId],
    }));
  };

  const saving = createMutation.isPending || updateMutation.isPending;
  const deleting = deleteMutation.isPending;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Courses Management</h1>
          <p className="text-sm text-muted-foreground">Create, edit, and manage typing courses</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Course
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search courses..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-8"
          />
        </div>
        <select
          value={levelFilter}
          onChange={(e) => { setLevelFilter(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="ALL">All Levels</option>
          {levelOptions.map((l) => (
            <option key={l} value={l}>{l.charAt(0) + l.slice(1).toLowerCase()}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : courses.length === 0 ? (
        <EmptyState icon={GraduationCap} title="No courses found" description="Try adjusting your search or create a new course." />
      ) : (
        <>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">Title</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Level</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Duration</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">Lessons</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course: any) => (
                  <tr key={course.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">{course.title}</span>
                      </div>
                    </td>
                    <td className="p-3 hidden md:table-cell">
                      <Badge variant={levelBadge[course.level] || 'secondary'}>{course.level}</Badge>
                    </td>
                    <td className="p-3 text-sm text-muted-foreground hidden md:table-cell">
                      {course.duration ? `${course.duration}m` : '--'}
                    </td>
                    <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell">
                      {course.lessons?.length || 0} lessons
                    </td>
                    <td className="p-3">
                      <Badge variant={course.isPublished ? 'success' : 'secondary'}>
                        {course.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(course)}>
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(course)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 ${dialogOpen ? '' : 'hidden'}`} onClick={closeDialog}>
        <div className="bg-background rounded-xl border shadow-lg w-full max-w-2xl mx-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-lg font-semibold">{editingCourse ? 'Edit Course' : 'Create Course'}</h2>
            <Button variant="ghost" size="icon" onClick={closeDialog}><X className="h-4 w-4" /></Button>
          </div>
          <form onSubmit={handleSave} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-medium">Title</label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-medium">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Level</label>
                <select
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {levelOptions.map((l) => (
                    <option key={l} value={l}>{l.charAt(0) + l.slice(1).toLowerCase()}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Language</label>
                <Input value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Image URL</label>
                <Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
              </div>
              <div className="flex items-center justify-between pt-2">
                <label className="text-sm font-medium">Published</label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isPublished: !form.isPublished })}
                  className={cn(
                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                    form.isPublished ? 'bg-primary' : 'bg-input',
                  )}
                >
                  <span className={cn('inline-block h-5 w-5 rounded-full bg-white transition-transform', form.isPublished && 'translate-x-5')} />
                </button>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-medium">Lessons</label>
                {availableLessons.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No lessons available. Create lessons first.</p>
                ) : (
                  <div className="border rounded-lg max-h-40 overflow-y-auto p-2 space-y-1">
                    {availableLessons.map((lesson: any) => (
                      <label key={lesson.id} className="flex items-center gap-2 py-1 px-2 rounded hover:bg-muted/50 cursor-pointer text-sm">
                        <input
                          type="checkbox"
                          checked={form.lessonIds.includes(lesson.id)}
                          onChange={() => toggleLesson(lesson.id)}
                          className="rounded border-input"
                        />
                        <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                        {lesson.title}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingCourse ? 'Update Course' : 'Create Course'}
              </Button>
            </div>
          </form>
        </div>
      </div>

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        title={deleteTarget?.title || ''}
        deleting={deleting}
      />
    </motion.div>
  );
}
