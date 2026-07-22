type VoiceChatState = 'disconnected' | 'connecting' | 'connected' | 'error';
type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface VoiceChatEvents {
  onRemoteStream?: (stream: MediaStream, peerId: string) => void;
  onStateChange?: (state: VoiceChatState) => void;
  onError?: (error: Error) => void;
  onPeerJoin?: (peerId: string, username: string) => void;
  onPeerLeave?: (peerId: string) => void;
  onVolumeChange?: (peerId: string, volume: number) => void;
  onSpeakingChange?: (peerId: string, isSpeaking: boolean) => void;
  onAudioLevel?: (level: number) => void;
}

interface PeerInfo {
  id: string;
  username: string;
  connection: RTCPeerConnection;
  stream?: MediaStream;
  audio?: HTMLAudioElement;
  volume: number;
  isSpeaking: boolean;
  isMuted: boolean;
}

interface VoiceChatOptions {
  iceServers?: RTCIceServer[];
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
  vadThreshold?: number;
  pushToTalk?: boolean;
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
];

const DEFAULT_OPTIONS: VoiceChatOptions = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  vadThreshold: 0.02,
  pushToTalk: false,
};

export class VoiceChat {
  private roomId: string;
  private localStream: MediaStream | null = null;
  private peers: Map<string, PeerInfo> = new Map();
  private state: VoiceChatState = 'disconnected';
  private isMuted = false;
  private isDeafened = false;
  private pushToTalk = false;
  private pttActive = false;
  private events: VoiceChatEvents;
  private options: VoiceChatOptions;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private audioContext: AudioContext | null = null;
  private analyserNode: AnalyserNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private vadLevelHistory: number[] = [];
  private animationFrameId: number | null = null;
  private logger = {
    info: (msg: string, ...args: unknown[]) => console.log(`[VoiceChat] ${msg}`, ...args),
    warn: (msg: string, ...args: unknown[]) => console.warn(`[VoiceChat] ${msg}`, ...args),
    error: (msg: string, ...args: unknown[]) => console.error(`[VoiceChat] ${msg}`, ...args),
    debug: (msg: string, ...args: unknown[]) => console.debug(`[VoiceChat] ${msg}`, ...args),
  };

  constructor(roomId: string, events?: VoiceChatEvents, options?: VoiceChatOptions) {
    if (!roomId) throw new Error('Room ID is required');
    this.roomId = roomId;
    this.events = events ?? {};
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.pushToTalk = this.options.pushToTalk ?? false;
  }

  static isSupported(): boolean {
    return !!(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      'getUserMedia' in navigator.mediaDevices &&
      typeof RTCPeerConnection !== 'undefined'
    );
  }

  getState(): VoiceChatState {
    return this.state;
  }

  getRoomId(): string {
    return this.roomId;
  }

  isMicMuted(): boolean {
    return this.isMuted;
  }

  isDeaf(): boolean {
    return this.isDeafened;
  }

  getPeers(): PeerInfo[] {
    return Array.from(this.peers.values());
  }

