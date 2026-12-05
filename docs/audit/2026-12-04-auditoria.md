# Auditoria técnica — NeuroSound aTIS

- **Data:** 2026-12-04
- **Commit auditado:** `725cf39` (`fix: match the Pix card to the account holder shown by DICT`)
- **Escopo:** código-fonte, páginas estáticas, scripts, workflows e documentação operacional do repositório.
- **Ambiente:** Windows 10, Node.js `v22.17.0`, npm `11.5.2`, Chrome headless via Playwright.
- **Natureza:** auditoria somente leitura. Nenhuma correção de código foi aplicada.

## 1. Veredito executivo

O projeto está **buildável, tipado e sem vulnerabilidades conhecidas nas dependências** (`npm audit`: 0). A arquitetura é coerente com a proposta: SPA estática, processamento de áudio no navegador, persistência local e deploy no GitHub Pages, sem backend, banco, Docker ou telemetria obrigatória.

A auditoria encontrou, porém, **cinco problemas de alta prioridade que afetam o uso real**:

1. uma corrida entre `stop()` e `start()` que deixa a interface dizendo “sessão ativa” com o `AudioContext` suspenso (áudio mudo);
2. o cronômetro da sessão conta ticks de `setInterval`, não tempo de parede, e atrasa em aba em segundo plano;
3. registros são silenciosamente perdidos quando o `localStorage` falha (modo privado, cota, bloqueio);
4. o formulário de resultado volta vazio depois de trocar de aba, podendo sobrescrever dados já salvos;
5. controles estruturais (cego, duração, protocolo) podem ser alterados no meio de uma sessão, deixando o registro inconsistente com o que foi exibido.

Há ainda um problema de segurança de exportação (injeção de fórmula em CSV) e uma série de riscos médios de integridade, desempenho e acessibilidade. O plano de correção está em [`2026-12-04-plano-de-implementacao.md`](./2026-12-04-plano-de-implementacao.md).

## 2. Mapeamento do projeto

### 2.1 Estrutura

| Caminho | Conteúdo |
|---|---|
| `src/` | SPA Svelte 5 + TypeScript |
| `src/App.svelte` | orquestração da sessão, transporte, parâmetros, diálogos e navegação |
| `src/components/` | `HeadStage`, `Scope`, `Diagnostics`, `Sessions`, `Profile`, `Slider`, `ParticipantView`, `ParticipantDialog`, `PinDialog` |
| `src/lib/` | `engine.ts`, `analysis.ts`, `session.ts`, `profile.ts`, `protocols.ts`, `selftest.ts`, `worklet.ts` |
| `public/` | `atis-processor.js`, `ajuda.html`, `apoie.html`, `CNAME`, `favicon.svg` |
| `scripts/` | `worklet-hash.mjs`, `analyze_sessions.py` |
| `.github/workflows/` | `ci.yml`, `deploy.yml` |
| `docs/` | documentação de ajuda, privacidade, escopo, validação, decisões e apoio |
| `index.html` | entrada Vite com metadados e Open Graph |

### 2.2 Stack

| Camada | Tecnologia | Observação |
|---|---|---|
| UI | Svelte `^5.60.0` | runes (`$state`, `$derived`, `$effect`, `$props`) |
| Build | Vite `^8.4.1` | saída estática em `dist/` |
| Tipos | TypeScript `^6.0.3` + `svelte-check` `^4.7.9` | `strict: true` |
| DSP | Web Audio API + `AudioWorkletProcessor` | `public/atis-processor.js` autocontido |
| Persistência | `localStorage` | sem backend, conta ou banco |
| Deploy | GitHub Actions + GitHub Pages | domínio customizado `neurosound.singularislabs.com.br` |
| Análise externa | Python 3 padrão | `scripts/analyze_sessions.py`, sem dependências |
| Testes | **não há suíte JS** | apenas `svelte-check`, build e diagnóstico in-app de 16 verificações |

### 2.3 Chaves de armazenamento local

