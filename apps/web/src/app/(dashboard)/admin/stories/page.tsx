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
  FileText, Search, Plus, ChevronLeft, ChevronRight,
  Edit3, Trash2, X, BookOpen,
} from 'lucide-react';

const PAGE_SIZE = 10;

const genreOptions = ['FANTASY', 'SCI_FI', 'MYSTERY', 'ROMANCE', 'THRILLER', 'HORROR', 'ADVENTURE', 'DRAMA', 'COMEDY'];
const difficultyOptions = ['EASY', 'MEDIUM', 'HARD'];

const defaultForm = {
  title: '',
  description: '',
  content: '',
  genre: 'FANTASY',
  difficulty: 'MEDIUM',
  language: 'en',
  wpmGoal: 40,
  accuracyGoal: 95,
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

const difficultyBadge: Record<string, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'premium'> = {
  EASY: 'success',
  MEDIUM: 'warning',
  HARD: 'destructive',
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
            <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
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

export default function AdminStoriesPage() {
  const [search, setSearch] = useState('');
  const [genreFilter, setGenreFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [form, setForm] = useState({ ...defaultForm });

  const queryClient = useQueryClient();

  const queryParams: any = { page, limit: PAGE_SIZE };
  if (search) queryParams.search = search;
  if (genreFilter !== 'ALL') queryParams.genre = genreFilter;
  if (difficultyFilter !== 'ALL') queryParams.difficulty = difficultyFilter;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-stories', search, genreFilter, difficultyFilter, page],
    queryFn: () => adminApi.getStories(queryParams),
  });

  const stories = data?.data?.data?.stories || data?.data?.data || [];
  const totalPages = Math.ceil((data?.data?.data?.total || stories.length) / PAGE_SIZE) || 1;

  const createMutation = useMutation({
    mutationFn: (formData: any) => adminApi.createStory(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stories'] });
      toast.success('Story created successfully');
      closeDialog();
    },
    onError: () => toast.error('Failed to create story'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data: formData }: { id: string; data: any }) => adminApi.updateStory(id, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stories'] });
      toast.success('Story updated successfully');
      closeDialog();
    },
    onError: () => toast.error('Failed to update story'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteStory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stories'] });
      toast.success('Story deleted');
      setDeleteTarget(null);
    },
    onError: () => toast.error('Failed to delete story'),
  });

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingStory(null);
    setForm({ ...defaultForm });
  };

  const handleCreate = () => {
    setEditingStory(null);
    setForm({ ...defaultForm });
    setDialogOpen(true);
  };

  const handleEdit = (story: any) => {
    setEditingStory(story);
    setForm({
      title: story.title || '',
      description: story.description || '',
      content: story.content || '',
      genre: story.genre || 'FANTASY',
      difficulty: story.difficulty || 'MEDIUM',
      language: story.language || 'en',
      wpmGoal: story.wpmGoal || 40,
      accuracyGoal: story.accuracyGoal || 95,
      isPublished: story.isPublished || false,
    });
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStory) {
      updateMutation.mutate({ id: editingStory.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const saving = createMutation.isPending || updateMutation.isPending;
  const deleting = deleteMutation.isPending;

  const handleNumericChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev: any) => ({ ...prev, [field]: Number(event.target.value) }));
  };

  const handleTextChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev: any) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSelectChange = (field: string) => (event: React.ChangeEvent<HTMLSelectElement>) => {
    setForm((prev: any) => ({ ...prev, [field]: event.target.value }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Stories Management</h1>
          <p className="text-sm text-muted-foreground">Create, edit, and manage interactive typing stories</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Story
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search stories..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-8"
          />
        </div>
        <select
          value={genreFilter}
          onChange={(e) => { setGenreFilter(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="ALL">All Genres</option>
          {genreOptions.map((g) => (
            <option key={g} value={g}>{g.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => { setDifficultyFilter(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="ALL">All Difficulties</option>
          {difficultyOptions.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : stories.length === 0 ? (
        <EmptyState icon={FileText} title="No stories found" description="Try adjusting your search or create a new story." />
      ) : (
        <>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">Title</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Genre</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Difficulty</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">Language</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">Duration</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stories.map((story: any) => (
                  <tr key={story.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">{story.title}</span>
                      </div>
                    </td>
                    <td className="p-3 hidden md:table-cell">
                      <Badge variant="secondary">{story.genre?.replace('_', ' ') || '--'}</Badge>
                    </td>
                    <td className="p-3 hidden md:table-cell">
                      <Badge variant={difficultyBadge[story.difficulty] || 'secondary'}>{story.difficulty || '--'}</Badge>
                    </td>
                    <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell">{story.language?.toUpperCase() || 'EN'}</td>
                    <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell">
                      {story.estimatedDuration ? `${story.estimatedDuration}m` : '--'}
                    </td>
                    <td className="p-3">
                      <Badge variant={story.isPublished ? 'success' : 'secondary'}>
                        {story.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(story)}>
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(story)}>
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
            <h2 className="text-lg font-semibold">{editingStory ? 'Edit Story' : 'Create Story'}</h2>
            <Button variant="ghost" size="icon" onClick={closeDialog}><X className="h-4 w-4" /></Button>
          </div>
          <form onSubmit={handleSave} className="p-6 space-y-4">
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
                  rows={8}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors font-mono focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Genre</label>
                <select
                  value={form.genre}
                  onChange={handleSelectChange('genre')}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {genreOptions.map((g) => (
                    <option key={g} value={g}>{g.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={handleSelectChange('difficulty')}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {difficultyOptions.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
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
              <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingStory ? 'Update Story' : 'Create Story'}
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
