'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { gameApi } from '@/lib/api';
import {
  Settings, Volume2, Monitor, Keyboard,
  RotateCcw, Loader2,
} from 'lucide-react';

type GameSettings = {
  difficulty: string;
  timerDuration: number;
  wordLength: string;
  showLiveStats: boolean;
  autoAdvanceWords: boolean;
  soundEffects: boolean;
  musicVolume: number;
  sfxVolume: number;
  keypressSounds: string;
  theme: string;
  fontSize: string;
  fontFamily: string;
  showAnimations: boolean;
  reduceMotion: boolean;
  keyboardLayout: string;
  showKeyboard: string;
  highlightKeys: boolean;
};

const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'NORMAL',
  timerDuration: 30,
  wordLength: 'medium',
  showLiveStats: true,
  autoAdvanceWords: false,
  soundEffects: true,
  musicVolume: 70,
  sfxVolume: 40,
  keypressSounds: 'click',
  theme: 'dark',
  fontSize: 'medium',
  fontFamily: 'mono',
  showAnimations: true,
  reduceMotion: false,
  keyboardLayout: 'QWERTY',
  showKeyboard: 'onFocus',
  highlightKeys: true,
};

const DIFFICULTY_KEYS = ['EASY', 'NORMAL', 'HARD', 'EXPERT'];
const TIMER_OPTIONS = [15, 30, 60, 120];
const WORD_LENGTHS = ['short', 'medium', 'long'];
const KEYPRESS_OPTIONS = ['click', 'typewriter', 'none'];
const THEME_OPTIONS = ['dark', 'light', 'auto'];
const FONT_SIZES = ['small', 'medium', 'large'];
const FONT_FAMILIES = ['mono', 'sans', 'serif'];
const KEYBOARD_LAYOUTS = ['QWERTY', 'AZERTY', 'DVORAK'];
const SHOW_KEYBOARD_OPTIONS = ['always', 'onFocus', 'never'];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition-all duration-300 ${
        checked ? 'bg-[#00d4ff] shadow-[0_0_10px_rgba(0,212,255,0.3)]' : 'bg-white/10'
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-all duration-300 shadow-lg ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function Slider({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-muted-foreground w-16">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer
          bg-gradient-to-r from-[#00d4ff] to-[#7c3aed]
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white
          [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,212,255,0.5)]"
      />
      <span className="w-10 text-right text-xs font-mono text-[#00d4ff]">{value}%</span>
    </div>
  );
}

function ButtonGroup<T extends string>({ options, value, onChange }: { options: T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 bg-white/5 rounded-lg p-1">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ${
            value === opt
              ? 'bg-[#00d4ff] text-black shadow-[0_0_12px_rgba(0,212,255,0.3)]'
              : 'text-muted-foreground hover:text-white hover:bg-white/5'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function SettingCard({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="game-border bg-gd-card overflow-hidden">
        <CardHeader className="pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#00d4ff]/10">
              <Icon className="h-3.5 w-3.5 text-[#00d4ff]" />
            </div>
            <CardTitle className="text-sm font-semibold tracking-wide">{title}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-4 space-y-4">{children}</CardContent>
      </Card>
    </motion.div>
  );
}

export default function GameSettingsPage() {
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const initialized = useRef(false);

  const { data, isLoading } = useQuery({
    queryKey: ['game-settings'],
    queryFn: () => gameApi.getSettings(),
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<GameSettings>) => gameApi.updateSettings(data),
    onError: () => toast.error('Failed to save setting'),
  });

  const resetMutation = useMutation({
    mutationFn: () => gameApi.resetSettings(),
    onSuccess: () => {
      setSettings(DEFAULT_SETTINGS);
      toast.success('Settings reset to defaults');
    },
    onError: () => toast.error('Failed to reset settings'),
  });

  useEffect(() => {
    if (data?.data && !initialized.current) {
      initialized.current = true;
      setSettings({ ...DEFAULT_SETTINGS, ...data.data });
    }
  }, [data]);

  const debouncedSave = useCallback(
    (partial: Partial<GameSettings>) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        updateMutation.mutate(partial);
      }, 600);
    },
    [updateMutation],
  );

  const update = useCallback(
    (partial: Partial<GameSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        debouncedSave(partial);
        return next;
      });
    },
    [debouncedSave],
  );

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-56" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-48 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6 max-w-3xl mx-auto pb-8"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6 text-[#00d4ff]" />
            Game Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Customize your typing experience</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 border-red-500/30 text-red-400 hover:bg-red-500/10"
          onClick={() => resetMutation.mutate()}
          disabled={resetMutation.isPending}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </Button>
      </div>

      <SettingCard title="Gameplay" icon={Keyboard}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Default Difficulty</span>
            <ButtonGroup options={DIFFICULTY_KEYS} value={settings.difficulty} onChange={(v) => update({ difficulty: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Timer Duration</span>
            <div className="flex gap-1 bg-white/5 rounded-lg p-1">
              {TIMER_OPTIONS.map((t) => (
                <button
                  key={t}
                  onClick={() => update({ timerDuration: t })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ${
                    settings.timerDuration === t
                      ? 'bg-[#00d4ff] text-black shadow-[0_0_12px_rgba(0,212,255,0.3)]'
                      : 'text-muted-foreground hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t}s
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Word Length</span>
            <ButtonGroup options={WORD_LENGTHS} value={settings.wordLength} onChange={(v) => update({ wordLength: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Show Live Stats</span>
            <Toggle checked={settings.showLiveStats} onChange={(v) => update({ showLiveStats: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Auto-Advance Words</span>
            <Toggle checked={settings.autoAdvanceWords} onChange={(v) => update({ autoAdvanceWords: v })} />
          </div>
        </div>
      </SettingCard>

      <SettingCard title="Audio" icon={Volume2}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Sound Effects</span>
            <Toggle checked={settings.soundEffects} onChange={(v) => update({ soundEffects: v })} />
          </div>
          {settings.soundEffects && (
            <>
              <Slider value={settings.musicVolume} onChange={(v) => update({ musicVolume: v })} label="Music" />
              <Slider value={settings.sfxVolume} onChange={(v) => update({ sfxVolume: v })} label="SFX" />
            </>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Keypress Sounds</span>
            <ButtonGroup options={KEYPRESS_OPTIONS} value={settings.keypressSounds} onChange={(v) => update({ keypressSounds: v })} />
          </div>
        </div>
      </SettingCard>

      <SettingCard title="Display" icon={Monitor}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Theme</span>
            <ButtonGroup options={THEME_OPTIONS} value={settings.theme} onChange={(v) => update({ theme: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Font Size</span>
            <ButtonGroup options={FONT_SIZES} value={settings.fontSize} onChange={(v) => update({ fontSize: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Font Family</span>
            <ButtonGroup options={FONT_FAMILIES} value={settings.fontFamily} onChange={(v) => update({ fontFamily: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Show Animations</span>
            <Toggle checked={settings.showAnimations} onChange={(v) => update({ showAnimations: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Reduce Motion</span>
            <Toggle checked={settings.reduceMotion} onChange={(v) => update({ reduceMotion: v })} />
          </div>
        </div>
      </SettingCard>

      <SettingCard title="Keyboard" icon={Keyboard}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Keyboard Layout</span>
            <ButtonGroup options={KEYBOARD_LAYOUTS} value={settings.keyboardLayout} onChange={(v) => update({ keyboardLayout: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Show Keyboard</span>
            <ButtonGroup options={SHOW_KEYBOARD_OPTIONS as any} value={settings.showKeyboard} onChange={(v) => update({ showKeyboard: v })} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Highlight Keys</span>
            <Toggle checked={settings.highlightKeys} onChange={(v) => update({ highlightKeys: v })} />
          </div>
        </div>
      </SettingCard>

      {updateMutation.isPending && (
        <div className="flex items-center justify-center gap-2 text-xs text-[#00d4ff] animate-pulse">
          <Loader2 className="h-3 w-3 animate-spin" />
          Auto-saving...
        </div>
      )}
    </motion.div>
  );
}
