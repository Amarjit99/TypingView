'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import { MusicManager, TrackName } from '@/lib/music-manager';

type Waveform = 'sine' | 'square' | 'sawtooth' | 'triangle';

function playTone(
  ctx: AudioContext,
  frequency: number,
  duration: number,
  type: Waveform = 'sine',
  volume = 0.15,
  rampDown = true,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  if (rampDown) {
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  }
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

function playMultiTone(
  ctx: AudioContext,
  frequencies: number[],
  durationPerNote: number,
  type: Waveform = 'sine',
  volume = 0.12,
) {
  frequencies.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const startTime = ctx.currentTime + i * durationPerNote;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationPerNote);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + durationPerNote);
  });
}

export function useGameAudio() {
  const ctxRef = useRef<AudioContext | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.5);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<TrackName>('menu');

  useEffect(() => {
    const manager = MusicManager.getInstance();
    setMusicPlaying(manager.isPlaying);
    setCurrentTrack(manager.currentTrack);
    const interval = setInterval(() => {
      const m = MusicManager.getInstance();
      setMusicPlaying(m.isPlaying);
      setCurrentTrack(m.currentTrack);
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const playClick = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playTone(ctx, 800, 0.05, 'square', volume * 0.08);
  }, [muted, volume, getCtx]);

  const playType = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playTone(ctx, 400 + Math.random() * 200, 0.03, 'sine', volume * 0.04, false);
  }, [muted, volume, getCtx]);

  const playCorrect = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [523, 659, 784], 0.1, 'sine', volume * 0.12);
  }, [muted, volume, getCtx]);

  const playWrong = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playTone(ctx, 150, 0.3, 'sawtooth', volume * 0.1);
    setTimeout(() => playTone(ctx, 120, 0.3, 'sawtooth', volume * 0.08), 150);
  }, [muted, volume, getCtx]);

  const playLevelUp = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [262, 330, 392, 523, 659, 784], 0.12, 'square', volume * 0.12);
  }, [muted, volume, getCtx]);

  const playVictory = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [523, 659, 784, 1047, 784, 1047], 0.15, 'square', volume * 0.13);
  }, [muted, volume, getCtx]);

  const playCountdown = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playTone(ctx, 440, 0.08, 'square', volume * 0.1);
  }, [muted, volume, getCtx]);

  const playPowerUp = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [400, 500, 630, 800, 1000], 0.06, 'sine', volume * 0.1);
  }, [muted, volume, getCtx]);

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(Math.max(0, Math.min(1, v)));
    MusicManager.getInstance().setVolume(v);
  }, []);

  const playMusic = useCallback((track: TrackName) => {
    const manager = MusicManager.getInstance();
    manager.init();
    manager.play(track);
    setMusicPlaying(true);
    setCurrentTrack(track);
  }, []);

  const stopMusic = useCallback(() => {
    MusicManager.getInstance().stop();
    setMusicPlaying(false);
  }, []);

  const toggleMusic = useCallback(() => {
    const manager = MusicManager.getInstance();
    manager.init();
    const playing = manager.toggle();
    setMusicPlaying(playing);
    return playing;
  }, []);

  const playUnlock = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [523, 659, 784, 1047], 0.12, 'sine', volume * 0.12);
  }, [muted, volume, getCtx]);

  const playFireworks = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [400, 500, 300, 600, 200, 700], 0.06, 'sine', volume * 0.08);
  }, [muted, volume, getCtx]);

  const playCountdownBeep = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playTone(ctx, 880, 0.1, 'square', volume * 0.1);
  }, [muted, volume, getCtx]);

  const playTournamentWin = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [523, 659, 784, 1047, 1319, 1568, 2093], 0.1, 'square', volume * 0.14);
  }, [muted, volume, getCtx]);

  const playCoinGain = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [880, 1319], 0.08, 'sine', volume * 0.08);
  }, [muted, volume, getCtx]);

  const playPageFlip = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 6);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume * 0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + 0.15);
  }, [muted, volume, getCtx]);

  const playAlert = useCallback(() => {
    if (muted) return;
    const ctx = getCtx();
    playMultiTone(ctx, [660, 440], 0.08, 'square', volume * 0.08);
  }, [muted, volume, getCtx]);

  return {
    playClick,
    playType,
    playCorrect,
    playWrong,
    playLevelUp,
    playVictory,
    playCountdown,
    playPowerUp,
    playUnlock,
    playFireworks,
    playCountdownBeep,
    playTournamentWin,
    playCoinGain,
    playPageFlip,
    playAlert,
    toggleMute,
    setVolume,
    muted,
    volume,
    playMusic,
    stopMusic,
    toggleMusic,
    musicPlaying,
    currentTrack,
  };
}
