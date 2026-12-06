import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS } from './protocols';
import type { SessionRecord } from './session';
import { bangSummary, sessionReport, studyReport } from './report';

function makeRecord(id: string, overrides: Partial<SessionRecord> = {}): SessionRecord {
  return {
    id,
    startedAt: '2026-01-01T00:00:00.000Z',
    endedAt: '2026-01-01T00:20:00.000Z',
    condition: 'active',
    sham: 'off',
    blind: true,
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
    beatPerceived: 'yes',
    guess: 'active',
    notes: '',
    appVersion: '1.3.0',
    dspVersion: 'a'.repeat(64),
    ...overrides
  };
}

describe('Bang index', () => {
  it('counts correct, incorrect, unsure and missing per condition', () => {
    const summary = bangSummary([
      makeRecord('NS-1', { condition: 'active', guess: 'active' }),
      makeRecord('NS-2', { condition: 'active', guess: 'sham' }),
      makeRecord('NS-3', { condition: 'active', guess: 'unsure' }),
      makeRecord('NS-4', { condition: 'sham', guess: 'sham' }),
      makeRecord('NS-5', { condition: 'sham', guess: '' }),
      makeRecord('NS-6', { condition: 'sham', guess: 'active', blind: false })
    ]);

    expect(summary.active).toMatchObject({
      correct: 1,
      incorrect: 1,
      unsure: 1,
      missing: 0,
      responses: 3
    });
    expect(summary.active.index).toBe(0);
    expect(summary.sham).toMatchObject({
      correct: 1,
      incorrect: 0,
      unsure: 0,
      missing: 1,
      responses: 1
    });
    expect(summary.sham.index).toBe(1);
  });

  it('returns null when nobody answered', () => {
    const summary = bangSummary([makeRecord('NS-1', { guess: '' })]);
    expect(summary.active.responses).toBe(0);
    expect(summary.active.index).toBeNull();
  });
});

describe('session report', () => {
  it('hides the condition and sham type while a blind session is sealed', () => {
    const report = sessionReport(
      makeRecord('NS-HIDDEN', { sham: 'silent', condition: 'sham', guess: 'active' }),
      { revealed: false, generatedAt: new Date('2026-01-02T00:00:00.000Z') }
    );
    expect(report).toContain('oculta (sessão cega)');
    expect(report).not.toContain('sham silencioso');
    expect(report).not.toContain('| Condição | sham |');
    expect(report).not.toContain('| Controle |');
  });

  it('shows condition and sham after reveal', () => {
    const report = sessionReport(
      makeRecord('NS-OPEN', { sham: 'silent', condition: 'sham' }),
      { revealed: true, generatedAt: new Date('2026-01-02T00:00:00.000Z') }
    );
    expect(report).toContain('| Condição | sham |');
    expect(report).toContain('| Controle | sham silencioso |');
  });
});

describe('study report', () => {
  it('summarises conditions, phones and Bang without inferential statistics', () => {
    const report = studyReport(
      [
        makeRecord('NS-1', { condition: 'active', guess: 'active', headphones: true }),
        makeRecord('NS-2', { condition: 'active', guess: 'sham', headphones: false }),
        makeRecord('NS-3', { condition: 'sham', guess: 'sham', headphones: null }),
        makeRecord('NS-4', { condition: 'sham', guess: 'unsure', blind: false })
      ],
      new Date('2026-01-02T00:00:00.000Z')
    );

    expect(report).toContain('| Ativa | 2 | 1 | 1 (50%) |');
    expect(report).toContain('| Sham | 2 | 1 | 1 (50%) |');
    expect(report).toContain('| Ativa | 2 | 1 | 1 | 0 | 0 | +0,00 |');
    expect(report).toContain('| Sham | 1 | 1 | 0 | 0 | 0 | +1,00 |');
    expect(report).toContain('descritivo');
  });

  it('handles an empty history', () => {
    const report = studyReport([], new Date('2026-01-02T00:00:00.000Z'));
    expect(report).toContain('Nenhuma sessão registrada');
  });
});
