/**
 * Signal analysis utilities used by the in-app diagnostic harness.
 * Everything here is pure math over Float32Array/Float64Array, so it can
 * be unit-tested and reused by the live visualiser.
 */

export function toFloat64(x: Float32Array | Float64Array): Float64Array {
  return x instanceof Float64Array ? x : Float64Array.from(x);
}

export function peakOf(x: ArrayLike<number>): number {
  let p = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    if (a > p) p = a;
  }
  return p;
}

export function rmsOf(x: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, x.length));
}

export function meanOf(x: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += x[i];
  return s / Math.max(1, x.length);
}

export function hasNonFinite(x: ArrayLike<number>): boolean {
  for (let i = 0; i < x.length; i++) {
    if (!Number.isFinite(x[i])) return true;
  }
  return false;
}

/** Largest absolute difference between consecutive samples. */
export function maxStep(x: ArrayLike<number>): number {
  let m = 0;
  for (let i = 1; i < x.length; i++) {
    const d = Math.abs(x[i] - x[i - 1]);
    if (d > m) m = d;
  }
  return m;
}

export function nextPow2(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

/** In-place iterative radix-2 Cooley-Tukey FFT. Length must be a power of 2. */
export function fftInPlace(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  if ((n & (n - 1)) !== 0) throw new Error('FFT length must be a power of two');

  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < half; k++) {
        const ur = re[i + k];
        const ui = im[i + k];
        const vr = re[i + k + half] * cr - im[i + k + half] * ci;
        const vi = re[i + k + half] * ci + im[i + k + half] * cr;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + half] = ur - vr;
        im[i + k + half] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

export interface Spectrum {
  /** Frequency (Hz) of each bin actually returned. */
  freqs: Float64Array;
  /** Magnitude (linear, Hann-window corrected for amplitude). */
  mags: Float64Array;
  binHz: number;
}

/**
 * Hann-windowed magnitude spectrum, zero-padded to the next power of two.
 * `mags` is normalised so a pure sine of amplitude A peaks at ~A.
 */
export function spectrum(
  signal: ArrayLike<number>,
  sampleRate: number,
  options: { nfft?: number; window?: boolean } = {}
): Spectrum {
  const windowed = options.window !== false;
  const n = signal.length;
  // Always hand the FFT a power of two, at least 2, even for a 1-sample or
  // empty input. This keeps `spectrum()` total instead of throwing/NaN.
  const requested = options.nfft ?? nextPow2(Math.max(1, n));
  const nfft = requested >= 2 ? nextPow2(requested) : 2;
  const re = new Float64Array(nfft);
  const im = new Float64Array(nfft);

  // Hann window; coherent gain 0.5. A single sample has no window taper.
  const wScale = windowed ? 2 : 1;
  const denom = Math.max(1, n - 1);
  for (let i = 0; i < n && i < nfft; i++) {
    const w = windowed && n > 1 ? 0.5 * (1 - Math.cos((2 * Math.PI * i) / denom)) : 1;
    re[i] = signal[i] * w * wScale;
  }

  fftInPlace(re, im);

  const half = nfft >> 1;
  const freqs = new Float64Array(half);
  const mags = new Float64Array(half);
  const norm = 2 / nfft;
  for (let i = 0; i < half; i++) {
    freqs[i] = (i * sampleRate) / nfft;
    mags[i] = Math.hypot(re[i], im[i]) * norm;
  }
  return { freqs, mags, binHz: sampleRate / nfft };
}

/**
 * Rectify + two cascaded one-pole low-passes. Returns the amplitude
 * envelope of `signal` (DC removed).
 */
export function envelope(signal: ArrayLike<number>, sampleRate: number, cutoffHz = 60): Float64Array {
  const a = 1 - Math.exp((-2 * Math.PI * cutoffHz) / sampleRate);
  const out = new Float64Array(signal.length);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < signal.length; i++) {
    y1 += a * (Math.abs(signal[i]) - y1);
    y2 += a * (y1 - y2);
    out[i] = y2;
  }
  const m = meanOf(out);
  for (let i = 0; i < out.length; i++) out[i] -= m;
  return out;
}

