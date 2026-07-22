'use client';

import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { aiApi, typingApi, aiAnalysisApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { formatWpm, formatAccuracy, cn } from '@/lib/utils';
import { AiCoachAvatar } from '@/components/game/AiCoachAvatar';
import { KeyHeatmap } from '@/components/game/KeyHeatmap';
import {
  Sparkles, Send, Bot, User, Zap, Target, TrendingUp,
  Flame, Keyboard, BarChart3, BookOpen, ThumbsUp, AlertCircle,
  Lightbulb, ChevronRight, Loader2, Swords, Clock, Dumbbell,
  Fingerprint, Brain, Star, Award, Play, RefreshCw,
} from 'lucide-react';

interface AICoachMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt?: string;
  timestamp?: any;
  type?: string;
  recommendations?: any[];
}

interface WeakKey {
  char: string;
  accuracy: number;
  attempts: number;
}

interface FingerStat {
  finger: string;
  total: number;
  errors: number;
  accuracy: number;
}

interface Drill {
  type: string;
  title: string;
  content: string;
  difficulty: string;
  estimatedDuration: number;
}

interface Tip {
  icon: string;
  text: string;
  priority: 'high' | 'medium' | 'low';
}

const suggestedActions = [
  { icon: BarChart3, label: 'Analyze my typing', prompt: 'Analyze my recent typing performance and give me insights.' },
  { icon: BookOpen, label: 'Create a practice plan', prompt: 'Create a personalized practice plan for me.' },
  { icon: Target, label: 'Help me improve accuracy', prompt: 'I want to improve my typing accuracy. What should I focus on?' },
  { icon: TrendingUp, label: 'Boost my speed', prompt: 'Help me increase my typing speed.' },
  { icon: Keyboard, label: 'Fix weak keys', prompt: 'Identify my weak keys and suggest exercises.' },
];

const drillIcons: Record<string, any> = {
  TARGETED: Target,
  FINGER_STRENGTH: Fingerprint,
  SPEED: Zap,
  ENDURANCE: Clock,
};

const drillColors: Record<string, string> = {
  TARGETED: 'from-rose-500 to-pink-500',
  FINGER_STRENGTH: 'from-violet-500 to-purple-500',
  SPEED: 'from-cyan-500 to-blue-500',
  ENDURANCE: 'from-amber-500 to-orange-500',
};

const difficultyColors: Record<string, string> = {
  EASY: 'bg-green-500/10 text-green-400',
  MEDIUM: 'bg-yellow-500/10 text-yellow-400',
  HARD: 'bg-red-500/10 text-red-400',
};

function StatBadge({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-1.5">
      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-semibold">{value}</span>
    </div>
  );
}

function MessageBubble({ message }: { message: AICoachMessage }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isUser ? 'bg-primary' : 'bg-gradient-to-br from-indigo-500 to-purple-500'
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4 text-primary-foreground" />
        ) : (
          <Bot className="h-4 w-4 text-white" />
        )}
      </div>
      <div
        className={`max-w-[80%] space-y-2 rounded-2xl px-4 py-2.5 ${
          isUser
            ? 'bg-primary text-primary-foreground rounded-tr-sm'
            : 'bg-muted/50 rounded-tl-sm'
        }`}
      >
        {message.type && !isUser && (
          <div className="flex items-center gap-1">
            {message.type === 'tip' && <Lightbulb className="h-3 w-3 text-yellow-500" />}
            {message.type === 'encouragement' && <ThumbsUp className="h-3 w-3 text-green-500" />}
            {message.type === 'analysis' && <BarChart3 className="h-3 w-3 text-blue-500" />}
            {message.type === 'suggestion' && <Sparkles className="h-3 w-3 text-purple-500" />}
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{message.type}</span>
          </div>
        )}
        <div className={`text-sm leading-relaxed ${isUser ? '' : 'prose prose-sm dark:prose-invert max-w-none'}`}>
          {renderMarkdown(message.content)}
        </div>
      </div>
    </motion.div>
  );
}

