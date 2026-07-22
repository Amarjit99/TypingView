'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { missionsApi, questsApi } from '@/lib/api';
import { cn, formatNumber, formatTime } from '@/lib/utils';
import {
  Trophy, Gift, Clock, Star, Zap, ChevronRight,
  Target, BookOpen, Swords, ScrollText, Lock,
} from 'lucide-react';
import { toast } from 'sonner';

type TabType = 'missions' | 'daily' | 'weekly';

interface Mission {
  id: string;
  chapter: number;
  stage: number;
  title: string;
  description: string;
  storySnippet: string;
  objectives: { label: string; current: number; target: number }[];
  progress: number;
  rewards: { type: string; label: string; value: number }[];
  completed: boolean;
}

interface Quest {
  id: string;
  title: string;
  description: string;
  type: 'daily' | 'weekly';
  objectives: { label: string; current: number; target: number }[];
  progress: number;
  rewards: { type: string; label: string; value: number }[];
  timeRemaining: number;
  claimed: boolean;
  expiresAt: string;
}

const tabs: { key: TabType; label: string; icon: any }[] = [
  { key: 'missions', label: 'Missions', icon: BookOpen },
  { key: 'daily', label: 'Daily Quests', icon: Star },
  { key: 'weekly', label: 'Weekly Quests', icon: Trophy },
];

function MissionCard({ mission }: { mission: Mission }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-card transition-all hover:shadow-md',
        mission.completed && 'border-green-500/30 bg-green-500/5',
      )}
    >
      <div className="absolute right-0 top-0 h-24 w-24 translate-x-6 -translate-y-6 opacity-[0.04]">
        <ScrollText className="h-full w-full" />
      </div>
      <CardContent className="p-5">
        <div className="mb-3 flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-[10px]">
                Ch.{mission.chapter} · Stage {mission.stage}
              </Badge>
              {mission.completed && (
                <Badge variant="success" className="text-[10px]">Completed</Badge>
              )}
            </div>
            <h3 className="font-semibold">{mission.title}</h3>
            <p className="text-xs text-muted-foreground line-clamp-2">{mission.description}</p>
          </div>
        </div>

        {mission.storySnippet && (
          <div className="mb-3 rounded-lg bg-muted/30 p-3">
            <p className="text-xs italic text-muted-foreground">"{mission.storySnippet}"</p>
          </div>
        )}

        <div className="mb-3 space-y-2">
          {mission.objectives.map((obj, i) => (
            <div key={i} className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{obj.label}</span>
              <span className="font-medium">{obj.current}/{obj.target}</span>
            </div>
          ))}
        </div>

        <Progress value={mission.progress} className="mb-3 h-2" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {mission.rewards.map((r, i) => (
              <div key={i} className="flex items-center gap-1 rounded-md bg-yellow-500/10 px-2 py-1">
                {r.type === 'xp' ? (
                  <Zap className="h-3 w-3 text-yellow-500" />
                ) : (
                  <Star className="h-3 w-3 text-yellow-500" />
                )}
                <span className="text-[11px] font-medium text-yellow-500">+{r.value}</span>
              </div>
            ))}
          </div>
          {!mission.completed && (
            <Button size="sm" className="h-7 gap-1 text-xs">
              Continue <ChevronRight className="h-3 w-3" />
            </Button>
          )}
        </div>
      </CardContent>
    </motion.div>
  );
}

