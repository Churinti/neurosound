import {
  DEFAULT_PARAMS,
  PARAM_RANGES,
  type AtisParams,
  type Mode,
  type NoiseType
} from './protocols';
import type { ShamKind } from './engine';
import { writable } from 'svelte/store';

export type Condition = 'active' | 'sham';
/** Self-report asked after the session. Empty means "not answered". */
export type BeatPerception = 'yes' | 'no' | 'unsure' | '';
/** Post-session guess used for the Bang blinding index. Empty means "not answered". */
export type ConditionGuess = 'active' | 'sham' | 'unsure' | '';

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
  /** Confirmed by the operator before the session; null for legacy records. */
  headphones: boolean | null;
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
  beatPerceived: BeatPerception;
  guess: ConditionGuess;
  notes: string;
  appVersion: string;
  /** SHA-256 of the worklet bytes that produced the stimulus. Empty for legacy records. */
  dspVersion: string;
}

export interface SessionOutcome {
  ratings: Ratings;
  accuracyPct: number | null;
  reactionMs: number | null;
  beatPerceived: BeatPerception;
  guess: ConditionGuess;
  notes: string;
}

export const APP_VERSION = '1.3.0';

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
  'headphones',
  'protocolId',
  'protocolName',
  'mode',
  'noiseType',
  'plannedMinutes',
  'elapsedSec'
];

const RATING_COLUMNS = ['focus', 'calm', 'alert'];
const TAIL_COLUMNS = [
  'accuracyPct',
  'reactionMs',
  'beatPerceived',
  'guess',
  'notes',
  'dspVersion'
];

/* -------------------------------------------------------------- storage */

/** In-memory mirror used when localStorage is unavailable or full. */
let memoryRecords: SessionRecord[] = [];
let storageBroken = false;
let lastStorageError: string | null = null;

export interface StorageStatus {
  available: boolean;
  error: string | null;
}

/**
 * Reactive mirror of the storage state. Components subscribe to this store so
 * the warning appears as soon as a write fails, even mid-session.
 */
export const storageStatus = writable<StorageStatus>({ available: true, error: null });

function setStorageState(available: boolean, error?: unknown): void {
  storageBroken = !available;
  lastStorageError = available
    ? null
    : error instanceof Error
      ? error.message
      : error
        ? String(error)
        : lastStorageError;
  storageStatus.set({ available, error: lastStorageError });
}

function isRecord(v: unknown): v is SessionRecord {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.startedAt === 'string' &&
    (r.condition === 'active' || r.condition === 'sham')
  );
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampParam(key: keyof AtisParams, value: unknown): number {
  const range = PARAM_RANGES[key];
  const fallback = DEFAULT_PARAMS[key];
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.min(range.max, Math.max(range.min, n));
}

function normalizeParams(value: unknown): AtisParams {
  const source = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const params = { ...DEFAULT_PARAMS };
  for (const key of Object.keys(DEFAULT_PARAMS) as (keyof AtisParams)[]) {
    params[key] = clampParam(key, source[key]);
  }
  return params;
}

function normalizeRatings(value: unknown): Ratings | null {
  if (!value || typeof value !== 'object') return null;
  const r = value as Record<string, unknown>;
  const focus = finiteOr(r.focus, NaN);
  const calm = finiteOr(r.calm, NaN);
  const alert = finiteOr(r.alert, NaN);
  if (!Number.isFinite(focus) || !Number.isFinite(calm) || !Number.isFinite(alert)) return null;
  const clamp = (n: number) => Math.min(10, Math.max(0, n));
  return { focus: clamp(focus), calm: clamp(calm), alert: clamp(alert) };
}

