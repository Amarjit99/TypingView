'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as Dialog from '@radix-ui/react-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Loader2, Globe, Lock, Sword, BookOpen, Code, MessageSquare, Clock, Coins } from 'lucide-react';

type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
type Category = 'random' | 'quotes' | 'code' | 'stories';
type WagerAmount = 0 | 10 | 50 | 100 | 500;

interface CreateRoomModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (data: {
    title: string;
    maxPlayers: number;
    difficulty: Difficulty;
    category: Category;
    timeLimit: number;
    wager: WagerAmount;
    isPrivate: boolean;
    password?: string;
  }) => void;
  isCreating?: boolean;
}

const difficulties: { value: Difficulty; label: string; color: string }[] = [
  { value: 'easy', label: 'Easy', color: 'text-green-400' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-400' },
  { value: 'hard', label: 'Hard', color: 'text-orange-400' },
  { value: 'expert', label: 'Expert', color: 'text-red-400' },
];

const categories: { value: Category; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'random', label: 'Random', icon: Sword },
  { value: 'quotes', label: 'Quotes', icon: MessageSquare },
  { value: 'code', label: 'Code', icon: Code },
  { value: 'stories', label: 'Stories', icon: BookOpen },
];

const timeLimits = [
  { value: 30, label: '30s' },
  { value: 60, label: '1m' },
  { value: 120, label: '2m' },
  { value: 0, label: 'Unlimited' },
];

const wagers: { value: WagerAmount; label: string }[] = [
  { value: 0, label: 'None' },
  { value: 10, label: '10 Gold' },
  { value: 50, label: '50 Gold' },
  { value: 100, label: '100 Gold' },
  { value: 500, label: '500 Gold' },
];

export function CreateRoomModal({ open, onOpenChange, onCreate, isCreating }: CreateRoomModalProps) {
  const [title, setTitle] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [category, setCategory] = useState<Category>('random');
  const [timeLimit, setTimeLimit] = useState(60);
  const [wager, setWager] = useState<WagerAmount>(0);
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');

  const handleCreate = () => {
    onCreate({ title: title || `${category.charAt(0).toUpperCase() + category.slice(1)} Room`, maxPlayers, difficulty, category, timeLimit, wager, isPrivate, password: isPrivate ? password : undefined });
  };

  const resetForm = () => {
    setTitle('');
    setMaxPlayers(4);
    setDifficulty('medium');
    setCategory('random');
    setTimeLimit(60);
    setWager(0);
    setIsPrivate(false);
    setPassword('');
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) resetForm();
        onOpenChange(v);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border border-white/10 bg-[#0a0a1a] p-6 shadow-2xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 rounded-xl max-h-[90vh] overflow-y-auto">
          <Dialog.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
            <X className="h-4 w-4" />
          </Dialog.Close>

          <Dialog.Title className="text-lg font-semibold leading-none tracking-tight flex items-center gap-2">
            <Sword className="h-4 w-4 text-primary" />
            Create Custom Room
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground mt-1">
            Configure your typing arena
          </Dialog.Description>

          <div className="space-y-5 mt-5">
            <div>
              <label className="text-sm font-medium mb-1.5 block text-white/80">Room Name</label>
              <Input
                placeholder="Enter room name..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-white/5 border-white/10"
                maxLength={30}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block text-white/80">Max Players</label>
                <select
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="flex h-9 w-full rounded-md border border-white/10 bg-white/5 px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                >
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n} players</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block text-white/80">Time Limit</label>
                <select
                  value={timeLimit}
                  onChange={(e) => setTimeLimit(Number(e.target.value))}
                  className="flex h-9 w-full rounded-md border border-white/10 bg-white/5 px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                >
                  {timeLimits.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block text-white/80">Difficulty</label>
              <div className="grid grid-cols-4 gap-2">
                {difficulties.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setDifficulty(d.value)}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium transition-all ${
                      difficulty === d.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-white/10 hover:bg-white/5 text-muted-foreground'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block text-white/80">Text Category</label>
              <div className="grid grid-cols-4 gap-2">
                {categories.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategory(cat.value)}
                      className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-xs font-medium transition-all ${
                        category === cat.value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-white/10 hover:bg-white/5 text-muted-foreground'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block text-white/80">Wager (Gold)</label>
              <div className="grid grid-cols-5 gap-2">
                {wagers.map((w) => (
                  <button
                    key={w.value}
                    type="button"
                    onClick={() => setWager(w.value)}
                    className={`flex items-center justify-center gap-1 rounded-lg border px-1 py-2 text-xs font-medium transition-all ${
                      wager === w.value
                        ? 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400'
                        : 'border-white/10 hover:bg-white/5 text-muted-foreground'
                    }`}
                  >
                    <Coins className="h-3 w-3" />
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block text-white/80">Visibility</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsPrivate(false)}
                  className={`flex items-center gap-2 flex-1 rounded-lg border p-3 text-sm transition-all ${
                    !isPrivate
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-white/10 hover:bg-white/5 text-muted-foreground'
                  }`}
                >
                  <Globe className="h-4 w-4" />
                  Public
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrivate(true)}
                  className={`flex items-center gap-2 flex-1 rounded-lg border p-3 text-sm transition-all ${
                    isPrivate
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-white/10 hover:bg-white/5 text-muted-foreground'
                  }`}
                >
                  <Lock className="h-4 w-4" />
                  Private
                </button>
              </div>
            </div>

            {isPrivate && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <label className="text-sm font-medium mb-1.5 block text-white/80">Room Password</label>
                <Input
                  placeholder="Enter room password..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/5 border-white/10"
                  maxLength={20}
                />
              </motion.div>
            )}
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Dialog.Close asChild>
              <Button variant="outline" className="border-white/10 hover:bg-white/5">
                Cancel
              </Button>
            </Dialog.Close>
            <Button
              onClick={handleCreate}
              disabled={isCreating}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500"
            >
              {isCreating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Sword className="h-4 w-4 mr-2" />
              )}
              Create Room
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
