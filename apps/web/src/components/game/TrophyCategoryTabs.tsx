'use client';
import { cn } from '@/lib/utils';
import {
  Zap, Target, Flame, Users, Library, Crown, Sparkles, Trophy,
} from 'lucide-react';

export interface CategoryTab {
  id: string | null;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

const defaultTabs: CategoryTab[] = [
  { id: null, label: 'All', icon: Trophy },
  { id: 'SPEED', label: 'Speed', icon: Zap },
  { id: 'ACCURACY', label: 'Accuracy', icon: Target },
  { id: 'STREAK', label: 'Streak', icon: Flame },
  { id: 'SOCIAL', label: 'Social', icon: Users },
  { id: 'LESSONS', label: 'Lessons', icon: Library },
  { id: 'MULTIPLAYER', label: 'Multiplayer', icon: Crown },
  { id: 'SPECIAL', label: 'Special', icon: Sparkles },
];

export function TrophyCategoryTabs({
  activeTab,
  onTabChange,
  tabs = defaultTabs,
}: {
  activeTab: string | null;
  onTabChange: (tab: string | null) => void;
  tabs?: CategoryTab[];
}) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id ?? '__all__'}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-200',
              isActive
                ? 'bg-[#00d4ff]/10 text-[#00d4ff] shadow-[0_0_12px_rgba(0,212,255,0.15)] border border-[#00d4ff]/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent',
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className={cn(
                'ml-1 rounded-full px-1.5 py-0.5 text-[10px]',
                isActive ? 'bg-[#00d4ff]/20 text-[#00d4ff]' : 'bg-white/10 text-muted-foreground',
              )}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