| Chave | Conteúdo |
|---|---|
| `neurosound.sessions.v1` | histórico de sessões |
| `neurosound.alloc.v1` | fila balanceada de condições ativa/sham |
| `neurosound.pin.v1` | hash do PIN de experimentador |
| `neurosound.blind.v1` | preferência de sessão cega |
| `neurosound.participant.v1` | código do participante |
| `neurosound.profile.v1` | perfil local |
| `neurosound.telemetry.v1` | consentimento de telemetria (opt-in) |
| `neurosound.stats.v1` | contadores agregados |
| `neurosound.telemetry.lastSent.v1` | data do último envio |

### 2.4 Fluxo principal

1. O usuário escolhe protocolo, modo, ruído e parâmetros.
2. `App.svelte` cria/retoma o `AudioContext` e carrega `atis-processor.js` via `audioWorklet.addModule()`.
3. O worklet sintetiza o estímulo; um `AnalyserNode` alimenta os medidores e o escopo.
4. Ao iniciar, um `SessionRecord` é criado e persistido imediatamente (sessão interrompida também é dado).
5. Ao encerrar, o registro recebe `endedAt`, `elapsedSec` e o ganho final.
6. O histórico pode ser exportado em CSV/JSON, importado, analisado pelo script Python e apagado.

## 3. Comandos executados e resultados

| Comando | Resultado |
|---|---|
| `npm run check` | **0 erros, 0 avisos** (`svelte-check`) |
| `npm run build` | **sucesso** em ~441 ms; 131 módulos; JS 124,70 kB (44,38 kB gzip); CSS 18,54 kB (4,64 kB gzip) |
| `npm audit --json` | **0 vulnerabilidades** (0 low, 0 moderate, 0 high, 0 critical) |
| `npm run hash:worklet` | `a91ab117d70ec52f29098b359588d9b60c0a982cef62c2adfd86fc973d31fe0e` |
| `python -m py_compile scripts/analyze_sessions.py` | **ok** |
| `python scripts/analyze_sessions.py <csv sintético> --metric accuracyPct --boot 1000` | **ok**; saída pareada e IC bootstrap |
| Suíte JS (Jest/Vitest/etc.) | **não existe** |
| Playwright (Chrome headless) | reproduções descritas na seção 4 |

### 3.1 O que foi validado em runtime

| Cenário | Resultado |
|---|---|
| Início de sessão | `AudioContext` em `running`, botão “Encerrar sessão” |
| Encerrar e reiniciar em 150 ms | **falha reproduzida**: `AudioContext` em `suspended`, botão ainda “Encerrar sessão” |
| Alternar “Cega” durante sessão manual | **falha reproduzida**: UI “sessão cega”, registro com `blind: false` |
| Trocar 20 min → 10 min durante sessão | **falha reproduzida**: cronômetro vai para `10:00`, registro mantém `plannedMinutes: 20` |
| Salvar resultado, trocar de aba e voltar | **falha reproduzida**: registro com `accuracyPct: 42` e notas, formulário vazio |
| Iniciar sessão com `localStorage.setItem` falhando | **falha reproduzida**: nenhuma sessão no histórico; registro perdido |
| Definir PIN com `localStorage.setItem` falhando | **falha reproduzida**: `pageerror: quota`, nenhuma mensagem na UI |
| Exportar CSV com nota `=HYPERLINK(...)` | **falha reproduzida**: fórmula preservada no CSV |
| `spectrum([1], sr, { nfft: 8 })` | **falha reproduzida**: `mags` com `NaN` |
| `decimate(x, 0)` | **falha reproduzida**: `RangeError: Invalid typed array length: Infinity` |
| `zeroCrossFrequency([], sr)` | **falha reproduzida**: `NaN` |

## 4. Achados

### 4.1 Críticos e altos

#### C1 — Corrida entre `stop()` e `start()` deixa o áudio suspenso

