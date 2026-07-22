'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface AchievementData {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward?: number;
  goldReward?: number;
  rarity?: 'common' | 'rare' | 'epic' | 'legendary';
  onClaim?: () => void;
}

interface AchievementPopupProps {
  queue: AchievementData[];
  onDismiss: (id: string) => void;
}

const RARITY_COLORS: Record<string, string> = {
  common: '#8888aa',
  rare: '#00d4ff',
  epic: '#7c3aed',
  legendary: '#ffd700',
};

export function AchievementPopup({ queue, onDismiss }: AchievementPopupProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dismissingIds, setDismissingIds] = useState<Set<string>>(new Set());
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    queue.forEach((a) => {
      if (!timersRef.current.has(a.id)) {
        const timer = setTimeout(() => {
          setDismissingIds((prev) => new Set(prev).add(a.id));
          setTimeout(() => onDismiss(a.id), 300);
        }, 4000);
        timersRef.current.set(a.id, timer);
      }
    });
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, [queue, onDismiss]);

  const handleExpand = useCallback((id: string) => {
    setExpandedId((prev) => prev === id ? null : id);
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  if (queue.length === 0) return null;

  const visible = queue.filter((a) => !dismissingIds.has(a.id));

  return (
    <div className="fixed top-4 right-4 z-[90] flex flex-col gap-2 max-w-sm pointer-events-none">
      {visible.map((achievement, index) => {
        const isExpanded = expandedId === achievement.id;
        const rarityColor = RARITY_COLORS[achievement.rarity || 'common'];

        return (
          <div
            key={achievement.id}
            className={cn(
              'pointer-events-auto glass-strong rounded-xl border overflow-hidden transition-all duration-300',
              dismissingIds.has(achievement.id) ? 'opacity-0 translate-x-20 scale-95' : 'opacity-100 translate-x-0 scale-100',
            )}
            style={{
              borderColor: `${rarityColor}40`,
              boxShadow: `0 0 20px ${rarityColor}15`,
              animation: index === 0 ? 'slideInRight 0.4s ease-out' : undefined,
            }}
          >
            <button
              onClick={() => handleExpand(achievement.id)}
              className="w-full text-left p-3 focus:outline-none"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{achievement.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-muted-foreground mb-0.5">
                    Achievement Unlocked!
                  </div>
                  <div className="text-sm font-bold truncate" style={{ color: rarityColor }}>
                    {achievement.title}
                  </div>
                  {isExpanded && (
                    <div className="mt-1 text-xs text-muted-foreground">
                      {achievement.description}
                    </div>
                  )}
                </div>
                <div className="flex-shrink-0 text-xs text-muted-foreground">
                  {isExpanded ? '▲' : '▼'}
                </div>
              </div>

              {(achievement.xpReward || achievement.goldReward) && (
                <div className="flex items-center gap-3 mt-2 text-xs">
                  {achievement.xpReward && (
                    <span style={{ color: '#00d4ff' }}>+{achievement.xpReward} XP</span>
                  )}
                  {achievement.goldReward && (
                    <span style={{ color: '#ffd700' }}>+{achievement.goldReward} Gold</span>
                  )}
                </div>
              )}

              {isExpanded && achievement.onClaim && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    achievement.onClaim?.();
                    setDismissingIds((prev) => new Set(prev).add(achievement.id));
                    setTimeout(() => onDismiss(achievement.id), 300);
                  }}
                  className="mt-2 w-full py-1.5 rounded-lg text-xs font-bold transition-all duration-200"
                  style={{
                    background: `linear-gradient(135deg, ${rarityColor}, ${rarityColor}cc)`,
                    color: '#0a0a1a',
                  }}
                >
                  Claim Rewards
                </button>
              )}
            </button>
          </div>
        );
      })}

      <style jsx>{`
        @keyframes slideInRight {
          from { transform: translateX(100px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
