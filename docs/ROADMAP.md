# Roadmap do NeuroSound

Documento vivo. Ordem definida por **impacto científico e risco**. Itens concluídos
ficam registrados para não virarem folclore; itens futuros são intenção, não promessa.

> Regra: nenhuma melhoria de software substitui dados. A prioridade máxima continua
> sendo rodar o piloto e publicar o resultado, inclusive o nulo.

---

## 1. Como ler

| Marcador | Significado |
|---|---|
| `[x]` | concluído e verificado |
| `[ ]` | pendente |
| `[~]` | em andamento nesta versão |
| **P0** | bloqueia uso científico ou quebra confiança |
| **P1** | melhora o método ou protege regressão |
| **P2** | alcance, conforto e manutenção |
| **P3** | ideia; exige decisão ou recurso externo |

---

## 2. Concluído — v1.3

### 2.1 Blindagem de engenharia e open source

- [x] **R1. E2E com Playwright** para os fluxos críticos: gate de fones, início/fim
  de sessão, guardrail de 30 Hz, fluxo pós-sessão, exportação CSV e modo
  participante. Motivo: os testes unitários não tocam no navegador.
- [x] **R2. Pacote de citação e release:** `CITATION.cff`, `CHANGELOG.md`,
  `CONTRIBUTING.md`, templates de issue/PR e `docs/ROADMAP.md`.
- [x] **R3. Higiene de dependências:** Dependabot, `npm audit` no CI e actions
  atualizadas para as majors que rodam em Node 24.
- [x] **R4. DOI de software (Zenodo):** preparar o release para arquivamento e
  documentar o passo a passo. O DOI em si depende de ativar a integração no Zenodo.

### 2.2 Método e uso em laboratório

- [x] **R5. Fluxo guiado pós-sessão:** fones → sessão → “ouviu o batimento?” →
  palpite → só então revelar. O botão de revelar fica bloqueado até o palpite (e o
  batimento) estarem registrados em sessão cega.
- [x] **R6. Recuperação de sessão órfã:** sessão iniciada e nunca encerrada (aba
  fechada, crash) pode ser finalizada como interrompida ou descartada, sem inventar
  duração.
- [x] **R7. Relatório local (.md):** relatório por sessão e relatório descritivo do
  estudo com cobertura de fones, batimento e índice de Bang — para quem não roda
  Python. Sem p-valor e sem inferência.
- [x] **R8. Wake Lock:** manter a tela acesa durante a sessão quando o navegador
  suportar; documentar que o áudio ainda pode parar em segundo plano.
- [x] **R9. Divergência de portadora do Foco:** documentar que o ASSR de 40 Hz foi
  medido com portadora de ~400 Hz e que o preset usa 220 Hz (ajustável). Não mudar o
  default sem dados.
- [x] **R10. Versão 1.3.0:** schema CSV mantém 32 colunas; nenhuma mudança de DSP.

> **Verificação da v1.3 (2026-12-06):** `check`, 35 testes unitários, 6 testes E2E e
> build verdes localmente e no CI; deploy do commit `190a676` publicado em
> `neurosound.singularislabs.com.br`, com os mesmos hashes de asset do build local;
> `/ajuda.html` e `/apoie.html` em v1.3.

---

## 3. Próximo — pesquisa

- [ ] **R11. Teste de atrito com 5–10 pessoas** (não é piloto): achar fricção de
  instalação, fones, volume e formulário antes de gastar amostra.
- [ ] **R12. Piloto formal** com n ≈ 20–30, pré-registro no OSF, três braços
  (ativa, sham, silêncio) e relatório CONSORT-piloto.
- [ ] **R13. Medir detectabilidade do sham** em vez de assumi-la; registrar
  acertos por condição e discutir a falha de cegamento.
- [ ] **R14. Comparar 220 Hz × 400 Hz no preset Foco** e decidir o default com
  base em ASSR medido, não em preferência.
- [ ] **R15. Calibração de volume por limiar auditivo** para estimar ganho relativo
  do fone, com linguagem de segurança (não de diagnóstico).
- [ ] **R16. Terceiro braço (silêncio) no sorteio do app**, se o piloto confirmar
  que o operador consegue manter o protocolo.
- [ ] **R17. Publicar o resultado**, inclusive nulo, com dados agregados e
  `dspVersion` do worklet.

---

## 4. Depois — alcance e produto

- [ ] **R18. PWA instalável + cache offline** para laboratório sem rede.
- [ ] **R19. Sessão de áudio em background** (Capacitor/foreground service) — exige
  empacotamento e teste em iOS/Android.
- [ ] **R20. Interface EN** com i18n mínimo; README EN já existe.
- [ ] **R21. Relatório HTML autocontido** com gráficos descritivos, sem scripts
  externos.
- [ ] **R22. Página “Pesquisa & Open Source” na Singularis Labs** linkando demo,
  repositório, OSF e DOI.
- [ ] **R23. Teste de polaridade absoluta** com arquivo de referência ou microfone.

---

## 5. Fora do roadmap (decidido)

- **Painel de p-valor no app.** Risco de uso indevido; a análise inferencial fica no
  script auditável. O app só gera relatório descritivo.
- **tFUS/LIFU, CLAS com EEG, GENUS como “upgrade”.** Mudam hardware, regulação ou
  desenho; ver `docs/SCOPE.md`.
- **Paywall, trial, anúncio, telemetria obrigatória.** Contradizem o modelo do
  projeto; ver `docs/DECISIONS.md` e `docs/PRIVACY.md`.

---

## 6. Critério de conclusão de cada item

Um item só é marcado `[x]` quando:

1. o código e a documentação estão no mesmo commit;
2. `npm run check`, `npm test`, `npm run test:e2e` e `npm run build` passam;
3. o comportamento foi verificado no preview ou em produção;
4. o CHANGELOG registra o que mudou e o que **não** mudou.

---

Voltar para o [README](../README.md) · [HELP](HELP.md) · [DECISIONS](DECISIONS.md) ·
[PREREGISTRATION](PREREGISTRATION.md).
