import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { DEFAULT_PARAMS, type AtisParams } from './protocols';
import {
  appendRecord,
  clearRecords,
  loadRecords,
  mergeRecords,
  nextCondition,
  parseImport,
  recoverInterrupted,
  removeRecord,
  resetAllocation,
  returnCondition,
  setPin,
  storageAvailable,
  storageStatus,
  toCsv,
  updateRecord,
  type SessionRecord
} from './session';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }

  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

function makeRecord(id: string, overrides: Partial<SessionRecord> = {}): SessionRecord {
  return {
    id,
    startedAt: '2026-01-01T00:00:00.000Z',
    endedAt: '2026-01-01T00:20:00.000Z',
    condition: 'active',
    sham: 'off',
    blind: false,
    headphones: true,
    participant: 'P01',
    protocolId: 'focus',
    protocolName: 'Foco',
    mode: 'monaural',
    noiseType: 'pink',
    params: { ...DEFAULT_PARAMS },
    plannedMinutes: 20,
    elapsedSec: 1200,
    ratings: { focus: 5, calm: 5, alert: 5 },
    accuracyPct: 80,
    reactionMs: 450,
    beatPerceived: '',
    guess: '',
    notes: '',
    appVersion: '1.2.0',
    dspVersion: 'abc',
    ...overrides
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemoryStorage());
  clearRecords();
  resetAllocation();
});

describe('CSV export', () => {
  it('neutralises spreadsheet formulas in text fields', () => {
    const csv = toCsv([
      makeRecord('NS-A', { notes: '=HYPERLINK("http://example.com")' })
    ]);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).not.toContain(',=HYPERLINK');
  });

  it('keeps negative numeric parameters numeric', () => {
    const params: AtisParams = { ...DEFAULT_PARAMS, itdBias: -0.0007 };
    const csv = toCsv([makeRecord('NS-B', { params })]);
    expect(csv).toContain(',-0.0007,');
  });

  it('exports the method columns with machine-readable values', () => {
    const csv = toCsv([
      makeRecord('NS-M', {
        headphones: true,
        beatPerceived: 'yes',
        guess: 'sham'
      })
    ]);
    const [head, row] = csv.split('\r\n');
    const columns = head.split(',');
    const values = Object.fromEntries(columns.map((c, i) => [c, row.split(',')[i]]));
    expect(columns).toHaveLength(32);
    expect(values.headphones).toBe('true');
    expect(values.beatPerceived).toBe('yes');
    expect(values.guess).toBe('sham');
  });
});

describe('import normalisation', () => {
  it('fills missing fields with safe defaults', () => {
    const [rec] = parseImport(
      JSON.stringify({
        records: [{ id: 'NS-OLD', startedAt: '2025-01-01T00:00:00.000Z', condition: 'sham' }]
      })
    );
    expect(rec.params).toEqual(DEFAULT_PARAMS);
    expect(rec.plannedMinutes).toBe(20);
    expect(rec.elapsedSec).toBe(0);
    expect(rec.mode).toBe('binaural');
    expect(rec.noiseType).toBe('pink');
    expect(rec.ratings).toBeNull();
    expect(rec.accuracyPct).toBeNull();
    expect(rec.reactionMs).toBeNull();
    expect(rec.headphones).toBeNull();
    expect(rec.beatPerceived).toBe('');
    expect(rec.guess).toBe('');
  });

  it('clamps out-of-range parameters and scores', () => {
    const [rec] = parseImport(
      JSON.stringify({
        records: [
          {
            id: 'NS-CLAMP',
            startedAt: '2025-01-01T00:00:00.000Z',
            condition: 'active',
            params: { carrierFreq: 9999, deltaFreq: -10, noiseLevel: 5 },
            accuracyPct: 150,
            reactionMs: -5,
            beatPerceived: 'maybe',
            guess: 'active-ish',
            ratings: { focus: 99, calm: 5, alert: 5 }
          }
        ]
      })
    );
    expect(rec.params.carrierFreq).toBe(900);
    expect(rec.params.deltaFreq).toBe(0.5);
    expect(rec.params.noiseLevel).toBe(0.3);
    expect(rec.accuracyPct).toBe(100);
    expect(rec.reactionMs).toBeNull();
    expect(rec.beatPerceived).toBe('');
    expect(rec.guess).toBe('');
    expect(rec.ratings?.focus).toBe(10);
  });

  it('rejects invalid and oversized JSON with a friendly message', () => {
    expect(() => parseImport('{nope')).toThrow(/JSON inválido/);
    expect(() => parseImport('{"records": [{"id": "x"}]}')).toThrow(/Nenhuma sessão válida/);
    expect(() => parseImport('x'.repeat(5 * 1024 * 1024 + 1))).toThrow(/grande demais/);
  });
});