- **Onde:** `src/lib/engine.ts:138-151` (`stop`), `src/lib/engine.ts:126-136` (`start`), `src/lib/engine.ts:179-188` (`dispose`).
- **O que acontece:** `stop()` agenda `ctx.suspend()` em `setTimeout(..., 1300)`. Se o usuário reiniciar antes de 1,3 s, `start()` retoma o contexto, mas o timeout antigo ainda dispara e suspende o áudio. A UI continua em `playing = true`, o cronômetro segue e o usuário não ouve nada.
- **Agravante:** `dispose()` não cancela o timeout. Se a página for desmontada antes, o callback chama `suspend()` em contexto fechado, gerando rejeição não tratada.
- **Evidência (Playwright):**
  ```json
  {"after_start":{"state":"running","fade":0.3987},
   "after_quick_restart":{"state":"suspended","fade":0.7081,"play":"Encerrar sessão"}}
  ```
- **Impacto:** perda silenciosa de estímulo em uma sessão que o registro trata como concluída. É o achado mais grave para a validade dos dados.
- **Correção proposta:** guardar o id do timeout e uma geração (`generation`); `start()` e `dispose()` limpam o timeout; o callback só suspende se a geração ainda for a mesma e o contexto ainda for o atual. Adicionar `.catch(() => {})` no `suspend()`.
- **Teste de aceite:** Playwright inicia, encerra e reinicia em 150 ms; após 1,6 s, `ctx.state === 'running'` e o botão continua “Encerrar sessão”. Repetir com `dispose()` e verificar ausência de `pageerror`.

#### C2 — Cronômetro usa contagem de ticks, não tempo de parede

- **Onde:** `src/App.svelte:147-155`.
- **O que acontece:** o efeito faz `remaining -= 1` a cada callback de `setInterval`. Em aba em segundo plano o navegador estrangula timers (1/s e depois 1/min); a sessão dura mais que o planejado. O registro usa `wallSec` no encerramento, mas `elapsedSec` é limitado a `plannedMinutes * 60`, então o CSV pode dizer “20 min” para uma sessão de 35 min.
- **Evidência:** trocar a duração durante a sessão mostrou `19:59 → 10:00` com `plannedMinutes: 20`; o mecanismo é o mesmo que causa o atraso em background.
- **Impacto:** dados de duração incorretos e sessões mais longas que o protocolo.
- **Correção proposta:** guardar `sessionEndsAt = Date.now() + sessionMinutes * 60_000`; a cada tick calcular `remaining = max(0, ceil((sessionEndsAt - Date.now()) / 1000))`; encerrar quando chegar a zero. Usar um único intervalo e limpar no encerramento.
- **Teste de aceite:** simular throttling (intervalo lento) e verificar que `remaining` converge para o tempo real; sessão de 1 min encerra em ~60 s de parede.

#### C3 — Registros são perdidos quando o `localStorage` falha

- **Onde:** `src/lib/session.ts:113-147` (`persist`, `appendRecord`, `updateRecord`, `mergeRecords`).
- **O que acontece:** `persist()` engole a exceção. Em seguida, `appendRecord()` retorna `loadRecords()` — que relê o storage antigo. O comentário diz que “a lista em memória continua funcionando”, mas a lista retornada não contém a alteração. O mesmo vale para `updateRecord()` e `mergeRecords()`.
- **Evidência:** com `Storage.prototype.setItem` lançando para `neurosound.sessions.v1`, após iniciar e encerrar uma sessão: `history_rows: 0`, `storage: null`.
- **Impacto:** em modo privado, cota cheia ou storage bloqueado, o experimento parece funcionar mas nenhum dado é gravado; o usuário só descobre depois.
- **Correção proposta:** `persist()` retorna `boolean`; `appendRecord`/`updateRecord`/`mergeRecords` retornam o array pretendido (ordenado) independentemente do sucesso; expor um aviso visível (“não foi possível salvar neste navegador”) em `Sessions`/`Profile`. `setPin` deve lançar erro amigável em vez de estourar.
- **Teste de aceite:** com storage falhando, a sessão aparece no histórico em memória e a UI mostra aviso; ao restaurar o storage, o próximo salvamento persiste.

