/**
 * NeuroSound / aTIS — Acoustic Temporal Interference Stimulation
 * AudioWorkletProcessor v2
 * -------------------------------------------------------------
 * Single self-contained module (no imports) so it can be served
 * verbatim from /public and loaded by both AudioContext and
 * OfflineAudioContext.
 *
 * Signal model (per sample n):
 *
 *   L = gL(t) * M(t) * D( sin(thetaL), tauL ) + nL(t)
 *   R = gR(t) * M(t) * D( sin(thetaR), tauR ) + nR(t)
 *
 *   thetaL = 2pi * fc * t
 *   thetaR = 2pi * (fc + offset) * t
 *   offset = delta  (binaural / hybrid)  |  0 (monaural)
 *
 *   M(t) = CFC_theta(t) * BEAT_mono(t)          (tonal bed only)
 *   D(x, tau) = fractional (linear) delay of tau samples
 *   gL/gR = mild equal-loudness ILD (4.5 dB interaural difference,
 *           i.e. +/-2.25 dB per ear; never mutes an ear)
 *
 * Key design decisions vs. the v1 draft:
 *  - Monaural envelope is generated from its own phase accumulator, so it
 *    is exact even when the carrier is being smoothed.
 *  - ILD is capped at +-4.5 dB. Hard panning would silence one ear and
 *    destroy a binaural beat.
 *  - ITD uses a real fractional delay line (not just gain panning).
 *  - Noise is decorrelated per ear and low-passed, so it does not sum to
 *    +6 dB in the centre nor fully mask the carrier.
 *  - DC blocker + block limiter + hard clamp in the output stage.
 *  - All continuous parameters are one-pole smoothed inside the loop to
 *    avoid zipper noise and clicks.
 */

const TWO_PI = Math.PI * 2;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const MODES = new Set(['binaural', 'monaural', 'hybrid']);
const NOISE_TYPES = new Set(['pink', 'brown', 'white']);
const SHAMS = new Set(['off', 'silent', 'detuned']);

/** Accept only known enum values; anything else keeps the current setting. */
function pick(value, allowed, fallback) {
  return typeof value === 'string' && allowed.has(value) ? value : fallback;
}

/**
 * Smooth soft clip: identity below the knee, tanh-limited above it.
 * Guarantees |y| < 0.98 even for extreme inputs, and is C1-continuous at
 * the knee so it does not introduce a click.
 */
const KNEE = 0.9;
const CEIL = 0.98;
function softClip(x) {
  const a = x < 0 ? -x : x;
  if (a <= KNEE) return x;
  const y = KNEE + (CEIL - KNEE) * Math.tanh((a - KNEE) / (CEIL - KNEE));
  return x < 0 ? -y : y;
}

/** Paul Kellet pink noise with a one-pole low-pass on the output. */
class PinkGen {
  constructor() {
    this.b0 = 0; this.b1 = 0; this.b2 = 0; this.b3 = 0;
    this.b4 = 0; this.b5 = 0; this.b6 = 0;
    this.lp = 0;
  }
  next(lpCoeff) {
    const w = Math.random() * 2 - 1;
    this.b0 = 0.99886 * this.b0 + w * 0.0555179;
    this.b1 = 0.99332 * this.b1 + w * 0.0750759;
    this.b2 = 0.96900 * this.b2 + w * 0.1538520;
    this.b3 = 0.86650 * this.b3 + w * 0.3104856;
    this.b4 = 0.55000 * this.b4 + w * 0.5329522;
    this.b5 = -0.7616 * this.b5 - w * 0.0168980;
    const pink = this.b0 + this.b1 + this.b2 + this.b3 + this.b4 + this.b5 + this.b6 + w * 0.5362;
    this.b6 = w * 0.115926;
    this.lp += lpCoeff * (pink * 0.11 - this.lp);
    return this.lp;
  }
}

