# Plano de implementação — correções da auditoria

- **Data:** 2026-12-04
- **Base:** commit `725cf39`
- **Relatório:** [`2026-12-04-auditoria.md`](./2026-12-04-auditoria.md)
- **Status:** **aguardando aprovação**. Nada foi alterado no código.

## 1. Objetivo

Corrigir os problemas encontrados na auditoria sem mudar a proposta do projeto: app estático, local-first, sem backend, sem paywall, sem anúncios e sem claims clínicos. A prioridade é **integridade dos dados de sessão** e **previsibilidade do áudio**; desempenho, acessibilidade e limpeza vêm depois.

## 2. Ordem de execução

### Fase 1 — Corretude crítica do áudio e da sessão

#### 1.1 Corrida `stop()` / `start()` (C1)

**Arquivos:** `src/lib/engine.ts`

**Mudanças:**

- Adicionar `private suspendTimer: number | null = null;` e `private generation = 0;`.
- Criar `private clearSuspendTimer(): void`.
- Em `start()`: incrementar `generation`, limpar o timer e retomar o contexto.
- Em `stop()`: incrementar `generation`, capturar `ctx` e `gen`, agendar o suspend e, no callback, só suspender se `gen === this.generation` e `this.ctx === ctx`.
- Em `dispose()`: incrementar `generation`, limpar o timer, fechar o contexto e zerar campos.
- Adicionar `.catch(() => {})` em `ctx.suspend()` para não gerar rejeição não tratada.

**Teste de aceite (Playwright):**

1. Iniciar sessão; aguardar 800 ms.
2. Encerrar; aguardar 150 ms; iniciar de novo.
3. Após 1,6 s, verificar `window.__neurosound.ctx.state === 'running'`.
4. Verificar que o botão continua “Encerrar sessão” e que não há `pageerror`.

#### 1.2 Cronômetro por tempo de parede (C2)

**Arquivos:** `src/App.svelte`

**Mudanças:**

- Adicionar `let sessionEndsAt = $state(0);` (ou `startedAtMs`).
- Em `startSession()`, calcular `startedAtMs = Date.now()` e `sessionEndsAt = startedAtMs + sessionMinutes * 60_000`; usar `new Date(startedAtMs).toISOString()` no registro.
- Substituir o `setInterval` que decrementa por um tick que recalcula:
  ```ts
  const tick = () => {
    const left = Math.max(0, Math.ceil((sessionEndsAt - Date.now()) / 1000));
    remaining = left;
    if (left <= 0) void stopSession();
  };
  tick();
  const id = setInterval(tick, 1000);
  ```
- Garantir que `stopSession()` seja idempotente (ver 1.3) para o tick não chamar várias vezes.
- Em `loadRecord()` e `setSession()`, atualizar `sessionEndsAt` apenas se não estiver tocando (ver 2.4).

**Teste de aceite:**

- Sessão de 1 min encerra em ~60 s de parede.
- Simular timer lento/aba em background e verificar que `remaining` converge para o tempo real, não para a contagem de callbacks.
- Verificar `elapsedSec` do registro coerente com o tempo de parede.

#### 1.3 Encerramento idempotente (M11)

**Arquivos:** `src/App.svelte`

**Mudanças:**

- Adicionar `let stopping = $state(false);`.
- No início de `stopSession()`: se `stopping`, retornar; se não houver `currentSession` e não estiver tocando, retornar.
- Definir `stopping = true`; capturar `rec`; anular `currentSession`; opcionalmente definir `playing = false` antes do await para parar timer/UI.
- Executar `engine.stop()` em `try/finally`, resetar `stopping` no fim.
- Em `startSession()` e `toggle()`, retornar se `stopping` ou `busy`.
- No tick do timer, limpar o intervalo assim que `left <= 0`.

**Teste de aceite:**

- Clicar “Encerrar” várias vezes rapidamente; apenas um fade/suspend é agendado; sem erros.
- Timer não chama `stopSession()` repetidamente após zero.

#### 1.4 Controles estruturais travados durante a sessão (C5)

**Arquivos:** `src/App.svelte`, `src/components/Sessions.svelte` (se necessário)

**Mudanças:**

