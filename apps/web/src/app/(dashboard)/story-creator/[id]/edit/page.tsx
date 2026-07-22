'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { storyCreatorApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Save, Send, Eye, Edit3, FileText, ArrowLeft } from 'lucide-react';

export default function EditStoryPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('FANTASY');
  const [difficulty, setDifficulty] = useState('NORMAL');
  const [content, setContent] = useState('');
  const [wpmGoal, setWpmGoal] = useState(40);
  const [accuracyGoal, setAccuracyGoal] = useState(90);
  const [tagsStr, setTagsStr] = useState('');
  const [editTab, setEditTab] = useState('edit');

  const { data: storyData, isLoading, error } = useQuery({
    queryKey: ['story-creator-detail', id],
    queryFn: () => storyCreatorApi.getById(id),
    enabled: !!id,
  });

  const story = storyData?.data?.data;

  useEffect(() => {
    if (story) {
      setTitle(story.title || '');
      setDescription(story.description || '');
      setGenre(story.genre || 'FANTASY');
      setDifficulty(story.difficulty || 'NORMAL');
      setContent(story.content || '');
      setWpmGoal(story.wpmGoal || 40);
      setAccuracyGoal(story.accuracyGoal || 90);
      setTagsStr((story.tags || []).join(', '));
    }
  }, [story]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => storyCreatorApi.update(id, data),
    onSuccess: () => {
      toast.success('Story updated!');
      router.push('/story-creator');
    },
    onError: () => toast.error('Failed to update story'),
  });

  const publishMutation = useMutation({
    mutationFn: () => storyCreatorApi.publish(id),
    onSuccess: () => {
      toast.success('Story published!');
      router.push('/story-creator');
    },
    onError: () => toast.error('Failed to publish story'),
  });

  const handleSave = () => {
    if (!title.trim()) { toast.error('Title is required'); return; }
    if (!content.trim()) { toast.error('Content is required'); return; }
    const tags = tagsStr.split(',').map((t) => t.trim()).filter(Boolean);
    updateMutation.mutate({ title, description, genre, difficulty, content, wpmGoal, accuracyGoal, tags });
  };

  const wordCount = content.split(/\s+/).filter(Boolean).length;

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-1">Story not found</h3>
        <p className="text-sm text-muted-foreground mb-4">This story might have been removed or the link is invalid.</p>
        <Button variant="outline" onClick={() => router.push('/story-creator')}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push('/story-creator')} className="gap-1">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Edit3 className="h-6 w-6 text-primary" />
            Edit Story
          </h1>
          <p className="text-muted-foreground">Update your story content and settings.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Story Content</CardTitle>
                <span className="text-xs text-muted-foreground">{wordCount} words</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                placeholder="Story Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-lg font-semibold"
              />
              <textarea
                placeholder="Short description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm resize-none"
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <Tabs defaultValue="edit" value={editTab} onValueChange={setEditTab}>
                <TabsList className="bg-white/5 mb-4">
                  <TabsTrigger value="edit" className="gap-2"><Edit3 className="h-4 w-4" /> Edit</TabsTrigger>
                  <TabsTrigger value="preview" className="gap-2"><Eye className="h-4 w-4" /> Preview</TabsTrigger>
                  <TabsTrigger value="stats" className="gap-2"><FileText className="h-4 w-4" /> Stats</TabsTrigger>
                </TabsList>

                <TabsContent value="edit">
                  <textarea
                    placeholder="Write your story content..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={16}
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm font-mono resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </TabsContent>

                <TabsContent value="preview">
                  <div className="rounded-md border border-input bg-card p-4 min-h-[300px]">
                    {content ? (
                      <div className="font-mono text-lg leading-relaxed text-foreground/80 whitespace-pre-wrap">
                        {content.split('').map((char, i) => (
                          <span key={i} className="text-muted-foreground">{char}</span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-center py-12">No content to preview.</p>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="stats">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="rounded-lg border bg-card p-3 text-center">
                      <p className="text-2xl font-bold text-primary">{wordCount}</p>
                      <p className="text-xs text-muted-foreground">Word Count</p>
                    </div>
                    <div className="rounded-lg border bg-card p-3 text-center">
                      <p className="text-2xl font-bold text-emerald-500">{content.length}</p>
                      <p className="text-xs text-muted-foreground">Characters</p>
                    </div>
                    <div className="rounded-lg border bg-card p-3 text-center">
                      <p className="text-2xl font-bold text-orange-500">{wpmGoal} wpm</p>
                      <p className="text-xs text-muted-foreground">WPM Goal</p>
                    </div>
                    <div className="rounded-lg border bg-card p-3 text-center">
                      <p className="text-2xl font-bold text-blue-500">{story.plays} plays</p>
                      <p className="text-xs text-muted-foreground">Total Plays</p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Genre</label>
                <select
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                >
                  <option value="FANTASY">Fantasy</option>
                  <option value="SCI-FI">Sci-Fi</option>
                  <option value="MYSTERY">Mystery</option>
                  <option value="ROMANCE">Romance</option>
                  <option value="HORROR">Horror</option>
                  <option value="COMEDY">Comedy</option>
                  <option value="ADVENTURE">Adventure</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Difficulty</label>
                <select
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                >
                  <option value="EASY">Easy</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HARD">Hard</option>
                  <option value="EXPERT">Expert</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">WPM Goal</label>
                <Input type="number" min={10} max={200} value={wpmGoal} onChange={(e) => setWpmGoal(Number(e.target.value))} />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Accuracy Goal (%)</label>
                <Input type="number" min={50} max={100} value={accuracyGoal} onChange={(e) => setAccuracyGoal(Number(e.target.value))} />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Tags (comma separated)</label>
                <Input placeholder="fantasy, adventure, magic" value={tagsStr} onChange={(e) => setTagsStr(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2">
            <Button variant="default" className="w-full gap-2" onClick={handleSave} disabled={updateMutation.isPending}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
            {story.status !== 'PUBLISHED' && (
              <Button variant="gradient" className="w-full gap-2" onClick={() => publishMutation.mutate()} disabled={publishMutation.isPending}>
                <Send className="h-4 w-4" /> Publish Now
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
