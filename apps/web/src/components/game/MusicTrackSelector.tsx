'use client';

import { useState, useCallback, useEffect } from 'react';
import { MusicManager, TrackName } from '@/lib/music-manager';
import { cn } from '@/lib/utils';

export function MusicTrackSelector() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<TrackName>('menu');
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.3);

  useEffect(() => {
    const manager = MusicManager.getInstance();
    setCurrentTrack(manager.currentTrack);
    setIsPlaying(manager.isPlaying);
    setVolumeState(manager.volume);

    const poll = setInterval(() => {
      const m = MusicManager.getInstance();
      setCurrentTrack(m.currentTrack);
      setIsPlaying(m.isPlaying);
    }, 500);
    return () => clearInterval(poll);
  }, []);

  const handlePlay = useCallback((track: TrackName) => {
    const manager = MusicManager.getInstance();
    manager.init();
    manager.play(track);
    setIsPlaying(true);
    setCurrentTrack(track);
  }, []);

  const handleToggle = useCallback(() => {
    const manager = MusicManager.getInstance();
    manager.init();
    const playing = manager.toggle();
    setIsPlaying(playing);
  }, []);

  const handleVolume = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolumeState(v);
    MusicManager.getInstance().setVolume(v);
  }, []);

  const handleNext = useCallback(() => {
    const manager = MusicManager.getInstance();
    const tracks = manager.availableTracks;
    const idx = tracks.indexOf(currentTrack);
    const next = tracks[(idx + 1) % tracks.length];
    handlePlay(next);
  }, [currentTrack, handlePlay]);

  const handlePrev = useCallback(() => {
    const manager = MusicManager.getInstance();
    const tracks = manager.availableTracks;
    const idx = tracks.indexOf(currentTrack);
    const prev = tracks[(idx - 1 + tracks.length) % tracks.length];
    handlePlay(prev);
  }, [currentTrack, handlePlay]);

  const manager = MusicManager.getInstance();
  const tracks = manager.availableTracks;

  return (
    <div className="fixed bottom-16 right-4 z-50">
      {isOpen && (
        <div className="absolute bottom-14 right-0 glass-strong rounded-xl border border-border p-4 w-72 shadow-2xl animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Music Player
            </span>
            <span className={cn('text-xs', isPlaying ? 'text-[#00d4ff]' : 'text-muted-foreground')}>
              {isPlaying ? 'Playing' : 'Paused'}
            </span>
          </div>

          <div className="text-sm font-bold mb-3 truncate" style={{ color: '#00d4ff' }}>
            {manager.getTrackLabel(currentTrack)}
          </div>

          <div className="flex items-center gap-2 mb-4">
            <button
              onClick={handlePrev}
              className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg bg-muted hover:bg-accent transition-colors"
              aria-label="Previous track"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
              </svg>
            </button>

            <button
              onClick={handleToggle}
              className={cn(
                'flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full transition-all duration-300',
                isPlaying ? 'bg-[#00d4ff]/20 text-[#00d4ff]' : 'bg-muted text-muted-foreground',
              )}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            <button
              onClick={handleNext}
              className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg bg-muted hover:bg-accent transition-colors"
              aria-label="Next track"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2 mb-4">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted-foreground flex-shrink-0">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />
            </svg>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={handleVolume}
              className="flex-1 h-1 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(90deg, #00d4ff ${volume * 100}%, rgba(255,255,255,0.1) ${volume * 100}%)`,
              }}
              aria-label="Volume"
            />
          </div>

          <div className="space-y-1 max-h-48 overflow-y-auto">
            {tracks.map((track) => (
              <button
                key={track}
                onClick={() => handlePlay(track)}
                className={cn(
                  'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between',
                  currentTrack === track && isPlaying
                    ? 'bg-[#00d4ff]/10 text-[#00d4ff]'
                    : 'hover:bg-muted text-muted-foreground hover:text-foreground',
                )}
              >
                <span className="truncate">{manager.getTrackLabel(track)}</span>
                {currentTrack === track && isPlaying && (
                  <span className="flex-shrink-0 flex gap-0.5 ml-2">
                    <span className="w-0.5 h-3 bg-[#00d4ff] rounded-full animate-pulse" style={{ animationDelay: '0ms' }} />
                    <span className="w-0.5 h-3 bg-[#00d4ff] rounded-full animate-pulse" style={{ animationDelay: '200ms' }} />
                    <span className="w-0.5 h-3 bg-[#00d4ff] rounded-full animate-pulse" style={{ animationDelay: '400ms' }} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen((o) => !o)}
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 shadow-lg border',
          isOpen
            ? 'bg-[#00d4ff]/20 border-[#00d4ff]/40'
            : 'bg-muted border-border hover:bg-accent',
        )}
        aria-label="Toggle music player"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn('h-5 w-5', isOpen ? 'text-[#00d4ff]' : 'text-muted-foreground')}
        >
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
          <path d="M9 5l12-2" opacity="0.3" />
        </svg>
      </button>
    </div>
  );
}