describe('storage fallback', () => {
  it('appends and updates records through localStorage', () => {
    expect(appendRecord(makeRecord('NS-A'))).toHaveLength(1);
    const updated = updateRecord('NS-A', { notes: 'depois' });
    expect(updated[0].notes).toBe('depois');
    expect(loadRecords()).toHaveLength(1);
    expect(storageAvailable()).toBe(true);
  });

  it('keeps records in memory when writes fail and recovers later', () => {
    const failing = new MemoryStorage();
    failing.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    vi.stubGlobal('localStorage', failing);
    clearRecords();

    expect(appendRecord(makeRecord('NS-B'))).toHaveLength(1);
    expect(storageAvailable()).toBe(false);
    expect(get(storageStatus).available).toBe(false);
    expect(updateRecord('NS-B', { notes: 'em memória' })[0].notes).toBe('em memória');

    vi.stubGlobal('localStorage', new MemoryStorage());
    const recovered = appendRecord(makeRecord('NS-C'));
    expect(recovered).toHaveLength(2);
    expect(storageAvailable()).toBe(true);
    expect(get(storageStatus).available).toBe(true);
  });

  it('merges imported records by id', () => {
    appendRecord(makeRecord('NS-A', { notes: 'antigo' }));
    const merged = mergeRecords([makeRecord('NS-A', { notes: 'novo' }), makeRecord('NS-B')]);
    expect(merged).toHaveLength(2);
    expect(merged.find((r) => r.id === 'NS-A')?.notes).toBe('novo');
  });

  it('recovers an interrupted session without inventing a longer duration', () => {
    appendRecord(
      makeRecord('NS-ORPHAN', {
        endedAt: '',
        elapsedSec: 0,
        plannedMinutes: 20,
        startedAt: '2026-01-01T00:00:00.000Z',
        notes: 'sono curto'
      })
    );
    const now = new Date('2026-01-03T00:00:00.000Z');
    const [rec] = recoverInterrupted('NS-ORPHAN', now);
    expect(rec.endedAt).toBe(now.toISOString());
    expect(rec.elapsedSec).toBe(20 * 60);
    expect(rec.notes).toContain('sono curto');
    expect(rec.notes).toContain('[sessão interrompida]');
  });

  it('uses the wall-clock duration when it is shorter than planned', () => {
    appendRecord(
      makeRecord('NS-SHORT', {
        endedAt: '',
        elapsedSec: 0,
        plannedMinutes: 20,
        startedAt: '2026-01-01T00:00:00.000Z'
      })
    );
    const [rec] = recoverInterrupted('NS-SHORT', new Date('2026-01-01T00:10:00.000Z'));
    expect(rec.elapsedSec).toBe(600);
  });

  it('does not touch a session that already ended', () => {
    appendRecord(makeRecord('NS-DONE'));
    const [rec] = recoverInterrupted('NS-DONE', new Date('2026-02-01T00:00:00.000Z'));
    expect(rec.endedAt).toBe('2026-01-01T00:20:00.000Z');
  });

  it('removes only the requested record', () => {
    appendRecord(makeRecord('NS-A'));
    appendRecord(makeRecord('NS-B'));
    const left = removeRecord('NS-A');
    expect(left.map((r) => r.id)).toEqual(['NS-B']);
    expect(loadRecords().map((r) => r.id)).toEqual(['NS-B']);
  });
});

describe('blind allocation', () => {
  it('returns a drawn condition to the front of the queue', () => {
    resetAllocation();
    const first = nextCondition();
    returnCondition(first);
    expect(nextCondition()).toBe(first);
  });

  it('balances each block of two', () => {
    resetAllocation();
    const first = nextCondition();
    const second = nextCondition();
    expect(new Set([first, second])).toEqual(new Set(['active', 'sham']));
  });
});

describe('PIN storage', () => {
  it('reports a friendly error when localStorage refuses the write', async () => {
    const failing = new MemoryStorage();
    failing.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    vi.stubGlobal('localStorage', failing);
    await expect(setPin('1234')).rejects.toThrow(/salvar o PIN/);
  });
});