#### C4 — Formulário de resultado fica obsoleto após remontar a aba

- **Onde:** `src/App.svelte:349-364` (`saveRatings`), `src/components/Sessions.svelte:73-84` (efeito de carga).
- **O que acontece:** `saveRatings()` atualiza `records`, mas não atualiza `lastEnded`. Ao trocar para “Perfil” e voltar para “Sessão”, `Sessions` é remontado e o efeito lê o `lastEnded` antigo, preenchendo o formulário com os valores anteriores. Clicar em “Salvar resultado” de novo sobrescreve o registro com valores vazios/antigos.
- **Evidência:** registro salvo com `accuracyPct: 42` e `notes: "teste de persistencia"`; após ida e volta, `#ns-acc` e `#ns-notes` voltaram vazios.
- **Impacto:** perda de dados de resultado; o CSV exportado pode ficar sem acurácia/notas.
- **Correção proposta:** em `saveRatings`, atualizar `lastEnded` para o registro recém-atualizado; em `Sessions`, rastrear o último `id` carregado e só resetar o formulário quando o `id` mudar (não a cada nova referência do objeto). Manter o selo “salvo” após salvar.
- **Teste de aceite:** salvar, trocar de aba, voltar; os valores continuam preenchidos; salvar de novo mantém os mesmos dados.

#### C5 — Controles estruturais podem mudar no meio da sessão

- **Onde:** `src/App.svelte:97` (`locked = blind && playing`), `src/App.svelte:226-237` (`selectProtocol`), `src/App.svelte:389-393` (`setSession`), `src/App.svelte:722-726` (botões Manual/Cega), `src/App.svelte:599-604` (10/20/30 min).
- **O que acontece:** durante uma sessão manual, `locked` é falso. O usuário pode:
  - mudar para “Cega” no meio da sessão: a UI passa a dizer “sessão cega”, mas o registro já criado tem `blind: false` e condição `active`/`sham` manual;
  - trocar 20 min por 10 min: o cronômetro reinicia em `10:00`, mas `plannedMinutes` do registro continua 20;
  - trocar de protocolo: parâmetros mudam ao vivo, mas o snapshot do registro continua o do início.
- **Evidência:** `stage_pill: "sessão cega · condição oculta"` com `record_blind: false`; `timer_after_click_10min: "10:00"` com `record_plannedMinutes: 20`.
- **Impacto:** o registro deixa de descrever o que foi executado; quebra a interpretação do teste pareado.
- **Correção proposta:** congelar controles estruturais sempre que `playing` (não só quando `blind`): botões Manual/Cega, duração, seleção de protocolo e carregamento de registro. Manter parâmetros de DSP ao vivo apenas no modo manual e gravar o snapshot final no encerramento (ver M5). Alternativa mais conservadora: congelar todos os parâmetros durante qualquer sessão.
- **Teste de aceite:** com sessão em andamento, os botões estruturais ficam `disabled`; após encerrar, voltam a funcionar.

#### C6 — Injeção de fórmula em CSV exportado

- **Onde:** `src/lib/session.ts:306-329` (`csvCell`, `toCsv`).
- **O que acontece:** campos de texto controlados pelo usuário (notas, código do participante) são exportados sem neutralizar prefixos de fórmula (`=`, `+`, `-`, `@`, tab, CR). Ao abrir o CSV no Excel/LibreOffice, a célula pode ser interpretada como fórmula.
- **Evidência:** nota `=HYPERLINK("http://evil.example","click")` foi exportada literalmente no CSV.
- **Impacto:** execução de fórmula no computador de quem analisa os dados; risco de phishing/execução local.
- **Correção proposta:** em `csvCell`, para valores que não são `number`, prefixar `'` quando a string começar com `=`, `+`, `-`, `@`, tab ou CR. Preservar números negativos (parâmetros) sem prefixo.
- **Teste de aceite:** exportar nota maliciosa e verificar que a célula começa com `'`; importar de volta e ver o texto original sem o prefixo (ou documentar que o prefixo é só de exportação).

