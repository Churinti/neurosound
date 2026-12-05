import { APP_VERSION, downloadText, type SessionRecord } from './session';

export type AgeRange = '' | 'under18' | '18-24' | '25-34' | '35-44' | '45-54' | '55-64' | '65+';
export type Experience = '' | 'beginner' | 'intermediate' | 'advanced';
export type Goal = '' | 'focus' | 'relax' | 'sleep' | 'memory' | 'research';

export interface Profile {
  handle: string;
  ageRange: AgeRange;
  experience: Experience;
  goal: Goal;
  headphones: string;
  notes: string;
}

export const DEFAULT_PROFILE: Profile = {
  handle: '',
  ageRange: '',
  experience: '',
  goal: '',
  headphones: '',
  notes: ''
};

const PROFILE_KEY = 'neurosound.profile.v1';
const TELEMETRY_KEY = 'neurosound.telemetry.v1';
const STATS_KEY = 'neurosound.stats.v1';
const LAST_SENT_KEY = 'neurosound.telemetry.lastSent.v1';

export interface Stats {
  appOpens: number;
  diagnosticsRuns: number;
  sessionsStarted: number;
}

const DEFAULT_STATS: Stats = { appOpens: 0, diagnosticsRuns: 0, sessionsStarted: 0 };

/* -------------------------------------------------------------- profile */

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PROFILE };
    return { ...DEFAULT_PROFILE, ...(parsed as Partial<Profile>) };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile: Profile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------ telemetry */

/**
 * Opt-in, default OFF. Pre-checked consent is not consent: the user has to
 * turn this on deliberately.
 */
export function loadTelemetryOptIn(): boolean {
  try {
    return localStorage.getItem(TELEMETRY_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveTelemetryOptIn(value: boolean): void {
  try {
    localStorage.setItem(TELEMETRY_KEY, value ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_STATS };
    return { ...DEFAULT_STATS, ...(parsed as Partial<Stats>) };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function bumpStat(key: keyof Stats): void {
  const stats = loadStats();
  stats[key] = (stats[key] ?? 0) + 1;
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    /* ignore */
  }
}

export interface TelemetryPayload {
  schema: 'neurosound.telemetry.v1';
  appVersion: string;
  generatedAt: string;
  locale: string;
  stats: Stats;
  sessions: {
    total: number;
    completed: number;
    interrupted: number;
    totalMinutes: number;
    blind: number;
    byProtocol: Record<string, number>;
    byMode: Record<string, number>;
    byNoise: Record<string, number>;
    byCondition: { active: number; sham: number };
  };
}

/**
 * Aggregate usage only. Deliberately excludes participant codes, session
 * codes, timestamps, notes, ratings, task scores and every profile field.
 */
export function buildTelemetry(records: SessionRecord[], stats: Stats): TelemetryPayload {
  const byProtocol: Record<string, number> = {};
  const byMode: Record<string, number> = {};
  const byNoise: Record<string, number> = {};
  let completed = 0;
  let interrupted = 0;
  let totalSeconds = 0;
  let blind = 0;
  let active = 0;
  let sham = 0;

  for (const r of records) {
    byProtocol[r.protocolId] = (byProtocol[r.protocolId] ?? 0) + 1;
    byMode[r.mode] = (byMode[r.mode] ?? 0) + 1;
    byNoise[r.noiseType] = (byNoise[r.noiseType] ?? 0) + 1;
    if (r.endedAt) completed++;
    else interrupted++;
    totalSeconds += r.elapsedSec || 0;
    if (r.blind) blind++;
    if (r.condition === 'active') active++;
    else sham++;
  }

  return {
    schema: 'neurosound.telemetry.v1',
    appVersion: APP_VERSION,
    generatedAt: new Date().toISOString(),
    locale: typeof navigator !== 'undefined' ? navigator.language : 'unknown',
    stats: { ...stats },
    sessions: {
      total: records.length,
      completed,
      interrupted,
      totalMinutes: Math.round(totalSeconds / 60),
      blind,
      byProtocol,
      byMode,
      byNoise,
      byCondition: { active, sham }
    }
  };
}

export function telemetryEndpoint(): string {
  const value = import.meta.env.VITE_TELEMETRY_URL;
  return typeof value === 'string' ? value.trim() : '';
}

export function loadLastSent(): string | null {
  try {
    return localStorage.getItem(LAST_SENT_KEY);
  } catch {
    return null;
  }
}

export async function sendTelemetry(payload: TelemetryPayload): Promise<void> {
  const url = telemetryEndpoint();
  if (!url) {
    throw new Error('Nenhum endpoint configurado. Use “Exportar JSON” ou defina VITE_TELEMETRY_URL.');
  }
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`O servidor respondeu ${response.status}.`);
    try {
      localStorage.setItem(LAST_SENT_KEY, new Date().toISOString());
    } catch {
      /* ignore */
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('O envio demorou demais (10 s). Verifique a conexão e tente de novo.');
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function exportTelemetry(payload: TelemetryPayload): void {
  downloadText(
    `neurosound-telemetry-${stamp()}.json`,
    JSON.stringify(payload, null, 2),
    'application/json'
  );
}

/** Full local export: profile + every session record, including notes. */
export function exportAllData(profile: Profile, records: SessionRecord[]): void {
  downloadText(
    `neurosound-data-${stamp()}.json`,
    JSON.stringify(
      { app: 'NeuroSound', exportedAt: new Date().toISOString(), profile, records },
      null,
      2
    ),
    'application/json'
  );
}

export function clearTelemetry(): void {
  try {
    localStorage.removeItem(STATS_KEY);
    localStorage.removeItem(LAST_SENT_KEY);
  } catch {
    /* ignore */
  }
}