/** Keep old JSON/localStorage records importable after new columns are added. */
function normalizeRecord(input: SessionRecord): SessionRecord {
  const r = input as unknown as Record<string, unknown>;
  const mode: Mode =
    r.mode === 'monaural' || r.mode === 'hybrid' ? r.mode : 'binaural';
  const noiseType: NoiseType =
    r.noiseType === 'brown' || r.noiseType === 'white' ? r.noiseType : 'pink';
  const sham: ShamKind =
    r.sham === 'silent' || r.sham === 'detuned' ? r.sham : 'off';

  const accuracy = finiteOr(r.accuracyPct, NaN);
  const reaction = finiteOr(r.reactionMs, NaN);
  const planned = finiteOr(r.plannedMinutes, 20);
  const elapsed = finiteOr(r.elapsedSec, 0);

  return {
    id: String(r.id),
    startedAt: typeof r.startedAt === 'string' ? r.startedAt : '',
    endedAt: typeof r.endedAt === 'string' ? r.endedAt : '',
    condition: r.condition === 'sham' ? 'sham' : 'active',
    sham,
    blind: r.blind === true,
    headphones: typeof r.headphones === 'boolean' ? r.headphones : null,
    participant: typeof r.participant === 'string' ? r.participant : '',
    protocolId:
      typeof r.protocolId === 'string' && r.protocolId ? r.protocolId : 'focus',
    protocolName:
      typeof r.protocolName === 'string' && r.protocolName ? r.protocolName : 'Foco',
    mode,
    noiseType,
    params: normalizeParams(r.params),
    plannedMinutes: planned > 0 ? Math.min(180, planned) : 20,
    elapsedSec: elapsed >= 0 ? elapsed : 0,
    ratings: normalizeRatings(r.ratings),
    accuracyPct: Number.isFinite(accuracy)
      ? Math.min(100, Math.max(0, accuracy))
      : null,
    reactionMs: Number.isFinite(reaction) && reaction >= 0 ? reaction : null,
    beatPerceived:
      r.beatPerceived === 'yes' || r.beatPerceived === 'no' || r.beatPerceived === 'unsure'
        ? r.beatPerceived
        : '',
    guess:
      r.guess === 'active' || r.guess === 'sham' || r.guess === 'unsure' ? r.guess : '',
    notes: typeof r.notes === 'string' ? r.notes : '',
    appVersion: typeof r.appVersion === 'string' ? r.appVersion : '',
    dspVersion: typeof r.dspVersion === 'string' ? r.dspVersion : ''
  };
}

function sortRecords(records: SessionRecord[]): SessionRecord[] {
  return records.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

function parseStored(raw: string | null): SessionRecord[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return sortRecords(parsed.filter(isRecord).map(normalizeRecord));
}

/**
 * Read the persisted history. If storage is unavailable, the in-memory list
 * is returned so the current session is never silently lost.
 */
export function loadRecords(): SessionRecord[] {
  if (storageBroken) return [...memoryRecords];
  try {
    const records = parseStored(localStorage.getItem(RECORDS_KEY));
    memoryRecords = records;
    return [...records];
  } catch (error) {
    setStorageState(false, error);
    return [...memoryRecords];
  }
}

/** `true` when the last write reached localStorage. */
export function storageAvailable(): boolean {
  return !storageBroken;
}

export function storageErrorMessage(): string | null {
  return lastStorageError;
}

function persist(records: SessionRecord[]): boolean {
  const trimmed = records.slice(0, MAX_RECORDS);
  memoryRecords = trimmed;
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(trimmed));
    setStorageState(true);
    return true;
  } catch (error) {
    setStorageState(false, error);
    return false;
  }
}

export function appendRecord(rec: SessionRecord): SessionRecord[] {
  const all = sortRecords([rec, ...loadRecords()]).slice(0, MAX_RECORDS);
  persist(all);
  return all;
}

export function updateRecord(id: string, patch: Partial<SessionRecord>): SessionRecord[] {
  const all = loadRecords().map((r) => (r.id === id ? { ...r, ...patch } : r));
  persist(all);
  return all;
}

export function clearRecords(): void {
  memoryRecords = [];
  try {
    localStorage.removeItem(RECORDS_KEY);
    setStorageState(true);
  } catch (error) {
    setStorageState(false, error);
  }
}

