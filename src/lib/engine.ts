import {
  DEFAULT_PARAMS,
  PARAM_RANGES,
  type AtisParams,
  type Mode,
  type NoiseType
} from './protocols';

export const PROCESSOR_URL = `${import.meta.env.BASE_URL}atis-processor.js`;

export const PARAM_KEYS = [
  'carrierFreq',
  'deltaFreq',
  'cfcDepth',
  'cfcFreq',
  'spatialRate',
  'spatialDepth',
  'itdBias',
  'noiseLevel',
  'masterGain'
] as const;

export type ShamKind = 'off' | 'silent' | 'detuned';

export interface EngineStatus {
  playing: boolean;
  limiterActive: boolean;
  peak: number;
  rms: number;
}

/**
 * Thin, framework-agnostic wrapper around the AudioWorklet.
 *
 * Parameter changes are always scheduled with `setTargetAtTime` so the
 * graph never sees a discontinuity, even if the UI emits 60 events/sec.
 */
export class AtisEngine {
  ctx: AudioContext | null = null;
  node: AudioWorkletNode | null = null;
  analyser: AnalyserNode | null = null;

  private fadeTime = 2.0;
  /** Pending `suspend()` scheduled by `stop()`, cancelled by a new `start()`. */
  private suspendTimer: number | null = null;
  /** Invalidates a pending suspend from an older stop/start cycle. */
  private generation = 0;
  /** Reused time-domain buffer for the meters (no per-frame allocation). */
  private meterBuf: Float32Array<ArrayBuffer> | null = null;

  mode: Mode = 'binaural';
  noiseType: NoiseType = 'pink';
  sham: ShamKind = 'off';
  params: AtisParams = { ...DEFAULT_PARAMS };

  get isReady(): boolean {
    return this.ctx !== null && this.node !== null;
  }

  private clearSuspendTimer(): void {
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
  }

  get playing(): boolean {
    return this.ctx?.state === 'running' && (this.node?.parameters.get('fadeGain')?.value ?? 0) > 0.001;
  }

  async init(): Promise<void> {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }

