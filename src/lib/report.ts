import { APP_VERSION, type SessionRecord } from './session';

/**
 * Descriptive, local-only reports. Deliberately no p-value, no confidence
 * interval and no effect size: those belong to the auditable Python script.
 */

export interface BangCount {
  correct: number;
  incorrect: number;
  unsure: number;
  missing: number;
  responses: number;
  /** `(correct - incorrect) / responses`; null when nobody answered. */
  index: number | null;
}

export type BangSummary = Record<'active' | 'sham', BangCount>;

const EMPTY_BANG: BangCount = {
  correct: 0,
  incorrect: 0,
  unsure: 0,
  missing: 0,
  responses: 0,
  index: null
};

export function bangSummary(records: SessionRecord[]): BangSummary {
  const summary: BangSummary = {
    active: { ...EMPTY_BANG },
    sham: { ...EMPTY_BANG }
  };

  for (const rec of records) {
    if (!rec.blind) continue;
    const condition = rec.condition;
    const bucket = summary[condition];
    if (!bucket) continue;

    if (rec.guess === 'unsure') {
      bucket.unsure += 1;
    } else if (rec.guess === 'active' || rec.guess === 'sham') {
      if (rec.guess === condition) bucket.correct += 1;
      else bucket.incorrect += 1;
    } else {
      bucket.missing += 1;
    }
  }

  for (const condition of ['active', 'sham'] as const) {
    const bucket = summary[condition];
    bucket.responses = bucket.correct + bucket.incorrect + bucket.unsure;
    bucket.index = bucket.responses > 0 ? (bucket.correct - bucket.incorrect) / bucket.responses : null;
  }

  return summary;
}