export function removeRecord(id: string): SessionRecord[] {
  const all = loadRecords().filter((r) => r.id !== id);
  persist(all);
  return all;
}

/**
 * Close a session that never reached `stopSession` (tab closed, crash, power
 * loss). The original start time is preserved, the duration is capped at the
 * planned length, and the record is marked as interrupted instead of pretending
 * the participant completed the protocol.
 */
export function recoverInterrupted(id: string, now: Date = new Date()): SessionRecord[] {
  const rec = loadRecords().find((r) => r.id === id);
  if (!rec || rec.endedAt) return loadRecords();

  const startedMs = Date.parse(rec.startedAt);
  const wallSec = Number.isFinite(startedMs)
    ? Math.max(0, Math.round((now.getTime() - startedMs) / 1000))
    : 0;
  const elapsedSec = Math.min(rec.plannedMinutes * 60, wallSec);
  const marker = '[sessão interrompida]';
  const notes = rec.notes.includes(marker)
    ? rec.notes
    : `${rec.notes ? `${rec.notes} ` : ''}${marker} finalizada em ${now.toISOString()}`;

  return updateRecord(id, {
    endedAt: now.toISOString(),
    elapsedSec,
    notes: notes.trim()
  });
}

export function mergeRecords(incoming: SessionRecord[]): SessionRecord[] {
  const map = new Map(loadRecords().map((r) => [r.id, r]));
  for (const r of incoming) map.set(r.id, r);
  const all = sortRecords([...map.values()]).slice(0, MAX_RECORDS);
  persist(all);
  return all;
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

let memoryAlloc: Condition[] = [];
let allocBroken = false;

function readAlloc(): Condition[] {
  if (allocBroken) return [...memoryAlloc];
  try {
    const raw = localStorage.getItem(ALLOC_KEY);
    if (!raw) {
      memoryAlloc = [];
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      memoryAlloc = [];
      return [];
    }
    memoryAlloc = parsed.filter((c): c is Condition => c === 'active' || c === 'sham');
    return [...memoryAlloc];
  } catch {
    allocBroken = true;
    return [...memoryAlloc];
  }
}

function writeAlloc(queue: Condition[]): void {
  memoryAlloc = [...queue];
  try {
    localStorage.setItem(ALLOC_KEY, JSON.stringify(memoryAlloc));
    allocBroken = false;
  } catch {
    // The queue still balances for this tab via the in-memory copy.
    allocBroken = true;
  }
}

/** Draw the next condition from the persisted balanced queue. */
export function nextCondition(): Condition {
  let queue = readAlloc();
  if (queue.length === 0) queue = shuffledBlock();
  const condition = queue.shift()!;
  writeAlloc(queue);
  return condition;
}

/**
 * Put a condition back at the front of the queue when a session fails to
 * start, so a failed attempt cannot silently unbalance the allocation.
 */
export function returnCondition(condition: Condition): void {
  const queue = readAlloc();
  queue.unshift(condition);
  writeAlloc(queue);
}

export function allocationRemaining(): number {
  return readAlloc().length;
}

export function resetAllocation(): void {
  memoryAlloc = [];
  try {
    localStorage.removeItem(ALLOC_KEY);
    allocBroken = false;
  } catch {
    allocBroken = true;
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
  const hashed = await hashPin(pin);
  try {
    localStorage.setItem(PIN_KEY, hashed);
  } catch {
    throw new Error('Não foi possível salvar o PIN neste navegador.');
  }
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
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let s = String(value);
  // Neutralise spreadsheet formula injection without touching numeric fields
  // (negative DSP parameters stay numbers and keep their sign).
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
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
  // A 5 MB cap keeps a malformed/huge file from freezing the UI.
  if (text.length > 5 * 1024 * 1024) {
    throw new Error('Arquivo grande demais (limite de 5 MB).');
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('JSON inválido: não foi possível ler o arquivo.');
  }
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

if (import.meta.env.DEV && typeof window !== 'undefined') {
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
