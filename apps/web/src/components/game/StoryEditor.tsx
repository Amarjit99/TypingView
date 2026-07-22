'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Edit3, Eye, FileText } from 'lucide-react';

interface StoryEditorProps {
  title: string;
  description: string;
  content: string;
  wpmGoal: number;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onWpmGoalChange: (value: number) => void;
}

export function StoryEditor({
  title,
  description,
  content,
  wpmGoal,
  onTitleChange,
  onDescriptionChange,
  onContentChange,
  onWpmGoalChange,
}: StoryEditorProps) {
  const [editTab, setEditTab] = useState('edit');

  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const estimatedTime = wordCount > 0 ? Math.round(wordCount / (wpmGoal || 40) * 60) : 0;

  return (
    <div className="space-y-4">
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
            onChange={(e) => onTitleChange(e.target.value)}
            className="text-lg font-semibold"
          />
          <textarea
            placeholder="Short description of your story..."
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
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
                onChange={(e) => onContentChange(e.target.value)}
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
                  Preview shows how text appears during gameplay. Letters are initially dimmed and light up as you type.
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
                    {estimatedTime > 60
                      ? `${Math.floor(estimatedTime / 60)}m ${estimatedTime % 60}s`
                      : `${estimatedTime}s`}
                  </p>
                  <p className="text-xs text-muted-foreground">Est. Typing Time</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
