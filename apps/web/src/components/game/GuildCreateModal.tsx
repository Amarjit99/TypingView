'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { guildApi } from '@/lib/api';
import { motion } from 'framer-motion';
import { Shield, Globe, Lock } from 'lucide-react';

interface GuildCreateModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (guild: any) => void;
}

export function GuildCreateModal({ open, onClose, onCreated }: GuildCreateModalProps) {
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [isOpen, setIsOpen] = useState(true);
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: () => guildApi.create({ name, tag: tag.toUpperCase(), description, isOpen }),
    onSuccess: (res) => {
      const guild = res.data?.data || res.data;
      queryClient.invalidateQueries({ queryKey: ['my-guild'] });
      onCreated(guild);
      setName('');
      setTag('');
      setDescription('');
      setIsOpen(true);
      onClose();
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-md mx-4 bg-[#0d0d2b] border border-white/10 rounded-xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="rounded-lg p-2 bg-purple-500/10 border border-purple-500/20">
            <Shield className="h-5 w-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Create Guild</h2>
            <p className="text-xs text-muted-foreground">Start your own typing guild</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Guild Name</label>
            <Input
              placeholder="e.g. Speed Demons"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              className="bg-white/5 border-white/10"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Tag (3-5 characters)</label>
            <Input
              placeholder="e.g. SPD"
              value={tag}
              onChange={(e) => setTag(e.target.value.toUpperCase().slice(0, 5))}
              maxLength={5}
              className="bg-white/5 border-white/10 uppercase tracking-widest font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Description</label>
            <textarea
              placeholder="Describe your guild..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isOpen ? (
                <Globe className="h-4 w-4 text-green-400" />
              ) : (
                <Lock className="h-4 w-4 text-blue-400" />
              )}
              <span className="text-sm text-muted-foreground">
                {isOpen ? 'Open - anyone can join' : 'Closed - invite only'}
              </span>
            </div>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={`relative w-10 h-5 rounded-full transition-colors ${isOpen ? 'bg-green-500' : 'bg-white/10'}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${isOpen ? 'left-5.5 translate-x-0' : 'left-0.5'}`} />
            </button>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={!name.trim() || tag.length < 3 || !description.trim() || createMutation.isPending}
            className="flex-1 bg-purple-600 hover:bg-purple-700"
          >
            {createMutation.isPending ? 'Creating...' : 'Create Guild'}
          </Button>
        </div>
        {createMutation.isError && (
          <p className="text-xs text-red-400 mt-3">
            {(createMutation.error as any)?.response?.data?.message || 'Failed to create guild'}
          </p>
        )}
      </motion.div>
    </div>
  );
}
