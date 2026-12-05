import { PROCESSOR_URL } from './engine';

/**
 * SHA-256 of the exact worklet bytes served to the browser.
 *
 * The hash is computed from the same URL that `addModule()` loads, so it
 * describes the DSP that actually ran — not a version string typed by hand.
 * It is cached for the lifetime of the page: the worklet only changes when
 * the app is redeployed.
 */
let cached: Promise<string> | null = null;

export function workletSha256(): Promise<string> {
  if (!cached) cached = computeWorkletSha256();
  return cached;
}

async function computeWorkletSha256(): Promise<string> {
  // Never let a slow/offline hash fetch block the session start.
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    if (!globalThis.crypto?.subtle) return '';
    const response = await fetch(PROCESSOR_URL, {
      cache: 'no-store',
      signal: controller.signal
    });
    if (!response.ok) return '';
    const bytes = await response.arrayBuffer();
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    // The session still works; the record simply has no hash to show.
    return '';
  } finally {
    window.clearTimeout(timeout);
  }
}

/** Short, human-readable prefix for tables and cards. */
export function shortWorkletHash(hash: string | undefined): string {
  return hash ? `${hash.slice(0, 12)}…` : 'não registrado';
}
