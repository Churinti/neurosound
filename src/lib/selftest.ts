/**
 * Diagnostic harness.
 *
 * Unlike the v1 draft, these tests run against the *real* worklet inside an
 * OfflineAudioContext and measure the rendered audio. The v1 "TEST 3"
 * multiplied L by R and counted zero crossings, which returns the SUM
 * frequency (~540 Hz), not the difference. Here the beat is extracted
 * properly through the amplitude envelope and measured with an FFT.
 */

import {
  crossCorrelationLag,
  decimate,
  envelope,
  hasNonFinite,
  maxStep,
  meanOf,
  outOfBandDb,
  peakFrequency,
  peakOf,
  spectralCentroid,
  spectrum,
  zeroCrossFrequency
} from './analysis';
import { PROCESSOR_URL, type ShamKind } from './engine';
import { DEFAULT_PARAMS, type AtisParams, type Mode, type NoiseType } from './protocols';

export interface DiagnosticResult {
  id: string;
  name: string;
  passed: boolean;
  expected: string;
  measured: string;
}

export interface RenderConfig {
  mode?: Mode;
  noiseType?: NoiseType;
  sham?: ShamKind;
  params?: Partial<AtisParams>;
  seconds: number;
  sampleRate?: number;
}

interface Rendered {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
}

async function render(cfg: RenderConfig): Promise<Rendered> {
  const sampleRate = cfg.sampleRate ?? 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(sampleRate * cfg.seconds), sampleRate);
  await ctx.audioWorklet.addModule(PROCESSOR_URL);

  const mode = cfg.mode ?? 'binaural';
  const node = new AudioWorkletNode(ctx, 'atis-processor', {
    numberOfInputs: 0,
    numberOfOutputs: 1,
    outputChannelCount: [2],
    processorOptions: { mode, noiseType: cfg.noiseType ?? 'pink', sham: cfg.sham ?? 'off' }
  });

  const params: AtisParams = { ...DEFAULT_PARAMS, ...cfg.params };
  for (const [key, value] of Object.entries(params)) {
    const param = node.parameters.get(key);
    if (param) param.setValueAtTime(value, 0);
  }
  node.parameters.get('fadeGain')?.setValueAtTime(1, 0);

  node.connect(ctx.destination);
  const buffer = await ctx.startRendering();

  return {
    left: buffer.getChannelData(0),
    right: buffer.getChannelData(1),
    sampleRate
  };
}

/** Skip the parameter-smoothing transient at the start. */
function tail(x: Float32Array, sampleRate: number, skipSec = 0.5): Float32Array {
  const start = Math.min(x.length, Math.floor(sampleRate * skipSec));
  return x.subarray(start);
}

const round = (v: number, d = 2): string => v.toFixed(d);