- Separar `locked` (parâmetros no cego) de `structuralLocked = playing`.
- Desabilitar enquanto `playing`:
  - botões Manual/Cega;
  - botões 10/20/30 min;
  - seleção de protocolo;
  - “Carregar” e “Resultado” no histórico (ver 2.4).
- `setSession()` e `selectProtocol()` retornam cedo se `playing` ou `stopping`.
- Mostrar `title`/hint: “Encerre a sessão para alterar a estrutura”.
- Manter parâmetros de DSP ao vivo apenas no modo manual; no cego, `inert` como hoje.

**Teste de aceite:**

- Durante sessão manual, “Cega” e “10 min” ficam `disabled`.
- Após encerrar, voltam a funcionar.
- Registro mantém `blind` e `plannedMinutes` coerentes com o que foi executado.

#### 1.5 Formulário de resultado sem perda de dados (C4)

**Arquivos:** `src/App.svelte`, `src/components/Sessions.svelte`

**Mudanças:**

- Em `saveRatings()`, após `updateRecord`, atualizar `lastEnded` para o registro atualizado:
  ```ts
  const updated = updateRecord(id, { ... });
  records = updated;
  lastEnded = updated.find((r) => r.id === id) ?? lastEnded;
  ```
- Em `Sessions`, adicionar `let loadedId = $state<string | null>(null);`.
- No `$effect` de carga, retornar se `rec.id === loadedId`; só resetar campos e `saved` quando o id mudar.
- Garantir que o selo “salvo ✓” continue após salvar e após remontar a aba (se `lastEnded` já tem os valores, o formulário carrega preenchido).

**Teste de aceite:**

- Salvar acurácia/notas; trocar para Perfil e voltar; campos continuam preenchidos.
- Salvar novamente; dados permanecem iguais, sem sobrescrever com vazio.
- Clicar “Resultado” em outro registro carrega os valores daquele registro.

#### 1.6 Injeção de fórmula no CSV (C6)

**Arquivos:** `src/lib/session.ts`

**Mudanças:**

- Em `csvCell`, para `typeof value === 'string'`, se `/^[=+\-@\t\r]/` então prefixar `'`.
- Não aplicar a números (incluindo negativos de parâmetros).
- Manter escape de aspas/quebras de linha.

**Teste de aceite:**

- Exportar nota `=HYPERLINK(...)` e verificar célula iniciando com `'`.
- Exportar `itdBias: -0.0007` e verificar que continua numérico, sem apóstrofo.
- Importar de volta e confirmar que o texto original é preservado (ou documentar o prefixo).

### Fase 2 — Integridade de dados e armazenamento

#### 2.1 Persistência com fallback em memória (C3)

**Arquivos:** `src/lib/session.ts`, `src/components/Sessions.svelte`, `src/components/Profile.svelte`

**Mudanças:**

- `persist(records): boolean` retorna `true`/`false`.
- `appendRecord`: montar `const all = [rec, ...loadRecords()].sort(...)`; chamar `persist(all)`; retornar `all` independentemente do resultado.
- `updateRecord`: montar `all` com o patch; persistir; retornar `all`.
- `mergeRecords`: montar `all`; persistir; retornar `all`.
- Exportar `storageAvailable()`/`lastStorageError` ou um callback para a UI.
- Em `Sessions` e `Profile`, exibir um aviso não bloqueante quando o storage falhar: “Este navegador não está permitindo salvar. Exporte os dados antes de fechar.”
- Não usar `console.error` como única sinalização.

**Teste de aceite:**

- Com `Storage.prototype.setItem` lançando, iniciar/encerrar sessão; o histórico em memória mostra a sessão e o aviso aparece.
- Restaurar o storage; o próximo salvamento persiste.
- `updateRecord` mantém o registro visível mesmo com falha.

#### 2.2 `setPin` com erro amigável (M1)

**Arquivos:** `src/lib/session.ts`, `src/components/Sessions.svelte`

**Mudanças:**

- `setPin`:
  ```ts
  try { localStorage.setItem(PIN_KEY, await hashPin(pin)); }
  catch { throw new Error('Não foi possível salvar o PIN neste navegador.'); }
  ```
- `Sessions.submitPin`: `try { await setPin(pin); ... } catch (e) { pinError = ...; return; }`.
- Manter o `PinDialog` como está (já captura).

