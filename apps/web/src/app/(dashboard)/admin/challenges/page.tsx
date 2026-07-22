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
  Swords, Search, Plus, ChevronLeft, ChevronRight,
  Edit3, Trash2, X, Clock,
} from 'lucide-react';

const PAGE_SIZE = 10;

const challengeTypes = ['SPEED', 'ACCURACY', 'ENDURANCE', 'VOCABULARY', 'CUSTOM'];
const difficultyOptions = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];

const defaultForm = {
  title: '',
  description: '',
  type: 'SPEED',
  difficulty: 'MEDIUM',
  language: 'en',
  startsAt: '',
  endsAt: '',
  wpmGoal: 0,
  accuracyGoal: 0,
  maxParticipants: 100,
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

const typeBadge: Record<string, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'premium'> = {
  SPEED: 'default',
  ACCURACY: 'success',
  ENDURANCE: 'warning',
  VOCABULARY: 'secondary',
  CUSTOM: 'outline',
};

const difficultyBadge: Record<string, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'premium'> = {
  EASY: 'success',
  MEDIUM: 'warning',
  HARD: 'destructive',
  EXPERT: 'default',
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

export default function AdminChallengesPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [form, setForm] = useState({ ...defaultForm });

  const queryClient = useQueryClient();

  const queryParams: any = { page, limit: PAGE_SIZE };
  if (search) queryParams.search = search;
  if (typeFilter !== 'ALL') queryParams.type = typeFilter;
  if (difficultyFilter !== 'ALL') queryParams.difficulty = difficultyFilter;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-challenges', search, typeFilter, difficultyFilter, page],
    queryFn: () => adminApi.getChallenges(queryParams),
  });

  const challenges = data?.data?.data?.challenges || data?.data?.data || [];
  const totalPages = Math.ceil((data?.data?.data?.total || challenges.length) / PAGE_SIZE) || 1;

  const createMutation = useMutation({
    mutationFn: (formData: any) => adminApi.createChallenge(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-challenges'] });
      toast.success('Challenge created successfully');
      closeDialog();
    },
    onError: () => toast.error('Failed to create challenge'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data: formData }: { id: string; data: any }) => adminApi.updateChallenge(id, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-challenges'] });
      toast.success('Challenge updated successfully');
      closeDialog();
    },
    onError: () => toast.error('Failed to update challenge'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteChallenge(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-challenges'] });
      toast.success('Challenge deleted');
      setDeleteTarget(null);
    },
    onError: () => toast.error('Failed to delete challenge'),
  });

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingChallenge(null);
    setForm({ ...defaultForm });
  };

  const handleCreate = () => {
    setEditingChallenge(null);
    setForm({ ...defaultForm });
    setDialogOpen(true);
  };

  const handleEdit = (challenge: any) => {
    setEditingChallenge(challenge);
    setForm({
      title: challenge.title || '',
      description: challenge.description || '',
      type: challenge.type || 'SPEED',
      difficulty: challenge.difficulty || 'MEDIUM',
      language: challenge.language || 'en',
      startsAt: challenge.startsAt ? new Date(challenge.startsAt).toISOString().slice(0, 16) : '',
      endsAt: challenge.endsAt ? new Date(challenge.endsAt).toISOString().slice(0, 16) : '',
      wpmGoal: challenge.wpmGoal || 0,
      accuracyGoal: challenge.accuracyGoal || 0,
      maxParticipants: challenge.maxParticipants || 100,
      isPublished: challenge.isPublished || false,
    });
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingChallenge) {
      updateMutation.mutate({ id: editingChallenge.id, data: form });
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
          <h1 className="text-2xl font-bold">Challenges Management</h1>
          <p className="text-sm text-muted-foreground">Create, edit, and manage multiplayer challenges</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Create Challenge
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search challenges..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-8"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="ALL">All Types</option>
          {challengeTypes.map((t) => (
            <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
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
      ) : challenges.length === 0 ? (
        <EmptyState icon={Swords} title="No challenges found" description="Try adjusting your search or create a new challenge." />
      ) : (
        <>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">Title</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Type</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Difficulty</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">Start Date</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">End Date</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {challenges.map((challenge: any) => (
                  <tr key={challenge.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <Swords className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">{challenge.title}</span>
                      </div>
                    </td>
                    <td className="p-3 hidden md:table-cell">
                      <Badge variant={typeBadge[challenge.type] || 'secondary'}>{challenge.type || '--'}</Badge>
                    </td>
                    <td className="p-3 hidden md:table-cell">
                      <Badge variant={difficultyBadge[challenge.difficulty] || 'secondary'}>{challenge.difficulty || '--'}</Badge>
                    </td>
                    <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell">
                      {challenge.startsAt ? formatDate(challenge.startsAt) : '--'}
                    </td>
                    <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell">
                      {challenge.endsAt ? formatDate(challenge.endsAt) : '--'}
                    </td>
                    <td className="p-3">
                      <Badge variant={challenge.isPublished ? 'success' : 'secondary'}>
                        {challenge.isPublished ? 'Active' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(challenge)}>
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(challenge)}>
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
            <h2 className="text-lg font-semibold">{editingChallenge ? 'Edit Challenge' : 'Create Challenge'}</h2>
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
              <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <select
                  value={form.type}
                  onChange={handleSelectChange('type')}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {challengeTypes.map((t) => (
                    <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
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
                <label className="text-sm font-medium">Max Participants</label>
                <Input type="number" value={form.maxParticipants} onChange={handleNumericChange('maxParticipants')} />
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
                <label className="text-sm font-medium">Start Date</label>
                <Input type="datetime-local" value={form.startsAt} onChange={handleTextChange('startsAt')} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">End Date</label>
                <Input type="datetime-local" value={form.endsAt} onChange={handleTextChange('endsAt')} />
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
                {saving ? 'Saving...' : editingChallenge ? 'Update Challenge' : 'Create Challenge'}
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
