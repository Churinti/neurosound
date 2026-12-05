import { describe, expect, it } from 'vitest';
import {
  crossCorrelationLag,
  decimate,
  envelope,
  hasNonFinite,
  peakFrequency,
  spectrum,
  zeroCrossFrequency
} from './analysis';

const SR = 48000;

function sine(freq: number, seconds = 1, amplitude = 0.5): Float32Array {
  const n = Math.round(SR * seconds);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = amplitude * Math.sin((2 * Math.PI * freq * i) / SR);
  }
  return out;
}

describe('spectrum', () => {
  it('handles a single sample without NaN', () => {
    const spec = spectrum([1], SR, { nfft: 8 });
    expect(spec.freqs.length).toBe(4);
    expect(spec.mags.length).toBe(4);
    expect(hasNonFinite(spec.mags)).toBe(false);
  });

  it('handles an empty signal', () => {
    const spec = spectrum([], SR, { nfft: 8 });
    expect(spec.freqs.length).toBe(4);
    expect(hasNonFinite(spec.mags)).toBe(false);
  });

  it('finds the frequency of a pure tone', () => {
    const spec = spectrum(sine(1000), SR, { nfft: 16384 });
    const peak = peakFrequency(spec, 800, 1200);
    expect(Math.abs(peak.freq - 1000)).toBeLessThan(2);
  });

  it('rounds a non-power-of-two nfft up to the next power of two', () => {
    const spec = spectrum(sine(500, 0.25), SR, { nfft: 1000 });
    expect(spec.mags.length).toBe(512);
  });
});

describe('decimate', () => {
  it('keeps every nth sample', () => {
    expect(Array.from(decimate([1, 2, 3, 4], 2))).toEqual([1, 3]);
  });

  it('rejects a zero or negative factor', () => {
    expect(() => decimate([1, 2, 3], 0)).toThrow(RangeError);
    expect(() => decimate([1, 2, 3], -1)).toThrow(RangeError);
  });
});

describe('zeroCrossFrequency', () => {
  it('returns 0 for an empty signal instead of NaN', () => {
    expect(zeroCrossFrequency([], SR)).toBe(0);
    expect(zeroCrossFrequency([0.2], SR)).toBe(0);
  });

  it('estimates a sine frequency', () => {
    const f = zeroCrossFrequency(sine(200, 1), SR);
    expect(Math.abs(f - 200)).toBeLessThan(2);
  });
});

describe('envelope and correlation edge cases', () => {
  it('returns a finite envelope', () => {
    const env = envelope(sine(200, 0.5), SR);
    expect(env.length).toBeGreaterThan(0);
    expect(hasNonFinite(env)).toBe(false);
  });

  it('returns a neutral lag when there is not enough overlap', () => {
    expect(crossCorrelationLag([1, 2], [1, 2], 10)).toEqual({ lag: 0, value: 0 });
  });
});