**Teste de aceite:**

- Com storage falhando, o formulário mostra a mensagem e não gera `pageerror`.
- Com storage normal, define o PIN e revela.

#### 2.3 Normalização robusta de importação (M9)

**Arquivos:** `src/lib/session.ts`, `src/App.svelte`

**Mudanças:**

- `normalizeRecord` preenche todos os campos com defaults seguros:
  - `endedAt: ''`, `sham: 'off'`, `blind: false`, `participant: ''`, `protocolId: 'focus'`, `protocolName: 'Foco'`, `mode: 'binaural'`, `noiseType: 'pink'`;
  - `params`: objeto com todas as chaves de `DEFAULT_PARAMS`, números finitos e clampados em `PARAM_RANGES`;
  - `plannedMinutes`: número finito > 0 (default 20);
  - `elapsedSec`: número finito ≥ 0;
  - `ratings`: objeto com focus/calm/alert numéricos ou `null`;
  - `accuracyPct`: 0–100 ou `null`; `reactionMs`: ≥ 0 ou `null`;
  - `notes`, `appVersion`, `dspVersion`: strings.
- `isRecord` pode continuar exigindo `id`, `startedAt` e `condition`, mas `normalizeRecord` deve ser seguro para o resto.
- `loadRecord` no `App` deve usar o registro normalizado e clampar params antes de aplicar.
- `parseImport` deve rejeitar registros sem campos críticos e limitar tamanho (ex.: 5 MB) para evitar travar a UI.

**Teste de aceite:**

- Importar JSON com registro sem `params`; a UI carrega sem quebrar e o CSV exporta colunas vazias/normalizadas.
- Importar JSON com `params` fora da faixa; os valores são clampados.
- Importar JSON inválido; mensagem clara, sem alterar o histórico.

#### 2.4 Ações destrutivas e carregamento durante a sessão (M6)

**Arquivos:** `src/App.svelte`, `src/components/Sessions.svelte`, `src/components/Profile.svelte`

**Mudanças:**

- Passar `playing` (e talvez `stopping`) para `Sessions` e `Profile`.
- Desabilitar durante a sessão:
  - “Carregar”, “Resultado”, “Importar”, “Limpar” em `Sessions`;
  - “Apagar tudo” e “Apagar estatísticas” em `Profile`;
  - qualquer ação que altere `records` ou `lastEnded`.
- Alternativa: encerrar a sessão antes da ação, com confirmação; se escolher isso, o fluxo precisa ser assíncrono e testado.

**Teste de aceite:**

- Com sessão ativa, os botões destrutivos estão `disabled` e explicam o motivo.
- Após encerrar, funcionam normalmente.
- Não é possível apagar o registro corrente no meio da sessão.

#### 2.5 Snapshot final de parâmetros (M5)

**Arquivos:** `src/App.svelte`

**Mudanças:**

- Em `stopSession()`, para `!blind`, atualizar o registro com `params`, `mode` e `noiseType` finais (além de `masterGain`).
- Para `blind`, manter o snapshot inicial (parâmetros travados) e só atualizar `masterGain`.
- Documentar no README/CSV que o registro representa o estado final, não uma série temporal.
- Se a preferência for rigor total, travar todos os parâmetros durante a sessão; ver decisão 3.1.

**Teste de aceite:**

- Alterar portadora/Δf durante sessão manual; encerrar; CSV mostra os valores finais.
- No cego, os parâmetros permanecem os do início.

#### 2.6 Sorteio cego após init (M4)

**Arquivos:** `src/App.svelte`, `src/lib/session.ts`

**Mudanças:**

- Em `startSession()`, chamar `await engine.init()` antes de `nextCondition()`.
- Sortear a condição; configurar `mode/noiseType/sham/params`; então `await engine.start()`.
- Em caso de falha no `start()`, chamar `returnCondition(condition)` para devolver a condição à fila e resetar `sham`.
- Adicionar `returnCondition` em `session.ts` (unshift na fila persistida; se o storage falhar, manter em memória).
- Alternativa: separar `engine.prepare()` de `engine.fadeIn()` para não iniciar áudio antes do sorteio.

**Teste de aceite:**

- Forçar falha de `addModule`/`start`; a fila de alocação permanece balanceada e o próximo início não perde condição.
- Com áudio normal, o comportamento de sorteio continua igual.

