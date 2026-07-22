'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { VoiceChat } from '@/lib/voice';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, MicOff, Headphones, HeadphoneOff, Volume2,
  VolumeX, Radio, Users, Loader2, AlertCircle,
} from 'lucide-react';

interface VoicePeer {
  id: string;
  username: string;
  volume: number;
  isSpeaking: boolean;
  isMuted: boolean;
}

interface VoiceChatPanelProps {
  roomId: string;
  username: string;
  className?: string;
  onVoiceChatReady?: (voiceChat: VoiceChat) => void;
}

function VolumeBar({ level, active }: { level: number; active: boolean }) {
  return (
    <div className="flex items-center gap-0.5 h-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={cn(
            'w-1 rounded-full transition-all duration-75',
            active && level >= i * 0.2 ? 'bg-green-400' : 'bg-white/10',
          )}
          style={{ height: `${Math.max(4, i * 5)}px` }}
        />
      ))}
    </div>
  );
}

export function VoiceChatPanel({ roomId, username, className, onVoiceChatReady }: VoiceChatPanelProps) {
  const [voiceChat, setVoiceChat] = useState<VoiceChat | null>(null);
  const [state, setState] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [peers, setPeers] = useState<VoicePeer[]>([]);
  const [localAudioLevel, setLocalAudioLevel] = useState(0);
  const [pushToTalk, setPushToTalk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pttRef = useRef(false);
  const audioLevelRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleConnect = useCallback(async () => {
    if (!roomId || !VoiceChat.isSupported()) {
      setError('Voice chat not supported in this browser');
      return;
    }

    setState('connecting');
    setError(null);

    const vc = new VoiceChat(
      roomId,
      {
        onStateChange: (s) => {
          setState(s);
          if (s === 'error') setError('Connection failed');
        },
        onError: (err) => setError(err.message),
        onPeerJoin: (peerId, peerUsername) => {
          setPeers((prev) => {
            if (prev.find((p) => p.id === peerId)) return prev;
            return [...prev, { id: peerId, username: peerUsername, volume: 0, isSpeaking: false, isMuted: false }];
          });
        },
        onPeerLeave: (peerId) => {
          setPeers((prev) => prev.filter((p) => p.id !== peerId));
        },
        onVolumeChange: (peerId, volume) => {
          setPeers((prev) => prev.map((p) => (p.id === peerId ? { ...p, volume } : p)));
        },
        onSpeakingChange: (peerId, isSpeaking) => {
          setPeers((prev) => prev.map((p) => (p.id === peerId ? { ...p, isSpeaking } : p)));
        },
        onAudioLevel: (level) => {
          setLocalAudioLevel(level);
        },
      },
      { pushToTalk },
    );

    try {
      await vc.connect();
      setVoiceChat(vc);
      setIsMuted(vc.isMicMuted());
      onVoiceChatReady?.(vc);
    } catch (err) {
      setState('error');
      setError((err as Error).message);
    }
  }, [roomId, pushToTalk, onVoiceChatReady]);

  useEffect(() => {
    return () => {
      voiceChat?.disconnect();
      if (audioLevelRef.current) clearInterval(audioLevelRef.current);
    };
  }, [voiceChat]);

  const handleToggleMute = () => {
    if (!voiceChat) return;
    const muted = voiceChat.toggleMute();
    setIsMuted(muted);
  };

  const handleToggleDeafen = () => {
    if (!voiceChat) return;
    const deaf = voiceChat.toggleDeafen();
    setIsDeafened(deaf);
  };

  const handleTogglePTT = () => {
    const newPTT = !pushToTalk;
    setPushToTalk(newPTT);
    voiceChat?.setPushToTalk(newPTT);
    if (!newPTT) {
      setIsMuted(false);
    }
  };

  const handlePTTStart = () => {
    if (!pushToTalk || !voiceChat) return;
    pttRef.current = true;
    voiceChat.startPushToTalk();
    setIsMuted(false);
  };

  const handlePTTEnd = () => {
    if (!pushToTalk || !voiceChat) return;
    pttRef.current = false;
    voiceChat.stopPushToTalk();
    setIsMuted(true);
  };

  const handleSetVolume = (peerId: string, volume: number) => {
    voiceChat?.setVolume(peerId, volume);
    setPeers((prev) => prev.map((p) => (p.id === peerId ? { ...p, volume } : p)));
  };

  const isConnected = state === 'connected';

  return (
    <Card className={cn('border-white/5', className)}>
      <CardHeader className="pb-2 shrink-0">
        <CardTitle className="text-xs flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-primary" />
          Voice Chat
          {isConnected && (
            <Badge variant="secondary" className="text-[9px] px-1 bg-green-500/10 text-green-400 ml-auto">
              Connected
            </Badge>
          )}
          {state === 'connecting' && (
            <Badge variant="secondary" className="text-[9px] px-1 ml-auto gap-1">
              <Loader2 className="h-2.5 w-2.5 animate-spin" />
              Connecting
            </Badge>
          )}
          {state === 'error' && (
            <Badge variant="destructive" className="text-[9px] px-1 ml-auto">
              Error
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!isConnected && state !== 'connecting' ? (
          <div className="space-y-2">
            <Button
              size="sm"
              variant="outline"
              className="w-full h-8 text-xs gap-1.5 border-white/10"
              onClick={handleConnect}
            >
              <Mic className="h-3.5 w-3.5" />
              Join Voice Chat
            </Button>
            {error && (
              <p className="text-[10px] text-destructive flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {error}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              {pushToTalk ? (
                <button
                  onMouseDown={handlePTTStart}
                  onMouseUp={handlePTTEnd}
                  onMouseLeave={handlePTTEnd}
                  onTouchStart={handlePTTStart}
                  onTouchEnd={handlePTTEnd}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                    pttRef.current
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-white/10 hover:bg-white/5',
                  )}
                >
                  <Mic className={cn('h-3 w-3', pttRef.current && 'text-primary')} />
                  {pttRef.current ? 'Speaking...' : 'Hold to Talk'}
                </button>
              ) : (
                <Button
                  size="sm"
                  variant={isMuted ? 'destructive' : 'outline'}
                  className="flex-1 h-7 text-xs gap-1.5 border-white/10"
                  onClick={handleToggleMute}
                >
                  {isMuted ? (
                    <><MicOff className="h-3 w-3" /> Unmute</>
                  ) : (
                    <><Mic className="h-3 w-3" /> Mute</>
                  )}
                </Button>
              )}
              <Button
                size="sm"
                variant={isDeafened ? 'destructive' : 'outline'}
                className="h-7 w-7 p-0 border-white/10 shrink-0"
                onClick={handleToggleDeafen}
              >
                {isDeafened ? <HeadphoneOff className="h-3 w-3" /> : <Headphones className="h-3 w-3" />}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className={cn('h-7 text-[10px] px-2 border-white/10 shrink-0', pushToTalk && 'border-primary/30 text-primary')}
                onClick={handleTogglePTT}
              >
                PTT
              </Button>
            </div>

            {!pushToTalk && isConnected && (
              <div className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5">
                <Volume2 className="h-3 w-3 text-muted-foreground" />
                <VolumeBar level={localAudioLevel} active={!isMuted && localAudioLevel > 0.1} />
                <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
                  {isMuted ? 'Muted' : localAudioLevel > 0.1 ? 'Speaking' : 'Silent'}
                </span>
              </div>
            )}

            <div className="space-y-1 max-h-[200px] overflow-y-auto">
              <AnimatePresence initial={false}>
                {peers.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-3"
                  >
                    <Users className="h-5 w-5 text-muted-foreground mx-auto mb-1" />
                    <p className="text-[10px] text-muted-foreground">No one else is here yet</p>
                  </motion.div>
                )}
                {peers.map((peer) => (
                  <motion.div
                    key={peer.id}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5"
                  >
                    <div className={cn(
                      'h-2 w-2 rounded-full shrink-0',
                      peer.isSpeaking ? 'bg-green-400 shadow-sm shadow-green-400/50' : 'bg-white/20',
                    )} />
                    <span className="text-xs font-medium truncate flex-1 min-w-0">
                      {peer.username}
                    </span>
                    <VolumeBar level={peer.volume} active={peer.isSpeaking} />
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={Math.round(peer.volume * 100)}
                      onChange={(e) => handleSetVolume(peer.id, parseInt(e.target.value) / 100)}
                      className="w-14 h-3 appearance-none bg-transparent cursor-pointer [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-white/10 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                      title={`Volume: ${Math.round(peer.volume * 100)}%`}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
