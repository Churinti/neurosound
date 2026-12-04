import type { AtisParams, Mode, NoiseType } from './protocols';
import type { ShamKind } from './engine';

export type Condition = 'active' | 'sham';

export interface Ratings {
  focus: number;
  calm: number;
  alert: number;
}

export interface SessionRecord {
  /** Session code shown to the experimenter. Never encodes the condition. */
  id: string;
  startedAt: string;
  /** Empty while the session is still running (or was interrupted). */
  endedAt: string;
  condition: Condition;
  sham: ShamKind;
  blind: boolean;
  participant: string;
  protocolId: string;
  protocolName: string;
  mode: Mode;
  noiseType: NoiseType;
  params: AtisParams;
  plannedMinutes: number;
  elapsedSec: number;
  ratings: Ratings | null;
  accuracyPct: number | null;
  reactionMs: number | null;
  notes: string;
  appVersion: string;
  /** SHA-256 of the worklet bytes that produced the stimulus. Empty for legacy records. */
  dspVersion: string;
}

export const APP_VERSION = '1.1.0';

const RECORDS_KEY = 'neurosound.sessions.v1';
const ALLOC_KEY = 'neurosound.alloc.v1';
const PIN_KEY = 'neurosound.pin.v1';
const BLIND_KEY = 'neurosound.blind.v1';
const PARTICIPANT_KEY = 'neurosound.participant.v1';
const MAX_RECORDS = 500;

const PARAM_COLUMNS: (keyof AtisParams)[] = [
  'carrierFreq',
  'deltaFreq',
  'cfcDepth',
  'cfcFreq',
  'spatialRate',
  'spatialDepth',
  'itdBias',
  'noiseLevel',
  'masterGain'
];

const BASE_COLUMNS = [
  'id',
  'participant',
  'startedAt',
  'endedAt',
  'condition',
  'sham',
  'blind',
  'protocolId',
  'protocolName',
  'mode',
  'noiseType',
  'plannedMinutes',
  'elapsedSec'
];

const RATING_COLUMNS = ['focus', 'calm', 'alert'];
const TAIL_COLUMNS = ['accuracyPct', 'reactionMs', 'notes', 'dspVersion'];

/* -------------------------------------------------------------- storage */

function isRecord(v: unknown): v is SessionRecord {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.startedAt === 'string' &&
    (r.condition === 'active' || r.condition === 'sham')
  );
}

/** Keep old JSON/localStorage records importable after new columns are added. */
function normalizeRecord(r: SessionRecord): SessionRecord {
  return {
    ...r,
    dspVersion: typeof r.dspVersion === 'string' ? r.dspVersion : ''
  };
}

export function loadRecords(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isRecord)
      .map(normalizeRecord)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  } catch {
    return [];
  }
}

function persist(records: SessionRecord[]): void {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records.slice(0, MAX_RECORDS)));
  } catch {
    /* storage full or unavailable: the in-memory list still works this session */
  }
}

export function appendRecord(rec: SessionRecord): SessionRecord[] {
  const all = loadRecords();
  all.unshift(rec);
  persist(all);
  return loadRecords();
}

export function updateRecord(id: string, patch: Partial<SessionRecord>): SessionRecord[] {
  const all = loadRecords().map((r) => (r.id === id ? { ...r, ...patch } : r));
  persist(all);
  return loadRecords();
}

export function clearRecords(): void {
  try {
    localStorage.removeItem(RECORDS_KEY);
  } catch {
    /* ignore */
  }
}