### 4.2 Médios

#### M1 — `setPin` sem tratamento de erro e sem feedback na UI

- **Onde:** `src/lib/session.ts:282-284`; `src/components/Sessions.svelte:122-147`.
- **O que acontece:** `setPin()` chama `localStorage.setItem` sem `try/catch`. O formulário inline de `Sessions` faz `await setPin(pin)` sem `try/catch`. Com storage indisponível, vira rejeição não tratada; o usuário não vê erro.
- **Evidência:** `pageerror: quota`, formulário permaneceu sem mensagem.
- **Correção:** `setPin` lança `Error('Não foi possível salvar o PIN neste navegador.')`; `Sessions.submitPin` captura e mostra em `pinError`. O `PinDialog` já captura, então continua funcionando.

#### M2 — Alocações por frame nos medidores

- **Onde:** `src/lib/engine.ts:154-173`.
- **O que acontece:** `readMeters()` cria `new Float32Array(fftSize)` (4096 floats ≈ 16 kB) a cada chamada; o app chama a 20 Hz, gerando ~320 kB/s de lixo. `readSpectrum()` também aloca e não é usado em lugar nenhum.
- **Correção:** buffers reutilizáveis no `AtisEngine` (`meterBuf`, `spectrumBuf`), realocando só quando o tamanho mudar; remover `readSpectrum` ou reutilizá-lo no `Scope`.

#### M3 — Dois loops de `requestAnimationFrame` rodam mesmo em espera

- **Onde:** `src/components/HeadStage.svelte:163-197`, `src/components/Scope.svelte:104-137`.
- **O que acontece:** ambos desenham a 60 fps continuamente, mesmo com `playing = false`. Em idle, o app consome CPU/energia sem necessidade; em notebooks, aquece e reduz bateria.
- **Correção:** iniciar o loop apenas quando `playing`; em espera, desenhar um frame estático. No `HeadStage`, a animação decorativa pode rodar a 10 fps ou ser desligada com `prefers-reduced-motion`. No `Scope`, desenhar o overlay “pausado” uma vez.

#### M4 — Sorteio cego é consumido antes de o áudio iniciar

- **Onde:** `src/App.svelte:245-269`.
- **O que acontece:** `nextCondition()` remove uma condição da fila balanceada antes de `engine.start()`. Se o início falhar (AudioWorklet indisponível, política de autoplay, erro de módulo), a condição é perdida e o balanceamento ativa/sham quebra. `sham` também fica com o valor efetivo mesmo sem sessão.
- **Correção:** chamar `await engine.init()` antes do sorteio; depois sortear, configurar e iniciar o fade. Em caso de falha no `start()`, devolver a condição à fila (`returnCondition`) e resetar `sham`. Alternativa: sortear somente depois de `engine.start()` e aplicar o sham antes do fade (exige separar `init` de `start`).

#### M5 — Mudanças ao vivo não entram no registro

- **Onde:** `src/App.svelte:309-328` (`stopSession` grava apenas `masterGain`), `src/App.svelte:108-119` (aplica parâmetros ao vivo).
- **O que acontece:** no modo manual, o usuário pode alterar portadora, Δf, CFC, ruído etc. durante a sessão. O registro guarda o snapshot do início e só atualiza `masterGain` no fim. O CSV não descreve o estímulo realmente executado.
- **Correção recomendada:** no encerramento, gravar `params`, `mode` e `noiseType` finais quando `!blind` (no cego os parâmetros já estão travados). Documentar que o CSV é um retrato final, não uma série temporal. Se a intenção for rigor total, congelar todos os parâmetros durante a sessão.

#### M6 — Carregar, editar, importar e apagar durante sessão

