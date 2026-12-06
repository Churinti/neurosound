# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).
O projeto segue versionamento semântico na medida do possível: a versão do app e o
`dspVersion` (SHA-256 do worklet) são independentes de propósito.

> Este changelog começa na v1.2.0. Versões anteriores não foram rastreadas aqui;
> o histórico de decisões está em [`docs/DECISIONS.md`](docs/DECISIONS.md).

## [1.3.0] — 2026-12-06

### Adicionado

- **Fluxo guiado pós-sessão:** o botão de revelar condições fica bloqueado até
  “ouviu o batimento?” e o palpite de condição serem registrados em sessão cega.
  O formulário mostra o progresso do fluxo (fones → sessão → batimento → palpite →
  revelar).
- **Recuperação de sessão órfã:** sessão iniciada e nunca encerrada pode ser
  finalizada como interrompida (com nota e duração limitada) ou descartada.
- **Relatório local (.md):** relatório por sessão e relatório descritivo do estudo
  com cobertura de fones, percepção do batimento e índice de Bang. Sem p-valor.
- **Wake Lock:** a tela permanece acesa durante a sessão quando o navegador suporta.
- **E2E com Playwright** para gate de fones, ciclo de sessão, guardrail de 30 Hz,
  fluxo pós-sessão, exportação CSV e modo participante.
- **Pacote open source:** `CITATION.cff`, `CONTRIBUTING.md`, `SECURITY.md`,
  templates de issue/PR, Dependabot e `docs/ROADMAP.md`.
- **`npm audit` no CI** e actions atualizadas para as majors que rodam em Node 24.

### Alterado

- O preset **Foco** documenta que o ASSR de 40 Hz foi medido com portadora de
  ~400 Hz e que o preset usa 220 Hz (ajustável). O default **não** mudou.
- Versão do app para `1.3.0` e pill do Perfil/rodapés para v1.3.

### Não alterado

- DSP, worklet, schema do CSV (32 colunas) e formato do JSON.
- Nenhum claim clínico foi adicionado.

## [1.2.0] — 2026-12-05

### Adicionado

- Selo de evidência por preset (ASSR estabelecido, evidência limitada, base teórica,
  não estabelecido).
- Guardrail de Δf > 30 Hz no modo binatural, com sugestão de monaural.
- Confirmação de fones e teste L/R por sessão, gravados em `headphones`.
- Campos “ouviu o batimento?” (`beatPerceived`) e palpite de condição (`guess`).
- Índice de Bang no `scripts/analyze_sessions.py`, apenas para sessões cegas.
- `docs/REFERENCES.md` e `docs/PREREGISTRATION.md`.
- CSV de 29 para 32 colunas.

### Corrigido

- Aviso de falha do `localStorage` reativo nas telas de Sessões e Perfil.

[1.3.0]: https://github.com/Churinti/neurosound/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/Churinti/neurosound/releases/tag/v1.2.0
