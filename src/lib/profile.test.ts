import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS } from './protocols';
import {
  buildTelemetry,
  sendTelemetry,
  telemetryEndpoint,
  type Stats
} from './profile';
import type { SessionRecord } from './session';

const stats: Stats = { appOpens: 3, diagnosticsRuns: 1, sessionsStarted: 2 };

const record: SessionRecord = {
  id: 'NS-SECRET',
  startedAt: '2026-01-01T00:00:00.000Z',
  endedAt: '2026-01-01T00:20:00.000Z',
  condition: 'active',
  sham: 'off',
  blind: false,
  headphones: true,
  participant: 'PARTICIPANTE-123',
  protocolId: 'focus',
  protocolName: 'Foco',
  mode: 'monaural',
  noiseType: 'pink',
  params: { ...DEFAULT_PARAMS },
  plannedMinutes: 20,
  elapsedSec: 1200,
  ratings: { focus: 9, calm: 8, alert: 7 },
  accuracyPct: 99,
  reactionMs: 987654,
  beatPerceived: 'yes',
  guess: 'active',
  notes: 'NOTA-PRIVADA',
  appVersion: '1.2.0',
  dspVersion: 'hash'
};

describe('telemetry payload', () => {
  it('aggregates usage without participant codes, notes or scores', () => {
    const payload = buildTelemetry([record], stats);
    const json = JSON.stringify(payload);

    expect(json).not.toContain('PARTICIPANTE-123');
    expect(json).not.toContain('NOTA-PRIVADA');
    expect(json).not.toContain('NS-SECRET');
    expect(json).not.toContain('987654');
    expect(json).not.toContain('2026-01-01');

    expect(payload.sessions.total).toBe(1);
    expect(payload.sessions.completed).toBe(1);
    expect(payload.sessions.totalMinutes).toBe(20);
    expect(payload.sessions.byProtocol.focus).toBe(1);
    expect(payload.sessions.byCondition).toEqual({ active: 1, sham: 0 });
  });

  it('has no endpoint by default', () => {
    expect(telemetryEndpoint()).toBe('');
  });

  it('refuses to send without a configured endpoint', async () => {
    await expect(sendTelemetry(buildTelemetry([record], stats))).rejects.toThrow(
      /Nenhum endpoint/
    );
  });
});