- **Onde:** `src/App.svelte:331-347` (`loadRecord`), `src/App.svelte:758-775` (props de `Sessions`/`Profile`), `src/components/Sessions.svelte:169-190`, `src/components/Profile.svelte:94-109`.
- **O que acontece:** é possível carregar outro registro, importar JSON, limpar o histórico ou “Apagar tudo” enquanto uma sessão está em andamento. Isso pode apagar o registro corrente ou trocar parâmetros/duração no meio da sessão.
- **Correção:** passar `playing` para `Sessions` e `Profile` e desabilitar ações destrutivas/carregamento durante a sessão, com `title` explicando. Alternativa: encerrar a sessão antes de executar a ação, com confirmação.

#### M7 — `AtisEngine.init()` pode vazar `AudioContext`

- **Onde:** `src/lib/engine.ts:52-87`.
- **O que acontece:** o contexto é criado antes de `addModule()` e da criação do node. Se qualquer etapa falhar, o `AudioContext` não é fechado e `this.ctx` não é atribuído; tentativas repetidas acumulam contextos.
- **Correção:** `try/catch` em volta de `addModule`/node; em falha, `await ctx.close().catch(() => {})` e relançar o erro. Só atribuir `this.ctx`/`this.node` após sucesso.

#### M8 — Casos-limite em `analysis.ts`

- **Onde:** `src/lib/analysis.ts:107-136` (`spectrum`), `:157-163` (`decimate`), `:187-194` (`zeroCrossFrequency`).
- **O que acontece:** a janela Hann usa `(n - 1)`; com `n = 1` e `nfft > 1`, gera `NaN`. `decimate(x, 0)` lança `RangeError`. `zeroCrossFrequency([])` retorna `NaN`.
- **Evidência:** `spectrum([1], 48000, { nfft: 8 })` → `[NaN, NaN, NaN, NaN]`; `decimate([1,2,3], 0)` → `RangeError`; `zeroCrossFrequency([], 48000)` → `NaN`.
- **Correção:** `const denom = n > 1 ? n - 1 : 1`; validar `factor` inteiro ≥ 1; retornar 0 para sinal vazio. Adicionar testes unitários.

#### M9 — Normalização de importação incompleta

- **Onde:** `src/lib/session.ts:80-96` (`isRecord`, `normalizeRecord`), `src/lib/session.ts:345-356` (`parseImport`).
- **O que acontece:** `isRecord` valida apenas `id`, `startedAt` e `condition`. Um JSON importado pode não ter `params`, `mode`, `noiseType`, `ratings`, etc. `loadRecord` faz `params = { ...r.params }` (objeto vazio) e os sliders/engine recebem `undefined`; `toCsv` pode gerar colunas vazias; `buildTelemetry` cria chaves `undefined`.
- **Correção:** normalizar todos os campos com defaults e validar tipos; clampar `params` em `PARAM_RANGES`; rejeitar registros sem campos críticos. Fazer o mesmo em `loadRecords` para dados antigos/corrompidos.

#### M10 — Acurácia e tempo de reação sem validação de faixa

- **Onde:** `src/components/Sessions.svelte:149-155`, `:306-331`.
- **O que acontece:** os inputs têm `min`/`max`, mas o valor digitado é salvo como está; `150%` ou `-10 ms` entram no registro e no CSV.
- **Correção:** validar/clamp `accuracyPct` em 0–100 e `reactionMs` ≥ 0; mostrar mensagem se inválido em vez de salvar silenciosamente.

#### M11 — `stopSession()` não é idempotente

- **Onde:** `src/App.svelte:147-155`, `:309-328`.
- **O que acontece:** o timer pode chamar `stopSession()` a cada segundo enquanto o `await engine.stop()` não termina; o usuário também pode clicar. Cada chamada reagenda fade/suspend. `currentSession` é anulado na primeira, mas `engine.stop()` é chamado de novo.
- **Correção:** flag `stopping` ou `busy`; retornar cedo se já estiver encerrando; limpar o intervalo imediatamente ao chegar a zero; opcionalmente definir `playing = false` antes do await para parar timer/UI.

