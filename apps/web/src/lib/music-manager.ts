'use client';

export type TrackName = 'menu' | 'arena' | 'boss' | 'adventure' | 'victory' | 'shop' | 'trophies' | 'battlePass' | 'training' | 'countdown';

interface TrackConfig {
  bpm: number;
  scale: keyof typeof SCALES;
  arpeggios: boolean;
  bass: boolean;
  percussion: boolean;
  chords?: boolean;
  melody?: boolean;
  pads?: boolean;
  intensity?: number;
}

const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  diminished: [0, 2, 3, 5, 6, 8, 9, 11],
  pentatonic: [0, 2, 4, 7, 9],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
};

const CHORD_MAP: Record<string, number[][]> = {
  major: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [5, 7, 9]],
  minor: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [5, 7, 9]],
  harmonic_minor: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [5, 7, 9]],
  diminished: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [5, 7, 9]],
  pentatonic: [[0, 1, 2], [2, 3, 4], [0, 2, 4], [1, 2, 3]],
  mixolydian: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [5, 7, 9]],
  dorian: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [5, 7, 9]],
};

const MELODY_PATTERNS = {
  ascending: [0, 1, 2, 3, 4, 3, 2, 1],
  descending: [4, 3, 2, 1, 0, 1, 2, 3],
  random: () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 5)),
  arpeggio: [0, 2, 4, 2, 0, 2, 4, 2],
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export class MusicManager {
  private static instance: MusicManager;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private lfoNode: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private _isPlaying = false;
  private _currentTrack: TrackName = 'menu';
  private _volume = 0.3;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private currentBeat = 0;
  private nextScheduleTime = 0;
  private rootNote = 48;
  private activeSources: OscillatorNode[] = [];
  private fadeTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private readonly LOOK_AHEAD = 0.5;
  private readonly SCHEDULE_AHEAD = 2;

  private tracks: Record<TrackName, TrackConfig> = {
    menu: { bpm: 80, scale: 'minor', arpeggios: true, bass: true, percussion: false, chords: true },
    arena: { bpm: 140, scale: 'harmonic_minor', arpeggios: true, bass: true, percussion: true, chords: false },
    boss: { bpm: 160, scale: 'diminished', arpeggios: false, bass: true, percussion: true, chords: true, intensity: 1.5 },
    adventure: { bpm: 100, scale: 'major', arpeggios: true, bass: true, percussion: false, chords: true },
    victory: { bpm: 120, scale: 'major', arpeggios: true, bass: true, percussion: true, chords: true },
    shop: { bpm: 90, scale: 'pentatonic', arpeggios: true, bass: true, percussion: false, melody: true, pads: false },
    trophies: { bpm: 75, scale: 'major', arpeggios: true, bass: false, percussion: false, pads: true, chords: true },
    battlePass: { bpm: 110, scale: 'mixolydian', arpeggios: true, bass: true, percussion: true, melody: true, chords: true },
    training: { bpm: 90, scale: 'dorian', arpeggios: true, bass: true, percussion: false, pads: true, chords: true },
    countdown: { bpm: 130, scale: 'diminished', arpeggios: false, bass: true, percussion: true, intensity: 2.0, chords: true },
  };

  static getInstance(): MusicManager {
    if (!MusicManager.instance) {
      MusicManager.instance = new MusicManager();
    }
    return MusicManager.instance;
  }

  init(): void {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this._volume, this.ctx.currentTime);

    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.setValueAtTime(8000, this.ctx.currentTime);
    this.filterNode.Q.setValueAtTime(0.5, this.ctx.currentTime);

    this.lfoNode = this.ctx.createOscillator();
    this.lfoNode.type = 'sine';
    this.lfoNode.frequency.setValueAtTime(0.3, this.ctx.currentTime);
    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.setValueAtTime(2000, this.ctx.currentTime);
    this.lfoNode.connect(this.lfoGain);
    this.lfoGain.connect(this.filterNode.frequency);
    this.lfoNode.start();

    this.reverbNode = this.ctx.createConvolver();
    this.buildReverbImpulse(2.0);

    this.masterGain.connect(this.filterNode);
    this.filterNode.connect(this.reverbNode);
    this.reverbNode.connect(this.ctx.destination);
  }

  private buildReverbImpulse(duration: number): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
      }
    }
    this.reverbNode!.buffer = impulse;
  }

  play(trackName: TrackName): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    if (this._isPlaying && this._currentTrack === trackName) return;

    if (this._isPlaying) {
      this.fadeOutThen(() => this.startTrack(trackName));
    } else {
      this.startTrack(trackName);
    }
  }

  private startTrack(trackName: TrackName): void {
    if (!this.ctx) return;
    this._isPlaying = true;
    this._currentTrack = trackName;
    this.currentBeat = 0;
    this.nextScheduleTime = this.ctx.currentTime + 0.05;
    this.applyTrackFilter();
    this.scheduleLoop();
    this.fadeIn();
  }

  private applyTrackFilter(): void {
    if (!this.filterNode || !this.ctx) return;
    const track = this.tracks[this._currentTrack];
    if (track.intensity && track.intensity > 1.5) {
      this.filterNode.frequency.setValueAtTime(10000, this.ctx.currentTime);
    } else if (track.pads) {
      this.filterNode.frequency.setValueAtTime(6000, this.ctx.currentTime);
    } else {
      this.filterNode.frequency.setValueAtTime(8000, this.ctx.currentTime);
    }
  }

  stop(): void {
    if (this.fadeTimeoutId !== null) {
      clearTimeout(this.fadeTimeoutId);
      this.fadeTimeoutId = null;
    }
    this.fadeOutThen(() => {
      this._isPlaying = false;
    });
  }

  setVolume(v: number): void {
    this._volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this._volume, this.ctx.currentTime, 0.1);
    }
  }

  toggle(): boolean {
    if (this._isPlaying) {
      this.stop();
    } else {
      this.play(this._currentTrack);
    }
    return this._isPlaying;
  }

  get isPlaying(): boolean { return this._isPlaying; }
  get currentTrack(): TrackName { return this._currentTrack; }
  get volume(): number { return this._volume; }
  get availableTracks(): TrackName[] { return Object.keys(this.tracks) as TrackName[]; }

  getTrackLabel(track: TrackName): string {
    const labels: Record<TrackName, string> = {
      menu: 'Menu Theme',
      arena: 'Arena Battle',
      boss: 'Boss Fight',
      adventure: 'Adventure',
      victory: 'Victory',
      shop: 'Shop',
      trophies: 'Trophy Room',
      battlePass: 'Battle Pass',
      training: 'Training Ground',
      countdown: 'Countdown',
    };
    return labels[track] || track;
  }

  destroy(): void {
    this.stop();
    if (this.lfoNode) {
      this.lfoNode.stop();
      this.lfoNode = null;
    }
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.filterNode = null;
    this.reverbNode = null;
    this.lfoGain = null;
  }

  private fadeIn(): void {
    if (!this.masterGain || !this.ctx) return;
    this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.masterGain.gain.linearRampToValueAtTime(this._volume, this.ctx.currentTime + 2);
  }

  private fadeOutThen(callback: () => void): void {
    if (!this.masterGain || !this.ctx) {
      callback();
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(0, now, 0.3);
    this.fadeTimeoutId = setTimeout(() => {
      this.stopScheduled();
      callback();
    }, 600);
  }

  private stopScheduled(): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.activeSources.forEach((s) => {
      try { s.stop(); } catch { }
    });
    this.activeSources = [];
  }

  private scheduleLoop(): void {
    if (!this._isPlaying || !this.ctx) return;

    const track = this.tracks[this._currentTrack];
    const beatDuration = 60 / track.bpm;

    while (this.nextScheduleTime < this.ctx.currentTime + this.SCHEDULE_AHEAD) {
      const time = this.nextScheduleTime;
      const bar = Math.floor(this.currentBeat / 4);
      const beat = this.currentBeat % 4;
      const chordIdx = bar % 4;

      this.scheduleBeat(time, beat, chordIdx, track);

      this.currentBeat++;
      this.nextScheduleTime += beatDuration;
    }

    this.timerId = setTimeout(() => this.scheduleLoop(), this.LOOK_AHEAD * 1000);
  }

  private scheduleBeat(time: number, beat: number, chordIdx: number, track: TrackConfig): void {
    if (!this.ctx || !this.masterGain) return;

    const scaleNotes = SCALES[track.scale];
    const progression = CHORD_MAP[track.scale];
    if (!scaleNotes || !progression) return;

    const chordDegrees = progression[chordIdx % progression.length];
    const rootDegree = chordDegrees[0];
    const rootNoteVal = scaleNotes[rootDegree % scaleNotes.length];

    const getChordFreqs = (offset = 0) =>
      chordDegrees.map((d) => {
        const ni = d % scaleNotes.length;
        const oct = Math.floor(d / scaleNotes.length) + offset;
        return midiToFreq(this.rootNote + scaleNotes[ni] + oct * 12);
      });

    if (track.chords && beat === 0) {
      const freqs = getChordFreqs(2);
      const chordGain = this.ctx.createGain();
      chordGain.gain.setValueAtTime(0, time);
      chordGain.gain.linearRampToValueAtTime(0.08 * this._volume, time + 0.1);
      chordGain.gain.setValueAtTime(0.08 * this._volume, time + 3 - 0.3);
      chordGain.gain.linearRampToValueAtTime(0, time + 3);
      chordGain.connect(this.masterGain!);

      freqs.forEach((freq) => {
        const osc = this.ctx!.createOscillator();
        osc.type = track.pads ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(freq, time);
        osc.connect(chordGain);
        osc.start(time);
        osc.stop(time + 3);
        this.activeSources.push(osc);
      });
    }

    if (track.pads && beat === 0) {
      const freqs = getChordFreqs(1);
      const padGain = this.ctx.createGain();
      padGain.gain.setValueAtTime(0, time);
      padGain.gain.linearRampToValueAtTime(0.05 * this._volume, time + 1);
      padGain.gain.setValueAtTime(0.05 * this._volume, time + 3.5);
      padGain.gain.linearRampToValueAtTime(0, time + 4);
      padGain.connect(this.masterGain!);

      freqs.forEach((freq) => {
        const osc = this.ctx!.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        const detune = (Math.random() - 0.5) * 5;
        osc.detune.setValueAtTime(detune, time);
        osc.connect(padGain);
        osc.start(time);
        osc.stop(time + 4);
        this.activeSources.push(osc);
      });
    }

    if (track.arpeggios && (beat % 2 === 0)) {
      const arpFreqs = getChordFreqs(3);
      const noteLen = 60 / track.bpm / 4;
      const patterns = [
        [0, 1, 2, 3, 2, 1],
        [0, 2, 1, 3, 0, 2],
        [3, 2, 1, 0, 1, 2],
      ];
      const pattern = patterns[Math.floor(Math.random() * patterns.length)];
      pattern.forEach((idx, i) => {
        const freq = arpFreqs[idx % arpFreqs.length];
        const t = time + i * noteLen * 0.9;
        const arpGain = this.ctx!.createGain();
        arpGain.gain.setValueAtTime(0, t);
        arpGain.gain.linearRampToValueAtTime(0.05 * this._volume, t + 0.02);
        arpGain.gain.setValueAtTime(0.05 * this._volume, t + noteLen * 0.5);
        arpGain.gain.linearRampToValueAtTime(0, t + noteLen);
        arpGain.connect(this.masterGain!);

        const osc = this.ctx!.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.connect(arpGain);
        osc.start(t);
        osc.stop(t + noteLen);
        this.activeSources.push(osc);
      });
    }

    if (track.melody && beat === 0) {
      const melodyNotes = SCALES[track.scale];
      const pattern = MELODY_PATTERNS[Math.random() > 0.5 ? 'ascending' : 'descending'];
      const noteLen = 60 / track.bpm / 2;
      pattern.forEach((step, i) => {
        const ni = step % melodyNotes.length;
        const freq = midiToFreq(this.rootNote + 24 + melodyNotes[ni]);
        const t = time + i * noteLen;
        const mGain = this.ctx!.createGain();
        mGain.gain.setValueAtTime(0, t);
        mGain.gain.linearRampToValueAtTime(0.06 * this._volume, t + 0.03);
        mGain.gain.setValueAtTime(0.06 * this._volume, t + noteLen * 0.7);
        mGain.gain.linearRampToValueAtTime(0, t + noteLen);
        mGain.connect(this.masterGain!);

        const osc = this.ctx!.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, t);
        osc.connect(mGain);
        osc.start(t);
        osc.stop(t + noteLen);
        this.activeSources.push(osc);
      });
    }

    if (track.bass && (beat === 0 || beat === 2)) {
      const freq = midiToFreq(this.rootNote + rootNoteVal - 12);
      const bassGain = this.ctx.createGain();
      bassGain.gain.setValueAtTime(0, time);
      bassGain.gain.linearRampToValueAtTime(0.15 * this._volume, time + 0.02);

      if (track.bpm > 120) {
        bassGain.gain.setValueAtTime(0.15 * this._volume, time + 0.2);
        bassGain.gain.linearRampToValueAtTime(0.01, time + 0.4);
      } else {
        bassGain.gain.setValueAtTime(0.15 * this._volume, time + 0.4);
        bassGain.gain.linearRampToValueAtTime(0.01, time + 0.8);
        if (beat === 2) {
          const fifth = midiToFreq(this.rootNote + rootNoteVal + 7 - 12);
          setTimeout(() => {
            const osc5 = this.ctx!.createOscillator();
            osc5.type = 'sawtooth';
            osc5.frequency.setValueAtTime(fifth, this.ctx!.currentTime);
            osc5.connect(bassGain);
            osc5.start();
            osc5.stop(this.ctx!.currentTime + 0.2);
            this.activeSources.push(osc5);
          }, (60 / track.bpm) * 2 * 1000);
        }
      }

      bassGain.connect(this.masterGain!);
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.connect(bassGain);
      osc.start(time);
      const dur = track.bpm > 120 ? 0.4 : 0.8;
      osc.stop(time + dur);
      this.activeSources.push(osc);
    }

    if (track.percussion && beat < 4) {
      const isKick = beat % 2 === 0;
      const isSnare = beat % 4 === 2;
      const isHihat = !isKick && !isSnare;

      const intensity = track.intensity || 1;
      const vol = this._volume * intensity;

      if (isKick) {
        const osc = this.ctx!.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(40, time + 0.08);
        const gain = this.ctx!.createGain();
        gain.gain.setValueAtTime(0.2 * vol, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(time);
        osc.stop(time + 0.1);
        this.activeSources.push(osc);
      }

      if (isSnare) {
        const bufferSize = this.ctx!.sampleRate * 0.1;
        const buffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 3);
        }
        const source = this.ctx!.createBufferSource();
        source.buffer = buffer;
        const gain = this.ctx!.createGain();
        gain.gain.setValueAtTime(0.15 * vol, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
        source.connect(gain);
        gain.connect(this.masterGain!);
        source.start(time);
        source.stop(time + 0.12);
      }

      if (isHihat && Math.random() > 0.3) {
        const bufferSize = this.ctx!.sampleRate * 0.05;
        const buffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 5);
        }
        const source = this.ctx!.createBufferSource();
        source.buffer = buffer;
        const gain = this.ctx!.createGain();
        gain.gain.setValueAtTime(0.04 * vol, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
        source.connect(gain);
        gain.connect(this.masterGain!);
        source.start(time);
        source.stop(time + 0.04);
      }
    }
  }
}
