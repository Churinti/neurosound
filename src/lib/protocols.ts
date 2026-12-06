export type Mode = 'binaural' | 'monaural' | 'hybrid';
export type NoiseType = 'pink' | 'brown' | 'white';
export type EvidenceLevel = 'mechanism' | 'limited' | 'theoretical' | 'not-established';

export interface Evidence {
  level: EvidenceLevel;
  /** Short label shown next to the protocol. */
  label: string;
  /** One honest sentence about what the evidence does and does not support. */
  note: string;
}

export interface AtisParams {
  carrierFreq: number;
  deltaFreq: number;
  cfcDepth: number;
  cfcFreq: number;
  spatialRate: number;
  spatialDepth: number;
  itdBias: number;
  noiseLevel: number;
  masterGain: number;
}

export const DEFAULT_PARAMS: AtisParams = {
  carrierFreq: 250,
  deltaFreq: 10,
  cfcDepth: 0,
  cfcFreq: 6,
  spatialRate: 0.08,
  spatialDepth: 0.35,
  itdBias: 0,
  noiseLevel: 0.06,
  masterGain: 0.2
};

export const PARAM_RANGES: Record<keyof AtisParams, { min: number; max: number; step: number; unit: string }> = {
  carrierFreq: { min: 60, max: 900, step: 1, unit: 'Hz' },
  deltaFreq: { min: 0.5, max: 60, step: 0.5, unit: 'Hz' },
  cfcDepth: { min: 0, max: 1, step: 0.01, unit: '' },
  cfcFreq: { min: 0.5, max: 12, step: 0.1, unit: 'Hz' },
  spatialRate: { min: 0, max: 2, step: 0.01, unit: 'Hz' },
  spatialDepth: { min: 0, max: 1, step: 0.01, unit: '' },
  itdBias: { min: -0.0007, max: 0.0007, step: 0.00005, unit: 's' },
  noiseLevel: { min: 0, max: 0.3, step: 0.005, unit: '' },
  masterGain: { min: 0, max: 0.9, step: 0.01, unit: '' }
};

export interface Protocol {
  id: string;
  name: string;
  band: string;
  tagline: string;
  /** Why this delivery mode was chosen. Shown in the UI. */
  rationale: string;
  /** Honest evidence label; never a clinical claim. */
  evidence: Evidence;
  accent: string;
  mode: Mode;
  params: AtisParams;
  sessionMinutes: number;
}

export const PROTOCOLS: Protocol[] = [
  {
    id: 'focus',
    name: 'Foco',
    band: 'Gamma 40 Hz',
    tagline: 'Vigília atenta e processamento rápido',
    rationale:
      '40 Hz é entregue em modo monaural isocrônico. Batimentos binaurais acima de ~30 Hz são pouco confiáveis; o gating monaural gera um ASSR de 40 Hz mensurável nos dois hemisférios.',
    evidence: {
      level: 'mechanism',
      label: 'ASSR estabelecido',
      note: '40 Hz monaural evoca ASSR; o estudo de referência usou portadora de ~400 Hz, e aqui o padrão é 220 Hz (ajustável). Efeito cognitivo não estabelecido (Schwarz & Taylor, 2005; Ingendoh et al., 2023).'
    },
    accent: '#5eead4',
    mode: 'monaural',
    sessionMinutes: 20,
    params: {
      ...DEFAULT_PARAMS,
      carrierFreq: 220,
      deltaFreq: 40,
      spatialDepth: 0.25,
      noiseLevel: 0.03
    }
  },
  {
    id: 'flow',
    name: 'Fluxo',
    band: 'Alpha 10 Hz',
    tagline: 'Calma alerta, leitura e escrita',
    rationale:
      '10 Hz no modo binaural clássico: é a faixa onde o complexo olivar superior resolve diferenças de fase com maior precisão.',
    evidence: {
      level: 'limited',
      label: 'Evidência limitada',
      note: 'Meta-análise de 22 estudos relata efeito médio (g = 0,45), com alta heterogeneidade; não é previsão individual (Garcia-Argibay et al., 2019).'
    },
    accent: '#a5b4fc',
    mode: 'binaural',
    sessionMinutes: 20,
    params: {
      ...DEFAULT_PARAMS,
      carrierFreq: 200,
      deltaFreq: 10,
      spatialDepth: 0.45,
      noiseLevel: 0.05
    }
  },
  {
    id: 'learn',
    name: 'Aprender',
    band: 'Theta–Gamma 6/40',
    tagline: 'Acoplamento cruzado para memória de trabalho',
    rationale:
      'Híbrido: o batimento de 40 Hz é aninhado em ciclos de 6 Hz, inspirado no modelo de acoplamento theta–gamma associado a codificação e recuperação de memória.',
    evidence: {
      level: 'theoretical',
      label: 'Base teórica',
      note: 'Modelo theta–gamma de memória de trabalho; sem ensaio humano consistente com este estímulo (Lisman & Jensen, 2013).'
    },
    accent: '#fbbf24',
    mode: 'hybrid',
    sessionMinutes: 25,
    params: {
      ...DEFAULT_PARAMS,
      carrierFreq: 240,
      deltaFreq: 40,
      cfcFreq: 6,
      cfcDepth: 0.55,
      spatialDepth: 0.3,
      noiseLevel: 0.04
    }
  },
  {
    id: 'calm',
    name: 'Calma',
    band: 'Theta 6 Hz',
    tagline: 'Transição para relaxamento profundo',
    rationale:
      '6 Hz binaural com portadora de 180 Hz. A portadora fica na faixa de máxima sensibilidade a ITD, o que torna o batimento mais estável e perceptível.',
    evidence: {
      level: 'limited',
      label: 'Evidência limitada',
      note: 'Theta binaural tem evidência de baixa certeza e resultados heterogêneos (Fatima et al., 2026; Ingendoh et al., 2023).'
    },
    accent: '#67e8f9',
    mode: 'binaural',
    sessionMinutes: 15,
    params: {
      ...DEFAULT_PARAMS,
      carrierFreq: 180,
      deltaFreq: 6,
      spatialRate: 0.05,
      spatialDepth: 0.5,
      noiseLevel: 0.06
    }
  },
  {
    id: 'sleep',
    name: 'Sono',
    band: 'Delta 2 Hz',
    tagline: 'Desaceleração antes de dormir',
    rationale:
      '2 Hz binaural com portadora baixa (150 Hz) e ruído marrom: o ruído grave reduz a saliência do tom puro, que costuma causar fadiga auditiva.',
    evidence: {
      level: 'not-established',
      label: 'Não estabelecido',
      note: 'Sem evidência de melhora do sono com estímulo aberto; CLAS exige EEG e não é o que o app faz (Dudysová et al., 2024; Perrault et al., 2025).'
    },
    accent: '#818cf8',
    mode: 'binaural',
    sessionMinutes: 30,
    params: {
      ...DEFAULT_PARAMS,
      carrierFreq: 150,
      deltaFreq: 2,
      spatialRate: 0.03,
      spatialDepth: 0.6,
      noiseLevel: 0.09
    }
  }
];

export function findProtocol(id: string): Protocol {
  return PROTOCOLS.find((p) => p.id === id) ?? PROTOCOLS[0];
}