#### 2.7 Validação de acurácia/tempo de reação (M10)

**Arquivos:** `src/components/Sessions.svelte`

**Mudanças:**

- Em `save()`, validar `accuracy` entre 0 e 100 e `reaction` ≥ 0; se inválido, mostrar mensagem e não salvar.
- Opcional: arredondar `reaction` para inteiro.
- Limpar a mensagem ao editar.

**Teste de aceite:**

- `150%` e `-10 ms` são rejeitados com mensagem.
- Valores válidos salvam normalmente.

### Fase 3 — Desempenho, acessibilidade e robustez

#### 3.1 Buffers reutilizáveis nos medidores (M2)

**Arquivos:** `src/lib/engine.ts`

**Mudanças:**

- Adicionar `private meterBuf: Float32Array | null = null;`.
- Em `readMeters()`, alocar só se `null` ou tamanho diferente de `analyser.fftSize`.
- Fazer o mesmo em `readSpectrum()` ou removê-lo se não for usado.
- Verificar que o medidor continua atualizando a 20 Hz.

**Teste de aceite:**

- Medidor funciona; perfil de memória sem crescimento por alocação a cada 50 ms.
- Nenhum erro quando o analyser é recriado.

#### 3.2 Pausar loops de canvas em espera (M3)

**Arquivos:** `src/components/HeadStage.svelte`, `src/components/Scope.svelte`, `src/app.css`

**Mudanças:**

- `HeadStage`: loop só com `playing`; em espera, desenhar um frame estático (ou animação lenta de 10 fps, se desejado). Reexecutar o efeito quando `playing` mudar.
- `Scope`: loop só com `playing`; em espera, desenhar o overlay “análise pausada” uma vez.
- Respeitar `prefers-reduced-motion` no CSS e, se possível, no canvas.

**Teste de aceite:**

- Em espera, CPU/GPU caem; canvas continua visível.
- Ao iniciar, animação/escopo voltam.
- Com `prefers-reduced-motion: reduce`, animações são desligadas.

#### 3.3 Acessibilidade dos diálogos (M12)

**Arquivos:** `src/components/PinDialog.svelte`, `src/components/ParticipantDialog.svelte`

**Mudanças:**

- Focar o primeiro input ao abrir (`bind:this` + `$effect`).
- Fechar com Escape.
- Prender Tab entre os controles do diálogo.
- Restaurar o foco do elemento que abriu ao fechar.
- `aria-describedby` para descrição/erro; `role="alert"`/`aria-live` para erro.
- Opcional: usar `<dialog>` nativo com `showModal()`.

**Teste de aceite:**

- Tab não sai do diálogo; Escape fecha; foco inicial correto; leitor de tela anuncia título/descrição/erro.

#### 3.4 `prefers-reduced-motion` (M13)

**Arquivos:** `src/app.css`

**Mudanças:**

- Adicionar media query desligando `animation`/`transition` (ou reduzindo a 0,01 ms) para quem prefere movimento reduzido.
- Manter o indicador de estado sem depender de animação.

**Teste de aceite:**

- Emular `prefers-reduced-motion: reduce` no Chrome e verificar que `breathe` não anima.

#### 3.5 Timeout no envio de telemetria (M14)

**Arquivos:** `src/lib/profile.ts`

**Mudanças:**

- `AbortController` com timeout de 10 s; `fetch(..., { signal })`.
- Mensagem específica para timeout/abort.
- Garantir `sending = false` no `finally`.

**Teste de aceite:**

- Endpoint que não responde: após 10 s, erro amigável e botão volta a “Enviar agora”.
- Endpoint OK: envio normal.

#### 3.6 Hash do worklet sem bloquear a sessão (M15)

**Arquivos:** `src/lib/worklet.ts`, `src/App.svelte`

**Mudanças:**

- Adicionar timeout no `fetch` do hash (ex.: 5 s) e retornar `''` em falha.
- Preferencialmente, criar o registro imediatamente com `dspVersion: ''` e atualizar quando o hash chegar, se a sessão ainda existir.
- Não usar `Promise.all` que impede `playing = true` por causa do hash.

**Teste de aceite:**