function QuestCard({ quest, onClaim }: { quest: Quest; onClaim: (id: string) => void }) {
  const expiresIn = quest.timeRemaining;
  const hours = Math.floor(expiresIn / 3600);
  const minutes = Math.floor((expiresIn % 3600) / 60);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-xl border bg-card transition-all hover:shadow-md',
        quest.claimed && 'border-green-500/30 bg-green-500/5',
      )}
    >
      <CardContent className="p-5">
        <div className="mb-3 flex items-start justify-between">
          <div className="space-y-1">
            <h3 className="font-semibold">{quest.title}</h3>
            <p className="text-xs text-muted-foreground">{quest.description}</p>
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
            <Clock className="h-3 w-3" />
            {hours}h {minutes}m
          </div>
        </div>

        <div className="mb-3 space-y-1.5">
          {quest.objectives.map((obj, i) => (
            <div key={i} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{obj.label}</span>
                <span className="font-medium">{Math.min(obj.current, obj.target)}/{obj.target}</span>
              </div>
              <Progress value={(obj.current / obj.target) * 100} className="h-1.5" />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {quest.rewards.map((r, i) => (
              <div key={i} className="flex items-center gap-1 rounded-md bg-yellow-500/10 px-2 py-1">
                {r.type === 'xp' ? (
                  <Zap className="h-3 w-3 text-yellow-500" />
                ) : (
                  <Gift className="h-3 w-3 text-yellow-500" />
                )}
                <span className="text-[11px] font-medium text-yellow-500">+{r.value} {r.label}</span>
              </div>
            ))}
          </div>
          {quest.claimed ? (
            <Badge variant="success" className="text-[10px]">Claimed</Badge>
          ) : (
            <Button
              size="sm"
              className="h-7 text-xs"
              onClick={() => onClaim(quest.id)}
              disabled={quest.progress < 100}
            >
              {quest.progress >= 100 ? 'Claim' : 'In Progress'}
            </Button>
          )}
        </div>
      </CardContent>
    </motion.div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-24 rounded" />
              </div>
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-2 w-full" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-16 rounded" />
                <Skeleton className="h-6 w-16 rounded" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState({ type }: { type: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Target className="mb-4 h-16 w-16 text-muted-foreground/20" />
      <h3 className="mb-1 text-lg font-semibold">No {type} Available</h3>
      <p className="max-w-sm text-sm text-muted-foreground">
        {type === 'Missions'
          ? 'Complete typing lessons to unlock new missions and progress through the story.'
          : `New ${type.toLowerCase()} will be available soon. Check back later!`}
      </p>
    </div>
  );
}

export default function MissionsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('missions');
  const queryClient = useQueryClient();

  const { data: missionsData, isLoading: missionsLoading } = useQuery({
    queryKey: ['missions'],
    queryFn: () => missionsApi.list(),
    enabled: activeTab === 'missions',
  });

  const { data: questsData, isLoading: questsLoading } = useQuery({
    queryKey: ['quests', activeTab],
    queryFn: () => questsApi.list({ type: activeTab }),
    enabled: activeTab !== 'missions',
  });

  const claimMutation = useMutation({
    mutationFn: (questId: string) => questsApi.claim(questId),
    onSuccess: () => {
      toast.success('Reward claimed successfully!');
      queryClient.invalidateQueries({ queryKey: ['quests'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to claim reward');
    },
  });

  const missions: Mission[] = missionsData?.data?.data || [];
  const quests: Quest[] = questsData?.data?.data || [];

  const isLoading = activeTab === 'missions' ? missionsLoading : questsLoading;
  const items = activeTab === 'missions' ? missions : quests;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Missions & Quests</h1>
          <p className="text-sm text-muted-foreground">Complete objectives to earn rewards and progress</p>
        </div>
      </div>

      <div className="flex gap-1 rounded-lg bg-muted p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all',
                activeTab === tab.key
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <LoadingSkeleton />
      ) : items.length === 0 ? (
        <EmptyState type={activeTab === 'missions' ? 'Missions' : activeTab === 'daily' ? 'Daily Quests' : 'Weekly Quests'} />
      ) : (
        <div className="space-y-4">
          {activeTab === 'missions' &&
            (missions as Mission[]).map((mission) => (
              <MissionCard key={mission.id} mission={mission} />
            ))}
          {activeTab !== 'missions' &&
            (quests as Quest[]).map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                onClaim={(id) => claimMutation.mutate(id)}
              />
            ))}
        </div>
      )}
    </div>
  );
}
