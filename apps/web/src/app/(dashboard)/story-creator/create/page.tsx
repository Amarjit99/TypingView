'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { storyCreatorApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Save, Send, Eye, Edit3, FileText, ArrowLeft } from 'lucide-react';

export default function CreateStoryPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('FANTASY');
  const [difficulty, setDifficulty] = useState('NORMAL');
  const [content, setContent] = useState('');
  const [wpmGoal, setWpmGoal] = useState(40);
  const [accuracyGoal, setAccuracyGoal] = useState(90);
  const [tagsStr, setTagsStr] = useState('');
  const [editTab, setEditTab] = useState('edit');

  const createMutation = useMutation({
    mutationFn: (data: any) => storyCreatorApi.create(data),
    onSuccess: (res) => {
      toast.success('Story created!');
      router.push('/story-creator');
    },
    onError: () => toast.error('Failed to create story'),
  });

  const publishMutation = useMutation({
    mutationFn: (data: any) =>
      storyCreatorApi.create(data).then((res) => {
        const id = res.data?.data?.id;
        if (id) return storyCreatorApi.publish(id);
      }),
    onSuccess: () => {
      toast.success('Story created and published!');
      router.push('/story-creator');
    },
    onError: () => toast.error('Failed to create story'),
  });

  const handleSaveDraft = () => {
    if (!title.trim()) { toast.error('Title is required'); return; }
    if (!content.trim()) { toast.error('Content is required'); return; }
    const tags = tagsStr.split(',').map((t) => t.trim()).filter(Boolean);
    createMutation.mutate({ title, description, genre, difficulty, content, wpmGoal, accuracyGoal, tags });
  };

  const handlePublish = () => {
    if (!title.trim()) { toast.error('Title is required'); return; }
    if (!content.trim()) { toast.error('Content is required'); return; }
    const tags = tagsStr.split(',').map((t) => t.trim()).filter(Boolean);
    publishMutation.mutate({ title, description, genre, difficulty, content, wpmGoal, accuracyGoal, tags });
  };

  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const estimatedTime = wordCount > 0 ? Math.round(wordCount / 40 * 60) : 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push('/story-creator')} className="gap-1">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            Create New Story
          </h1>
          <p className="text-muted-foreground">Write a typing story to share with the community.</p>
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
                placeholder="Short description of your story..."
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
                    placeholder="Write your story content here. This text will be what users type during the typing challenge..."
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
                      <p className="text-muted-foreground text-center py-12">Write some content to see a preview.</p>
                    )}
                  </div>
                  {content && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Preview shows how text appears during gameplay. Letters are initially dim and light up as you type.
                    </p>
                  )}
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
                      <p className="text-2xl font-bold text-blue-500">
                        {estimatedTime > 60 ? `${Math.floor(estimatedTime / 60)}m ${estimatedTime % 60}s` : `${estimatedTime}s`}
                      </p>
                      <p className="text-xs text-muted-foreground">Est. Typing Time</p>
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
                <Input
                  type="number"
                  min={10}
                  max={200}
                  value={wpmGoal}
                  onChange={(e) => setWpmGoal(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Accuracy Goal (%)</label>
                <Input
                  type="number"
                  min={50}
                  max={100}
                  value={accuracyGoal}
                  onChange={(e) => setAccuracyGoal(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Tags (comma separated)</label>
                <Input
                  placeholder="fantasy, adventure, magic"
                  value={tagsStr}
                  onChange={(e) => setTagsStr(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2">
            <Button
              variant="default"
              className="w-full gap-2"
              onClick={handleSaveDraft}
              disabled={createMutation.isPending}
            >
              <Save className="h-4 w-4" /> Save Draft
            </Button>
            <Button
              variant="gradient"
              className="w-full gap-2"
              onClick={handlePublish}
              disabled={publishMutation.isPending}
            >
              <Send className="h-4 w-4" /> Publish Now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