- Hash lento/offline: a sessão inicia normalmente; o registro é criado; o hash é preenchido quando disponível.
- Hash normal: registro já sai com SHA-256.

#### 3.7 Clamp de parâmetros e validação do worklet (M16, M17)

**Arquivos:** `src/lib/engine.ts`, `public/atis-processor.js`

**Mudanças:**

- `applyParams`: clampar cada valor em `PARAM_RANGES` antes de `setTargetAtTime` e armazenar o valor clampado.
- `onMessage` do worklet: allowlists para `mode`, `noiseType`, `sham`; ignorar strings inválidas.
- Opcional: `reset` também zerar fases/`curCarrier` se a intenção for reinício limpo.

**Teste de aceite:**

- Enviar config inválida via `port.postMessage`; o processador mantém o modo anterior.
- Aplicar parâmetro fora da faixa; o valor é clampado e não lança.

#### 3.8 Estatística com n pequeno (M18)

**Arquivos:** `scripts/analyze_sessions.py`

**Mudanças:**

- `to_float`: rejeitar `NaN`/`inf` (`math.isfinite`).
- Validar `--boot >= 1`; `bootstrap_ci` com guarda.
- Para `n < 20`: não imprimir p inferencial nem “efeito consistente”; imprimir “Piloto (n < 20): descritivo, sem inferência” e manter delta/IC como exploratórios.
- Para `n >= 20`: manter o teste com a ressalva de aproximação normal.
- Opcional: usar teste t de Student em vez de normal, se adicionar dependência; manter sem dependências é preferível.

**Teste de aceite:**

- CSV com n=2 não mostra “p = 0,0000” nem veredito de efeito; mostra aviso de piloto.
- CSV com n=20+ mantém o comportamento atual.
- Valores `nan`/`inf` são ignorados como ausentes.

### Fase 4 — Limpeza e testes

#### 4.1 Testes automatizados (L6)

**Arquivos:** `package.json`, `src/lib/*.test.ts` (novos), `.github/workflows/ci.yml`

**Opção recomendada:** adicionar `vitest` como devDependency e script `test`.

Cobertura mínima:

- `analysis.ts`: `spectrum` (n=1, n=0, nfft potência de 2), `decimate` (fator 0), `zeroCrossFrequency` (vazio), `envelope`, `crossCorrelationLag`.
- `session.ts`: `csvCell`/`toCsv` (fórmula, aspas, quebras), `parseImport` (válido/inválido/parcial), `normalizeRecord`, `mergeRecords`/`updateRecord` com storage mockado, `nextCondition`/`returnCondition`.
- `profile.ts`: `buildTelemetry` não inclui PII; `telemetryEndpoint` vazio.
- Worklet: não é trivial testar em Vitest sem AudioWorklet; manter o diagnóstico in-app e adicionar um teste de contrato para o hash/arquivo.

**CI:** rodar `npm test` antes de `npm run build`.

**Teste de aceite:** `npm test` verde local e no CI; os testes de regressão C1/C2/C4/C6 podem ser Playwright ou unitários, conforme a viabilidade.

#### 4.2 Limpeza de baixa prioridade

| Item | Arquivo | Ação |
|---|---|---|
| L1 | `index.html` | copiar logo para `public/og.png` e usar URL do domínio |
| L2 | workflows | atualizar actions quando houver versão estável; remover aviso Node 20 |
| L3 | `public/atis-processor.js` | clarificar comentário do ILD (interaural 4,5 dB; cada ouvido 2,25 dB) |
| L4 | `Sessions.svelte` | resetar `saved` ao editar |
| L5 | `Sessions.svelte` | separar `importError` do `pinError` |
| L8 | `index.html` | avaliar CSP compatível com o script inline de `apoie.html` |
| L9 | `vite.config.ts` | `host: 'localhost'` por padrão |
| L10 | `engine.ts` | remover `readSpectrum` ou usá-lo no `Scope` |

## 3. Decisões que preciso de você