function renderMarkdown(text: string) {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let inList = false;
  let listItems: React.ReactNode[] = [];

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('### ')) {
      if (inList) { elements.push(<ul key={`list-${i}`} className="list-disc space-y-1 pl-4">{listItems}</ul>); listItems = []; inList = false; }
      elements.push(<h3 key={i} className="font-semibold text-sm mt-3 mb-1">{trimmed.slice(4)}</h3>);
    } else if (trimmed.startsWith('## ')) {
      if (inList) { elements.push(<ul key={`list-${i}`} className="list-disc space-y-1 pl-4">{listItems}</ul>); listItems = []; inList = false; }
      elements.push(<h2 key={i} className="font-bold text-base mt-4 mb-1">{trimmed.slice(3)}</h2>);
    } else if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
      if (inList) { elements.push(<ul key={`list-${i}`} className="list-disc space-y-1 pl-4">{listItems}</ul>); listItems = []; inList = false; }
      elements.push(<p key={i} className="font-semibold text-sm">{trimmed.slice(2, -2)}</p>);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      inList = true;
      listItems.push(
        <li key={`li-${i}`} className="text-sm">
          {trimmed.slice(2).split(/(\*\*[^*]+\*\*)/).map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : part,
          )}
        </li>,
      );
    } else if (trimmed === '') {
      if (inList) { elements.push(<ul key={`list-${i}`} className="list-disc space-y-1 pl-4">{listItems}</ul>); listItems = []; inList = false; }
      elements.push(<div key={i} className="h-1" />);
    } else {
      if (inList) { elements.push(<ul key={`list-${i}`} className="list-disc space-y-1 pl-4">{listItems}</ul>); listItems = []; inList = false; }
      elements.push(
        <p key={i} className="text-sm">
          {trimmed.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : part,
          )}
        </p>,
      );
    }
  });

  if (inList) elements.push(<ul key="list-end" className="list-disc space-y-1 pl-4">{listItems}</ul>);
  return elements;
}

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="flex items-center gap-3"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500">
        <Bot className="h-4 w-4 text-white" />
      </div>
      <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-muted/50 px-4 py-3">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="inline-block h-2 w-2 rounded-full bg-muted-foreground/40"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
          />
        ))}
      </div>
    </motion.div>
  );
}

function WpmTrendChart({ data }: { data?: { wpm: number; accuracy: number; completedAt: string }[] }) {
  if (!data || data.length < 2) return null;

  const wpms = data.map(d => d.wpm);
  const maxWpm = Math.max(...wpms, 1);
  const minWpm = Math.min(...wpms, 0);
  const range = maxWpm - minWpm || 1;

  const normalised = wpms.map(w => ((w - minWpm) / range) * 100);

  const points = normalised.map((v, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - v;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="mt-3">
      <div className="relative h-16">
        <svg viewBox="0 0 100 100" className="w-full h-full preserve-aspect-ratio-none" preserveAspectRatio="none">
          <polyline
            points={points}
            fill="none"
            stroke="rgb(99 102 241)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <polygon
            points={`${points} 100,100 0,100`}
            fill="url(#wpmGrad)"
            opacity="0.15"
          />
          <defs>
            <linearGradient id="wpmGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(99 102 241)" />
              <stop offset="100%" stopColor="rgb(99 102 241)" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="flex justify-between text-[9px] text-muted-foreground mt-1">
        <span>{data[0].completedAt?.slice(0, 10) || ''}</span>
        <span>{maxWpm} WPM peak</span>
        <span>{data[data.length - 1].completedAt?.slice(0, 10) || ''}</span>
      </div>
    </div>
  );
}

function DrillCard({ drill, onStart }: { drill: Drill; onStart: (content: string) => void }) {
  const Icon = drillIcons[drill.type] || Dumbbell;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-white/20 hover:bg-white/[0.04]"
    >
      <div className="flex items-start gap-3">
        <div className={`rounded-lg bg-gradient-to-br ${drillColors[drill.type] || 'from-gray-500 to-gray-600'} p-2.5 shrink-0`}>
          <Icon className="h-4 w-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h4 className="text-sm font-semibold truncate">{drill.title}</h4>
            <Badge variant="secondary" className={`text-[9px] px-1.5 ${difficultyColors[drill.difficulty] || ''}`}>
              {drill.difficulty}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2">{drill.content}</p>
          <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {drill.estimatedDuration}s
            </span>
          </div>
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="shrink-0 h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={() => onStart(drill.content)}
          title="Start this drill"
        >
          <Play className="h-3.5 w-3.5" />
        </Button>
      </div>
    </motion.div>
  );
}