    const Ctor = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) throw new Error('Web Audio API indisponível neste navegador.');
    if (!('audioWorklet' in Ctor.prototype)) {
      throw new Error('AudioWorklet indisponível. Use Chrome, Edge, Firefox ou Safari 14.5+.');
    }

    const ctx: AudioContext = new Ctor({ latencyHint: 'interactive' });
    try {
      await ctx.audioWorklet.addModule(PROCESSOR_URL);

      const node = new AudioWorkletNode(ctx, 'atis-processor', {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        processorOptions: { mode: this.mode, noiseType: this.noiseType, sham: this.sham }
      });

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.75;

      node.connect(analyser);
      analyser.connect(ctx.destination);

      this.ctx = ctx;
      this.node = node;
      this.analyser = analyser;

      node.port.postMessage({ type: 'config', mode: this.mode, noiseType: this.noiseType });
      this.applyParams(this.params, 0);
    } catch (error) {
      // Do not leak a half-initialised AudioContext if the worklet fails.
      try {
        await ctx.close();
      } catch {
        /* already closed */
      }
      throw error;
    }
  }

  setMode(mode: Mode): void {
    this.mode = mode;
    this.node?.port.postMessage({ type: 'config', mode });
  }

  setNoiseType(noiseType: NoiseType): void {
    this.noiseType = noiseType;
    this.node?.port.postMessage({ type: 'config', noiseType });
  }

  /**
   * Experimental control condition.
   * - 'off'      active stimulation
   * - 'silent'   removes the Δf offset (best control for binaural protocols)
   * - 'detuned'  keeps the slow AM but at 0.2 Hz (best control for monaural)
   */
  setSham(sham: ShamKind): void {
    this.sham = sham;
    this.node?.port.postMessage({ type: 'config', sham });
  }

  /**
   * Schedule a smooth parameter transition. `rampMs` is the time constant.
   * Values are clamped to the same ranges advertised by the sliders, so an
   * invalid import cannot drive the DSP outside its designed envelope.
   */
  applyParams(params: Partial<AtisParams>, rampMs = 120): void {
    for (const key of PARAM_KEYS) {
      const incoming = params[key];
      if (incoming === undefined) continue;
      const range = PARAM_RANGES[key];
      const value = Number.isFinite(incoming)
        ? Math.min(range.max, Math.max(range.min, incoming))
        : this.params[key];
      this.params[key] = value;
    }

    if (!this.node || !this.ctx) return;
    const now = this.ctx.currentTime;
    const tau = Math.max(0.005, rampMs / 1000);

    for (const key of PARAM_KEYS) {
      const value = this.params[key];
      const param = this.node.parameters.get(key);
      if (param && Number.isFinite(value)) {
        param.setTargetAtTime(value, now, tau);
      }
    }
  }

  async start(): Promise<void> {
    // A new start always cancels a pending suspend from the previous stop.
    this.clearSuspendTimer();
    this.generation++;
    await this.init();
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') await ctx.resume();

    const fade = this.node!.parameters.get('fadeGain')!;
    const now = ctx.currentTime;
    fade.cancelScheduledValues(now);
    fade.setValueAtTime(Math.max(0.0001, fade.value), now);
    fade.linearRampToValueAtTime(1, now + this.fadeTime);
  }

  async stop(): Promise<void> {
    if (!this.ctx || !this.node) return;
    this.clearSuspendTimer();
    this.generation++;
    const gen = this.generation;
    const ctx = this.ctx;
    const fade = this.node.parameters.get('fadeGain')!;
    const now = ctx.currentTime;
    fade.cancelScheduledValues(now);
    fade.setValueAtTime(fade.value, now);
    fade.linearRampToValueAtTime(0, now + 1.2);

    // Suspend after the fade so the tail is not cut. If a new session starts
    // before this fires, the generation check keeps the context running.
    this.suspendTimer = window.setTimeout(() => {
      this.suspendTimer = null;
      if (gen !== this.generation || this.ctx !== ctx) return;
      if (ctx.state === 'running') {
        void ctx.suspend().catch(() => {
          /* the context may already be closed */
        });
      }
    }, 1300);
  }

  /**
   * Short 440 Hz tone in one ear, used only for the headphone/channel check
   * before a session. It bypasses the worklet and never overlaps a running
   * session.
   */
  async playChannelCheck(side: 'left' | 'right'): Promise<void> {
    if (this.playing) return;
    await this.init();
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended') await ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    const now = ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.value = 440;
    panner.pan.value = side === 'left' ? -1 : 1;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
        panner.disconnect();
      } catch {
        /* nodes may already be disconnected by the browser */
      }
    };
  }

  /** Live meters, read from the analyser time-domain buffer. */
  readMeters(): { peak: number; rms: number } {
    if (!this.analyser) return { peak: 0, rms: 0 };
    if (!this.meterBuf || this.meterBuf.length !== this.analyser.fftSize) {
      this.meterBuf = new Float32Array(this.analyser.fftSize);
    }
    const buf = this.meterBuf;
    this.analyser.getFloatTimeDomainData(buf);
    let peak = 0;
    let sum = 0;
    for (let i = 0; i < buf.length; i++) {
      const a = Math.abs(buf[i]);
      if (a > peak) peak = a;
      sum += buf[i] * buf[i];
    }
    return { peak, rms: Math.sqrt(sum / buf.length) };
  }

  get sampleRate(): number {
    return this.ctx?.sampleRate ?? 48000;
  }

  async dispose(): Promise<void> {
    this.clearSuspendTimer();
    this.generation++;
    try {
      await this.ctx?.close();
    } catch {
      /* already closed */
    }
    this.ctx = null;
    this.node = null;
    this.analyser = null;
    this.meterBuf = null;
  }
}
