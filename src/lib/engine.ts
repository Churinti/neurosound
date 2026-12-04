import { DEFAULT_PARAMS, type AtisParams, type Mode, type NoiseType } from './protocols';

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

  mode: Mode = 'binaural';
  noiseType: NoiseType = 'pink';
  sham: ShamKind = 'off';
  params: AtisParams = { ...DEFAULT_PARAMS };

  get isReady(): boolean {
    return this.ctx !== null && this.node !== null;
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

  /** Schedule a smooth parameter transition. `rampMs` is the time constant. */
  applyParams(params: Partial<AtisParams>, rampMs = 120): void {
    this.params = { ...this.params, ...params };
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
    const ctx = this.ctx;
    const fade = this.node.parameters.get('fadeGain')!;
    const now = ctx.currentTime;
    fade.cancelScheduledValues(now);
    fade.setValueAtTime(fade.value, now);
    fade.linearRampToValueAtTime(0, now + 1.2);

    // Suspend after the fade so the tail is not cut.
    window.setTimeout(() => {
      if (ctx.state === 'running') void ctx.suspend();
    }, 1300);
  }

  /** Live meters, read from the analyser time-domain buffer. */
  readMeters(): { peak: number; rms: number } {
    if (!this.analyser) return { peak: 0, rms: 0 };
    const buf = new Float32Array(this.analyser.fftSize);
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

  readSpectrum(): Float32Array {
    if (!this.analyser) return new Float32Array(0);
    const bins = new Float32Array(this.analyser.frequencyBinCount);
    this.analyser.getFloatFrequencyData(bins);
    return bins;
  }

  get sampleRate(): number {
    return this.ctx?.sampleRate ?? 48000;
  }

  async dispose(): Promise<void> {
    try {
      await this.ctx?.close();
    } catch {
      /* already closed */
    }
    this.ctx = null;
    this.node = null;
    this.analyser = null;
  }
}