function TipCard({ tip, index }: { tip: Tip; index: number }) {
  const priorityColors: Record<string, string> = {
    high: 'border-l-emerald-500',
    medium: 'border-l-yellow-500',
    low: 'border-l-muted-foreground/30',
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="flex items-start gap-3 rounded-lg border border-white/5 border-l-2 bg-white/[0.02] px-3 py-2.5 transition-colors hover:bg-white/[0.04]"
      style={{ borderLeftColor: priorityColors[tip.priority] }}
    >
      <span className="text-base shrink-0">{tip.icon}</span>
      <p className="text-xs text-muted-foreground leading-relaxed">{tip.text}</p>
      <Badge variant="secondary" className={`text-[8px] px-1 ml-auto shrink-0 ${
        tip.priority === 'high' ? 'bg-emerald-500/10 text-emerald-400' :
        tip.priority === 'medium' ? 'bg-yellow-500/10 text-yellow-400' :
        'bg-muted-foreground/10 text-muted-foreground'
      }`}>
        {tip.priority}
      </Badge>
    </motion.div>
  );
}

function FingerStatBar({ finger, accuracy }: { finger: string; accuracy: number }) {
  const color = accuracy >= 95 ? 'bg-green-500' : accuracy >= 90 ? 'bg-yellow-500' : accuracy >= 80 ? 'bg-orange-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-muted-foreground w-20 truncate shrink-0 capitalize">{finger.replace('-', ' ')}</span>
      <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${accuracy}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <span className="text-[10px] font-mono font-medium w-10 text-right">{accuracy.toFixed(0)}%</span>
    </div>
  );
}

