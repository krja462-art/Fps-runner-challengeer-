import {
  sendVoiceSignal,
  subscribeVoiceSignals,
  type VoiceSignalRecord,
  type VoiceSignalType,
} from '../firebase/squadMatchService';

export type VoiceConnectionStatus =
  | 'idle'
  | 'solo_ready'
  | 'connecting'
  | 'connected'
  | 'permission_denied'
  | 'unsupported'
  | 'error';

export interface VoiceChatState {
  micEnabled: boolean;
  speakerEnabled: boolean;
  localSpeaking: boolean;
  remoteSpeaking: boolean;
  remoteMicEnabled: boolean;
  hasOnlineOpponent: boolean;
  status: VoiceConnectionStatus;
  errorMessage: string | null;
}

export const INITIAL_VOICE_CHAT_STATE: VoiceChatState = {
  micEnabled: false,
  speakerEnabled: true,
  localSpeaking: false,
  remoteSpeaking: false,
  remoteMicEnabled: false,
  hasOnlineOpponent: false,
  status: 'idle',
  errorMessage: null,
};

export interface VoiceSessionParams {
  matchId: string | null;
  localUid: string | null;
  peerUid: string | null;
}

export interface VoiceSignalingTransport {
  sendSignal: (params: {
    matchId: string;
    targetUid: string;
    type: VoiceSignalType;
    sdp?: string;
    candidate?: string;
    micEnabled?: boolean;
  }) => Promise<string | null>;
  subscribeSignals: (
    matchId: string,
    onSignals: (signals: VoiceSignalRecord[]) => void,
    onError?: (err: Error) => void,
  ) => () => void;
}

const DEFAULT_SIGNALING_TRANSPORT: VoiceSignalingTransport = {
  sendSignal: sendVoiceSignal,
  subscribeSignals: subscribeVoiceSignals,
};

const RTC_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
];

/**
 * Deterministic role assignment preventing WebRTC SDP glare between two simultaneous 1v1 peers:
 * the lexicographically smaller UID always initiates the initial offer.
 */
export function shouldInitiateVoiceOffer(localUid: string, peerUid: string): boolean {
  if (!localUid || !peerUid || localUid === peerUid) return false;
  return localUid.localeCompare(peerUid) < 0;
}

/**
 * Computes a clean, lightweight human-readable status label for the gameplay HUD voice indicator.
 */
export function getVoiceStatusLabel(state: VoiceChatState): string | null {
  if (state.status === 'permission_denied') return 'MIC DENIED';
  if (state.status === 'unsupported') return 'VOICE N/A';
  if (state.status === 'error' && state.errorMessage) return 'VOICE RETRY';
  if (state.status === 'connected') {
    if (state.micEnabled && state.speakerEnabled) return 'LIVE VOICE';
    if (state.micEnabled && !state.speakerEnabled) return 'MIC ON · SPK OFF';
    if (!state.micEnabled && state.speakerEnabled) return 'VOICE READY';
    return 'VOICE MUTED';
  }
  if (state.status === 'connecting') {
    return state.micEnabled ? 'LINKING VOICE...' : null;
  }
  if (state.micEnabled) {
    return state.hasOnlineOpponent ? 'MIC LIVE' : 'MIC ON · SOLO';
  }
  if (!state.speakerEnabled) {
    return 'VOICE OFF';
  }
  return null;
}

/**
 * Live 1v1 Gameplay WebRTC Voice Chat Controller backed by real Firestore signaling.
 * - Privacy-safe default: Microphone starts OFF until player taps Mic toggle; Speaker starts ON so
 *   players can hear their opponent or mute speaker anytime with one tap.
 * - Uses echoCancellation, noiseSuppression, and autoGainControl for clean mobile speakerphone audio.
 * - Zero per-frame overhead: speaking-level detection polls at a lightweight 150ms interval only while
 *   active and tears down every track, audio context, peer connection, and listener on dispose.
 */
export class LiveVoiceChatController {
  private state: VoiceChatState = { ...INITIAL_VOICE_CHAT_STATE };
  private readonly listeners = new Set<(state: VoiceChatState) => void>();
  private readonly transport: VoiceSignalingTransport;

