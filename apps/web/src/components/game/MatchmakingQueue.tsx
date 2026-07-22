'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { X, Loader2, Search, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MatchmakingQueueProps {
  mode: 'quick' | 'ranked' | 'custom';
  open: boolean;
  onCancel: () => void;
  onMatchFound: () => void;
  estimatedWait?: number;
}

export function MatchmakingQueue({
  mode,
  open,
  onCancel,
  onMatchFound,
  estimatedWait = 30,
}: MatchmakingQueueProps) {
  const [searchDots, setSearchDots] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [phase, setPhase] = useState<'searching' | 'found' | 'countdown'>('searching');
  const [countdown, setCountdown] = useState(3);
  const [foundFlash, setFoundFlash] = useState(false);

  useEffect(() => {
    if (!open) {
      setPhase('searching');
      setElapsed(0);
      setCountdown(3);
      setFoundFlash(false);
      return;
    }

    const dotInterval = setInterval(() => {
      setSearchDots((prev) => (prev.length >= 3 ? '' : prev + '.'));
    }, 400);

    const elapsedInterval = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    return () => {
      clearInterval(dotInterval);
      clearInterval(elapsedInterval);
    };
  }, [open]);

  useEffect(() => {
    if (phase !== 'countdown' || countdown <= 0) return;
    const timer = setTimeout(() => {
      if (countdown === 1) {
        onMatchFound();
      } else {
        setCountdown((c) => c - 1);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [phase, countdown, onMatchFound]);

  const handleFound = useCallback(() => {
    setFoundFlash(true);
    setTimeout(() => {
      setPhase('countdown');
    }, 600);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(handleFound, 3000 + Math.random() * 4000);
    return () => clearTimeout(timer);
  }, [open, handleFound]);

  const modeLabel = mode === 'ranked' ? 'Ranked' : mode === 'custom' ? 'Custom' : 'Quick';
  const modeColor = mode === 'ranked'
    ? 'from-yellow-500 to-orange-600'
    : mode === 'custom'
    ? 'from-purple-500 to-pink-500'
    : 'from-cyan-500 to-blue-500';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
        >
          <Card className="relative w-full max-w-sm mx-4 overflow-hidden border-white/10 bg-[#0a0a1a]">
            <div className={`absolute inset-0 bg-gradient-to-br ${modeColor} opacity-[0.03]`} />

            <div className="relative p-8 text-center space-y-6">
              <button
                onClick={onCancel}
                className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-white/5 transition-colors text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>

              <AnimatePresence mode="wait">
                {phase === 'searching' && (
                  <motion.div
                    key="searching"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="space-y-4"
                  >
                    <div className="flex justify-center">
                      <div className="relative">
                        <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
                        <div className="relative rounded-full bg-gradient-to-br from-primary to-primary/60 p-4">
                          <Search className="h-8 w-8 text-white" />
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white">
                        Searching{searchDots}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Finding {modeLabel} match opponents
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Elapsed: {elapsed}s</span>
                      <span className="text-white/20">|</span>
                      <span>Est. wait: ~{Math.max(0, estimatedWait - elapsed)}s</span>
                    </div>

                    <div className="flex justify-center gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          animate={{
                            scale: [1, 1.3, 1],
                            opacity: [0.3, 1, 0.3],
                          }}
                          transition={{
                            duration: 1.2,
                            repeat: Infinity,
                            delay: i * 0.3,
                          }}
                          className="h-2 w-2 rounded-full bg-primary"
                        />
                      ))}
                    </div>
                  </motion.div>
                )}

                {phase === 'found' && (
                  <motion.div
                    key="found"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    <div className="flex justify-center">
                      <motion.div
                        initial={{ rotate: -180, scale: 0 }}
                        animate={{ rotate: 0, scale: 1 }}
                        transition={{ type: 'spring', stiffness: 200, damping: 12 }}
                        className="rounded-full bg-gradient-to-br from-green-500 to-emerald-500 p-4"
                      >
                        <Zap className="h-8 w-8 text-white" />
                      </motion.div>
                    </div>
                    <h3 className="text-xl font-bold text-green-400">Match Found!</h3>
                    <p className="text-sm text-muted-foreground">Opponent has been matched</p>
                  </motion.div>
                )}

                {phase === 'countdown' && (
                  <motion.div
                    key="countdown"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-4"
                  >
                    <p className="text-sm text-muted-foreground">Starting match in</p>
                    <div className="flex justify-center">
                      <motion.div
                        key={countdown}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 1.5, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="text-7xl font-bold tabular-nums"
                      >
                        {countdown}
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {phase === 'searching' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onCancel}
                  className="w-full border-white/10 hover:bg-white/5"
                >
                  Cancel Search
                </Button>
              )}
            </div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
