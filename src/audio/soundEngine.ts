import type { BuiltInSoundId } from '../data/sounds';

interface ActiveVoice {
  id: string;
  padId: string;
  stop: () => void;
  timerId?: number;
}

class StarWarsSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private softClipCurve: Float32Array<ArrayBuffer> | null = null;
  private hardClipCurve: Float32Array<ArrayBuffer> | null = null;

  private decodedBuffers = new Map<string, AudioBuffer>();
  private inflightLoads = new Map<string, Promise<AudioBuffer>>();

  private volume = 0.85;
  private muted = false;
  private activeVoices = new Map<string, ActiveVoice>();
  private voiceCounter = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.78;

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createCorridorImpulse(this.ctx, 1.35, 2.8);

      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.24;

      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.noiseBuffer = this.createWhiteNoiseBuffer(this.ctx, 3.0);
      this.pinkNoiseBuffer = this.createPinkNoiseBuffer(this.ctx, 3.0);
      this.softClipCurve = this.createDistortionCurve(28);
      this.hardClipCurve = this.createDistortionCurve(110);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public stopAll() {
    for (const voice of this.activeVoices.values()) {
      if (voice.timerId !== undefined) {
        window.clearTimeout(voice.timerId);
      }
      voice.stop();
    }
    this.activeVoices.clear();
  }

  public stopSound(padId: string) {
    for (const [key, voice] of this.activeVoices.entries()) {
      if (voice.padId === padId) {
        if (voice.timerId !== undefined) {
          window.clearTimeout(voice.timerId);
        }
        voice.stop();
        this.activeVoices.delete(key);
      }
    }
  }

  private unlocked = false;

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (!this.unlocked) {
      this.unlocked = true;
      try {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignore silent unlock errors
      }
    }
  }

  public preload(audioFiles: string[]) {
    for (const file of audioFiles) {
      if (!this.decodedBuffers.has(file) && !this.inflightLoads.has(file)) {
        void this.loadAudioBuffer(file).catch(() => {
          // Ignore background preload errors
        });
      }
    }
  }

  private resolveAssetUrl(audioFile: string): string {
    if (/^(data:|blob:|https?:\/\/|\.?\/)/i.test(audioFile)) {
      return audioFile;
    }
    const base = import.meta.env.BASE_URL || './';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    return `${normalizedBase}${audioFile.replace(/^\/+/, '')}`;
  }

  public isBufferCached(audioFile: string): boolean {
    return this.decodedBuffers.has(audioFile);
  }

  /**
   * Pure TypeScript RIFF/WAVE 16-bit PCM decoder.
   * Converts raw WAV bytes directly into an AudioBuffer with zero browser codec
   * dependencies (never touches Android MediaCodec or async decodeAudioData).
   */
  private decodePcmWav(ctx: AudioContext, bytes: Uint8Array): AudioBuffer {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.byteLength < 44) {
      throw new Error('Invalid WAV buffer: too short');
    }

    const readTag = (offset: number) =>
      String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3],
      );

    if (readTag(0) !== 'RIFF' || readTag(8) !== 'WAVE') {
      throw new Error('Invalid WAV header');
    }

    let numChannels = 1;
    let sampleRate = 22050;
    let bitsPerSample = 16;
    let dataOffset = -1;
    let dataSize = 0;

    let pos = 12;
    while (pos + 8 <= bytes.byteLength) {
      const chunkId = readTag(pos);
      const chunkSize = view.getUint32(pos + 4, true);
      const bodyStart = pos + 8;

      if (chunkId === 'fmt ' && bodyStart + 16 <= bytes.byteLength) {
        numChannels = view.getUint16(bodyStart + 2, true);
        sampleRate = view.getUint32(bodyStart + 4, true);
        bitsPerSample = view.getUint16(bodyStart + 14, true);
      } else if (chunkId === 'data') {
        dataOffset = bodyStart;
        dataSize = Math.min(chunkSize, bytes.byteLength - bodyStart);
        break;
      }

      pos = bodyStart + chunkSize + (chunkSize & 1);
    }

    if (dataOffset < 0 || dataSize <= 0 || bitsPerSample !== 16) {
      throw new Error('Unsupported WAV format');
    }

    const bytesPerFrame = numChannels * 2;
    const frameCount = Math.floor(dataSize / bytesPerFrame);
    const audioBuffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let ch = 0; ch < numChannels; ch++) {
      const channelData = audioBuffer.getChannelData(ch);
      let offset = dataOffset + ch * 2;
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = view.getInt16(offset, true) / 32768;
        offset += bytesPerFrame;
      }
    }

    return audioBuffer;
  }

  private decodeWavBase64(ctx: AudioContext, cacheKey: string, base64OrDataUrl: string): AudioBuffer {
    const cached = this.decodedBuffers.get(cacheKey);
    if (cached) return cached;

    const commaIndex = base64OrDataUrl.indexOf(',');
    const base64 = commaIndex >= 0 ? base64OrDataUrl.slice(commaIndex + 1) : base64OrDataUrl;
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const audioBuffer = this.decodePcmWav(ctx, bytes);
    this.decodedBuffers.set(cacheKey, audioBuffer);
    return audioBuffer;
  }

  /**
   * Synchronously decodes and plays an embedded PCM WAV voice clip inside the
   * user tap gesture — zero fetch, zero async delay, zero Android codec issues.
   */
  public playVoiceClip(
    padId: string,
    cacheKey: string,
    wavBase64: string,
    options?: {
      delaySec?: number;
      gain?: number;
      onStarted?: (durationMs: number) => void;
      onEnd?: () => void;
    },
  ): { voiceId: string; durationMs: number } {
    this.unlock();
    const ctx = this.ensureContext();
    const buffer = this.decodeWavBase64(ctx, cacheKey, wavBase64);

    const voiceId = `v_${++this.voiceCounter}`;
    const voiceBus = ctx.createGain();
    voiceBus.gain.value = options?.gain ?? 1.25;
    voiceBus.connect(this.masterGain!);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(voiceBus);

    const delaySec = Math.max(0, options?.delaySec ?? 0);
    const startAt = ctx.currentTime + delaySec;
    const durationMs = Math.max(250, Math.round((buffer.duration + delaySec) * 1000));

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      this.activeVoices.delete(voiceId);
      try {
        source.disconnect();
        voiceBus.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      options?.onEnd?.();
    };

    const stop = () => {
      if (finished) return;
      finished = true;
      const now = ctx.currentTime;
      try {
        voiceBus.gain.cancelScheduledValues(now);
        voiceBus.gain.setValueAtTime(voiceBus.gain.value, now);
        voiceBus.gain.linearRampToValueAtTime(0.0001, now + 0.025);
      } catch {
        // Ignore ramp errors
      }
      window.setTimeout(() => {
        try {
          source.stop();
        } catch {
          // Already stopped
        }
        try {
          source.disconnect();
          voiceBus.disconnect();
        } catch {
          // Already disconnected
        }
      }, 35);
    };

    const timerId = window.setTimeout(finish, durationMs + 180);
    source.onended = () => {
      window.clearTimeout(timerId);
      finish();
    };

    this.activeVoices.set(voiceId, { id: voiceId, padId, stop, timerId });
    source.start(startAt);
    options?.onStarted?.(durationMs);

    return { voiceId, durationMs };
  }

  private async loadAudioBuffer(audioFile: string): Promise<AudioBuffer> {
    const cached = this.decodedBuffers.get(audioFile);
    if (cached) return cached;

    const existingPromise = this.inflightLoads.get(audioFile);
    if (existingPromise) return existingPromise;

    const ctx = this.ensureContext();
    const assetUrl = this.resolveAssetUrl(audioFile);

    const promise = (async () => {
      const response = await fetch(assetUrl);
      if (!response.ok) {
        throw new Error(`Audio fetch failed (${response.status})`);
      }
      const arrayBuf = await response.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
      this.decodedBuffers.set(audioFile, audioBuffer);
      return audioBuffer;
    })();

    this.inflightLoads.set(audioFile, promise);
    try {
      return await promise;
    } finally {
      this.inflightLoads.delete(audioFile);
    }
  }

  /**
   * HTML5 Audio element fallback for mobile/Android browsers where Web Audio
   * decoding or resume fails on a given clip.
   */
  private playViaHtmlAudio(
    padId: string,
    audioFile: string,
    options?: {
      loop?: boolean;
      onStarted?: (durationMs: number) => void;
      onEnd?: () => void;
    },
  ): Promise<{ voiceId: string; durationMs: number }> {
    return new Promise((resolve, reject) => {
      const assetUrl = this.resolveAssetUrl(audioFile);
      const audio = new Audio(assetUrl);
      audio.loop = Boolean(options?.loop);
      audio.volume = this.muted ? 0 : this.volume;

      const voiceId = `v_${++this.voiceCounter}`;
      let stopped = false;

      const cleanup = () => {
        if (stopped) return;
        stopped = true;
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // Ignore pause errors
        }
      };

      audio.onended = () => {
        if (!stopped && !options?.loop) {
          stopped = true;
          this.activeVoices.delete(voiceId);
          options?.onEnd?.();
        }
      };

      this.activeVoices.set(voiceId, { id: voiceId, padId, stop: cleanup });

      audio
        .play()
        .then(() => {
          const durationMs =
            Number.isFinite(audio.duration) && audio.duration > 0
              ? Math.round(audio.duration * 1000)
              : 1500;
          options?.onStarted?.(durationMs);
          resolve({ voiceId, durationMs });
        })
        .catch((err) => {
          this.activeVoices.delete(voiceId);
          reject(err);
        });
    });
  }

  /**
   * Plays a bundled local MP3 clip routed through Web Audio API (for CRT Oscilloscope,
   * master volume, compressor, and instant Stop All). Automatically falls back to
   * HTML5 Audio (for quirky Android WebViews) or built-in synth if needed.
   */
  public async playPad(
    padId: string,
    audioFile: string,
    options?: {
      singleMode?: boolean;
      loop?: boolean;
      fallbackSynthId?: BuiltInSoundId;
      onStarted?: (durationMs: number) => void;
      onEnd?: () => void;
    },
  ): Promise<{ voiceId: string; durationMs: number }> {
    // Synchronously unlock/resume AudioContext inside user gesture before any await
    this.unlock();
    const ctx = this.ensureContext();
    if (options?.singleMode) {
      this.stopAll();
    }

    try {
      const buffer = await this.loadAudioBuffer(audioFile);
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (options?.singleMode) {
        this.stopAll();
      }

      const voiceId = `v_${++this.voiceCounter}`;
      const voiceBus = ctx.createGain();
      voiceBus.gain.value = 1.0;
      voiceBus.connect(this.masterGain!);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = Boolean(options?.loop);
      source.connect(voiceBus);

      let stopped = false;
      const cleanup = () => {
        if (stopped) return;
        stopped = true;
        const now = ctx.currentTime;
        try {
          voiceBus.gain.cancelScheduledValues(now);
          voiceBus.gain.setValueAtTime(voiceBus.gain.value, now);
          voiceBus.gain.linearRampToValueAtTime(0.0001, now + 0.03);
        } catch {
          // Ignore ramp errors
        }
        window.setTimeout(() => {
          try {
            source.stop();
          } catch {
            // Already stopped
          }
          try {
            source.disconnect();
            voiceBus.disconnect();
          } catch {
            // Already disconnected
          }
        }, 40);
      };

      const durationMs = Math.max(250, Math.round(buffer.duration * 1000));
      source.onended = () => {
        if (!stopped && !options?.loop) {
          stopped = true;
          this.activeVoices.delete(voiceId);
          try {
            source.disconnect();
            voiceBus.disconnect();
          } catch {
            // Ignore
          }
          options?.onEnd?.();
        }
      };

      this.activeVoices.set(voiceId, { id: voiceId, padId, stop: cleanup });
      source.start(0);
      options?.onStarted?.(durationMs);

      return { voiceId, durationMs };
    } catch (err) {
      console.warn(`Web Audio failed for ${padId}, trying HTML Audio fallback:`, err);
      try {
        return await this.playViaHtmlAudio(padId, audioFile, options);
      } catch (htmlErr) {
        console.warn(`HTML Audio fallback failed for ${padId}:`, htmlErr);
        if (options?.fallbackSynthId) {
          const res = this.playSynth(padId, options.fallbackSynthId, {
            singleMode: options.singleMode,
            onEnd: options.onEnd,
          });
          options.onStarted?.(res.durationMs);
          return res;
        }
        options?.onEnd?.();
        throw htmlErr;
      }
    }
  }

  public playSynth(
    padId: string,
    soundId: BuiltInSoundId,
    options?: {
      singleMode?: boolean;
      onEnd?: () => void;
    },
  ): { voiceId: string; durationMs: number } {
    const ctx = this.ensureContext();
    if (options?.singleMode) {
      this.stopAll();
    }

    const voiceId = `v_${++this.voiceCounter}`;
    const voiceBus = ctx.createGain();
    voiceBus.gain.value = 1.0;
    voiceBus.connect(this.masterGain!);

    const wetSend = ctx.createGain();
    wetSend.gain.value = 0;
    voiceBus.connect(wetSend);
    wetSend.connect(this.reverbNode!);

    const nodesToStop: AudioScheduledSourceNode[] = [];
    const register = <T extends AudioScheduledSourceNode>(node: T): T => {
      nodesToStop.push(node);
      return node;
    };

    const t = ctx.currentTime + 0.01;
    let durationSec = 1.5;

    switch (soundId) {
      case 'saber-ignite':
        wetSend.gain.value = 0.25;
        durationSec = this.synthSaberIgnite(ctx, voiceBus, t, register);
        break;
      case 'saber-swing':
        wetSend.gain.value = 0.2;
        durationSec = this.synthSaberSwing(ctx, voiceBus, t, register);
        break;
      case 'saber-clash':
        wetSend.gain.value = 0.35;
        durationSec = this.synthSaberClash(ctx, voiceBus, t, register);
        break;
      case 'saber-off':
        wetSend.gain.value = 0.22;
        durationSec = this.synthSaberOff(ctx, voiceBus, t, register);
        break;
      case 'vader-breath':
        wetSend.gain.value = 0.42;
        durationSec = this.synthVaderBreath(ctx, voiceBus, t, register);
        break;
      case 'chewbacca-roar':
        wetSend.gain.value = 0.35;
        durationSec = this.synthChewbaccaRoar(ctx, voiceBus, t, register);
        break;
      case 'blaster-pew':
        wetSend.gain.value = 0.32;
        durationSec = this.synthBlasterPew(ctx, voiceBus, t, register);
        break;
      case 'turbolaser':
        wetSend.gain.value = 0.38;
        durationSec = this.synthTurbolaser(ctx, voiceBus, t, register);
        break;
      case 'xwing-flyby':
        wetSend.gain.value = 0.28;
        durationSec = this.synthXWingFlyby(ctx, voiceBus, t, register);
        break;
      case 'tie-fighter':
        wetSend.gain.value = 0.32;
        durationSec = this.synthTieFighter(ctx, voiceBus, t, register);
        break;
      case 'hyperdrive-jump':
        wetSend.gain.value = 0.45;
        durationSec = this.synthHyperdriveJump(ctx, voiceBus, t, register);
        break;
      case 'hyperdrive-fail':
        wetSend.gain.value = 0.22;
        durationSec = this.synthHyperdriveFail(ctx, voiceBus, t, register);
        break;
      case 'r2d2-happy':
        wetSend.gain.value = 0.25;
        durationSec = this.synthR2D2Happy(ctx, voiceBus, t, register);
        break;
      case 'r2d2-scream':
        wetSend.gain.value = 0.32;
        durationSec = this.synthR2D2Scream(ctx, voiceBus, t, register);
        break;
      case 'c3po-chatter':
        wetSend.gain.value = 0.28;
        durationSec = this.synthC3POChatter(ctx, voiceBus, t, register);
        break;
      case 'thermal-detonator':
        wetSend.gain.value = 0.45;
        durationSec = this.synthThermalDetonator(ctx, voiceBus, t, register);
        break;
    }

    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      const now = ctx.currentTime;
      try {
        voiceBus.gain.cancelScheduledValues(now);
        voiceBus.gain.setValueAtTime(voiceBus.gain.value, now);
        voiceBus.gain.linearRampToValueAtTime(0.0001, now + 0.035);
      } catch {
        // Ignore ramp errors on closed context
      }
      window.setTimeout(() => {
        for (const n of nodesToStop) {
          try {
            n.stop();
          } catch {
            // Already stopped
          }
          try {
            n.disconnect();
          } catch {
            // Already disconnected
          }
        }
        try {
          voiceBus.disconnect();
          wetSend.disconnect();
        } catch {
          // Already disconnected
        }
      }, 45);
    };

    const durationMs = Math.round(durationSec * 1000);
    const timerId = window.setTimeout(() => {
      this.activeVoices.delete(voiceId);
      try {
        voiceBus.disconnect();
        wetSend.disconnect();
      } catch {
        // Already disconnected
      }
      options?.onEnd?.();
    }, durationMs + 60);

    this.activeVoices.set(voiceId, { id: voiceId, padId, stop, timerId });
    return { voiceId, durationMs };
  }

  // ---------------------------------------------------------------------------
  // 1. LIGHTSABER IGNITE (Snap-hiss + twin beating plasma hum)
  // ---------------------------------------------------------------------------
  private synthSaberIgnite(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 2.35;

    // Snap-hiss noise transient
    const hiss = reg(ctx.createBufferSource());
    hiss.buffer = this.noiseBuffer;
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.setValueAtTime(4800, t);
    hissFilter.frequency.exponentialRampToValueAtTime(750, t + 0.24);
    hissFilter.Q.value = 1.6;

    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.001, t);
    hissGain.gain.linearRampToValueAtTime(0.95, t + 0.015);
    hissGain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

    hiss.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(dest);
    hiss.start(t);
    hiss.stop(t + 0.36);

    // Metallic ignition spark ping
    const ping = reg(ctx.createOscillator());
    ping.type = 'sawtooth';
    ping.frequency.setValueAtTime(920, t);
    ping.frequency.exponentialRampToValueAtTime(140, t + 0.14);
    const pingGain = ctx.createGain();
    pingGain.gain.setValueAtTime(0.35, t);
    pingGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    ping.connect(pingGain);
    pingGain.connect(dest);
    ping.start(t);
    ping.stop(t + 0.16);

    // Classic Ben Burtt projector-motor plasma hum (two detuned saws + sub)
    const humBus = ctx.createGain();
    humBus.gain.setValueAtTime(0.001, t);
    humBus.gain.linearRampToValueAtTime(0.65, t + 0.12);
    humBus.gain.setValueAtTime(0.55, t + 0.35);
    humBus.gain.setValueAtTime(0.52, t + dur - 0.38);
    humBus.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(160, t);
    humFilter.frequency.exponentialRampToValueAtTime(1350, t + 0.12);
    humFilter.frequency.exponentialRampToValueAtTime(410, t + 0.42);
    humFilter.frequency.setValueAtTime(390, t + dur - 0.4);
    humFilter.Q.value = 3.2;

    const osc1 = reg(ctx.createOscillator());
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(70, t);
    osc1.frequency.exponentialRampToValueAtTime(94, t + 0.15);

    const osc2 = reg(ctx.createOscillator());
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(74, t);
    osc2.frequency.exponentialRampToValueAtTime(97.8, t + 0.15);

    const sub = reg(ctx.createOscillator());
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(47, t);

    osc1.connect(shaper);
    osc2.connect(shaper);
    sub.connect(humFilter);
    shaper.connect(humFilter);
    humFilter.connect(humBus);
    humBus.connect(dest);

    osc1.start(t);
    osc2.start(t);
    sub.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
    sub.stop(t + dur + 0.02);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 2. LIGHTSABER SWING (Doppler pitch & filter sweep with stereo pan)
  // ---------------------------------------------------------------------------
  private synthSaberSwing(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 0.92;
    const peak = t + 0.34;

    const panner = ctx.createStereoPanner();
    const dir = Math.random() > 0.5 ? 1 : -1;
    panner.pan.setValueAtTime(-0.75 * dir, t);
    panner.pan.linearRampToValueAtTime(0.75 * dir, t + dur);
    panner.connect(dest);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, t);
    filter.frequency.exponentialRampToValueAtTime(1450, peak);
    filter.frequency.exponentialRampToValueAtTime(240, t + dur);
    filter.Q.value = 4.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.75, peak);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const basePitch = 90 + Math.random() * 14;
    const osc1 = reg(ctx.createOscillator());
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(basePitch, t);
    osc1.frequency.exponentialRampToValueAtTime(basePitch * 1.44, peak);
    osc1.frequency.exponentialRampToValueAtTime(basePitch * 0.88, t + dur);

    const osc2 = reg(ctx.createOscillator());
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(basePitch + 4, t);
    osc2.frequency.exponentialRampToValueAtTime((basePitch + 5) * 1.45, peak);
    osc2.frequency.exponentialRampToValueAtTime((basePitch + 3) * 0.88, t + dur);

    osc1.connect(shaper);
    osc2.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    gain.connect(panner);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);

    // Subtle air whoosh layer
    const whoosh = reg(ctx.createBufferSource());
    whoosh.buffer = this.pinkNoiseBuffer;
    const wFilter = ctx.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.setValueAtTime(320, t);
    wFilter.frequency.exponentialRampToValueAtTime(1100, peak);
    wFilter.frequency.exponentialRampToValueAtTime(280, t + dur);
    wFilter.Q.value = 2.0;

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.001, t);
    wGain.gain.linearRampToValueAtTime(0.32, peak);
    wGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    whoosh.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(panner);
    whoosh.start(t);
    whoosh.stop(t + dur + 0.02);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 3. LIGHTSABER CLASH (Electric crackle + metallic FM clang + locked buzz)
  // ---------------------------------------------------------------------------
  private synthSaberClash(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 1.3;

    // Electric white noise impact flash
    const flash = reg(ctx.createBufferSource());
    flash.buffer = this.noiseBuffer;
    const flashFilter = ctx.createBiquadFilter();
    flashFilter.type = 'bandpass';
    flashFilter.frequency.setValueAtTime(3200, t);
    flashFilter.frequency.exponentialRampToValueAtTime(520, t + 0.55);
    flashFilter.Q.value = 1.2;

    const flashGain = ctx.createGain();
    flashGain.gain.setValueAtTime(1.0, t);
    flashGain.gain.exponentialRampToValueAtTime(0.14, t + 0.2);
    flashGain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);

    flash.connect(flashFilter);
    flashFilter.connect(flashGain);
    flashGain.connect(dest);
    flash.start(t);
    flash.stop(t + 0.9);

    // Rapid crackle bursts
    for (let i = 0; i < 6; i++) {
      const ct = t + 0.04 + i * 0.075 + Math.random() * 0.03;
      const spark = reg(ctx.createBufferSource());
      spark.buffer = this.noiseBuffer;
      const sFilter = ctx.createBiquadFilter();
      sFilter.type = 'highpass';
      sFilter.frequency.value = 2600 + Math.random() * 2400;
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.45 * (1 - i * 0.12), ct);
      sGain.gain.exponentialRampToValueAtTime(0.001, ct + 0.045);
      spark.connect(sFilter);
      sFilter.connect(sGain);
      sGain.connect(dest);
      spark.start(ct, Math.random() * 1.5, 0.05);
    }

    // Metallic FM plasma clang
    const carrier = reg(ctx.createOscillator());
    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(460, t);
    carrier.frequency.exponentialRampToValueAtTime(180, t + 0.45);

    const mod = reg(ctx.createOscillator());
    mod.type = 'square';
    mod.frequency.setValueAtTime(1230, t);
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(950, t);
    modGain.gain.exponentialRampToValueAtTime(40, t + 0.45);

    const clangGain = ctx.createGain();
    clangGain.gain.setValueAtTime(0.55, t);
    clangGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(clangGain);
    clangGain.connect(dest);
    carrier.start(t);
    mod.start(t);
    carrier.stop(t + 0.52);
    mod.stop(t + 0.52);

    // Aggressive buzzing blade-lock hum
    const lockOsc = reg(ctx.createOscillator());
    lockOsc.type = 'sawtooth';
    lockOsc.frequency.setValueAtTime(106, t);
    const lockOsc2 = reg(ctx.createOscillator());
    lockOsc2.type = 'sawtooth';
    lockOsc2.frequency.setValueAtTime(119, t);

    const tremLfo = reg(ctx.createOscillator());
    tremLfo.frequency.value = 34;
    const tremDepth = ctx.createGain();
    tremDepth.gain.value = 0.25;

    const lockFilter = ctx.createBiquadFilter();
    lockFilter.type = 'lowpass';
    lockFilter.frequency.setValueAtTime(1400, t);
    lockFilter.frequency.exponentialRampToValueAtTime(450, t + dur);

    const lockGain = ctx.createGain();
    lockGain.gain.setValueAtTime(0.55, t);
    lockGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    tremLfo.connect(tremDepth);
    tremDepth.connect(lockGain.gain);
    lockOsc.connect(lockFilter);
    lockOsc2.connect(lockFilter);
    lockFilter.connect(lockGain);
    lockGain.connect(dest);

    lockOsc.start(t);
    lockOsc2.start(t);
    tremLfo.start(t);
    lockOsc.stop(t + dur + 0.02);
    lockOsc2.stop(t + dur + 0.02);
    tremLfo.stop(t + dur + 0.02);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 4. LIGHTSABER POWER OFF (Descending plasma retraction)
  // ---------------------------------------------------------------------------
  private synthSaberOff(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 0.88;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, t);
    filter.frequency.exponentialRampToValueAtTime(95, t + dur);
    filter.Q.value = 3.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.62, t);
    gain.gain.setValueAtTime(0.52, t + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const osc1 = reg(ctx.createOscillator());
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(98, t);
    osc1.frequency.exponentialRampToValueAtTime(26, t + dur);

    const osc2 = reg(ctx.createOscillator());
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(102, t);
    osc2.frequency.exponentialRampToValueAtTime(29, t + dur);

    osc1.connect(shaper);
    osc2.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);

    // Retract hiss
    const hiss = reg(ctx.createBufferSource());
    hiss.buffer = this.noiseBuffer;
    const hf = ctx.createBiquadFilter();
    hf.type = 'bandpass';
    hf.frequency.setValueAtTime(2400, t);
    hf.frequency.exponentialRampToValueAtTime(260, t + 0.65);
    hf.Q.value = 1.8;

    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.35, t);
    hg.gain.exponentialRampToValueAtTime(0.001, t + 0.7);

    hiss.connect(hf);
    hf.connect(hg);
    hg.connect(dest);
    hiss.start(t);
    hiss.stop(t + 0.72);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 5. DARTH VADER BREATHING (2 full iconic scuba-regulator inhale/exhale cycles)
  // ---------------------------------------------------------------------------
  private synthVaderBreath(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const cycleDur = 1.92;
    const cycles = 2;

    for (let c = 0; c < cycles; c++) {
      const start = t + c * cycleDur;

      // --- INHALE (0.00s -> 0.74s): Sharp hollow metallic tube draw ---
      const inStart = start;
      const inDur = 0.74;

      const inNoise = reg(ctx.createBufferSource());
      inNoise.buffer = this.noiseBuffer;

      // Resonator 1: Scuba valve hollow pipe (630Hz)
      const inBp1 = ctx.createBiquadFilter();
      inBp1.type = 'bandpass';
      inBp1.frequency.setValueAtTime(590, inStart);
      inBp1.frequency.linearRampToValueAtTime(670, inStart + inDur);
      inBp1.Q.value = 7.5;

      // Resonator 2: Harsh mechanical rasp (1920Hz)
      const inBp2 = ctx.createBiquadFilter();
      inBp2.type = 'bandpass';
      inBp2.frequency.setValueAtTime(1820, inStart);
      inBp2.frequency.linearRampToValueAtTime(2150, inStart + inDur);
      inBp2.Q.value = 5.0;

      // Resonator 3: Deep mask chest cavity (240Hz)
      const inBp3 = ctx.createBiquadFilter();
      inBp3.type = 'bandpass';
      inBp3.frequency.value = 240;
      inBp3.Q.value = 4.0;

      const inGain = ctx.createGain();
      inGain.gain.setValueAtTime(0.001, inStart);
      inGain.gain.linearRampToValueAtTime(0.95, inStart + 0.14);
      inGain.gain.setValueAtTime(0.9, inStart + inDur - 0.08);
      inGain.gain.linearRampToValueAtTime(0.001, inStart + inDur);

      inNoise.connect(inBp1);
      inNoise.connect(inBp2);
      inNoise.connect(inBp3);

      const inSum = ctx.createGain();
      inSum.gain.value = 1.15;
      inBp1.connect(inSum);
      inBp2.connect(inSum);
      inBp3.connect(inSum);
      inSum.connect(inGain);
      inGain.connect(dest);

      inNoise.start(inStart, c * 0.5, inDur + 0.04);

      // Subtle mechanical respirator tone during inhale
      const valveOsc = reg(ctx.createOscillator());
      valveOsc.type = 'triangle';
      valveOsc.frequency.setValueAtTime(165, inStart);
      valveOsc.frequency.linearRampToValueAtTime(192, inStart + inDur);
      const valveGain = ctx.createGain();
      valveGain.gain.setValueAtTime(0.001, inStart);
      valveGain.gain.linearRampToValueAtTime(0.075, inStart + 0.15);
      valveGain.gain.linearRampToValueAtTime(0.001, inStart + inDur);
      valveOsc.connect(valveGain);
      valveGain.connect(dest);
      valveOsc.start(inStart);
      valveOsc.stop(inStart + inDur + 0.02);

      // --- EXHALE (0.94s -> 1.84s): Lower, darker, heavier sinister release ---
      const exStart = start + 0.94;
      const exDur = 0.88;

      const exNoise = reg(ctx.createBufferSource());
      exNoise.buffer = this.pinkNoiseBuffer;

      const exBp1 = ctx.createBiquadFilter();
      exBp1.type = 'bandpass';
      exBp1.frequency.setValueAtTime(480, exStart);
      exBp1.frequency.linearRampToValueAtTime(380, exStart + exDur);
      exBp1.Q.value = 6.5;

      const exBp2 = ctx.createBiquadFilter();
      exBp2.type = 'bandpass';
      exBp2.frequency.setValueAtTime(1320, exStart);
      exBp2.frequency.linearRampToValueAtTime(980, exStart + exDur);
      exBp2.Q.value = 4.2;

      const exLow = ctx.createBiquadFilter();
      exLow.type = 'bandpass';
      exLow.frequency.value = 180;
      exLow.Q.value = 3.0;

      const exGain = ctx.createGain();
      exGain.gain.setValueAtTime(0.001, exStart);
      exGain.gain.linearRampToValueAtTime(1.05, exStart + 0.12);
      exGain.gain.setValueAtTime(0.88, exStart + exDur * 0.65);
      exGain.gain.exponentialRampToValueAtTime(0.001, exStart + exDur);

      const exSum = ctx.createGain();
      exSum.gain.value = 1.25;
      exNoise.connect(exBp1);
      exNoise.connect(exBp2);
      exNoise.connect(exLow);
      exBp1.connect(exSum);
      exBp2.connect(exSum);
      exLow.connect(exSum);
      exSum.connect(exGain);
      exGain.connect(dest);

      exNoise.start(exStart, 0.2 + c * 0.4, exDur + 0.05);
    }

    return cycles * cycleDur;
  }

  // ---------------------------------------------------------------------------
  // 6. CHEWBACCA ROAR (Formant-filtered vocal cord synth + throaty Wookiee rasp)
  // ---------------------------------------------------------------------------
  private synthChewbaccaRoar(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 1.85;
    const pitchShift = 0.92 + Math.random() * 0.18;

    // Vocal cord source: two rich sawtooth oscillators slightly detuned
    const cord1 = reg(ctx.createOscillator());
    cord1.type = 'sawtooth';
    const cord2 = reg(ctx.createOscillator());
    cord2.type = 'sawtooth';

    // Iconic Chewbacca melodic pitch arc: low growl -> emotional wail -> trembling drop
    const points: Array<[number, number]> = [
      [0.0, 108],
      [0.24, 155],
      [0.52, 290],
      [0.78, 335],
      [1.05, 250],
      [1.38, 175],
      [1.85, 118],
    ];

    cord1.frequency.setValueAtTime(points[0][1] * pitchShift, t);
    cord2.frequency.setValueAtTime(points[0][1] * pitchShift * 1.018, t);
    for (let i = 1; i < points.length; i++) {
      const [offset, freq] = points[i];
      cord1.frequency.linearRampToValueAtTime(freq * pitchShift, t + offset);
      cord2.frequency.linearRampToValueAtTime(freq * pitchShift * 1.018, t + offset);
    }

    // Throaty guttural growl flutter (42Hz rough FM + AM modulation!)
    const raspLfo = reg(ctx.createOscillator());
    raspLfo.type = 'triangle';
    raspLfo.frequency.setValueAtTime(34, t);
    raspLfo.frequency.linearRampToValueAtTime(48, t + 0.7);
    raspLfo.frequency.linearRampToValueAtTime(28, t + dur);

    const raspFmGain = ctx.createGain();
    raspFmGain.gain.setValueAtTime(22, t);
    raspFmGain.gain.linearRampToValueAtTime(36, t + 0.65);
    raspFmGain.gain.linearRampToValueAtTime(16, t + dur);

    raspLfo.connect(raspFmGain);
    raspFmGain.connect(cord1.frequency);
    raspFmGain.connect(cord2.frequency);

    // Secondary emotional vocal vibrato (6.5Hz)
    const vibLfo = reg(ctx.createOscillator());
    vibLfo.frequency.value = 6.5;
    const vibGain = ctx.createGain();
    vibGain.gain.value = 11;
    vibLfo.connect(vibGain);
    vibGain.connect(cord1.frequency);

    // Mix cords + subtle breath noise into warm distortion -> 3 vocal tract formants
    const preMix = ctx.createGain();
    preMix.gain.value = 0.55;

    const breath = reg(ctx.createBufferSource());
    breath.buffer = this.pinkNoiseBuffer;
    const breathGain = ctx.createGain();
    breathGain.gain.value = 0.25;
    breath.connect(breathGain);
    breathGain.connect(preMix);

    cord1.connect(preMix);
    cord2.connect(preMix);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;
    preMix.connect(shaper);

    // Parallel vocal formants ("RRR-AAA-OOOH-UURRR")
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(360, t);
    f1.frequency.linearRampToValueAtTime(640, t + 0.65);
    f1.frequency.linearRampToValueAtTime(380, t + dur);
    f1.Q.value = 3.8;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(840, t);
    f2.frequency.linearRampToValueAtTime(1250, t + 0.72);
    f2.frequency.linearRampToValueAtTime(720, t + dur);
    f2.Q.value = 4.2;

    const f3 = ctx.createBiquadFilter();
    f3.type = 'bandpass';
    f3.frequency.setValueAtTime(2150, t);
    f3.frequency.linearRampToValueAtTime(2550, t + 0.75);
    f3.frequency.linearRampToValueAtTime(1800, t + dur);
    f3.Q.value = 5.0;

    const f1g = ctx.createGain();
    f1g.gain.value = 1.3;
    const f2g = ctx.createGain();
    f2g.gain.value = 0.95;
    const f3g = ctx.createGain();
    f3g.gain.value = 0.42;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.85, t + 0.16);
    env.gain.linearRampToValueAtTime(1.05, t + 0.72);
    env.gain.linearRampToValueAtTime(0.75, t + 1.35);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    shaper.connect(f1);
    shaper.connect(f2);
    shaper.connect(f3);
    f1.connect(f1g);
    f2.connect(f2g);
    f3.connect(f3g);
    f1g.connect(env);
    f2g.connect(env);
    f3g.connect(env);
    env.connect(dest);

    cord1.start(t);
    cord2.start(t);
    raspLfo.start(t);
    vibLfo.start(t);
    breath.start(t, 0, dur + 0.05);

    cord1.stop(t + dur + 0.02);
    cord2.stop(t + dur + 0.02);
    raspLfo.stop(t + dur + 0.02);
    vibLfo.stop(t + dur + 0.02);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 7. LASER BLASTER (Classic Ben Burtt spring-wire laser pew with slap echoes)
  // ---------------------------------------------------------------------------
  private synthBlasterPew(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 0.48;
    const jitter = 0.9 + Math.random() * 0.24;

    const makeBolt = (start: number, amp: number, pitchMul: number) => {
      const osc = reg(ctx.createOscillator());
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(2800 * pitchMul, start);
      osc.frequency.exponentialRampToValueAtTime(175 * pitchMul, start + 0.18);

      // Metallic guy-wire FM harmonic
      const fm = reg(ctx.createOscillator());
      fm.type = 'sine';
      fm.frequency.setValueAtTime(720 * pitchMul, start);
      const fmGain = ctx.createGain();
      fmGain.gain.setValueAtTime(680, start);
      fmGain.gain.exponentialRampToValueAtTime(15, start + 0.16);
      fm.connect(fmGain);
      fmGain.connect(osc.frequency);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200 * pitchMul, start);
      bp.frequency.exponentialRampToValueAtTime(320, start + 0.19);
      bp.Q.value = 2.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(amp, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.22);

      osc.connect(bp);
      bp.connect(g);
      g.connect(dest);

      osc.start(start);
      fm.start(start);
      osc.stop(start + 0.23);
      fm.stop(start + 0.23);
    };

    // Main laser bolt + 2 crisp metallic spring echoes
    makeBolt(t, 0.95, jitter);
    makeBolt(t + 0.042, 0.32, jitter * 1.06);
    makeBolt(t + 0.095, 0.14, jitter * 0.96);

    // Sharp muzzle pop transient
    const pop = reg(ctx.createBufferSource());
    pop.buffer = this.noiseBuffer;
    const popFilter = ctx.createBiquadFilter();
    popFilter.type = 'highpass';
    popFilter.frequency.value = 1800;
    const popGain = ctx.createGain();
    popGain.gain.setValueAtTime(0.75, t);
    popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    pop.connect(popFilter);
    popFilter.connect(popGain);
    popGain.connect(dest);
    pop.start(t, 0, 0.045);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 8. HEAVY TURBOLASER (Twin Star Destroyer / AT-AT deep cannons)
  // ---------------------------------------------------------------------------
  private synthTurbolaser(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 1.22;

    const fireCannon = (start: number, pitchScale: number) => {
      // Heavy descending plasma beam
      const osc = reg(ctx.createOscillator());
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1150 * pitchScale, start);
      osc.frequency.exponentialRampToValueAtTime(68, start + 0.34);

      const sub = reg(ctx.createOscillator());
      sub.type = 'sine';
      sub.frequency.setValueAtTime(190, start);
      sub.frequency.exponentialRampToValueAtTime(36, start + 0.42);

      const shaper = ctx.createWaveShaper();
      shaper.curve = this.hardClipCurve;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400, start);
      lp.frequency.exponentialRampToValueAtTime(220, start + 0.42);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.85, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.5);

      osc.connect(shaper);
      shaper.connect(lp);
      sub.connect(lp);
      lp.connect(g);
      g.connect(dest);

      osc.start(start);
      sub.start(start);
      osc.stop(start + 0.52);
      sub.stop(start + 0.52);

      // Explosion rumble tail
      const boom = reg(ctx.createBufferSource());
      boom.buffer = this.pinkNoiseBuffer;
      const bf = ctx.createBiquadFilter();
      bf.type = 'lowpass';
      bf.frequency.setValueAtTime(900, start);
      bf.frequency.exponentialRampToValueAtTime(110, start + 0.65);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.7, start);
      bg.gain.exponentialRampToValueAtTime(0.001, start + 0.68);
      boom.connect(bf);
      bf.connect(bg);
      bg.connect(dest);
      boom.start(start, 0.1, 0.7);
    };

    fireCannon(t, 1.0);
    fireCannon(t + 0.24, 0.88);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 9. X-WING FLYBY (Quad-turbine Rebel starfighter jet roar with Doppler pan)
  // ---------------------------------------------------------------------------
  private synthXWingFlyby(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 2.15;
    const pass = t + 0.88;

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(-0.9, t);
    panner.pan.linearRampToValueAtTime(0.9, t + dur);
    panner.connect(dest);

    // Roaring jet exhaust (pink noise through sweeping bandpass)
    const jet = reg(ctx.createBufferSource());
    jet.buffer = this.pinkNoiseBuffer;

    const jetFilter = ctx.createBiquadFilter();
    jetFilter.type = 'bandpass';
    jetFilter.frequency.setValueAtTime(420, t);
    jetFilter.frequency.exponentialRampToValueAtTime(1950, pass);
    jetFilter.frequency.exponentialRampToValueAtTime(260, t + dur);
    jetFilter.Q.value = 1.6;

    const jetGain = ctx.createGain();
    jetGain.gain.setValueAtTime(0.001, t);
    jetGain.gain.exponentialRampToValueAtTime(0.95, pass);
    jetGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    jet.connect(jetFilter);
    jetFilter.connect(jetGain);
    jetGain.connect(panner);
    jet.start(t, 0, dur + 0.05);

    // Harmonized quad-turbine whine (3 slightly detuned oscillators for richness)
    const turbineBus = ctx.createGain();
    turbineBus.gain.setValueAtTime(0.001, t);
    turbineBus.gain.exponentialRampToValueAtTime(0.36, pass);
    turbineBus.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const tFilter = ctx.createBiquadFilter();
    tFilter.type = 'bandpass';
    tFilter.frequency.setValueAtTime(700, t);
    tFilter.frequency.exponentialRampToValueAtTime(1600, pass);
    tFilter.frequency.exponentialRampToValueAtTime(340, t + dur);
    tFilter.Q.value = 2.8;

    const ratios = [1.0, 1.498, 2.01];
    for (const r of ratios) {
      const osc = reg(ctx.createOscillator());
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(265 * r, t);
      osc.frequency.exponentialRampToValueAtTime(420 * r, pass);
      osc.frequency.exponentialRampToValueAtTime(185 * r, t + dur);
      osc.connect(tFilter);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    tFilter.connect(turbineBus);
    turbineBus.connect(panner);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 10. TIE FIGHTER SCREAM (Twin-ion elephant-brass Doppler shriek!)
  // ---------------------------------------------------------------------------
  private synthTieFighter(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 2.05;
    const peak = t + 0.78;

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(0.92, t);
    panner.pan.linearRampToValueAtTime(-0.92, t + dur);
    panner.connect(dest);

    // Twin closely detuned sawtooth oscillators creating harsh beating ion howl
    const osc1 = reg(ctx.createOscillator());
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(390, t);
    osc1.frequency.exponentialRampToValueAtTime(610, peak);
    osc1.frequency.exponentialRampToValueAtTime(215, t + dur);

    const osc2 = reg(ctx.createOscillator());
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(408, t);
    osc2.frequency.exponentialRampToValueAtTime(634, peak);
    osc2.frequency.exponentialRampToValueAtTime(226, t + dur);

    // Slight harsh shriek FM flutter
    const lfo = reg(ctx.createOscillator());
    lfo.frequency.value = 19;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 14;
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.hardClipCurve;

    osc1.connect(shaper);
    osc2.connect(shaper);

    // Dual elephant-horn formant filters
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(1050, t);
    bp1.frequency.exponentialRampToValueAtTime(1650, peak);
    bp1.frequency.exponentialRampToValueAtTime(580, t + dur);
    bp1.Q.value = 4.8;

    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.setValueAtTime(2200, t);
    bp2.frequency.exponentialRampToValueAtTime(3250, peak);
    bp2.frequency.exponentialRampToValueAtTime(1100, t + dur);
    bp2.Q.value = 4.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.exponentialRampToValueAtTime(0.75, peak);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    shaper.connect(bp1);
    shaper.connect(bp2);
    bp1.connect(env);
    bp2.connect(env);
    env.connect(panner);

    osc1.start(t);
    osc2.start(t);
    lfo.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
    lfo.stop(t + dur + 0.02);

    // Wet-pavement rushing high-frequency hiss
    const rush = reg(ctx.createBufferSource());
    rush.buffer = this.noiseBuffer;
    const rf = ctx.createBiquadFilter();
    rf.type = 'bandpass';
    rf.frequency.setValueAtTime(2400, t);
    rf.frequency.exponentialRampToValueAtTime(4200, peak);
    rf.frequency.exponentialRampToValueAtTime(950, t + dur);
    rf.Q.value = 1.5;

    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, t);
    rg.gain.exponentialRampToValueAtTime(0.35, peak);
    rg.gain.exponentialRampToValueAtTime(0.001, t + dur);

    rush.connect(rf);
    rf.connect(rg);
    rg.connect(panner);
    rush.start(t, 0.3, dur + 0.04);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 11. HYPERDRIVE JUMP (Rising turbine charge -> Lightspeed warp boom)
  // ---------------------------------------------------------------------------
  private synthHyperdriveJump(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 2.25;
    const jumpTime = t + 1.18;

    // Rising hyperdrive turbine oscillators
    const osc1 = reg(ctx.createOscillator());
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(95, t);
    osc1.frequency.exponentialRampToValueAtTime(1420, jumpTime);
    osc1.frequency.exponentialRampToValueAtTime(65, t + dur);

    const osc2 = reg(ctx.createOscillator());
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(142, t);
    osc2.frequency.exponentialRampToValueAtTime(2150, jumpTime);
    osc2.frequency.exponentialRampToValueAtTime(95, t + dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, t);
    filter.frequency.exponentialRampToValueAtTime(5200, jumpTime);
    filter.frequency.exponentialRampToValueAtTime(220, t + dur);
    filter.Q.value = 3.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.exponentialRampToValueAtTime(0.75, jumpTime);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);

    // Warp boom impact at jumpTime
    const boomSub = reg(ctx.createOscillator());
    boomSub.type = 'sine';
    boomSub.frequency.setValueAtTime(160, jumpTime);
    boomSub.frequency.exponentialRampToValueAtTime(32, jumpTime + 0.85);
    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.001, jumpTime - 0.01);
    boomGain.gain.linearRampToValueAtTime(0.95, jumpTime + 0.02);
    boomGain.gain.exponentialRampToValueAtTime(0.001, jumpTime + 0.92);
    boomSub.connect(boomGain);
    boomGain.connect(dest);
    boomSub.start(jumpTime - 0.01);
    boomSub.stop(jumpTime + 0.95);

    // Starlight streak whoosh
    const streak = reg(ctx.createBufferSource());
    streak.buffer = this.noiseBuffer;
    const sf = ctx.createBiquadFilter();
    sf.type = 'bandpass';
    sf.frequency.setValueAtTime(3800, jumpTime);
    sf.frequency.exponentialRampToValueAtTime(420, t + dur);
    sf.Q.value = 1.4;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, jumpTime - 0.02);
    sg.gain.linearRampToValueAtTime(0.65, jumpTime + 0.04);
    sg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    streak.connect(sf);
    sf.connect(sg);
    sg.connect(dest);
    streak.start(jumpTime - 0.02, 0.4, dur - 1.1);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 12. HYPERDRIVE FAILURE (Comedy Millennium Falcon sputter & sad wind-down)
  // ---------------------------------------------------------------------------
  private synthHyperdriveFail(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 2.05;

    const osc = reg(ctx.createOscillator());
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.45);
    // Sputter drops!
    osc.frequency.setValueAtTime(340, t + 0.52);
    osc.frequency.exponentialRampToValueAtTime(170, t + 0.85);
    osc.frequency.setValueAtTime(210, t + 0.92);
    osc.frequency.exponentialRampToValueAtTime(92, t + 1.32);
    osc.frequency.exponentialRampToValueAtTime(34, t + dur);

    const whine = reg(ctx.createOscillator());
    whine.type = 'sine';
    whine.frequency.setValueAtTime(230, t);
    whine.frequency.exponentialRampToValueAtTime(840, t + 0.45);
    whine.frequency.exponentialRampToValueAtTime(110, t + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, t);
    lp.frequency.linearRampToValueAtTime(1600, t + 0.45);
    lp.frequency.exponentialRampToValueAtTime(180, t + dur);
    lp.Q.value = 3.5;

    // Stuttering power-loss amplitude envelope
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.65, t + 0.44);
    g.gain.linearRampToValueAtTime(0.08, t + 0.52);
    g.gain.linearRampToValueAtTime(0.55, t + 0.58);
    g.gain.linearRampToValueAtTime(0.06, t + 0.86);
    g.gain.linearRampToValueAtTime(0.45, t + 0.94);
    g.gain.linearRampToValueAtTime(0.08, t + 1.25);
    g.gain.linearRampToValueAtTime(0.32, t + 1.32);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(lp);
    whine.connect(lp);
    lp.connect(g);
    g.connect(dest);

    osc.start(t);
    whine.start(t);
    osc.stop(t + dur + 0.02);
    whine.stop(t + dur + 0.02);

    // Mechanical clunks during sputter
    const clunks = [0.51, 0.88, 1.28];
    for (const c of clunks) {
      const clunk = reg(ctx.createOscillator());
      clunk.type = 'square';
      clunk.frequency.setValueAtTime(160, t + c);
      clunk.frequency.exponentialRampToValueAtTime(48, t + c + 0.06);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.42, t + c);
      cg.gain.exponentialRampToValueAtTime(0.001, t + c + 0.07);
      clunk.connect(cg);
      cg.connect(dest);
      clunk.start(t + c);
      clunk.stop(t + c + 0.08);
    }

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 13. R2-D2 HAPPY BEEPS (Expressive randomized astromech chirps & warbles)
  // ---------------------------------------------------------------------------
  private synthR2D2Happy(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    let cursor = t;
    const syllables = 6;

    for (let i = 0; i < syllables; i++) {
      const sylDur = 0.08 + Math.random() * 0.14;
      const startFreq = 900 + Math.random() * 2100;
      const endFreq = 750 + Math.random() * 2600;
      const isTrill = Math.random() > 0.45;

      const osc = reg(ctx.createOscillator());
      osc.type = Math.random() > 0.35 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(startFreq, cursor);

      if (Math.random() > 0.4) {
        const midFreq = 1100 + Math.random() * 2400;
        osc.frequency.exponentialRampToValueAtTime(midFreq, cursor + sylDur * 0.48);
        osc.frequency.exponentialRampToValueAtTime(endFreq, cursor + sylDur);
      } else {
        osc.frequency.exponentialRampToValueAtTime(endFreq, cursor + sylDur);
      }

      if (isTrill) {
        const lfo = reg(ctx.createOscillator());
        lfo.frequency.value = 24 + Math.random() * 22;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 180 + Math.random() * 260;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(cursor);
        lfo.stop(cursor + sylDur + 0.02);
      }

      // Subtle robotic metallic ring harmonic
      const harm = reg(ctx.createOscillator());
      harm.type = 'sine';
      harm.frequency.setValueAtTime(startFreq * 2.02, cursor);
      harm.frequency.exponentialRampToValueAtTime(endFreq * 2.02, cursor + sylDur);
      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.12;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, cursor);
      env.gain.linearRampToValueAtTime(0.62, cursor + 0.012);
      env.gain.setValueAtTime(0.55, cursor + sylDur - 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, cursor + sylDur);

      osc.connect(env);
      harm.connect(harmGain);
      harmGain.connect(env);
      env.connect(dest);

      osc.start(cursor);
      harm.start(cursor);
      osc.stop(cursor + sylDur + 0.02);
      harm.stop(cursor + sylDur + 0.02);

      cursor += sylDur + 0.03 + Math.random() * 0.055;
    }

    return Math.max(1.2, cursor - t + 0.12);
  }

  // ---------------------------------------------------------------------------
  // 14. R2-D2 SCREAM (Iconic startled "WAAA-OOO-EEE-OOOW!" panic whistle)
  // ---------------------------------------------------------------------------
  private synthR2D2Scream(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 1.52;

    const osc = reg(ctx.createOscillator());
    osc.type = 'sine';

    // Classic startled R2 contour: whip up -> frantic wavering slide down
    osc.frequency.setValueAtTime(1050, t);
    osc.frequency.exponentialRampToValueAtTime(3250, t + 0.16);
    osc.frequency.exponentialRampToValueAtTime(2150, t + 0.42);
    osc.frequency.exponentialRampToValueAtTime(2650, t + 0.56);
    osc.frequency.exponentialRampToValueAtTime(1450, t + 0.92);
    osc.frequency.exponentialRampToValueAtTime(1750, t + 1.06);
    osc.frequency.exponentialRampToValueAtTime(640, t + dur);

    // Fast panic FM vibrato
    const vib = reg(ctx.createOscillator());
    vib.type = 'sine';
    vib.frequency.setValueAtTime(28, t);
    vib.frequency.linearRampToValueAtTime(42, t + 0.4);
    vib.frequency.linearRampToValueAtTime(22, t + dur);
    const vibDepth = ctx.createGain();
    vibDepth.gain.setValueAtTime(120, t);
    vibDepth.gain.linearRampToValueAtTime(310, t + 0.35);
    vibDepth.gain.linearRampToValueAtTime(140, t + dur);

    vib.connect(vibDepth);
    vibDepth.connect(osc.frequency);

    // Gentle second harmonic for bright whistle presence
    const overtone = reg(ctx.createOscillator());
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(2100, t);
    overtone.frequency.exponentialRampToValueAtTime(6500, t + 0.16);
    overtone.frequency.exponentialRampToValueAtTime(1280, t + dur);
    const ovGain = ctx.createGain();
    ovGain.gain.value = 0.14;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.75, t + 0.04);
    env.gain.setValueAtTime(0.72, t + dur - 0.28);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(env);
    overtone.connect(ovGain);
    ovGain.connect(env);
    env.connect(dest);

    osc.start(t);
    vib.start(t);
    overtone.start(t);
    osc.stop(t + dur + 0.02);
    vib.stop(t + dur + 0.02);
    overtone.stop(t + dur + 0.02);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 15. C-3PO DROID CHATTER (Brassy protocol vocoder cadence + servo whirs)
  // ---------------------------------------------------------------------------
  private synthC3POChatter(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 1.72;

    // Opening golden-arm hydraulic servo whir
    const servo = reg(ctx.createOscillator());
    servo.type = 'triangle';
    servo.frequency.setValueAtTime(420, t);
    servo.frequency.exponentialRampToValueAtTime(195, t + 0.18);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.28, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    servo.connect(sGain);
    sGain.connect(dest);
    servo.start(t);
    servo.stop(t + 0.21);

    // Fussy 6-syllable British-cadence metallic protocol vocoder ("Oh dear, oh my!")
    const syllables: Array<{
      at: number;
      len: number;
      f0Start: number;
      f0End: number;
      v1: number;
      v2: number;
    }> = [
      { at: 0.2, len: 0.16, f0Start: 245, f0End: 290, v1: 520, v2: 1150 },
      { at: 0.39, len: 0.2, f0Start: 270, f0End: 205, v1: 360, v2: 2150 },
      { at: 0.65, len: 0.14, f0Start: 225, f0End: 255, v1: 680, v2: 1450 },
      { at: 0.82, len: 0.18, f0Start: 265, f0End: 235, v1: 480, v2: 1850 },
      { at: 1.04, len: 0.15, f0Start: 295, f0End: 260, v1: 610, v2: 1280 },
      { at: 1.22, len: 0.28, f0Start: 255, f0End: 170, v1: 420, v2: 1750 },
    ];

    const pitchJitter = 0.95 + Math.random() * 0.1;

    for (const s of syllables) {
      const st = t + s.at;
      const carrier = reg(ctx.createOscillator());
      carrier.type = 'sawtooth';
      carrier.frequency.setValueAtTime(s.f0Start * pitchJitter, st);
      carrier.frequency.linearRampToValueAtTime(s.f0End * pitchJitter, st + s.len);

      // Subtle metallic vocoder ring-mod shimmer
      const ring = reg(ctx.createOscillator());
      ring.type = 'sine';
      ring.frequency.value = 58;
      const ringDepth = ctx.createGain();
      ringDepth.gain.value = 12;
      ring.connect(ringDepth);
      ringDepth.connect(carrier.frequency);

      // Two vowel formants + brassy nasal presence peak
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = s.v1;
      bp1.Q.value = 5.5;

      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = s.v2;
      bp2.Q.value = 6.5;

      const nasal = ctx.createBiquadFilter();
      nasal.type = 'bandpass';
      nasal.frequency.value = 2850;
      nasal.Q.value = 7.5;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.85, st + 0.025);
      g.gain.setValueAtTime(0.72, st + s.len - 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, st + s.len);

      carrier.connect(bp1);
      carrier.connect(bp2);
      carrier.connect(nasal);
      bp1.connect(g);
      bp2.connect(g);
      nasal.connect(g);
      g.connect(dest);

      carrier.start(st);
      ring.start(st);
      carrier.stop(st + s.len + 0.02);
      ring.stop(st + s.len + 0.02);
    }

    // Closing servo beep
    const endBeep = reg(ctx.createOscillator());
    endBeep.type = 'triangle';
    endBeep.frequency.setValueAtTime(310, t + 1.52);
    endBeep.frequency.exponentialRampToValueAtTime(520, t + 1.66);
    const ebGain = ctx.createGain();
    ebGain.gain.setValueAtTime(0.2, t + 1.52);
    ebGain.gain.exponentialRampToValueAtTime(0.001, t + 1.68);
    endBeep.connect(ebGain);
    ebGain.connect(dest);
    endBeep.start(t + 1.52);
    endBeep.stop(t + 1.69);

    return dur;
  }

  // ---------------------------------------------------------------------------
  // 16. SEISMIC CHARGE / THERMAL DETONATOR (Armed beeps -> Pause -> BWOOOOM!)
  // ---------------------------------------------------------------------------
  private synthThermalDetonator(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    reg: <T extends AudioScheduledSourceNode>(n: T) => T,
  ): number {
    const dur = 2.5;

    // 3 rapid armed countdown metallic chirps
    const beeps = [0.0, 0.22, 0.44];
    for (let i = 0; i < beeps.length; i++) {
      const bt = t + beeps[i];
      const b = reg(ctx.createOscillator());
      b.type = 'triangle';
      const baseF = 1150 + i * 240;
      b.frequency.setValueAtTime(baseF, bt);
      b.frequency.setValueAtTime(baseF * 1.18, bt + 0.05);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.42, bt);
      bg.gain.exponentialRampToValueAtTime(0.001, bt + 0.12);
      b.connect(bg);
      bg.connect(dest);
      b.start(bt);
      b.stop(bt + 0.13);
    }

    // Dramatic 0.28s silent vacuum pause, then iconic seismic BWOOOOM!
    const drop = t + 0.84;

    const sub = reg(ctx.createOscillator());
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, drop);
    sub.frequency.exponentialRampToValueAtTime(34, drop + 1.45);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, drop - 0.01);
    subGain.gain.linearRampToValueAtTime(1.0, drop + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(drop - 0.01);
    sub.stop(t + dur + 0.02);

    // Metallic resonant seismic wave chord
    const freqs = [110, 165, 221, 332];
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    const swFilter = ctx.createBiquadFilter();
    swFilter.type = 'bandpass';
    swFilter.frequency.setValueAtTime(1900, drop);
    swFilter.frequency.exponentialRampToValueAtTime(190, t + dur);
    swFilter.Q.value = 4.5;

    const swGain = ctx.createGain();
    swGain.gain.setValueAtTime(0.001, drop - 0.01);
    swGain.gain.linearRampToValueAtTime(0.75, drop + 0.04);
    swGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    for (const f of freqs) {
      const o = reg(ctx.createOscillator());
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, drop);
      o.frequency.exponentialRampToValueAtTime(f * 0.62, t + dur);
      o.connect(shaper);
      o.start(drop - 0.01);
      o.stop(t + dur + 0.02);
    }

    shaper.connect(swFilter);
    swFilter.connect(swGain);
    swGain.connect(dest);

    return dur;
  }

  /**
   * Short retro starship computer confirmation chime so randomizer rolls
   * trigger immediate tactile audio + CRT oscilloscope feedback.
   */
  public playComputerCue(
    tone: 'positive' | 'negative' | 'critical' | 'warning' | 'glancing' | 'deflect',
  ) {
    const ctx = this.ensureContext();
    const t = ctx.currentTime + 0.005;
    const notes: Record<typeof tone, Array<{ f: number; at: number; len: number; type: OscillatorType }>> = {
      positive: [
        { f: 660, at: 0, len: 0.055, type: 'triangle' },
        { f: 990, at: 0.06, len: 0.075, type: 'triangle' },
      ],
      negative: [
        { f: 420, at: 0, len: 0.06, type: 'sawtooth' },
        { f: 260, at: 0.065, len: 0.08, type: 'sawtooth' },
      ],
      critical: [
        { f: 240, at: 0, len: 0.065, type: 'sawtooth' },
        { f: 140, at: 0.07, len: 0.09, type: 'sawtooth' },
      ],
      warning: [
        { f: 520, at: 0, len: 0.055, type: 'triangle' },
        { f: 440, at: 0.06, len: 0.075, type: 'triangle' },
      ],
      glancing: [
        { f: 740, at: 0, len: 0.05, type: 'sine' },
        { f: 620, at: 0.055, len: 0.07, type: 'sine' },
      ],
      deflect: [
        { f: 560, at: 0, len: 0.05, type: 'triangle' },
        { f: 1180, at: 0.055, len: 0.075, type: 'sine' },
      ],
    };

    for (const n of notes[tone]) {
      const osc = ctx.createOscillator();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.f, t + n.at);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t + n.at);
      g.gain.linearRampToValueAtTime(0.24, t + n.at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + n.at + n.len);

      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + n.at);
      osc.stop(t + n.at + n.len + 0.02);
    }
  }

  // ---------------------------------------------------------------------------
  // Buffer & DSP Helpers
  // ---------------------------------------------------------------------------
  private createWhiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buf;
  }

  private createCorridorImpulse(
    ctx: AudioContext,
    duration: number,
    decay: number,
  ): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  private createDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
    const n = 4096;
    const curve = new Float32Array(n);
    const deg = Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }
}

export const soundEngine = new StarWarsSoundEngine();