  getLocalAudioLevel(): number {
    if (!this.analyserNode) return 0;
    const data = new Uint8Array(this.analyserNode.frequencyBinCount);
    this.analyserNode.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const value = (data[i] - 128) / 128;
      sum += value * value;
    }
    return Math.min(1, Math.sqrt(sum / data.length) * 3);
  }

  private setState(newState: VoiceChatState): void {
    this.state = newState;
    this.events.onStateChange?.(newState);
  }

  async connect(): Promise<void> {
    if (!VoiceChat.isSupported()) {
      const err = new Error('Voice chat is not supported in this browser');
      this.logger.error(err.message);
      this.setState('error');
      this.events.onError?.(err);
      throw err;
    }

    this.setState('connecting');
    this.logger.info('Connecting to room:', this.roomId);

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: this.options.echoCancellation,
          noiseSuppression: this.options.noiseSuppression,
          autoGainControl: this.options.autoGainControl,
        },
      });
      this.logger.info('Local audio stream acquired');

      this.setupAudioAnalysis();
    } catch (err) {
      const error = err as DOMException;
      this.logger.error('getUserMedia failed:', error.message);
      this.setState('error');
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        this.events.onError?.(new Error('Microphone permission denied'));
      } else if (error.name === 'NotFoundError') {
        this.events.onError?.(new Error('No microphone found'));
      } else {
        this.events.onError?.(error);
      }
      throw error;
    }

    this.setState('connected');
    this.reconnectAttempts = 0;
    this.logger.info('Voice chat connected successfully');
  }

  private setupAudioAnalysis(): void {
    if (!this.localStream) return;

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.sourceNode = this.audioContext.createMediaStreamSource(this.localStream);
      this.analyserNode = this.audioContext.createAnalyser();
      this.analyserNode.fftSize = 256;
      this.sourceNode.connect(this.analyserNode);

      const detectSpeaking = () => {
        const level = this.getLocalAudioLevel();
        this.vadLevelHistory.push(level);
        if (this.vadLevelHistory.length > 20) this.vadLevelHistory.shift();

        const avg = this.vadLevelHistory.reduce((a, b) => a + b, 0) / this.vadLevelHistory.length;
        const isSpeaking = avg > (this.options.vadThreshold ?? 0.02);

        this.events.onAudioLevel?.(level);

        if (!this.pushToTalk && !this.isMuted) {
          if (isSpeaking) {
            this.unmuteLocal();
          } else {
            this.muteLocal();
          }
        }

        this.animationFrameId = requestAnimationFrame(detectSpeaking);
      };

      this.animationFrameId = requestAnimationFrame(detectSpeaking);
    } catch (err) {
      this.logger.warn('Audio analysis setup failed, VAD disabled', err);
    }
  }

  private muteLocal(): void {
    if (!this.localStream) return;
    this.localStream.getAudioTracks().forEach((t) => (t.enabled = false));
  }

  private unmuteLocal(): void {
    if (!this.localStream) return;
    this.localStream.getAudioTracks().forEach((t) => (t.enabled = true));
  }

  setPushToTalk(enabled: boolean): void {
    this.pushToTalk = enabled;
    if (!enabled && !this.isMuted) {
      this.unmuteLocal();
    }
  }

  startPushToTalk(): void {
    if (!this.pushToTalk) return;
    this.pttActive = true;
    this.isMuted = false;
    this.unmuteLocal();
  }

  stopPushToTalk(): void {
    if (!this.pushToTalk) return;
    this.pttActive = false;
    this.isMuted = true;
    this.muteLocal();
  }

  createPeerConnection(peerId: string, username: string): RTCPeerConnection | null {
    if (this.peers.has(peerId)) {
      this.logger.warn('Peer connection already exists for:', peerId);
      return this.peers.get(peerId)!.connection;
    }

    try {
      const iceServers = this.options.iceServers ?? DEFAULT_ICE_SERVERS;
      const pc = new RTCPeerConnection({ iceServers });

      if (this.localStream) {
        for (const track of this.localStream.getTracks()) {
          pc.addTrack(track, this.localStream);
        }
      }

      const peer: PeerInfo = {
        id: peerId,
        username,
        connection: pc,
        volume: 0.5,
        isSpeaking: false,
        isMuted: false,
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          this.sendSignalingMessage({
            type: 'ice-candidate',
            candidate: event.candidate,
            targetPeerId: peerId,
          });
        }
      };

      pc.ontrack = (event) => {
        this.logger.info('Remote track received from:', peerId);
        if (event.streams[0]) {
          peer.stream = event.streams[0];
          peer.audio = document.createElement('audio');
          peer.audio.srcObject = event.streams[0];
          peer.audio.volume = peer.volume;
          peer.audio.play().catch(() => {});
          this.setupPeerAudioAnalysis(peer);
          this.events.onRemoteStream?.(event.streams[0], peerId);
        }
      };

      pc.oniceconnectionstatechange = () => {
        this.logger.debug(`ICE state for ${peerId}:`, pc.iceConnectionState);
        if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
          this.handlePeerDisconnect(peerId);
        }
      };

      pc.onconnectionstatechange = () => {
        this.logger.debug(`Connection state for ${peerId}:`, pc.connectionState);
        if (pc.connectionState === 'failed') {
          this.handleConnectionFailure(peerId);
        }
      };

      this.peers.set(peerId, peer);
      this.logger.info('Created peer connection for:', peerId);
      return pc;
    } catch (err) {
      const error = err as Error;
      this.logger.error('Failed to create peer connection:', error.message);
      this.events.onError?.(error);
      return null;
    }
  }

  private setupPeerAudioAnalysis(peer: PeerInfo): void {
    if (!peer.stream) return;

    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = ctx.createMediaStreamSource(peer.stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const checkSpeaking = () => {
        if (!this.peers.has(peer.id)) return;
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const level = Math.min(1, Math.sqrt(sum / data.length) * 2);
        const isSpeaking = level > 0.03;

        if (isSpeaking !== peer.isSpeaking) {
          peer.isSpeaking = isSpeaking;
          this.events.onSpeakingChange?.(peer.id, isSpeaking);
        }

        peer.volume = level;
        this.events.onVolumeChange?.(peer.id, level);

        if (peer.audio) {
          peer.audio.volume = this.isDeafened ? 0 : Math.max(0.1, level * 1.5);
        }

        requestAnimationFrame(checkSpeaking);
      };

      requestAnimationFrame(checkSpeaking);
    } catch (err) {
      this.logger.warn('Peer audio analysis failed', err);
    }
  }

  private handleConnectionFailure(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.connection.close();
      this.cleanupPeerAudio(peer);
      this.peers.delete(peerId);
    }
    this.events.onPeerLeave?.(peerId);
    this.logger.info('Connection failed for peer:', peerId);
  }

  private handlePeerDisconnect(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      this.cleanupPeerAudio(peer);
      this.peers.delete(peerId);
    }
    this.events.onPeerLeave?.(peerId);
    this.logger.info('Peer disconnected:', peerId);
  }

  private cleanupPeerAudio(peer: PeerInfo): void {
    if (peer.audio) {
      peer.audio.pause();
      peer.audio.srcObject = null;
      peer.audio = undefined;
    }
  }

  async createOffer(peerId: string, username: string): Promise<RTCSessionDescriptionInit | null> {
    const pc = this.createPeerConnection(peerId, username);
    if (!pc) return null;

    try {
      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);
      this.logger.info('Created offer for:', peerId);
      return offer;
    } catch (err) {
      this.logger.error('Failed to create offer:', (err as Error).message);
      this.events.onError?.(err as Error);
      return null;
    }
  }

  async handleOffer(offer: RTCSessionDescriptionInit, peerId: string, username: string): Promise<RTCSessionDescriptionInit | null> {
    const pc = this.createPeerConnection(peerId, username);
    if (!pc) return null;

    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.logger.info('Handled offer, created answer for:', peerId);
      return answer;
    } catch (err) {
      this.logger.error('Failed to handle offer:', (err as Error).message);
      this.events.onError?.(err as Error);
      return null;
    }
  }

  async handleAnswer(answer: RTCSessionDescriptionInit, peerId: string): Promise<void> {
    const peer = this.peers.get(peerId);
    if (!peer) {
      this.logger.warn('No peer connection for answer from:', peerId);
      return;
    }

    try {
      await peer.connection.setRemoteDescription(new RTCSessionDescription(answer));
      this.logger.info('Handled answer from:', peerId);
    } catch (err) {
      this.logger.error('Failed to handle answer:', (err as Error).message);
      this.events.onError?.(err as Error);
    }
  }

  async handleIceCandidate(candidate: RTCIceCandidate, peerId: string): Promise<void> {
    const peer = this.peers.get(peerId);
    if (!peer) {
      this.logger.warn('No peer connection for ICE candidate from:', peerId);
      return;
    }

    try {
      await peer.connection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      this.logger.error('Failed to add ICE candidate:', (err as Error).message);
    }
  }

  private sendSignalingMessage(message: unknown): void {
    this.logger.debug('Signaling message (would send via WS):', message);
  }

  toggleMute(): boolean {
    if (!this.localStream) return false;
    this.isMuted = !this.isMuted;

    if (this.pushToTalk) {
      if (this.isMuted) {
        this.muteLocal();
      } else {
        this.unmuteLocal();
      }
    } else {
      this.localStream.getAudioTracks().forEach((t) => (t.enabled = !this.isMuted));
    }

    this.logger.info(this.isMuted ? 'Microphone muted' : 'Microphone unmuted');
    return this.isMuted;
  }

  setMuted(muted: boolean): void {
    if (!this.localStream) return;
    this.isMuted = muted;
    if (this.pushToTalk) {
      if (muted) this.muteLocal();
      else this.unmuteLocal();
    } else {
      this.localStream.getAudioTracks().forEach((t) => (t.enabled = !muted));
    }
  }

  toggleDeafen(): boolean {
    this.isDeafened = !this.isDeafened;
    for (const peer of this.peers.values()) {
      if (peer.audio) {
        peer.audio.volume = this.isDeafened ? 0 : peer.volume;
      }
    }
    this.logger.info(this.isDeafened ? 'Deafened' : 'Undeafened');
    return this.isDeafened;
  }

  setVolume(peerId: string, volume: number): void {
    const peer = this.peers.get(peerId);
    if (!peer) return;
    peer.volume = Math.max(0, Math.min(1, volume));
    if (peer.audio) {
      peer.audio.volume = this.isDeafened ? 0 : peer.volume;
    }
  }

  disconnect(): void {
    this.logger.info('Disconnecting voice chat');

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
      this.analyserNode = null;
      this.sourceNode = null;
    }

    for (const [peerId, peer] of this.peers) {
      this.cleanupPeerAudio(peer);
      peer.connection.close();
      this.peers.delete(peerId);
      this.events.onPeerLeave?.(peerId);
    }

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
      this.localStream = null;
    }

    this.isMuted = false;
    this.isDeafened = false;
    this.reconnectAttempts = 0;
    this.vadLevelHistory = [];
    this.setState('disconnected');
    this.logger.info('Voice chat disconnected');
  }
}
