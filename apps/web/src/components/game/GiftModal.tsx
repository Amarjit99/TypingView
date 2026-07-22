'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Coins, Gem, Zap, Palette, Send, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface GiftModalProps {
  open: boolean;
  onClose: () => void;
  onSend: (data: { toUserId: string; type: string; refId?: string; quantity: number; message?: string }) => void;
  friends: { id: string; username: string; displayName?: string }[];
  isSending?: boolean;
}

const giftTypes = [
  { value: 'GOLD', label: 'Gold', icon: Coins, color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
  { value: 'GEMS', label: 'Gems', icon: Gem, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  { value: 'POWER_UP', label: 'Power-Up', icon: Zap, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
  { value: 'SKIN', label: 'Skin', icon: Palette, color: 'text-pink-400 bg-pink-500/10 border-pink-500/20' },
];

export function GiftModal({ open, onClose, onSend, friends, isSending }: GiftModalProps) {
  const [selectedFriend, setSelectedFriend] = useState('');
  const [giftType, setGiftType] = useState('GOLD');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');

  if (!open) return null;

  const filteredFriends = friends.filter(
    (f) =>
      f.username.toLowerCase().includes(search.toLowerCase()) ||
      f.displayName?.toLowerCase().includes(search.toLowerCase()),
  );

  const handleSend = () => {
    if (!selectedFriend) return;
    onSend({ toUserId: selectedFriend, type: giftType, quantity, message: message || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-lg mx-4 bg-[#0d0d2b] border border-white/10 rounded-xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg p-2 bg-yellow-500/10 border border-yellow-500/20">
              <Send className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Send Gift</h2>
              <p className="text-xs text-muted-foreground">Send a gift to a friend</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-white/5 transition-colors">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Select Friend</label>
            <Input
              placeholder="Search friends..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white/5 border-white/10 mb-2"
            />
            <div className="max-h-32 overflow-y-auto space-y-1">
              {filteredFriends.map((friend) => (
                <button
                  key={friend.id}
                  onClick={() => setSelectedFriend(friend.id)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                    selectedFriend === friend.id
                      ? 'bg-purple-500/20 border border-purple-500/30 text-white'
                      : 'bg-white/5 border border-transparent text-muted-foreground hover:text-white hover:bg-white/10',
                  )}
                >
                  {friend.displayName || friend.username}
                </button>
              ))}
              {filteredFriends.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-2">No friends found</p>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Gift Type</label>
            <div className="grid grid-cols-4 gap-2">
              {giftTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.value}
                    onClick={() => setGiftType(type.value)}
                    className={cn(
                      'flex flex-col items-center gap-1 p-3 rounded-lg border text-xs transition-all',
                      giftType === type.value
                        ? `${type.color} ring-1 ring-white/20`
                        : 'bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{type.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Quantity</label>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                -
              </Button>
              <span className="w-12 text-center text-sm font-medium text-white">{quantity}</span>
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                onClick={() => setQuantity(Math.min(999, quantity + 1))}
                disabled={quantity >= 999}
              >
                +
              </Button>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Message (optional)</label>
            <Input
              placeholder="Have a gift for you!"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={200}
              className="bg-white/5 border-white/10"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!selectedFriend || isSending}
            className="flex-1 bg-yellow-600 hover:bg-yellow-700"
          >
            {isSending ? 'Sending...' : 'Send Gift'}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
