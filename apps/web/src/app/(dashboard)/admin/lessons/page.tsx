'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { adminApi } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BookOpen, Search, Plus, ChevronLeft, ChevronRight,
  Edit3, Trash2, X, Eye,
} from 'lucide-react';

const PAGE_SIZE = 10;

const levelOptions = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

const defaultForm = {
  title: '',
  description: '',
  content: '',
  level: 'BEGINNER',
  category: '',
  language: 'en',
  wpmGoal: 40,
  accuracyGoal: 95,
  timeLimit: 300,
  isPublished: false,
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

function LessonDialog({
  lesson,
  open,
  onClose,
  onSave,
  saving,
}: {
  lesson?: any;
  open: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState(lesson ? { ...lesson } : { ...defaultForm });

  if (!open) return null;

  const handleTextChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f: Record<string, any>) => ({ ...f, [field]: e.target.value }));
  };

  const handleSelectChange = (field: string) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    setForm((f: Record<string, any>) => ({ ...f, [field]: e.target.value }));
  };

  const handleNumberChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f: Record<string, any>) => ({ ...f, [field]: parseInt(e.target.value, 10) || 0 }));
  };

  const handleNumericChange = handleNumberChange;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl border shadow-lg w-full max-w-2xl mx-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-semibold">{lesson ? 'Edit Lesson' : 'Create Lesson'}</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium">Title</label>
              <Input value={form.title} onChange={handleTextChange('title')} required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium">Description</label>
              <textarea
                value={form.description}
                onChange={handleTextChange('description')}
                rows={3}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium">Content</label>
              <textarea
                value={form.content}
                onChange={handleTextChange('content')}
                rows={6}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors font-mono focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Level</label>
              <select
                value={form.level}
                onChange={handleSelectChange('level')}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {levelOptions.map((l) => (
                  <option key={l} value={l}>{l.charAt(0) + l.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <Input value={form.category} onChange={handleTextChange('category')} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Language</label>
              <Input value={form.language} onChange={handleTextChange('language')} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">WPM Goal</label>
              <Input type="number" value={form.wpmGoal} onChange={handleNumericChange('wpmGoal')} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Accuracy Goal (%)</label>
              <Input type="number" value={form.accuracyGoal} onChange={handleNumericChange('accuracyGoal')} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Time Limit (seconds)</label>
              <Input type="number" value={form.timeLimit} onChange={handleNumericChange('timeLimit')} />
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
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : lesson ? 'Update Lesson' : 'Create Lesson'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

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

export default function AdminLessonsPage() {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const queryClient = useQueryClient();

  const queryParams: any = { page, limit: PAGE_SIZE };
  if (search) queryParams.search = search;
  if (levelFilter !== 'ALL') queryParams.level = levelFilter;
  if (categoryFilter) queryParams.category = categoryFilter;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-lessons', search, levelFilter, categoryFilter, page],
    queryFn: () => adminApi.getLessons(queryParams),
  });

  const lessons = data?.data?.data?.lessons || data?.data?.data || [];
  const totalPages = Math.ceil((data?.data?.data?.total || lessons.length) / PAGE_SIZE) || 1;

  const createMutation = useMutation({
    mutationFn: (formData: any) => adminApi.createLesson(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-lessons'] });
      toast.success('Lesson created successfully');
      setDialogOpen(false);
      setEditingLesson(null);
    },
    onError: () => toast.error('Failed to create lesson'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data: formData }: { id: string; data: any }) => adminApi.updateLesson(id, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-lessons'] });
      toast.success('Lesson updated successfully');
      setDialogOpen(false);
      setEditingLesson(null);
    },
    onError: () => toast.error('Failed to update lesson'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteLesson(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-lessons'] });
      toast.success('Lesson deleted');
      setDeleteTarget(null);
    },
    onError: () => toast.error('Failed to delete lesson'),
  });

  const handleSave = (formData: any) => {
    if (editingLesson) {
      updateMutation.mutate({ id: editingLesson.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (lesson: any) => {
    setEditingLesson(lesson);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingLesson(null);
    setDialogOpen(true);
  };

  const saving = createMutation.isPending || updateMutation.isPending;
  const deleting = deleteMutation.isPending;

  const categories = [...new Set(lessons.map((l: any) => l.category).filter(Boolean))];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Lessons Management</h1>
          <p className="text-sm text-muted-foreground">Create, edit, and manage typing lessons</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Lesson
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search lessons..."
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
        {categories.length > 0 && (
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((c: any) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : lessons.length === 0 ? (
        <EmptyState icon={BookOpen} title="No lessons found" description="Try adjusting your search or create a new lesson." />
      ) : (
        <>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">Title</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Level</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Category</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">Language</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">Duration</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((lesson: any) => (
                  <tr key={lesson.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">{lesson.title}</span>
                      </div>
                    </td>
                    <td className="p-3 hidden md:table-cell">
                      <Badge variant={levelBadge[lesson.level] || 'secondary'}>
                        {lesson.level}
                      </Badge>
                    </td>
                    <td className="p-3 text-sm text-muted-foreground hidden md:table-cell">{lesson.category || '--'}</td>
                    <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell">{lesson.language?.toUpperCase() || 'EN'}</td>
                    <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell">{lesson.timeLimit ? `${lesson.timeLimit}s` : '--'}</td>
                    <td className="p-3">
                      <Badge variant={lesson.isPublished ? 'success' : 'secondary'}>
                        {lesson.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(lesson)}>
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(lesson)}>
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
            <p className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </p>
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

      <LessonDialog
        lesson={editingLesson}
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditingLesson(null); }}
        onSave={handleSave}
        saving={saving}
      />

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