function text(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

function number(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return value.toFixed(digits).replace('.', ',');
}

function percent(part: number, total: number): string {
  if (total === 0) return '—';
  return `${Math.round((part / total) * 100)}%`;
}

function minutes(seconds: number): string {
  if (!seconds) return '0 min';
  if (seconds < 60) return '<1 min';
  return `${Math.round(seconds / 60)} min`;
}

function beatLabel(value: SessionRecord['beatPerceived']): string {
  if (value === 'yes') return 'sim';
  if (value === 'no') return 'não';
  if (value === 'unsure') return 'não sei';
  return 'não respondido';
}

function guessLabel(value: SessionRecord['guess']): string {
  if (value === 'active') return 'ativa';
  if (value === 'sham') return 'sham';
  if (value === 'unsure') return 'não sei';
  return 'não respondido';
}

function headphonesLabel(value: boolean | null): string {
  if (value === true) return 'confirmados';
  if (value === false) return 'não confirmados';
  return 'não registrado (legado)';
}

function conditionLabel(rec: SessionRecord, revealed: boolean): string {
  if (rec.blind && !revealed) return 'oculta (sessão cega)';
  return rec.condition === 'active' ? 'ativa' : 'sham';
}

function shamLabel(rec: SessionRecord): string {
  if (rec.sham === 'silent') return 'sham silencioso';
  if (rec.sham === 'detuned') return 'sham destoante';
  return 'sem sham';
}

/** Per-session Markdown. Hides the condition while a blind session is sealed. */
export function sessionReport(
  rec: SessionRecord,
  options: { revealed: boolean; generatedAt?: Date } = { revealed: false }
): string {
  const generated = (options.generatedAt ?? new Date()).toISOString();
  const rows: string[] = [
    `| Código | ${text(rec.id)} |`,
    `| Participante | ${text(rec.participant)} |`,
    `| Início | ${text(rec.startedAt)} |`,
    `| Fim | ${text(rec.endedAt)} |`,
    `| Duração | ${minutes(rec.elapsedSec)} (${rec.elapsedSec} s) |`,
    `| Protocolo | ${text(rec.protocolName)} (${text(rec.protocolId)}) |`,
    `| Modo | ${text(rec.mode)} |`,
    `| Ruído | ${text(rec.noiseType)} |`,
    `| Condição | ${conditionLabel(rec, options.revealed)} |`
  ];

  // In a sealed blind record, `sham` encodes the drawn condition (off vs
  // silent/detuned). Printing it would break blinding, so it is omitted.
  if (!rec.blind || options.revealed) rows.push(`| Controle | ${shamLabel(rec)} |`);

  rows.push(
    `| Fones | ${headphonesLabel(rec.headphones)} |`,
    `| Ouviu o batimento? | ${beatLabel(rec.beatPerceived)} |`,
    `| Palpite de condição | ${guessLabel(rec.guess)} |`,
    `| Foco (0–10) | ${rec.ratings ? rec.ratings.focus : '—'} |`,
    `| Calma (0–10) | ${rec.ratings ? rec.ratings.calm : '—'} |`,
    `| Alerta (0–10) | ${rec.ratings ? rec.ratings.alert : '—'} |`,
    `| Acurácia | ${rec.accuracyPct === null ? '—' : `${number(rec.accuracyPct, 1)}%`} |`,
    `| Tempo de reação | ${rec.reactionMs === null ? '—' : `${number(rec.reactionMs, 0)} ms`} |`,
    `| Δf | ${number(rec.params.deltaFreq, 1)} Hz |`,
    `| Portadora | ${number(rec.params.carrierFreq, 0)} Hz |`,
    `| App | ${text(rec.appVersion || APP_VERSION)} |`,
    `| DSP (SHA-256) | ${text(rec.dspVersion)} |`
  );

  const notes = rec.notes.trim()
    ? rec.notes
        .trim()
        .split(/\r?\n/)
        .map((line) => `> ${line}`)
        .join('\n')
    : '—';

  return `# NeuroSound — sessão ${rec.id}

Gerado em ${generated} · relatório local, sem envio a servidor.

| Campo | Valor |
|---|---|
${rows.join('\n')}

## Notas

${notes}

## Limites

- Relatório **descritivo**. Não calcula p-valor, tamanho de efeito nem intervalo de confiança.
- Em sessão cega, a condição e o tipo de sham ficam ocultos até a revelação.
- “Ouviu o batimento?” e o palpite são auto-relato; não medem audição nem cegamento perfeito.
- A análise inferencial oficial é o \`scripts/analyze_sessions.py\`, com o CSV exportado.
- Este documento não é laudo, diagnóstico ou recomendação clínica.
`;
}

/** Aggregate Markdown for the experimenter. Descriptive only. */
export function studyReport(records: SessionRecord[], generatedAt: Date = new Date()): string {
  if (records.length === 0) {
    return `# NeuroSound — relatório descritivo do estudo

Gerado em ${generatedAt.toISOString()}.

Nenhuma sessão registrada.
`;
  }

  const sorted = [...records].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const participants = [...new Set(sorted.map((r) => r.participant.trim()).filter(Boolean))];
  const versions = [...new Set(sorted.map((r) => r.appVersion).filter(Boolean))].sort();
  const dsp = [...new Set(sorted.map((r) => r.dspVersion).filter(Boolean))];
  const bang = bangSummary(sorted);
  const first = sorted[0]?.startedAt ?? '';
  const last = sorted[sorted.length - 1]?.startedAt ?? '';

  const conditionRows = (['active', 'sham'] as const).map((condition) => {
    const subset = sorted.filter((r) => r.condition === condition);
    const unique = new Set(subset.map((r) => r.participant.trim()).filter(Boolean));
    const phones = subset.filter((r) => r.headphones === true).length;
    const beat = (value: SessionRecord['beatPerceived']) =>
      subset.filter((r) => r.beatPerceived === value).length;
    return `| ${condition === 'active' ? 'Ativa' : 'Sham'} | ${subset.length} | ${unique.size} | ${phones} (${percent(phones, subset.length)}) | ${beat('yes')} | ${beat('no')} | ${beat('unsure')} | ${beat('')} |`;
  });

  const bangRows = (['active', 'sham'] as const).map((condition) => {
    const b = bang[condition];
    const n = sorted.filter((r) => r.blind && r.condition === condition).length;
    const bi = b.index === null ? '—' : `${b.index >= 0 ? '+' : ''}${number(b.index, 2)}`;
    return `| ${condition === 'active' ? 'Ativa' : 'Sham'} | ${n} | ${b.correct} | ${b.incorrect} | ${b.unsure} | ${b.missing} | ${bi} |`;
  });

  const dspLines = dsp.length
    ? dsp.map((hash) => `- \`${hash.slice(0, 16)}…\` (${hash.length} caracteres)`).join('\n')
    : '- Nenhum `dspVersion` registrado (sessões antigas ou worklet não lido).';

  return `# NeuroSound — relatório descritivo do estudo

Gerado em ${generatedAt.toISOString()} · app ${APP_VERSION} · **sem envio a servidor**.

## Visão geral

| Item | Valor |
|---|---|
| Sessões | ${sorted.length} |
| Participantes (códigos únicos) | ${participants.length} |
| Primeira sessão | ${text(first)} |
| Última sessão | ${text(last)} |
| Sessões cegas | ${sorted.filter((r) => r.blind).length} |
| Versões do app | ${versions.length ? versions.join(', ') : '—'} |
| Versões de DSP | ${dsp.length} |

## Sessões por condição

| Condição | Sessões | Participantes | Fones confirmados | Batimento sim | não | não sei | sem resposta |
|---|---|---|---|---|---|---|---|
${conditionRows.join('\n')}

> Esta tabela mostra a condição **verdadeira** de todas as sessões. Não entregue
> este relatório ao participante antes da revelação.

## Cegamento (índice de Bang)

Apenas sessões com \`blind=true\`. “Não sei” entra no denominador com 0.

| Condição | Sessões cegas | Corretos | Errados | Não sei | Sem resposta | BI |
|---|---|---|---|---|---|---|
${bangRows.join('\n')}

\`BI = (corretos − errados) / respostas\`. \`0\` é compatível com cegamento perfeito;
\`+1\` significa que todos acertaram. Com n pequeno, o índice é **descritivo**.

## DSP registrado

${dspLines}

## Limites

- Relatório **descritivo**, gerado no navegador. Não substitui
  \`scripts/analyze_sessions.py\` nem um plano de análise pré-registrado.
- Não há p-valor, IC, tamanho de efeito, correção de múltiplas comparações ou
  imputação de dados faltantes.
- Sessões sem confirmação de fones, sem palpite ou com duração zero continuam na
  contagem; exclua-as no script, com critério definido **antes** da coleta.
- Auto-relato é exploratório e sensível a expectativa.
- Este documento não é laudo, diagnóstico ou recomendação clínica.
`;
}