1. **Parâmetros ao vivo:** prefere (A) manter ajustes ao vivo no modo manual e gravar o snapshot final, ou (B) travar todos os parâmetros durante qualquer sessão para garantir que o registro seja exatamente o início? A opção A preserva a experimentação; a B é mais rigorosa.
2. **Suíte de testes:** posso adicionar Vitest + testes unitários (Fase 4) ou você prefere manter o projeto sem dependências de teste e validar só com `svelte-check`, build, diagnóstico in-app e Playwright?
3. **Escopo da aplicação:** aplico todos os itens (C, M e L) ou apenas os críticos/altos + médios de integridade, deixando acessibilidade/limpeza para um segundo commit?
4. **Documentos de auditoria:** posso commitar estes dois arquivos em `docs/audit/` junto com as correções, ou prefere que eu os remova antes do commit?

## 4. Critérios de conclusão

- `npm run check` com 0 erros/avisos.
- `npm run build` verde.
- `npm audit` sem vulnerabilidades.
- Playwright: C1, C4, C5 e C3 sem reprodução; nenhum `pageerror`.
- `npm test` verde (se a Fase 4 for aprovada).
- Diagnóstico in-app continua **16/16**.
- Exportação CSV/JSON sem regressão; fórmula neutralizada.
- Nenhum novo TODO/FIXME ou comentário “adicionar depois”.

## 5. Estimativa de risco

| Fase | Risco | Motivo |
|---|---|---|
| 1 | Médio | mexe no ciclo de vida do `AudioContext` e no timer; exige teste manual/Playwright |
| 2 | Médio | muda persistência e normalização; pode afetar dados existentes |
| 3 | Baixo/médio | desempenho, a11y e validação; mudanças localizadas |
| 4 | Baixo | testes e limpeza; não altera comportamento de produção |

A ordem recomendada é Fase 1 → 2 → 3 → 4, com commit separado por fase para facilitar revisão e rollback.

---

## 6. Registro de validação (2026-12-05)

Todas as fases foram aplicadas e verificadas. Resultados:

| Verificação | Resultado |
|---|---|
| `npm test` | 24 testes, 3 arquivos, verdes (local e CI) |
| `npm run check` | 0 erros, 0 avisos |
| `npm run build` | sucesso; bundle estático em `dist/` |
| `npm audit` | 0 vulnerabilidades |
| Diagnóstico in-app | **16/16** no preview local e em produção |
| Hash do worklet | `691818943b72a084757a1ba30fe3119d00eca9eb0511c056ba63e3f48c2d8e9e` |
| Console | 0 erros em produção |
| Assets de produção | `/ajuda.html`, `/apoie.html`, `/og.png`, `/atis-processor.js` → 200 |

Cenários E2E:

- **C1:** parar e reiniciar em ~250 ms mantém `AudioContext.state === "running"`.
- **C2:** sessão de 20 min encerrada cedo grava `elapsedSec` coerente (~14 s e ~13 s nos testes).
- **C3:** falha de `setItem` no meio do salvamento mantém o registro em memória e exibe o aviso reativo em Sessões e Perfil. O aviso agora depende de `storageStatus` (store), não de uma leitura não reativa.
- **C4:** acurácia `87.5` e notas persistem após Sessão → Perfil → Sessão; selo “salvo ✓” reaparece.
- **C5:** “Manual”, “Cega”, “10 min” e “20 min” ficam `disabled` durante a sessão e voltam ao encerrar.
- **C6:** CSV com 29 colunas; nota `=HYPERLINK(...)` exportada como `'=HYPERLINK(...)`.
- **M5:** alterar Δf de 40 para 30 no modo manual grava o estado final (`deltaFreq: 30`).
- **M6:** ações destrutivas/carregamento do histórico ficam desabilitadas durante a sessão; exportação continua disponível.
- **M10:** acurácia 150% e tempo de reação −10 ms são rejeitados com mensagem amigável.
- **M12:** foco entra no diálogo, Escape fecha e restaura o foco; Tab e Shift+Tab fazem wrap.
- **M18:** CSV com n=3 imprime “Piloto (n < 20): descritivo, sem inferência”, sem p-valor; `--boot 0` sai com código 2; `nan`/`inf` são ignorados.

Publicação:

- Commits: `783a850` (correções), `df0208b` (testes/CI), `3e9d38d` (docs), `103a06d` (auditoria), `05ca103` (CSP/OG).
- CI `47552514425`: sucesso.
- Deploy `47552514336`: sucesso.
- Produção: `https://neurosound.singularislabs.com.br/` com CSP e `og.png` no domínio.
