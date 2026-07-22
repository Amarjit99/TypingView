'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Fireworks } from './Fireworks';
import type { FireworksHandle } from './Fireworks';

interface UnlockItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  type: 'skin' | 'class' | 'battlePass' | 'weapon' | 'title';
  onEquip?: () => void;
  onShare?: () => void;
}

interface UnlockScreenProps {
  item: UnlockItem | null;
  onContinue: () => void;
  autoCloseDelay?: number;
}

const RARITY_CONFIG: Record<string, { color: string; glow: string; label: string }> = {
  common: { color: '#8888aa', glow: '#8888aa40', label: 'Common' },
  rare: { color: '#00d4ff', glow: '#00d4ff40', label: 'Rare' },
  epic: { color: '#7c3aed', glow: '#7c3aed40', label: 'Epic' },
  legendary: { color: '#ffd700', glow: '#ffd70040', label: 'Legendary' },
};

export function UnlockScreen({ item, onContinue, autoCloseDelay = 8000 }: UnlockScreenProps) {
  const [visible, setVisible] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [showButtons, setShowButtons] = useState(false);
  const [typewriterText, setTypewriterText] = useState('');
  const fireworksRef = useRef<FireworksHandle>(null);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!item) {
      setVisible(false);
      return;
    }

    setVisible(true);
    setShowContent(false);
    setShowButtons(false);
    setTypewriterText('');

    const showTimer = setTimeout(() => setShowContent(true), 300);
    const btnTimer = setTimeout(() => setShowButtons(true), 1500);
    const typeTimer = setTimeout(() => {
      let idx = 0;
      const text = item.description;
      const interval = setInterval(() => {
        idx++;
        setTypewriterText(text.slice(0, idx));
        if (idx >= text.length) clearInterval(interval);
      }, 30);
      return () => clearInterval(interval);
    }, 800);

    const fireworkTimer = setTimeout(() => {
      if (fireworksRef.current) {
        const colors: Record<string, string[]> = {
          legendary: ['#ffd700', '#ffaa00', '#ffffff'],
          epic: ['#7c3aed', '#a855f7', '#c084fc'],
          rare: ['#00d4ff', '#22d3ee', '#06b6d4'],
          common: ['#8888aa', '#aabbbb', '#ccccdd'],
        };
        const pallete = colors[item.rarity] || colors.common;
        const launches = item.rarity === 'legendary' ? 8 : item.rarity === 'epic' ? 5 : 3;
        for (let i = 0; i < launches; i++) {
          setTimeout(() => {
            fireworksRef.current?.launch({ colors: pallete, intensity: 1.5, count: 2 });
          }, i * 600);
        }
      }
    }, 500);

    const autoTimer = setTimeout(() => {
      handleContinue();
    }, autoCloseDelay);
    autoTimerRef.current = autoTimer;

    return () => {
      clearTimeout(showTimer);
      clearTimeout(btnTimer);
      clearTimeout(typeTimer);
      clearTimeout(fireworkTimer);
      clearTimeout(autoTimer);
    };
  }, [item]);

  const handleContinue = useCallback(() => {
    setVisible(false);
    setTimeout(() => onContinue(), 300);
  }, [onContinue]);

  if (!item || !visible) return null;

  const rarity = RARITY_CONFIG[item.rarity];

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center transition-opacity duration-300"
      style={{
        opacity: visible ? 1 : 0,
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <Fireworks ref={fireworksRef} />

      <div
        className="relative text-center max-w-md w-full mx-4 transition-all duration-500"
        style={{
          transform: showContent ? 'scale(1) translateY(0)' : 'scale(0.6) translateY(30px)',
          opacity: showContent ? 1 : 0,
        }}
      >
        <div
          className="text-xs font-semibold tracking-widest uppercase mb-4"
          style={{ color: rarity.color }}
        >
          {rarity.label} Unlock!
        </div>

        <div
          className="text-4xl mb-6 inline-block"
          style={{
            animation: 'unlockBounce 0.6s ease-out',
            filter: `drop-shadow(0 0 20px ${rarity.glow})`,
          }}
        >
          <div
            className="w-24 h-24 mx-auto rounded-2xl flex items-center justify-center text-5xl"
            style={{
              background: `linear-gradient(135deg, ${rarity.color}30, transparent)`,
              border: `2px solid ${rarity.color}50`,
              boxShadow: `0 0 40px ${rarity.glow}, inset 0 0 40px ${rarity.glow}`,
            }}
          >
            {item.icon}
          </div>
        </div>

        <h2
          className="text-2xl font-black mb-3"
          style={{
            color: rarity.color,
            textShadow: `0 0 20px ${rarity.glow}`,
          }}
        >
          {item.name}
        </h2>

        <p className="text-sm text-muted-foreground mb-8 h-12 px-4">
          {typewriterText}
          <span className="animate-pulse" style={{ color: rarity.color }}>|</span>
        </p>

        <div
          className="flex flex-col gap-3 items-center transition-all duration-500"
          style={{
            transform: showButtons ? 'translateY(0)' : 'translateY(20px)',
            opacity: showButtons ? 1 : 0,
          }}
        >
          <div className="flex gap-3">
            {item.onEquip && (
              <button
                onClick={() => { item.onEquip?.(); handleContinue(); }}
                className="btn-game px-8 py-3 text-sm font-bold"
              >
                Equip Now
              </button>
            )}
            <button
              onClick={handleContinue}
              className="px-8 py-3 text-sm font-bold rounded-lg transition-all duration-200"
              style={{
                background: 'rgba(255,255,255,0.06)',
                color: rarity.color,
                border: `1px solid ${rarity.color}40`,
              }}
            >
              Continue
            </button>
          </div>
          {item.onShare && (
            <button
              onClick={item.onShare}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Share this unlock
            </button>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes unlockBounce {
          0% { transform: scale(0) rotate(-10deg); opacity: 0; }
          50% { transform: scale(1.2) rotate(3deg); }
          70% { transform: scale(0.95) rotate(-1deg); }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