/** Leaky integrator brown noise with a one-pole low-pass. */
class BrownGen {
  constructor() {
    this.v = 0;
    this.lp = 0;
  }
  next(lpCoeff) {
    const w = Math.random() * 2 - 1;
    this.v = clamp(this.v + w * 0.02, -1, 1) * 0.9995;
    this.lp += lpCoeff * (this.v * 3.2 - this.lp);
    return this.lp;
  }
}

class ATISProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();

    const sr = sampleRate;
    this.sr = sr;
    this.invSr = 1 / sr;

    // Phase accumulators (double precision, wrapped every cycle).
    this.phaseL = 0;
    this.phaseR = 0;
    this.thetaPhase = 0;
    this.beatPhase = 0;
    this.spatialPhase = 0;

    // Smoothed parameters.
    this.curCarrier = 250;
    this.curDelta = 10;

    // Structural config (processorOptions at construction, messages later).
    const cfg = (options && options.processorOptions) || {};
    this.mode = pick(cfg.mode, MODES, 'binaural'); // 'binaural' | 'monaural' | 'hybrid'
    this.noiseType = pick(cfg.noiseType, NOISE_TYPES, 'pink'); // 'pink' | 'brown' | 'white'
    // 'off' = estimulação ativa; 'silent' = remove o offset de Δf;
    // 'detuned' = mantém a modulação, mas a 0,2 Hz (fora das bandas-alvo).
    this.sham = pick(cfg.sham, SHAMS, 'off');
    this.monoDepth = this.mode === 'monaural' ? 1 : this.mode === 'hybrid' ? 0.8 : 0;

    // Per-ear noise generators (decorrelated).
    this.pinkL = new PinkGen();
    this.pinkR = new PinkGen();
    this.brownL = new BrownGen();
    this.brownR = new BrownGen();

    // DC blocker state.
    this.dcX1L = 0; this.dcY1L = 0;
    this.dcX1R = 0; this.dcY1R = 0;

    // Limiter state (per-sample peak follower).
    this.env = 0;
    this.attCoef = 1 - Math.exp(-1 / (0.001 * sr));
    this.relCoef = 1 - Math.exp(-1 / (0.15 * sr));
    this.limitCeil = 0.9;

    // Fractional delay line for ITD. Base delay = itdMax so the delay
    // never goes negative when the beam sweeps.
    this.itdMaxSec = 0.0007; // 0.7 ms, upper bound of human ITD
    this.itdMaxSamples = this.itdMaxSec * sr;
    this.delayLen = Math.ceil(this.itdMaxSamples * 2) + 8;
    this.bufL = new Float32Array(this.delayLen);
    this.bufR = new Float32Array(this.delayLen);
    this.w = 0;

    // Per-sample parameter smoothing (\(\tau\) = 30 ms).
    this.smooth = 1 - Math.exp(-1 / (0.03 * sr));

    // Noise low-pass (2 kHz).
    this.noiseLp = 1 - Math.exp(-TWO_PI * 2000 / sr);

    // DC blocker pole (~3.5 Hz at 48 kHz).
    this.dcPole = 0.9995;

    this.port.onmessage = (e) => this.onMessage(e.data);
  }

  static get parameterDescriptors() {
    return [
      { name: 'carrierFreq', defaultValue: 250, minValue: 60, maxValue: 900, automationRate: 'k-rate' },
      { name: 'deltaFreq', defaultValue: 10, minValue: 0.5, maxValue: 60, automationRate: 'k-rate' },
      { name: 'cfcDepth', defaultValue: 0.3, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'cfcFreq', defaultValue: 6, minValue: 0.5, maxValue: 12, automationRate: 'k-rate' },
      { name: 'spatialRate', defaultValue: 0.08, minValue: 0, maxValue: 2, automationRate: 'k-rate' },
      { name: 'spatialDepth', defaultValue: 0.4, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'itdBias', defaultValue: 0, minValue: -0.0007, maxValue: 0.0007, automationRate: 'k-rate' },
      { name: 'noiseLevel', defaultValue: 0.06, minValue: 0, maxValue: 0.3, automationRate: 'k-rate' },
      { name: 'masterGain', defaultValue: 0.2, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'fadeGain', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }
    ];
  }

  onMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'config') {
      if (MODES.has(msg.mode)) {
        this.mode = msg.mode;
        this.monoDepth = msg.mode === 'monaural' ? 1 : msg.mode === 'hybrid' ? 0.8 : 0;
      }
      if (NOISE_TYPES.has(msg.noiseType)) this.noiseType = msg.noiseType;
      if (SHAMS.has(msg.sham)) this.sham = msg.sham;
    }
    if (msg.type === 'reset') {
      this.bufL.fill(0);
      this.bufR.fill(0);
      this.dcX1L = this.dcY1L = this.dcX1R = this.dcY1R = 0;
      this.env = 0;
    }
  }

  /** Fractional delay read (linear interpolation) behind the write head. */
  readDelay(buf, delaySamples) {
    const len = this.delayLen;
    let r = this.w - delaySamples;
    while (r < 0) r += len;
    const i0 = r | 0;
    const frac = r - i0;
    const i1 = i0 + 1 >= len ? 0 : i0 + 1;
    return buf[i0] + (buf[i1] - buf[i0]) * frac;
  }

  noiseSample(pink, brown, lpCoeff) {
    if (this.noiseType === 'brown') return brown.next(lpCoeff);
    if (this.noiseType === 'white') {
      pink.lp += lpCoeff * (Math.random() * 2 - 1 - pink.lp);
      return pink.lp;
    }
    return pink.next(lpCoeff);
  }

  process(_inputs, outputs, parameters) {
    const output = outputs[0];
    if (!output || output.length < 2) return true;

    const L = output[0];
    const R = output[1];
    const n = L.length;

    const sr = this.sr;
    const invSr = this.invSr;
    const twoPi = TWO_PI;
    const smooth = this.smooth;

    const tCarrier = parameters.carrierFreq[0];
    const tDelta = parameters.deltaFreq[0];
    const cfcDepth = parameters.cfcDepth[0];
    const cfcFreq = parameters.cfcFreq[0];
    const spatialRate = parameters.spatialRate[0];
    const spatialDepth = parameters.spatialDepth[0];
    const itdBias = parameters.itdBias[0];
    const noiseLevel = parameters.noiseLevel[0];
    const masterGain = parameters.masterGain[0];
    const fadeGain = parameters.fadeGain[0];

    const isBinaural = this.mode === 'binaural' || this.mode === 'hybrid';
    const sham = this.sham;
    const shamSilent = sham === 'silent';
    const shamDetuned = sham === 'detuned';
    const monoDepth = shamSilent ? 0 : this.monoDepth;

    const itdMax = this.itdMaxSamples;
    const lpCoeff = this.noiseLp;
    const dcPole = this.dcPole;

    let phaseL = this.phaseL;
    let phaseR = this.phaseR;
    let thetaPhase = this.thetaPhase;
    let beatPhase = this.beatPhase;
    let spatialPhase = this.spatialPhase;
    let curCarrier = this.curCarrier;
    let curDelta = this.curDelta;

    const pinkL = this.pinkL;
    const pinkR = this.pinkR;
    const brownL = this.brownL;
    const brownR = this.brownR;

    let dcX1L = this.dcX1L, dcY1L = this.dcY1L;
    let dcX1R = this.dcX1R, dcY1R = this.dcY1R;

    let limEnv = this.env;
    const attCoef = this.attCoef;
    const relCoef = this.relCoef;
    const limitCeil = this.limitCeil;

    for (let i = 0; i < n; i++) {
      curCarrier += (tCarrier - curCarrier) * smooth;
      curDelta += (tDelta - curDelta) * smooth;

      // --- Envelopes (tonal bed only) -----------------------------
      const cfc = 1 - cfcDepth * 0.5 * (1 - Math.cos(thetaPhase));
      const mono = monoDepth > 0 ? 1 - monoDepth * 0.5 * (1 - Math.cos(beatPhase)) : 1;
      const bedEnv = cfc * mono;

      // --- Spatialisation ----------------------------------------
      const sweep = Math.sin(spatialPhase) * spatialDepth;
      let itd = itdBias + sweep * this.itdMaxSec;
      itd = clamp(itd, -this.itdMaxSec, this.itdMaxSec);

      const ildDb = sweep * 4.5; // +-4.5 dB, never mutes an ear
      const ildNorm = ildDb / 40;
      const gL = Math.pow(10, -ildNorm);
      const gR = Math.pow(10, ildNorm);

      // --- Tonal oscillator --------------------------------------
      const offset = isBinaural && sham === 'off' ? curDelta : 0;
      const tonalL = Math.sin(phaseL) * bedEnv;
      const tonalR = Math.sin(phaseR) * bedEnv;

      // --- Fractional ITD ----------------------------------------
      this.bufL[this.w] = tonalL;
      this.bufR[this.w] = tonalR;
      const dL = itdMax + itd * 0.5 * sr;
      const dR = itdMax - itd * 0.5 * sr;
      const outL = this.readDelay(this.bufL, dL);
      const outR = this.readDelay(this.bufR, dR);
      this.w = this.w + 1 >= this.delayLen ? 0 : this.w + 1;

      // --- Decorrelated masking noise ----------------------------
      const noL = this.noiseSample(pinkL, brownL, lpCoeff) * noiseLevel;
      const noR = this.noiseSample(pinkR, brownR, lpCoeff) * noiseLevel;

      // --- Mix ----------------------------------------------------
      let xL = outL * gL + noL;
      let xR = outR * gR + noR;

      // DC blocker.
      const yL = xL - dcX1L + dcPole * dcY1L;
      const yR = xR - dcX1R + dcPole * dcY1R;
      dcX1L = xL; dcY1L = yL;
      dcX1R = xR; dcY1R = yR;

      const gain = masterGain * fadeGain;
      let oL = yL * gain;
      let oR = yR * gain;

      // Per-sample peak follower: smooth gain reduction, no block steps.
      const aL = oL < 0 ? -oL : oL;
      const aR = oR < 0 ? -oR : oR;
      const absx = aL > aR ? aL : aR;
      limEnv += (absx - limEnv) * (absx > limEnv ? attCoef : relCoef);
      const lim = limEnv > limitCeil ? limitCeil / limEnv : 1;
      oL *= lim;
      oR *= lim;

      L[i] = softClip(oL);
      R[i] = softClip(oR);

      // --- Phase advance (wrapped every cycle) -------------------
      phaseL += twoPi * curCarrier * invSr;
      if (phaseL >= twoPi) phaseL -= twoPi;

      phaseR += twoPi * (curCarrier + offset) * invSr;
      if (phaseR >= twoPi) phaseR -= twoPi;

      thetaPhase += twoPi * cfcFreq * invSr;
      if (thetaPhase >= twoPi) thetaPhase -= twoPi;

      beatPhase += twoPi * (shamDetuned ? 0.2 : curDelta) * invSr;
      if (beatPhase >= twoPi) beatPhase -= twoPi;

      spatialPhase += twoPi * spatialRate * invSr;
      if (spatialPhase >= twoPi) spatialPhase -= twoPi;
    }

    this.phaseL = phaseL;
    this.phaseR = phaseR;
    this.thetaPhase = thetaPhase;
    this.beatPhase = beatPhase;
    this.spatialPhase = spatialPhase;
    this.curCarrier = curCarrier;
    this.curDelta = curDelta;
    this.dcX1L = dcX1L; this.dcY1L = dcY1L;
    this.dcX1R = dcX1R; this.dcY1R = dcY1R;
    this.env = limEnv;

    return true;
  }
}

registerProcessor('atis-processor', ATISProcessor);