/** Decimate by an integer factor (call after low-pass filtering). */
export function decimate(x: ArrayLike<number>, factor: number): Float64Array {
  if (!Number.isFinite(factor) || factor < 1) {
    throw new RangeError('decimate: o fator precisa ser um número >= 1.');
  }
  const step = Math.floor(factor);
  const n = Math.floor(x.length / step);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = x[i * step];
  return out;
}

/** Parabolic-interpolated peak frequency inside [fmin, fmax]. */
export function peakFrequency(spec: Spectrum, fmin: number, fmax: number): { freq: number; mag: number } {
  let best = -1;
  let bestMag = -Infinity;
  for (let i = 1; i < spec.mags.length - 1; i++) {
    const f = spec.freqs[i];
    if (f < fmin || f > fmax) continue;
    if (spec.mags[i] > bestMag) {
      bestMag = spec.mags[i];
      best = i;
    }
  }
  if (best < 1) return { freq: 0, mag: 0 };

  const y0 = Math.log(spec.mags[best - 1] + 1e-12);
  const y1 = Math.log(spec.mags[best] + 1e-12);
  const y2 = Math.log(spec.mags[best + 1] + 1e-12);
  const denom = y0 - 2 * y1 + y2;
  const delta = denom !== 0 ? (0.5 * (y0 - y2)) / denom : 0;
  return { freq: (best + delta) * spec.binHz, mag: bestMag };
}

/** Zero-crossing based frequency estimate for a near-sinusoidal signal. */
export function zeroCrossFrequency(x: ArrayLike<number>, sampleRate: number): number {
  if (x.length < 2) return 0;
  let crossings = 0;
  for (let i = 1; i < x.length; i++) {
    if ((x[i] >= 0) !== (x[i - 1] >= 0)) crossings++;
  }
  return (crossings * sampleRate) / (2 * x.length);
}

/**
 * Normalised cross-correlation lag between a and b over a window.
 * Positive lag means b is delayed relative to a.
 */
export function crossCorrelationLag(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  maxLag: number
): { lag: number; value: number } {
  let bestLag = 0;
  let bestVal = -Infinity;
  const n = Math.min(a.length, b.length);

  // With no valid overlap there is no correlation to report.
  if (n <= 2 * maxLag + 1) return { lag: 0, value: 0 };

  for (let lag = -maxLag; lag <= maxLag; lag++) {
    let num = 0;
    let da = 0;
    let db = 0;
    for (let i = maxLag; i < n - maxLag; i++) {
      const x = a[i];
      const y = b[i + lag];
      num += x * y;
      da += x * x;
      db += y * y;
    }
    const den = Math.sqrt(da * db) || 1;
    const v = num / den;
    if (v > bestVal) {
      bestVal = v;
      bestLag = lag;
    }
  }
  return { lag: bestLag, value: bestVal };
}

/** Energy (in dB) outside a band around f0, relative to the in-band energy. */
export function outOfBandDb(spec: Spectrum, f0: number, halfWidthHz: number): number {
  let inside = 0;
  let outside = 0;
  for (let i = 1; i < spec.mags.length; i++) {
    const f = spec.freqs[i];
    const e = spec.mags[i] * spec.mags[i];
    if (Math.abs(f - f0) <= halfWidthHz) inside += e;
    else if (f > 20 && f < 6000) outside += e;
  }
  return 10 * Math.log10((outside + 1e-20) / (inside + 1e-20));
}

/**
 * Energy-weighted mean frequency inside a band, optionally excluding a
 * narrow notch around a tonal component.
 */
export function spectralCentroid(
  spec: Spectrum,
  fmin: number,
  fmax: number,
  excludeHz = 0,
  excludeWidth = 0
): number {
  let num = 0;
  let den = 0;
  for (let i = 1; i < spec.mags.length; i++) {
    const f = spec.freqs[i];
    if (f < fmin || f > fmax) continue;
    if (excludeWidth > 0 && Math.abs(f - excludeHz) <= excludeWidth) continue;
    const e = spec.mags[i] * spec.mags[i];
    num += f * e;
    den += e;
  }
  return den > 0 ? num / den : 0;
}
