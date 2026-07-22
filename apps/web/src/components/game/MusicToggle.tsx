'use client';

import { useEffect, useState, useRef } from 'react';
import { MusicManager, TrackName } from '@/lib/music-manager';
import { cn } from '@/lib/utils';

const TRACK_LABELS: Record<TrackName, string> = {
  menu: 'Menu Theme',
  arena: 'Arena Battle',
  boss: 'Boss Fight',
  adventure: 'Adventure',
  victory: 'Victory',
  shop: 'Shop Theme',
  trophies: 'Trophy Room',
  battlePass: 'Battle Pass',
  training: 'Training Ground',
  countdown: 'Countdown',
};

export function MusicToggle() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackLabel, setTrackLabel] = useState('Menu Theme');
  const [showTooltip, setShowTooltip] = useState(false);
  const [pulse, setPulse] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const manager = MusicManager.getInstance();
    setIsPlaying(manager.isPlaying);
    setTrackLabel(TRACK_LABELS[manager.currentTrack] || 'Menu Theme');

    const poll = setInterval(() => {
      const m = MusicManager.getInstance();
      setIsPlaying(m.isPlaying);
      setTrackLabel(TRACK_LABELS[m.currentTrack] || 'Menu Theme');
    }, 500);
    intervalRef.current = poll;

    return () => clearInterval(poll);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const p = setInterval(() => {
      setPulse((prev) => !prev);
    }, 600);
    return () => clearInterval(p);
  }, [isPlaying]);

  const handleToggle = () => {
    const manager = MusicManager.getInstance();
    manager.init();
    const playing = manager.toggle();
    setIsPlaying(playing);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {showTooltip && (
        <div className="absolute bottom-12 right-0 bg-popover border border-border rounded-lg px-3 py-2 text-xs whitespace-nowrap shadow-lg mb-1">
          <div className="font-medium">{isPlaying ? 'Now Playing' : 'Paused'}</div>
          <div className="text-muted-foreground">{trackLabel}</div>
        </div>
      )}
      <button
        onClick={handleToggle}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className={cn(
          'relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 shadow-lg border',
          isPlaying
            ? 'bg-[#00d4ff]/20 border-[#00d4ff]/40 hover:bg-[#00d4ff]/30'
            : 'bg-muted border-border hover:bg-accent',
        )}
        aria-label={isPlaying ? 'Pause music' : 'Play music'}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(
            'h-5 w-5 transition-colors duration-300',
            isPlaying ? 'text-[#00d4ff]' : 'text-muted-foreground',
            isPlaying && pulse && 'scale-110',
          )}
          style={{ transition: 'transform 0.15s ease' }}
        >
          {isPlaying ? (
            <>
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </>
          ) : (
            <>
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
              <line x1="15" y1="9" x2="22" y2="8.5" className="opacity-40" />
            </>
          )}
        </svg>
        {isPlaying && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00d4ff] opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#00d4ff]" />
          </span>
        )}
      </button>
    </div>
  );
}