export function mergeRecords(incoming: SessionRecord[]): SessionRecord[] {
  const map = new Map(loadRecords().map((r) => [r.id, r]));
  for (const r of incoming) map.set(r.id, r);
  persist([...map.values()].sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
  return loadRecords();
}

export function loadBlind(): boolean {
  try {
    return localStorage.getItem(BLIND_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveBlind(value: boolean): void {
  try {
    localStorage.setItem(BLIND_KEY, value ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export function loadParticipant(): string {
  try {
    return localStorage.getItem(PARTICIPANT_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveParticipant(value: string): void {
  try {
    localStorage.setItem(PARTICIPANT_KEY, value);
  } catch {
    /* ignore */
  }
}

/* ---------------------------------------------------------------- codes */

// Crockford base32: no I, L, O or U, so codes cannot be misread.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Random, non-guessable session code. It carries no condition information. */
export function newCode(existing: Iterable<string> = []): string {
  const used = new Set(existing);
  const buf = new Uint32Array(1);
  for (let attempt = 0; attempt < 500; attempt++) {
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(buf);
    else buf[0] = Math.floor(Math.random() * 0xffffffff);

    let value = buf[0];
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += ALPHABET[value % 32];
      value = Math.floor(value / 32);
    }
    const code = `NS-${suffix}`;
    if (!used.has(code)) return code;
  }
  return `NS-${Date.now().toString(32).toUpperCase().slice(-4)}`;
}

/* ------------------------------------------------------ blind allocation */

function shuffledBlock(): Condition[] {
  // Block of two: one active, one sham. Guarantees balance every two
  // sessions, which matters for small within-subject samples.
  const block: Condition[] = ['active', 'sham'];
  if (Math.random() < 0.5) block.reverse();
  return block;
}

function readAlloc(): Condition[] {
  try {
    const raw = localStorage.getItem(ALLOC_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c): c is Condition => c === 'active' || c === 'sham');
  } catch {
    return [];
  }
}

/** Draw the next condition from the persisted balanced queue. */
export function nextCondition(): Condition {
  let queue = readAlloc();
  if (queue.length === 0) queue = shuffledBlock();
  const condition = queue.shift()!;
  try {
    localStorage.setItem(ALLOC_KEY, JSON.stringify(queue));
  } catch {
    /* ignore */
  }
  return condition;
}

export function allocationRemaining(): number {
  return readAlloc().length;
}

export function resetAllocation(): void {
  try {
    localStorage.removeItem(ALLOC_KEY);
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ pin */

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPin(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(`neurosound:${pin}`);
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return toHex(new Uint8Array(digest));
  }
  // Non-secure context fallback. Weak, and labelled as such in the UI.
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `fnv:${h.toString(16)}`;
}

export function hasPin(): boolean {
  try {
    return !!localStorage.getItem(PIN_KEY);
  } catch {
    return false;
  }
}

export async function setPin(pin: string): Promise<void> {
  localStorage.setItem(PIN_KEY, await hashPin(pin));
}

export async function verifyPin(pin: string): Promise<boolean> {
  try {
    const stored = localStorage.getItem(PIN_KEY);
    if (!stored) return false;
    return (await hashPin(pin)) === stored;
  } catch {
    return false;
  }
}

export function clearPin(): void {
  try {
    localStorage.removeItem(PIN_KEY);
  } catch {
    /* ignore */
  }
}

/* --------------------------------------------------------------- export */

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(records: SessionRecord[]): string {
  const columns = [...BASE_COLUMNS, ...PARAM_COLUMNS, ...RATING_COLUMNS, ...TAIL_COLUMNS];
  const rows = [...records]
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map((r) => {
      const flat: Record<string, unknown> = {
        ...r,
        focus: r.ratings?.focus ?? '',
        calm: r.ratings?.calm ?? '',
        alert: r.ratings?.alert ?? '',
        accuracyPct: r.accuracyPct ?? '',
        reactionMs: r.reactionMs ?? '',
        ...r.params
      };
      return columns.map((c) => csvCell(flat[c])).join(',');
    });
  return [columns.join(','), ...rows].join('\r\n');
}

export function toJson(records: SessionRecord[]): string {
  return JSON.stringify(
    {
      app: 'NeuroSound',
      format: 'sessions.v1',
      exportedAt: new Date().toISOString(),
      count: records.length,
      records
    },
    null,
    2
  );
}

export function parseImport(text: string): SessionRecord[] {
  const data: unknown = JSON.parse(text);
  const list = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { records?: unknown }).records)
      ? (data as { records: unknown[] }).records
      : null;
  if (!list) throw new Error('JSON sem uma lista de sessões.');
  const records = list.filter(isRecord).map(normalizeRecord);
  if (records.length === 0) throw new Error('Nenhuma sessão válida encontrada no arquivo.');
  return records;
}

export function downloadText(filename: string, text: string, mime = 'text/plain'): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------------------------------------- dev tools */

if (import.meta.env.DEV) {
  (window as any).__nsSession = {
    toCsv,
    toJson,
    newCode,
    nextCondition,
    allocationRemaining,
    resetAllocation,
    hashPin,
    verifyPin,
    loadRecords,
    clearRecords
  };
}