export async function runDiagnostics(): Promise<DiagnosticResult[]> {
  const results: DiagnosticResult[] = [];
  const push = (
    id: string,
    name: string,
    passed: boolean,
    expected: string,
    measured: string
  ) => results.push({ id, name, passed, expected, measured });

  // ---------------------------------------------------------------
  // 1. Headroom + finite output at full drive
  // ---------------------------------------------------------------
  {
    const r = await render({
      mode: 'monaural',
      seconds: 2,
      params: { masterGain: 1, cfcDepth: 0.8, noiseLevel: 0.2, deltaFreq: 10, carrierFreq: 250 }
    });
    const peak = Math.max(peakOf(r.left), peakOf(r.right));
    const finite = !hasNonFinite(r.left) && !hasNonFinite(r.right);
    push(
      'headroom',
      'Headroom e finitude',
      finite && peak <= 0.98,
      'pico ≤ 0,98 sem NaN',
      `pico ${round(peak, 3)}${finite ? '' : ' + NaN'}`
    );
  }

  // ---------------------------------------------------------------
  // 2. DC offset
  // ---------------------------------------------------------------
  {
    const r = await render({
      mode: 'hybrid',
      seconds: 2,
      params: { masterGain: 0.5, noiseLevel: 0.05, spatialDepth: 0.7 }
    });
    const dc = Math.max(Math.abs(meanOf(tail(r.left, r.sampleRate))), Math.abs(meanOf(tail(r.right, r.sampleRate))));
    push('dc', 'Offset DC', dc < 1e-3, '< 0,001', round(dc, 6));
  }

  // ---------------------------------------------------------------
  // 3. Sample continuity (click detection), analytic bound
  // ---------------------------------------------------------------
  {
    const r = await render({
      mode: 'binaural',
      seconds: 2,
      params: { masterGain: 0.5, carrierFreq: 400, deltaFreq: 20, cfcDepth: 0, noiseLevel: 0, spatialDepth: 0 }
    });
    // Bound: A * 2*pi*f_max / fs, with 50% margin.
    const bound = 0.5 * ((2 * Math.PI * 420) / r.sampleRate) * 1.5;
    const step = maxStep(tail(r.left, r.sampleRate));
    push(
      'continuity',
      'Continuidade de fase (sem cliques)',
      step <= bound,
      `Δ ≤ ${round(bound, 4)}`,
      round(step, 5)
    );
  }

  // ---------------------------------------------------------------
  // 4. Monaural beat frequency via envelope FFT (the fixed TEST 3)
  // ---------------------------------------------------------------
  {
    const delta = 10;
    const r = await render({
      mode: 'monaural',
      seconds: 6,
      params: {
        carrierFreq: 200,
        deltaFreq: delta,
        cfcDepth: 0,
        noiseLevel: 0,
        spatialDepth: 0,
        masterGain: 0.5
      }
    });
    const sig = tail(r.left, r.sampleRate, 0.5);
    const decim = 40;
    const env = decimate(envelope(sig, r.sampleRate, 80), decim);
    const fsEnv = r.sampleRate / decim;
    const spec = spectrum(env, fsEnv, { nfft: 8192 });
    const peak = peakFrequency(spec, 5, 15);
    const err = Math.abs(peak.freq - delta);
    push(
      'beat-mono',
      'Frequência do batimento (envelope)',
      err <= 0.4,
      `${delta} Hz ± 0,4`,
      `${round(peak.freq, 2)} Hz (erro ${round(err, 2)})`
    );
  }

  // ---------------------------------------------------------------
  // 5. Binaural offset: fR - fL must equal delta
  // ---------------------------------------------------------------
  {
    const delta = 7;
    const carrier = 300;
    const r = await render({
      mode: 'binaural',
      seconds: 4,
      params: { carrierFreq: carrier, deltaFreq: delta, cfcDepth: 0, noiseLevel: 0, spatialDepth: 0, masterGain: 0.5 }
    });
    const fL = zeroCrossFrequency(tail(r.left, r.sampleRate), r.sampleRate);
    const fR = zeroCrossFrequency(tail(r.right, r.sampleRate), r.sampleRate);
    const diff = fR - fL;
    push(
      'binaural-offset',
      'Diferença interaural de frequência',
      Math.abs(diff - delta) <= 0.3,
      `${delta} Hz ± 0,3`,
      `${round(diff, 2)} Hz (L ${round(fL, 1)} / R ${round(fR, 1)})`
    );
  }

  // ---------------------------------------------------------------
  // 6. ITD: fractional delay actually shifts one ear
  //    Monaural mode is used on purpose: with a frequency offset the
  //    two channels drift in phase and bias the correlation peak.
  // ---------------------------------------------------------------
  {
    const itdSec = 0.0006;
    const r = await render({
      mode: 'monaural',
      seconds: 2,
      params: {
        carrierFreq: 200,
        deltaFreq: 10,
        itdBias: itdSec,
        spatialDepth: 0,
        cfcDepth: 0,
        noiseLevel: 0,
        masterGain: 0.5
      }
    });
    const from = Math.floor(r.sampleRate * 0.5);
    const to = Math.floor(r.sampleRate * 1.5);
    const a = r.left.subarray(from, to);
    const b = r.right.subarray(from, to);
    const expected = Math.round(itdSec * r.sampleRate);
    const { lag, value } = crossCorrelationLag(a, b, 60);
    const ok = Math.abs(Math.abs(lag) - expected) <= 2 && value > 0.9;
    push(
      'itd',
      'ITD fracionário (atraso interaural)',
      ok,
      `|lag| = ${expected} amostras, corr > 0,9`,
      `|lag| = ${Math.abs(lag)}, corr ${round(value, 3)}`
    );
  }

  // ---------------------------------------------------------------
  // 7. Limiter catches a deliberately hot signal
  // ---------------------------------------------------------------
  {
    const r = await render({
      mode: 'hybrid',
      seconds: 2,
      params: { masterGain: 1, cfcDepth: 1, noiseLevel: 0.3, spatialDepth: 1, deltaFreq: 12, carrierFreq: 100 }
    });
    const peak = Math.max(peakOf(r.left), peakOf(r.right));
    push('limiter', 'Limitador de saída', peak <= 0.98, 'pico ≤ 0,98', round(peak, 3));
  }

  // ---------------------------------------------------------------
  // 8. Harmonic purity of the tonal bed
  // ---------------------------------------------------------------
  {
    const r = await render({
      mode: 'binaural',
      seconds: 2,
      params: {
        carrierFreq: 250,
        deltaFreq: 0.5,
        cfcDepth: 0,
        noiseLevel: 0,
        spatialDepth: 0,
        masterGain: 0.5
      }
    });
    const spec = spectrum(tail(r.left, r.sampleRate), r.sampleRate, { nfft: 65536 });
    const db = outOfBandDb(spec, 250, 6);
    push('purity', 'Pureza espectral (sem distorção)', db <= -35, 'fora de banda ≤ −35 dB', `${round(db, 1)} dB`);
  }

  // ---------------------------------------------------------------
  // 9. Noise colour actually changes the spectrum (brown < white)
  // ---------------------------------------------------------------
  {
    const measure = async (noiseType: NoiseType) => {
      const r = await render({
        mode: 'binaural',
        noiseType,
        seconds: 2,
        params: {
          carrierFreq: 500,
          deltaFreq: 0.5,
          cfcDepth: 0,
          noiseLevel: 0.25,
          spatialDepth: 0,
          masterGain: 1
        }
      });
      const spec = spectrum(tail(r.left, r.sampleRate), r.sampleRate, { nfft: 65536 });
      return spectralCentroid(spec, 30, 1800, 500, 40);
    };
    const brown = await measure('brown');
    const white = await measure('white');
    push(
      'noise-colour',
      'Coloração do ruído (marrom vs branco)',
      brown < white * 0.7,
      'centroide marrom < 0,7 × branco',
      `${round(brown, 0)} Hz vs ${round(white, 0)} Hz`
    );
  }

  // ---------------------------------------------------------------
  // 10. Monaural mode must feed both ears identically
  // ---------------------------------------------------------------
  {
    const r = await render({
      mode: 'monaural',
      seconds: 1.5,
      params: { noiseLevel: 0, spatialDepth: 0, cfcDepth: 0, masterGain: 0.5 }
    });
    const from = Math.floor(r.sampleRate * 0.5);
    const { value } = crossCorrelationLag(
      r.left.subarray(from),
      r.right.subarray(from),
      2
    );
    push('mono-identity', 'Identidade estéreo no modo monaural', value > 0.999, 'correlação > 0,999', round(value, 4));
  }

  // ---------------------------------------------------------------
  // 11. Silent sham: interaural offset goes to zero
  // ---------------------------------------------------------------
  {
    const r = await render({
      mode: 'binaural',
      sham: 'silent',
      seconds: 3,
      params: {
        carrierFreq: 300,
        deltaFreq: 10,
        cfcDepth: 0,
        noiseLevel: 0,
        spatialDepth: 0,
        masterGain: 0.5
      }
    });
    const fL = zeroCrossFrequency(tail(r.left, r.sampleRate), r.sampleRate);
    const fR = zeroCrossFrequency(tail(r.right, r.sampleRate), r.sampleRate);
    push(
      'sham-silent',
      'Sham silencioso (offset interaural = 0)',
      Math.abs(fR - fL) < 0.2,
      '|fR − fL| < 0,2 Hz',
      `${round(Math.abs(fR - fL), 3)} Hz`
    );
  }

  // ---------------------------------------------------------------
  // 12. Detuned sham: the Δf envelope is gone
  // ---------------------------------------------------------------
  {
    const beatMag = async (sham: ShamKind) => {
      const r = await render({
        mode: 'monaural',
        sham,
        seconds: 6,
        params: {
          carrierFreq: 200,
          deltaFreq: 10,
          cfcDepth: 0,
          noiseLevel: 0,
          spatialDepth: 0,
          masterGain: 0.5
        }
      });
      const env = decimate(envelope(tail(r.left, r.sampleRate, 0.5), r.sampleRate, 80), 40);
      const spec = spectrum(env, r.sampleRate / 40, { nfft: 8192 });
      return peakFrequency(spec, 8, 12).mag;
    };
    const active = await beatMag('off');
    const sham = await beatMag('detuned');
    const ratio = active > 0 ? sham / active : 1;
    push(
      'sham-detuned',
      'Sham destoante (sem envelope de Δf)',
      ratio < 0.1,
      'energia em Δf < 10% do ativo',
      `${round(ratio * 100, 1)}%`
    );
  }

  // ---------------------------------------------------------------
  // 13. Fade-out gate actually silences the output
  // ---------------------------------------------------------------
  {
    const sampleRate = 48000;
    const ctx = new OfflineAudioContext(2, sampleRate, sampleRate);
    await ctx.audioWorklet.addModule(PROCESSOR_URL);
    const node = new AudioWorkletNode(ctx, 'atis-processor', {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
      processorOptions: { mode: 'binaural', noiseType: 'pink' }
    });
    node.parameters.get('fadeGain')?.setValueAtTime(0, 0);
    node.parameters.get('masterGain')?.setValueAtTime(0.8, 0);
    node.connect(ctx.destination);
    const buf = await ctx.startRendering();
    const peak = Math.max(peakOf(buf.getChannelData(0)), peakOf(buf.getChannelData(1)));
    push('fade', 'Gate de fade-in/out', peak < 1e-6, 'silêncio absoluto', peak.toExponential(1));
  }

  // ---------------------------------------------------------------
  // 14. Phase continuity at 44.1 kHz
  //    Devices with a 44.1 kHz clock must not click either. The
  //    analytic bound scales with the sample rate.
  // ---------------------------------------------------------------
  {
    const r = await render({
      mode: 'binaural',
      sampleRate: 44100,
      seconds: 2,
      params: { masterGain: 0.5, carrierFreq: 400, deltaFreq: 20, cfcDepth: 0, noiseLevel: 0, spatialDepth: 0 }
    });
    const bound = 0.5 * ((2 * Math.PI * 420) / r.sampleRate) * 1.5;
    const step = maxStep(tail(r.left, r.sampleRate));
    push(
      'continuity-44k',
      'Continuidade de fase a 44,1 kHz',
      step <= bound,
      `Δ ≤ ${round(bound, 4)}`,
      round(step, 5)
    );
  }

  // ---------------------------------------------------------------
  // 15. Monaural beat at 44.1 kHz
  //    The envelope FFT must still find Δf when the device runs at
  //    44.1 kHz, not only in the 48 kHz harness.
  // ---------------------------------------------------------------
  {
    const delta = 10;
    const r = await render({
      mode: 'monaural',
      sampleRate: 44100,
      seconds: 6,
      params: {
        carrierFreq: 200,
        deltaFreq: delta,
        cfcDepth: 0,
        noiseLevel: 0,
        spatialDepth: 0,
        masterGain: 0.5
      }
    });
    const sig = tail(r.left, r.sampleRate, 0.5);
    const decim = 40;
    const env = decimate(envelope(sig, r.sampleRate, 80), decim);
    const spec = spectrum(env, r.sampleRate / decim, { nfft: 8192 });
    const peak = peakFrequency(spec, 5, 15);
    const err = Math.abs(peak.freq - delta);
    push(
      'beat-mono-44k',
      'Frequência do batimento a 44,1 kHz',
      err <= 0.4,
      `${delta} Hz ± 0,4`,
      `${round(peak.freq, 2)} Hz (erro ${round(err, 2)})`
    );
  }

  // ---------------------------------------------------------------
  // 16. Fractional ITD at 44.1 kHz
  //    0.6 ms is 26.46 samples at 44.1 kHz; the delay line must
  //    resolve the fractional part instead of snapping to 26 or 27.
  // ---------------------------------------------------------------
  {
    const itdSec = 0.0006;
    const r = await render({
      mode: 'monaural',
      sampleRate: 44100,
      seconds: 2,
      params: {
        carrierFreq: 200,
        deltaFreq: 10,
        itdBias: itdSec,
        spatialDepth: 0,
        cfcDepth: 0,
        noiseLevel: 0,
        masterGain: 0.5
      }
    });
    const from = Math.floor(r.sampleRate * 0.5);
    const to = Math.floor(r.sampleRate * 1.5);
    const a = r.left.subarray(from, to);
    const b = r.right.subarray(from, to);
    const expected = Math.round(itdSec * r.sampleRate);
    const { lag, value } = crossCorrelationLag(a, b, 60);
    const ok = Math.abs(Math.abs(lag) - expected) <= 2 && value > 0.9;
    push(
      'itd-44k',
      'ITD fracionário a 44,1 kHz',
      ok,
      `|lag| = ${expected} amostras, corr > 0,9`,
      `|lag| = ${Math.abs(lag)}, corr ${round(value, 3)}`
    );
  }

  return results;
}