#### M12 — Diálogos sem foco preso, Escape ou foco inicial

- **Onde:** `src/components/PinDialog.svelte:64-119`, `src/components/ParticipantDialog.svelte:48-89`.
- **O que acontece:** `role="dialog" aria-modal="true"` sem mover o foco para dentro, sem prender Tab e sem fechar com Escape; o fundo continua focável. Leitores de tela e teclado podem escapar do diálogo.
- **Correção:** focar o primeiro input ao abrir; tratar `keydown` Escape; prender Tab entre os controles; restaurar o foco ao fechar; `aria-describedby` para descrição/erro. Considerar `<dialog>` nativo.

#### M13 — Sem `prefers-reduced-motion`

- **Onde:** `src/app.css:164-174` (animação `breathe`), transições em vários seletores.
- **O que acontece:** usuários com sensibilidade a movimento não têm como reduzir animações.
- **Correção:** media query `prefers-reduced-motion: reduce` desligando `animation`/`transition`; opcionalmente desligar a animação idle do `HeadStage`.

#### M14 — Envio de telemetria sem timeout

- **Onde:** `src/lib/profile.ts:183-199`.
- **O que acontece:** `fetch` sem `AbortController`; se o endpoint não responder, o botão fica “Enviando…” indefinidamente.
- **Correção:** `AbortController` com timeout (ex.: 10 s) e mensagem de erro amigável; opcionalmente `keepalive` não é necessário.

#### M15 — Hash do worklet pode atrasar o início da sessão

- **Onde:** `src/App.svelte:267-269`, `src/lib/worklet.ts:18-30`.
- **O que acontece:** `startSession` aguarda `Promise.all([engine.start(), workletSha256()])`. O áudio começa, mas `playing`/registro/timer só são liberados depois do hash. Se o fetch do worklet travar, a UI fica “Iniciando…” e a sessão não é registrada.
- **Correção:** timeout no fetch do hash; ou criar o registro imediatamente com `dspVersion: ''` e atualizar quando o hash chegar (se a sessão ainda existir). Não bloquear o transporte pelo hash.

#### M16 — `applyParams` não valida faixa

- **Onde:** `src/lib/engine.ts:110-124`.
- **O que acontece:** valores importados/corrompidos fora de `PARAM_RANGES` são passados a `setTargetAtTime`; dependendo do navegador, podem ser clampados silenciosamente ou lançar. O estado interno fica com valor inválido.
- **Correção:** clampar cada chave com `PARAM_RANGES` antes de aplicar e armazenar o valor clampado.

#### M17 — Worklet aceita configuração arbitrária

- **Onde:** `public/atis-processor.js:169-185`.
- **O que acontece:** `onMessage` aceita qualquer string para `mode`, `noiseType` e `sham`. Um valor inválido pode deixar o processador sem batimento ou em modo inesperado.
- **Correção:** validar contra allowlists (`binaural|monaural|hybrid`, `pink|brown|white`, `off|silent|detuned`); ignorar valores inválidos.

#### M18 — Estatística com n pequeno é apresentada como “consistente”

- **Onde:** `scripts/analyze_sessions.py:79-102`, `:154-202`.
- **O que acontece:** com `n = 2`, o script imprime `p = 0,0000` (aproximação normal inválida) e “efeito positivo consistente”, apesar do aviso `n < 20`. Isso pode ser lido como evidência.
- **Correção:** para `n < 20`, não calcular/emitir p inferencial nem veredito de efeito; rotular como “piloto, descritivo”. Para `n >= 20`, manter o teste com a ressalva de aproximação. Rejeitar valores não finitos (`NaN`, `inf`) em `to_float`; validar `--boot >= 1`.

### 4.3 Baixos e limpeza

