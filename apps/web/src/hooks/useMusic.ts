'use client';

import { useEffect, useCallback, useState, useRef } from 'react';
import { MusicManager, TrackName } from '@/lib/music-manager';

interface UseMusicReturn {
  play: (track: TrackName) => void;
  stop: () => void;
  setVolume: (v: number) => void;
  toggle: () => boolean;
  isPlaying: boolean;
  currentTrack: TrackName;
  volume: number;
}

export function useMusic(): UseMusicReturn {
  const managerRef = useRef<MusicManager>(MusicManager.getInstance());
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<TrackName>('menu');
  const [volume, setVolumeState] = useState(0.3);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const manager = managerRef.current;
    setIsPlaying(manager.isPlaying);
    setCurrentTrack(manager.currentTrack);

    intervalRef.current = setInterval(() => {
      const m = MusicManager.getInstance();
      setIsPlaying(m.isPlaying);
      setCurrentTrack(m.currentTrack);
    }, 500);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const play = useCallback((track: TrackName) => {
    const manager = MusicManager.getInstance();
    manager.init();
    manager.play(track);
    setIsPlaying(true);
    setCurrentTrack(track);
  }, []);

  const stop = useCallback(() => {
    MusicManager.getInstance().stop();
    setIsPlaying(false);
  }, []);

  const setVolume = useCallback((v: number) => {
    const vol = Math.max(0, Math.min(1, v));
    MusicManager.getInstance().setVolume(vol);
    setVolumeState(vol);
  }, []);

  const toggle = useCallback(() => {
    const playing = MusicManager.getInstance().toggle();
    setIsPlaying(playing);
    return playing;
  }, []);

  return {
    play,
    stop,
    setVolume,
    toggle,
    isPlaying,
    currentTrack,
    volume,
  };
}