  private matchId: string | null = null;
  private localUid: string | null = null;
  private peerUid: string | null = null;

  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private remoteAudioEl: HTMLAudioElement | null = null;
  private unsubSignals: (() => void) | null = null;
  private processedSignalIds = new Set<string>();
  private pendingIceCandidates: RTCIceCandidateInit[] = [];
  private offerSent = false;

  private audioCtx: AudioContext | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private remoteAnalyser: AnalyserNode | null = null;
  private meterScratch = new Uint8Array(64);
  private meterTimerId: number | null = null;
  private errorResetTimerId: number | null = null;
  private disposed = false;

  constructor(transport: VoiceSignalingTransport = DEFAULT_SIGNALING_TRANSPORT) {
    this.transport = transport;
  }

  public getState(): VoiceChatState {
    return { ...this.state };
  }

  public subscribe(listener: (state: VoiceChatState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(patch: Partial<VoiceChatState>): void {
    if (this.disposed) return;
    const prev = this.state;
    const next: VoiceChatState = { ...prev, ...patch };
    if (
      prev.micEnabled === next.micEnabled &&
      prev.speakerEnabled === next.speakerEnabled &&
      prev.localSpeaking === next.localSpeaking &&
      prev.remoteSpeaking === next.remoteSpeaking &&
      prev.remoteMicEnabled === next.remoteMicEnabled &&
      prev.hasOnlineOpponent === next.hasOnlineOpponent &&
      prev.status === next.status &&
      prev.errorMessage === next.errorMessage
    ) {
      return;
    }
    this.state = next;
    for (const cb of this.listeners) {
      cb(this.getState());
    }
  }

  /**
   * Starts or refreshes a live gameplay voice session for the active 1v1 match (or solo run).
   */
  public startSession(params: VoiceSessionParams): void {
    const sameSession =
      this.matchId === params.matchId &&
      this.localUid === params.localUid &&
      this.peerUid === params.peerUid;
    if (sameSession && this.state.status !== 'idle' && (this.pc !== null || !params.matchId)) {
      return;
    }

    this.stopPeerOnly();
    this.matchId = params.matchId;
    this.localUid = params.localUid;
    this.peerUid = params.peerUid;
    this.processedSignalIds.clear();
    this.pendingIceCandidates = [];
    this.offerSent = false;

    const hasOnlineOpponent = Boolean(
      params.matchId && params.localUid && params.peerUid && params.localUid !== params.peerUid,
    );

    if (!hasOnlineOpponent) {
      this.emit({
        hasOnlineOpponent: false,
        remoteSpeaking: false,
        remoteMicEnabled: false,
        status: 'solo_ready',
        errorMessage: null,
      });
      return;
    }

    this.emit({
      hasOnlineOpponent: true,
      status: 'connecting',
      errorMessage: null,
    });

    if (typeof RTCPeerConnection === 'undefined') {
      this.emit({
        status: 'unsupported',
        errorMessage: 'WebRTC voice chat is not supported on this browser.',
      });
      return;
    }

    this.setupPeerConnection(params.matchId!, params.localUid!, params.peerUid!);
  }

  private setupPeerConnection(matchId: string, localUid: string, peerUid: string): void {
    const pc = new RTCPeerConnection({
      iceServers: RTC_ICE_SERVERS,
      iceCandidatePoolSize: 4,
    });
    this.pc = pc;

    // Attach existing mic stream if user already enabled mic, otherwise add recvonly audio transceiver
    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = this.state.micEnabled;
        pc.addTrack(track, this.localStream);
      }
    } else if (typeof pc.addTransceiver === 'function') {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    pc.onicecandidate = (event) => {
      if (!event.candidate || this.disposed) return;
      void this.transport.sendSignal({
        matchId,
        targetUid: peerUid,
        type: 'ice',
        candidate: JSON.stringify(event.candidate.toJSON()),
        micEnabled: this.state.micEnabled,
      });
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0] ?? new MediaStream([event.track]);
      this.remoteStream = stream;
      this.attachRemoteAudio(stream);
      this.setupRemoteLevelMeter(stream);
      this.emit({ status: 'connected', errorMessage: null });
    };

    pc.onconnectionstatechange = () => {
      if (this.disposed) return;
      if (pc.connectionState === 'connected') {
        this.emit({ status: 'connected', errorMessage: null });
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        this.emit({ status: 'connecting', remoteSpeaking: false });
        if (pc.connectionState === 'failed' && typeof pc.restartIce === 'function') {
          try {
            pc.restartIce();
          } catch {
            // Non-fatal ICE restart fallback
          }
        }
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (this.disposed) return;
      if (pc.iceConnectionState === 'failed' && typeof pc.restartIce === 'function') {
        try {
          pc.restartIce();
        } catch {
          // Ignore ICE restart error
        }
      }
    };

    // Subscribe to real-time Firestore signaling packets targeted at localUid
    this.unsubSignals = this.transport.subscribeSignals(
      matchId,
      (signals) => {
        void this.handleIncomingSignals(signals);
      },
      () => {
        // Non-fatal signaling listener hiccup
      },
    );

    // Deterministic polite caller initiates the WebRTC offer immediately
    if (shouldInitiateVoiceOffer(localUid, peerUid)) {
      void this.createAndSendOffer(matchId, peerUid);
    }
  }

  private async createAndSendOffer(matchId: string, peerUid: string): Promise<void> {
    const pc = this.pc;
    if (!pc || this.disposed) return;
    try {
      this.offerSent = true;
      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      if (this.disposed || this.pc !== pc) return;
      await pc.setLocalDescription(offer);
      await this.transport.sendSignal({
        matchId,
        targetUid: peerUid,
        type: 'offer',
        sdp: offer.sdp ?? '',
        micEnabled: this.state.micEnabled,
      });
    } catch (err) {
      this.offerSent = false;
      console.warn('WebRTC voice offer failed:', err);
    }
  }

  private async handleIncomingSignals(signals: VoiceSignalRecord[]): Promise<void> {
    if (this.disposed) return;
    for (const sig of signals) {
      if (this.processedSignalIds.has(sig.signalId)) continue;
      this.processedSignalIds.add(sig.signalId);

      if (this.peerUid && sig.senderUid && sig.senderUid !== this.peerUid) continue;

      if (sig.type === 'mute_state') {
        this.emit({
          remoteMicEnabled: sig.micEnabled,
          remoteSpeaking: sig.micEnabled ? this.state.remoteSpeaking : false,
        });
        continue;
      }

      const pc = this.pc;
      if (!pc) continue;

      try {
        if (sig.type === 'offer' && sig.sdp) {
          this.emit({ remoteMicEnabled: sig.micEnabled });
          const isPolite = Boolean(
            this.localUid && this.peerUid && !shouldInitiateVoiceOffer(this.localUid, this.peerUid),
          );
          if (pc.signalingState === 'have-local-offer') {
            if (!isPolite) {
              // Impolite peer keeps its offer; polite peer rolls back cleanly to avoid SDP glare crashes
              continue;
            }
            await pc.setLocalDescription({ type: 'rollback' });
          }
          await pc.setRemoteDescription({ type: 'offer', sdp: sig.sdp });
          await this.flushPendingIceCandidates(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          if (this.matchId && this.peerUid) {
            await this.transport.sendSignal({
              matchId: this.matchId,
              targetUid: this.peerUid,
              type: 'answer',
              sdp: answer.sdp ?? '',
              micEnabled: this.state.micEnabled,
            });
          }
        } else if (sig.type === 'answer' && sig.sdp) {
          this.emit({ remoteMicEnabled: sig.micEnabled });
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription({ type: 'answer', sdp: sig.sdp });
            await this.flushPendingIceCandidates(pc);
          }
        } else if (sig.type === 'ice' && sig.candidate) {
          const parsed = JSON.parse(sig.candidate) as RTCIceCandidateInit;
          if (pc.remoteDescription) {
            await pc.addIceCandidate(parsed);
          } else {
            this.pendingIceCandidates.push(parsed);
          }
        }
      } catch (err) {
        console.warn('Voice signaling handshake step skipped:', err);
      }
    }
  }

  private async flushPendingIceCandidates(pc: RTCPeerConnection): Promise<void> {
    const queued = this.pendingIceCandidates.splice(0, this.pendingIceCandidates.length);
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(candidate);
      } catch {
        // Ignore stale ICE candidates
      }
    }
  }

  private attachRemoteAudio(stream: MediaStream): void {
    if (typeof document === 'undefined') return;
    if (!this.remoteAudioEl) {
      const el = document.createElement('audio');
      el.autoplay = true;
      el.setAttribute('playsinline', 'true');
      el.style.display = 'none';
      document.body.appendChild(el);
      this.remoteAudioEl = el;
    }
    this.remoteAudioEl.srcObject = stream;
    this.remoteAudioEl.muted = !this.state.speakerEnabled;
    this.remoteAudioEl.volume = this.state.speakerEnabled ? 1.0 : 0.0;
    void this.remoteAudioEl.play().catch(() => {
      // Autoplay will resume on next tap interaction
    });
  }

  /**
   * Turns live gameplay microphone ON or OFF.
   * Requests browser/Android RECORD_AUDIO permission on first activation and attaches the live audio
   * track into the active WebRTC peer connection.
   */
  public async setMicEnabled(enabled: boolean): Promise<boolean> {
    if (this.disposed) return false;
    if (!enabled) {
      if (this.localStream) {
        for (const track of this.localStream.getAudioTracks()) {
          track.enabled = false;
        }
      }
      this.emit({
        micEnabled: false,
        localSpeaking: false,
        errorMessage: null,
      });
      if (this.matchId && this.peerUid) {
        void this.transport.sendSignal({
          matchId: this.matchId,
          targetUid: this.peerUid,
          type: 'mute_state',
          micEnabled: false,
        });
      }
      return false;
    }

    // Turning mic ON — refuse capture outside live human-vs-human matches (e.g. AI opponents / solo)
    if (!this.state.hasOnlineOpponent) {
      this.emit({ micEnabled: false, localSpeaking: false });
      return false;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      this.emit({
        micEnabled: false,
        status: 'unsupported',
        errorMessage: 'Microphone is unavailable on this device.',
      });
      this.scheduleErrorClear();
      return false;
    }

    try {
      let stream = this.localStream;
      if (!stream || stream.getAudioTracks().every((t) => t.readyState === 'ended')) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
            video: false,
          });
        } catch (firstErr) {
          const firstName = firstErr instanceof Error ? firstErr.name : '';
          // Retry with universal plain audio constraint if the device rejects advanced DSP flags
          if (
            firstName === 'OverconstrainedError' ||
            firstName === 'ConstraintNotSatisfiedError' ||
            firstName === 'TypeError' ||
            firstName === 'NotReadableError'
          ) {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: true,
              video: false,
            });
          } else {
            throw firstErr;
          }
        }
        if (this.disposed) {
          stream.getTracks().forEach((t) => t.stop());
          return false;
        }
        this.localStream = stream;
        this.setupLocalLevelMeter(stream);
      }

      for (const track of stream.getAudioTracks()) {
        track.enabled = true;
      }

      // Attach live mic track to active WebRTC connection & renegotiate if needed
      if (this.pc && this.matchId && this.peerUid) {
        const senders = this.pc.getSenders();
        let replaced = false;
        const primaryTrack = stream.getAudioTracks()[0] ?? null;
        if (primaryTrack) {
          for (const sender of senders) {
            if (sender.track?.kind === 'audio' || sender.track === null) {
              await sender.replaceTrack(primaryTrack);
              replaced = true;
              break;
            }
          }
          if (!replaced) {
            this.pc.addTrack(primaryTrack, stream);
          }
          // Renegotiate offer so remote peer receives newly-added microphone stream
          if (this.pc.signalingState === 'stable') {
            void this.createAndSendOffer(this.matchId, this.peerUid);
          }
        }
        void this.transport.sendSignal({
          matchId: this.matchId,
          targetUid: this.peerUid,
          type: 'mute_state',
          micEnabled: true,
        });
      }

      this.emit({
        micEnabled: true,
        status: this.state.hasOnlineOpponent
          ? this.state.status === 'connected'
            ? 'connected'
            : 'connecting'
          : 'solo_ready',
        errorMessage: null,
      });
      return true;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      const denied =
        name === 'NotAllowedError' ||
        name === 'PermissionDeniedError' ||
        name === 'SecurityError';
      const notFound = name === 'NotFoundError' || name === 'DevicesNotFoundError';
      this.emit({
        micEnabled: false,
        status: denied ? 'permission_denied' : 'error',
        errorMessage: denied
          ? 'Microphone permission blocked. Tap Allow Mic in browser or app settings.'
          : notFound
            ? 'No microphone detected on this device.'
            : 'Unable to open microphone. Tap to retry.',
      });
      this.scheduleErrorClear();
      return false;
    }
  }

  public async toggleMic(): Promise<boolean> {
    return this.setMicEnabled(!this.state.micEnabled);
  }

  /**
   * Turns opponent voice chat speaker output ON or OFF instantaneously during live gameplay.
   */
  public setSpeakerEnabled(enabled: boolean): boolean {
    if (this.disposed) return false;
    if (this.remoteAudioEl) {
      this.remoteAudioEl.muted = !enabled;
      this.remoteAudioEl.volume = enabled ? 1.0 : 0.0;
      if (enabled) {
        void this.remoteAudioEl.play().catch(() => {});
      }
    }
    this.emit({
      speakerEnabled: enabled,
      remoteSpeaking: enabled ? this.state.remoteSpeaking : false,
    });
    return enabled;
  }

  public toggleSpeaker(): boolean {
    return this.setSpeakerEnabled(!this.state.speakerEnabled);
  }

  private scheduleErrorClear(): void {
    if (typeof window === 'undefined') return;
    if (this.errorResetTimerId !== null) {
      window.clearTimeout(this.errorResetTimerId);
    }
    this.errorResetTimerId = window.setTimeout(() => {
      if (this.disposed) return;
      if (
        this.state.status === 'permission_denied' ||
        this.state.status === 'error' ||
        this.state.status === 'unsupported'
      ) {
        this.emit({
          status: this.state.hasOnlineOpponent ? 'connecting' : 'solo_ready',
          errorMessage: null,
        });
      }
    }, 3200);
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private setupLocalLevelMeter(stream: MediaStream): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      this.localAnalyser = analyser;
      this.ensureMeterPolling();
    } catch {
      // Optional meter
    }
  }

  private setupRemoteLevelMeter(stream: MediaStream): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      this.remoteAnalyser = analyser;
      this.ensureMeterPolling();
    } catch {
      // Optional meter
    }
  }

  private ensureMeterPolling(): void {
    if (typeof window === 'undefined' || this.meterTimerId !== null) return;
    this.meterTimerId = window.setInterval(() => {
      if (this.disposed) return;
      const localActive =
        this.state.micEnabled && this.localAnalyser !== null
          ? this.sampleSpeaking(this.localAnalyser)
          : false;
      const remoteActive =
        this.state.speakerEnabled && this.remoteAnalyser !== null
          ? this.sampleSpeaking(this.remoteAnalyser)
          : false;
      this.emit({
        localSpeaking: localActive,
        remoteSpeaking: remoteActive,
      });
    }, 160);
  }

  private sampleSpeaking(analyser: AnalyserNode): boolean {
    analyser.getByteTimeDomainData(this.meterScratch);
    let peak = 0;
    for (let i = 0; i < this.meterScratch.length; i++) {
      const delta = Math.abs(this.meterScratch[i] - 128);
      if (delta > peak) peak = delta;
    }
    return peak > 9;
  }

  private stopPeerOnly(): void {
    if (this.unsubSignals) {
      this.unsubSignals();
      this.unsubSignals = null;
    }
    if (this.pc) {
      try {
        this.pc.close();
      } catch {
        // Ignore close errors
      }
      this.pc = null;
    }
    if (this.remoteAudioEl) {
      this.remoteAudioEl.srcObject = null;
      this.remoteAudioEl.remove();
      this.remoteAudioEl = null;
    }
    this.remoteStream = null;
    this.remoteAnalyser = null;
  }

  /**
   * Ends the active gameplay voice session cleanly when leaving gameplay or finishing a match.
   */
  public endSession(): void {
    this.stopPeerOnly();
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        track.stop();
      }
      this.localStream = null;
    }
    this.localAnalyser = null;
    if (this.meterTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.meterTimerId);
      this.meterTimerId = null;
    }
    if (this.errorResetTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.errorResetTimerId);
      this.errorResetTimerId = null;
    }
    this.matchId = null;
    this.localUid = null;
    this.peerUid = null;
    this.processedSignalIds.clear();
    this.pendingIceCandidates = [];
    this.offerSent = false;
    this.emit({
      micEnabled: false,
      localSpeaking: false,
      remoteSpeaking: false,
      remoteMicEnabled: false,
      hasOnlineOpponent: false,
      status: 'idle',
      errorMessage: null,
    });
  }

  public dispose(): void {
    this.endSession();
    this.disposed = true;
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.listeners.clear();
  }
}
