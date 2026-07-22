'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Star, RotateCcw, Home, Sparkles, Skull, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface GameStats {
  score: number;
  wpm: number;
  accuracy: number;
  xpEarned?: number;
  coinsEarned?: number;
  combo?: number;
  isNewPersonalBest?: boolean;
  isNewGlobalHighScore?: boolean;
}

interface GameOverlayProps {
  isOpen: boolean;
  isVictory: boolean;
  stats: GameStats;
  onRestart: () => void;
  onExit: () => void;
}

export function GameOverlay({ isOpen, isVictory, stats, onRestart, onExit }: GameOverlayProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0, 0, 0, 0.8)' }}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="glass-strong rounded-2xl p-8 max-w-md w-full text-center relative overflow-hidden"
            style={{
              boxShadow: isVictory
                ? '0 0 60px rgba(255, 215, 0, 0.2), 0 0 120px rgba(255, 215, 0, 0.05)'
                : '0 0 60px rgba(255, 51, 102, 0.2), 0 0 120px rgba(255, 51, 102, 0.05)',
            }}
          >
            <div
              className="absolute inset-0 opacity-10"
              style={{
                background: isVictory
                  ? 'radial-gradient(ellipse at center, rgba(255, 215, 0, 0.3), transparent 70%)'
                  : 'radial-gradient(ellipse at center, rgba(255, 51, 102, 0.3), transparent 70%)',
              }}
            />

            <div className="relative">
              <button
                onClick={onExit}
                className="absolute -top-2 -right-2 rounded-full p-1.5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-4 ${
                  isVictory
                    ? 'bg-yellow-500/10 border-2 border-yellow-500/30'
                    : 'bg-red-500/10 border-2 border-red-500/30'
                }`}
              >
                {isVictory ? (
                  <Trophy className="h-10 w-10 text-yellow-400" />
                ) : (
                  <Skull className="h-10 w-10 text-red-400" />
                )}
              </motion.div>

              <h2
                className="pixel-text text-2xl mb-2"
                style={{
                  color: isVictory ? '#ffd700' : '#ff3366',
                  textShadow: isVictory
                    ? '0 0 20px rgba(255, 215, 0, 0.5)'
                    : '0 0 20px rgba(255, 51, 102, 0.5)',
                }}
              >
                {isVictory ? 'VICTORY!' : 'GAME OVER'}
              </h2>

              {stats.isNewGlobalHighScore && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg bg-yellow-500/10 border border-yellow-500/20 p-2 mb-4"
                >
                  <p className="text-yellow-400 font-bold text-sm flex items-center justify-center gap-2">
                    <Sparkles className="h-4 w-4" /> New Global High Score!
                  </p>
                </motion.div>
              )}
              {stats.isNewPersonalBest && !stats.isNewGlobalHighScore && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-2 mb-4"
                >
                  <p className="text-blue-400 font-bold text-sm flex items-center justify-center gap-2">
                    <Star className="h-4 w-4" /> New Personal Best!
                  </p>
                </motion.div>
              )}

              <div className="grid grid-cols-2 gap-3 mb-6">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  className="rounded-lg bg-white/5 p-3"
                >
                  <p className="text-xs text-muted-foreground">Score</p>
                  <p className="text-2xl font-bold text-yellow-400">{stats.score}</p>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  className="rounded-lg bg-white/5 p-3"
                >
                  <p className="text-xs text-muted-foreground">WPM</p>
                  <p className="text-2xl font-bold text-white">{stats.wpm}</p>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                  className="rounded-lg bg-white/5 p-3"
                >
                  <p className="text-xs text-muted-foreground">Accuracy</p>
                  <p className="text-2xl font-bold text-green-400">{stats.accuracy}%</p>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 }}
                  className="rounded-lg bg-white/5 p-3"
                >
                  <p className="text-xs text-muted-foreground">Rewards</p>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-cyan-400 font-bold">{stats.xpEarned || 0} XP</span>
                    {stats.coinsEarned && stats.coinsEarned > 0 && (
                      <span className="text-yellow-400 font-bold">+{stats.coinsEarned}</span>
                    )}
                  </div>
                </motion.div>
              </div>

              {stats.combo && stats.combo > 1 && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.7 }}
                  className="text-sm text-purple-400 font-bold mb-4"
                >
                  Max Combo: x{stats.combo}
                </motion.p>
              )}

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="flex gap-3 justify-center"
              >
                <Button variant="outline" onClick={onExit} className="border-white/10 text-muted-foreground hover:text-white">
                  <Home className="h-4 w-4 mr-2" />
                  Exit
                </Button>
                <Button
                  onClick={onRestart}
                  className={isVictory
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black border-0 font-bold'
                    : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white border-0'
                  }
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Play Again
                </Button>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