| ID | Onde | Achado | Correção |
|---|---|---|---|
| L1 | `index.html:19-22` | `og:image` aponta para `raw.githubusercontent.com` (requisição externa de crawler; não é runtime) | copiar a imagem para `public/og.png` e usar URL absoluta do domínio |
| L2 | `.github/workflows/*.yml` | aviso de Node 20 obsoleto nas actions | atualizar majors das actions quando estável; não bloqueia |
| L3 | `public/atis-processor.js:20,25,276-279` | comentário diz “ILD ±4,5 dB”, mas cada ouvido recebe ±2,25 dB (diferença interaural de 4,5 dB) | clarificar o comentário |
| L4 | `src/components/Sessions.svelte:149-155` | selo “salvo ✓” permanece após editar o formulário | resetar `saved` em `oninput` |
| L5 | `src/components/Sessions.svelte:169-184` | erro de importação usa `pinError` e abre o formulário de PIN | separar `importError` e mostrar abaixo do botão Importar |
| L6 | projeto | não há suíte de testes JS | adicionar Vitest (ou `node:test` + transpilação) para `analysis.ts`/`session.ts`; rodar no CI |
| L7 | `src/lib/session.ts:259-294` | PIN é SHA-256 sem salt e fallback FNV; é proteção contra revelação acidental, não segurança forte | manter e documentar (já documentado); opcional PBKDF2 com salt |
| L8 | `index.html` | sem CSP | opcional; páginas são estáticas e sem terceiros; CSP exigiria ajustes para o script inline de `apoie.html` |
| L9 | `vite.config.ts:11-14` | `server.host: true` expõe o dev server na rede local | usar `host: 'localhost'` por padrão ou documentar |
| L10 | `src/lib/engine.ts:168-173` | `readSpectrum` não é usado | remover ou reutilizar no `Scope` |

### 4.4 Pontos que estão corretos

- Nenhum `innerHTML`, `eval`, `new Function` ou `document.write` no código.
- Nenhum script de terceiros, cookie, analytics ou requisição externa em runtime no app; `apoie.html` e `ajuda.html` são autocontidos (o link do Buy Me a Coffee só é acessado por clique).
- Nenhum segredo/credencial no repositório; a chave Pix é pública por natureza e a página usa EVP.
- `npm audit`: 0 vulnerabilidades.
- `strict: true` e `svelte-check` sem erros/avisos.
- Exportação CSV tem BOM e escapa aspas/quebras de linha corretamente (o problema é só a fórmula).
- Telemetria é opt-in, desligada por padrão, agregada e sem PII; o endpoint é opcional.
- O diagnóstico in-app executa o worklet real em `OfflineAudioContext` e cobre 16 verificações, incluindo 44,1 kHz.
- O worklet tem DC blocker, limitador por amostra, soft clip, fade e sham; não há NaN no caminho normal.
- O build de produção inclui `atis-processor.js`, `ajuda.html`, `apoie.html` e `CNAME`; o deploy valida esses arquivos.

## 5. Riscos residuais e limitações da auditoria

- Não existe suíte de testes automatizados; a validação comportamental foi feita com Playwright em Chrome headless, não em Safari/Firefox.
- O diagnóstico de 16 verificações é uma excelente rede de segurança de DSP, mas não cobre a lógica de sessão, persistência, PIN, importação/exportação ou interface.
- Testes de throttling de aba em segundo plano foram inferidos do código e de uma simulação de timer; não foram medidos 5+ minutos de background.
- A análise estatística com n pequeno foi testada com CSV sintético; o problema é de interpretação, não de crash.
- O `docs/tTIS-review.pdf` continua ignorado e sem licença de redistribuição definida; não foi auditado por não estar versionado.

## 6. Artefatos

- Este relatório: `docs/audit/2026-12-04-auditoria.md`
- Plano de implementação: `docs/audit/2026-12-04-plano-de-implementacao.md`

Nenhuma correção foi aplicada. O próximo passo depende de aprovação explícita no chat.