export default function AICoachPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [messages, setMessages] = useState<AICoachMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [activeTab, setActiveTab] = useState('coach');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['typing-stats'],
    queryFn: () => typingApi.getStats(),
  });

  const { data: sessionData, isLoading: sessionLoading } = useQuery({
    queryKey: ['ai-coach-session'],
    queryFn: () => aiApi.getCoachSession(),
    retry: false,
  });

  const { data: weakKeysData, isLoading: weakKeysLoading } = useQuery({
    queryKey: ['ai-analysis-weak-keys'],
    queryFn: () => aiAnalysisApi.getWeakKeys(),
    retry: false,
  });

  const { data: drillsData, isLoading: drillsLoading } = useQuery({
    queryKey: ['ai-analysis-drills'],
    queryFn: () => aiAnalysisApi.getDrills(),
    retry: false,
  });

  const { data: tipsData, isLoading: tipsLoading } = useQuery({
    queryKey: ['ai-analysis-tips'],
    queryFn: () => aiAnalysisApi.getTips(),
    retry: false,
  });

  const sendMutation = useMutation({
    mutationFn: (message: string) => aiApi.sendMessage(message),
    onSuccess: (res) => {
      const reply = res.data.data;
      setMessages((prev) => [...prev, reply]);
      setShowSuggestions(false);
    },
    onError: () => {
      toast.error('Failed to get response. Please try again.');
      setMessages((prev) => prev.slice(0, -1));
    },
  });

  useEffect(() => {
    if (sessionData?.data?.data?.messages) {
      setMessages(sessionData.data.data.messages);
      if (sessionData.data.data.messages.length > 0) setShowSuggestions(false);
    }
  }, [sessionData]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sendMutation.isPending]);

  const stats = statsData?.data?.data;
  const weakKeys: WeakKey[] = weakKeysData?.data?.data?.weakKeys || [];
  const fingerStats: Record<string, { total: number; errors: number }> = weakKeysData?.data?.data?.fingerStats || {};
  const drills: Drill[] = drillsData?.data?.data || [];
  const tips: Tip[] = tipsData?.data?.data || [];

  function getExpression(): 'neutral' | 'happy' | 'proud' | 'thinking' {
    if (stats?.averageWpm > 80) return 'proud';
    if (sendMutation.isPending) return 'thinking';
    if (stats?.averageAccuracy > 95) return 'happy';
    return 'neutral';
  }

  function handleSend() {
    const text = inputValue.trim();
    if (!text || sendMutation.isPending) return;
    const userMsg: AICoachMessage = { id: `temp-${Date.now()}`, role: 'user', content: text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    sendMutation.mutate(text);
  }

  function handleSuggested(prompt: string) {
    const userMsg: AICoachMessage = { id: `temp-${Date.now()}`, role: 'user', content: prompt, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setShowSuggestions(false);
    sendMutation.mutate(prompt);
  }

  function handleStartDrill(content: string) {
    const userMsg: AICoachMessage = {
      id: `temp-${Date.now()}`, role: 'user',
      content: `Let me practice: ${content.slice(0, 100)}...`,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setShowSuggestions(false);
    setActiveTab('coach');
    sendMutation.mutate(`I want to practice typing. Give me a lesson based on this text: "${content}"`);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  const isLoading = sessionLoading;
  const isEmpty = !sessionLoading && messages.length === 0;

  return (
    <div className="flex h-[calc(100vh-5rem)] gap-4 lg:gap-6">
      <div className="flex flex-1 flex-col overflow-hidden rounded-xl border bg-card">
        <Tabs defaultValue="coach" value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex items-center justify-between border-b px-4 py-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">AI Coach</h2>
                <p className="text-[11px] text-muted-foreground">Personal typing assistant</p>
              </div>
            </div>
            <TabsList className="h-8">
              <TabsTrigger value="coach" className="text-xs px-3">Chat</TabsTrigger>
              <TabsTrigger value="analysis" className="text-xs px-3">Analysis</TabsTrigger>
              <TabsTrigger value="drills" className="text-xs px-3">Drills</TabsTrigger>
            </TabsList>
            {sendMutation.isPending && (
              <Badge variant="secondary" className="gap-1 text-xs ml-2">
                <Loader2 className="h-3 w-3 animate-spin" />
                Thinking...
              </Badge>
            )}
          </div>

          <TabsContent value="coach" className="flex-1 flex flex-col overflow-hidden m-0 data-[state=active]:flex">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="space-y-4 w-full max-w-md">
                    <Skeleton className="h-16 w-3/4" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-16 w-2/3 ml-auto" />
                  </div>
                </div>
              ) : isEmpty ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-4 relative">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 shadow-lg">
                      <Sparkles className="h-10 w-10 text-white" />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold">Welcome to AI Coach</h3>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Your personal typing assistant. Ask me anything about improving your typing skills!
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary" className="text-xs">Level {user?.level || 1}</Badge>
                    <Badge variant="secondary" className="text-xs">{stats?.totalLessons || 0} lessons</Badge>
                  </div>
                </div>
              ) : (
                <>
                  <AnimatePresence initial={false}>
                    {messages.map((msg) => (
                      <MessageBubble key={msg.id} message={msg} />
                    ))}
                  </AnimatePresence>
                  {sendMutation.isPending && <TypingIndicator />}
                </>
              )}
              {showSuggestions && !isEmpty && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="space-y-2 pt-2"
                >
                  <p className="text-xs font-medium text-muted-foreground">Suggested prompts</p>
                  <div className="flex flex-wrap gap-2">
                    {suggestedActions.map((action) => (
                      <button
                        key={action.label}
                        onClick={() => handleSuggested(action.prompt)}
                        className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <action.icon className="h-3 w-3" />
                        {action.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="border-t p-4">
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask your AI coach anything..."
                  disabled={sendMutation.isPending}
                  className="flex-1"
                />
                <Button size="icon" onClick={handleSend} disabled={!inputValue.trim() || sendMutation.isPending}>
                  {sendMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="analysis" className="flex-1 overflow-y-auto m-0 p-4 space-y-4 data-[state=active]:block">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <AiCoachAvatar expression={getExpression()} size="lg" pulse />
                <div>
                  <h3 className="text-sm font-semibold">Your Performance Analysis</h3>
                  <p className="text-xs text-muted-foreground">Based on your recent typing sessions</p>
                </div>
              </div>

              <Card className="border-white/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs flex items-center gap-2">
                    <BarChart3 className="h-3.5 w-3.5 text-primary" />
                    Key Accuracy Heatmap
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {weakKeysLoading ? (
                    <Skeleton className="h-32 w-full" />
                  ) : weakKeys.length > 0 ? (
                    <KeyHeatmap data={weakKeys} />
                  ) : (
                    <p className="text-xs text-muted-foreground text-center py-4">
                      Complete more typing sessions to see your key heatmap
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-white/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs flex items-center gap-2">
                    <Fingerprint className="h-3.5 w-3.5 text-primary" />
                    Finger Accuracy
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {weakKeysLoading ? (
                    <div className="space-y-2">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <Skeleton key={i} className="h-4 w-full" />)}
                    </div>
                  ) : Object.keys(fingerStats).length > 0 ? (
                    Object.entries(fingerStats).map(([finger, data]) => {
                      const accuracy = data.total > 0 ? ((data.total - data.errors) / data.total) * 100 : 100;
                      return <FingerStatBar key={finger} finger={finger} accuracy={accuracy} />;
                    })
                  ) : (
                    <p className="text-xs text-muted-foreground text-center py-4">
                      No finger data available yet
                    </p>
                  )}
                </CardContent>
              </Card>

              {stats?.recentResults?.length > 1 && (
                <Card className="border-white/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs flex items-center gap-2">
                      <TrendingUp className="h-3.5 w-3.5 text-primary" />
                      WPM Trend
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <WpmTrendChart data={stats.recentResults} />
                  </CardContent>
                </Card>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs gap-1.5 border-white/10"
                  onClick={() => handleSuggested('Analyze my recent typing performance and give me detailed insights.')}
                >
                  <BarChart3 className="h-3 w-3" />
                  Get Detailed Analysis
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs gap-1.5 border-white/10"
                  onClick={() => handleSuggested('Create a practice plan based on my weak keys.')}
                >
                  <BookOpen className="h-3 w-3" />
                  Create Practice Plan
                </Button>
              </div>
            </motion.div>
          </TabsContent>

          <TabsContent value="drills" className="flex-1 overflow-y-auto m-0 p-4 space-y-4 data-[state=active]:block">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="text-sm font-semibold">Training Drills</h3>
                  <p className="text-xs text-muted-foreground">Targeted exercises to improve your weak areas</p>
                </div>
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => handleSuggested('Generate new practice drills for me')}>
                  <RefreshCw className="h-3 w-3" />
                  Regenerate
                </Button>
              </div>

              {drillsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
                </div>
              ) : drills.length > 0 ? (
                <div className="space-y-2">
                  {drills.map((drill, i) => (
                    <DrillCard key={i} drill={drill} onStart={handleStartDrill} />
                  ))}
                </div>
              ) : (
                <Card className="border-white/5">
                  <CardContent className="text-center py-8">
                    <Dumbbell className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No drills generated yet</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">Complete more typing sessions to get personalized drills</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3 text-xs gap-1.5 border-white/10"
                      onClick={() => handleSuggested('Create some practice drills for me.')}
                    >
                      <Dumbbell className="h-3 w-3" />
                      Generate Drills
                    </Button>
                  </CardContent>
                </Card>
              )}

              {tips.length > 0 && (
                <Card className="border-white/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs flex items-center gap-2">
                      <Lightbulb className="h-3.5 w-3.5 text-primary" />
                      Personalized Tips
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5">
                    {tipsLoading ? (
                      <div className="space-y-2">
                        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
                      </div>
                    ) : (
                      tips.map((tip, i) => <TipCard key={i} tip={tip} index={i} />)
                    )}
                  </CardContent>
                </Card>
              )}
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>

      <div className="hidden w-72 shrink-0 lg:block">
        <div className="space-y-4">
          <Card className="border-white/5 overflow-hidden">
            <div className="bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 p-4 text-center">
              <AiCoachAvatar expression={getExpression()} size="lg" pulse={sendMutation.isPending} className="mx-auto mb-2" />
              <p className="text-xs font-semibold">AI Coach</p>
              <p className="text-[10px] text-muted-foreground">Here to help you improve</p>
            </div>
          </Card>

          <Card className="border-white/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Zap className="h-4 w-4 text-primary" />
                Your Stats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {statsLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-indigo-500" />
                      <span className="text-xs text-muted-foreground">WPM</span>
                    </div>
                    <span className="text-sm font-bold">{formatWpm(stats?.averageWpm || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-emerald-500" />
                      <span className="text-xs text-muted-foreground">Accuracy</span>
                    </div>
                    <span className="text-sm font-bold">{formatAccuracy(stats?.averageAccuracy || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-blue-500" />
                      <span className="text-xs text-muted-foreground">Level</span>
                    </div>
                    <span className="text-sm font-bold">{user?.level || 1}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Flame className="h-4 w-4 text-orange-500" />
                      <span className="text-xs text-muted-foreground">Streak</span>
                    </div>
                    <span className="text-sm font-bold">{user?.streak || 0} days</span>
                  </div>
                  {weakKeys.length > 0 && (
                    <div className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Keyboard className="h-4 w-4 text-rose-500" />
                        <span className="text-xs text-muted-foreground">Weak Keys</span>
                      </div>
                      <div className="flex gap-0.5">
                        {weakKeys.slice(0, 5).map((k) => (
                          <span key={k.char} className="text-xs font-mono font-bold text-destructive">{k.char}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-white/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Lightbulb className="h-4 w-4 text-primary" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {suggestedActions.slice(0, 4).map((action) => (
                <button
                  key={action.label}
                  onClick={() => handleSuggested(action.prompt)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <action.icon className="h-3.5 w-3.5" />
                  <span className="flex-1 text-left">{action.label}</span>
                  <ChevronRight className="h-3 w-3" />
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
