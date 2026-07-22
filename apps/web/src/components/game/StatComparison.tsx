'use client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, Zap, Star, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { cn, formatNumber, formatWpm } from '@/lib/utils';
import { motion } from 'framer-motion';

interface ComparisonItem {
  label: string;
  myValue: number;
  theirValue: number;
  unit: string;
  higherIsBetter: boolean;
}

interface StatComparisonProps {
  me: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
    level: number;
    characterClass?: string;
  };
  them: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
    level: number;
    characterClass?: string;
  };
  comparisons: ComparisonItem[];
  insights: {
    myBetter: string[];
    theirBetter: string[];
    tie: boolean;
  };
  achievements: {
    myTop: { name: string; description: string; icon?: string } | null;
    theirTop: { name: string; description: string; icon?: string } | null;
  };
}

function ComparisonBar({ label, myValue, theirValue, unit, higherIsBetter }: ComparisonItem) {
  const maxVal = Math.max(myValue, theirValue, 1);
  const myPct = (myValue / maxVal) * 100;
  const theirPct = (theirValue / maxVal) * 100;
  const iAmBetter = myValue > theirValue;
  const theyAreBetter = theirValue > myValue;
  const tie = myValue === theirValue;

  const formatVal = (v: number, u: string) => {
    if (u === 'wpm') return formatWpm(v);
    if (u === '%') return `${v.toFixed(1)}%`;
    return formatNumber(v);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        {iAmBetter && <ArrowUp className="h-3 w-3 text-green-400" />}
        {theyAreBetter && <ArrowDown className="h-3 w-3 text-red-400" />}
        {tie && <Minus className="h-3 w-3 text-yellow-400" />}
      </div>
      <div className="flex items-center gap-3">
        <span className={cn('text-xs font-mono w-16 text-right', iAmBetter && 'text-green-400')}>
          {formatVal(myValue, unit)}
        </span>
        <div className="flex-1 space-y-1">
          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${theirPct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className={cn('h-full rounded-full', theyAreBetter ? 'bg-red-500/60' : tie ? 'bg-yellow-500/60' : 'bg-white/10')}
            />
          </div>
          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${myPct}%` }}
              transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
              className={cn('h-full rounded-full', iAmBetter ? 'bg-green-500/60' : tie ? 'bg-yellow-500/60' : 'bg-white/10')}
            />
          </div>
        </div>
        <span className={cn('text-xs font-mono w-16', theyAreBetter && 'text-red-400')}>
          {formatVal(theirValue, unit)}
        </span>
      </div>
    </div>
  );
}

export function StatComparison({ me, them, comparisons, insights, achievements }: StatComparisonProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-sm font-bold shrink-0">
            {(me.displayName || me.username)[0]}
          </div>
          <div>
            <p className="text-sm font-medium text-white">{me.displayName || me.username}</p>
            <p className="text-[10px] text-muted-foreground">Lv.{me.level}</p>
          </div>
        </div>
        <div className="rounded-lg bg-white/5 p-2 border border-white/5">
          <Trophy className="h-5 w-5 text-yellow-400" />
        </div>
        <div className="flex items-center gap-3 text-right">
          <div>
            <p className="text-sm font-medium text-white">{them.displayName || them.username}</p>
            <p className="text-[10px] text-muted-foreground">Lv.{them.level}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-sm font-bold shrink-0">
            {(them.displayName || them.username)[0]}
          </div>
        </div>
      </div>

      <Card className="bg-[#0d0d2b] border-white/5">
        <CardContent className="p-4 space-y-4">
          {comparisons.map((c) => (
            <ComparisonBar key={c.label} {...c} />
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card className={cn('bg-[#0d0d2b] border-white/5', insights.myBetter.length > 0 && 'border-green-500/20')}>
          <CardContent className="p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-xs text-green-400 mb-1">
              <Star className="h-3 w-3" /> You are Better At
            </div>
            {insights.myBetter.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-1">
                {insights.myBetter.map((s) => (
                  <Badge key={s} variant="secondary" className="text-[10px] bg-green-500/10 text-green-400 border-green-500/20">
                    {s}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-muted-foreground">None</p>
            )}
          </CardContent>
        </Card>

        <Card className={cn('bg-[#0d0d2b] border-white/5', insights.theirBetter.length > 0 && 'border-red-500/20')}>
          <CardContent className="p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-xs text-red-400 mb-1">
              <Star className="h-3 w-3" /> They are Better At
            </div>
            {insights.theirBetter.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-1">
                {insights.theirBetter.map((s) => (
                  <Badge key={s} variant="secondary" className="text-[10px] bg-red-500/10 text-red-400 border-red-500/20">
                    {s}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-muted-foreground">None</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-[#0d0d2b] border-white/5">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground mb-1">Top Achievement</p>
            {achievements.myTop ? (
              <div className="flex items-center gap-2">
                <div className="rounded-full bg-yellow-500/10 p-1">
                  <Trophy className="h-3 w-3 text-yellow-400" />
                </div>
                <div>
                  <p className="text-xs font-medium text-white">{achievements.myTop.name}</p>
                  <p className="text-[10px] text-muted-foreground">{achievements.myTop.description}</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No achievements yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-[#0d0d2b] border-white/5">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground mb-1">Top Achievement</p>
            {achievements.theirTop ? (
              <div className="flex items-center gap-2">
                <div className="rounded-full bg-yellow-500/10 p-1">
                  <Trophy className="h-3 w-3 text-yellow-400" />
                </div>
                <div>
                  <p className="text-xs font-medium text-white">{achievements.theirTop.name}</p>
                  <p className="text-[10px] text-muted-foreground">{achievements.theirTop.description}</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No achievements yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
