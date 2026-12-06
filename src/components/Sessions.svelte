<script lang="ts">
  import Slider from './Slider.svelte';
  import {
    clearRecords,
    downloadText,
    hasPin,
    mergeRecords,
    parseImport,
    setPin,
    storageStatus,
    toCsv,
    toJson,
    verifyPin,
    type BeatPerception,
    type ConditionGuess,
    type SessionOutcome,
    type SessionRecord
  } from '../lib/session';
  import { shortWorkletHash } from '../lib/worklet';

  interface Props {
    records: SessionRecord[];
    blind: boolean;
    participant: string;
    currentCode: string | null;
    lastEnded: SessionRecord | null;
    revealed: boolean;
    /** True while a session is running: history actions are frozen. */
    locked: boolean;
    onLoad: (record: SessionRecord) => void;
    onEditResult: (record: SessionRecord) => void;
    onSaveRatings: (id: string, outcome: SessionOutcome) => void;
    onReveal: () => void;
    onHide: () => void;
    onRecordsChange: (records: SessionRecord[]) => void;
  }

  let {
    records,
    blind,
    participant = $bindable(''),
    currentCode,
    lastEnded,
    revealed,
    locked,
    onLoad,
    onEditResult,
    onSaveRatings,
    onReveal,
    onHide,
    onRecordsChange
  }: Props = $props();

  let focus = $state(5);
  let calm = $state(5);
  let alert = $state(5);
  // `bind:value` on a number input yields a number (or undefined when empty),
  // not a string. Type it accordingly and validate at save time.
  let accuracy = $state<number | null | undefined>(null);
  let reaction = $state<number | null | undefined>(null);
  let beatPerceived = $state<BeatPerception>('');
  let guess = $state<ConditionGuess>('');
  let notes = $state('');
  let saved = $state(false);
  let formError = $state<string | null>(null);
  let loadedId = $state<string | null>(null);

  let pinOpen = $state(false);
  let pinMode = $state<'set' | 'verify'>('verify');
  let pin = $state('');
  let pinConfirm = $state('');
  let pinError = $state<string | null>(null);
  let importError = $state<string | null>(null);

  let fileInput = $state<HTMLInputElement | undefined>(undefined);

  // Load the rating form only when the session id changes. Saving updates
  // `lastEnded` to a new object with the same id, so the form must not reset
  // (that was losing unsaved/just-saved values when switching tabs).
  $effect(() => {
    const id = lastEnded?.id;
    if (!id || id === loadedId) return;
    const rec = lastEnded;
    focus = rec?.ratings?.focus ?? 5;
    calm = rec?.ratings?.calm ?? 5;
    alert = rec?.ratings?.alert ?? 5;
    accuracy = rec?.accuracyPct ?? null;
    reaction = rec?.reactionMs ?? null;
    beatPerceived = rec?.beatPerceived ?? '';
    guess = rec?.guess ?? '';
    notes = rec?.notes ?? '';
    // A record that already carries outcome data was saved before; show the
    // badge again after the tab is remounted instead of pretending it is new.
    saved = !!(
      rec &&
      (rec.ratings !== null ||
        rec.accuracyPct !== null ||
        rec.reactionMs !== null ||
        rec.beatPerceived !== '' ||
        rec.guess !== '' ||
        rec.notes.trim() !== '')
    );
    formError = null;
    loadedId = id;
  });

  function edited(): void {
    saved = false;
    formError = null;
  }

  function formatDate(iso: string): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function conditionLabel(r: SessionRecord): string {
    if (r.blind && !revealed) return 'cega';
    return r.condition === 'active' ? 'ativa' : 'sham';
  }

  function conditionClass(r: SessionRecord): string {
    if (r.blind && !revealed) return 'blind';
    return r.condition;
  }

  function minutes(r: SessionRecord): string {
    if (!r.elapsedSec) return '0 min';
    if (r.elapsedSec < 60) return '<1 min';
    return `${Math.round(r.elapsedSec / 60)} min`;
  }

  function openPin(): void {
    pinOpen = !pinOpen;
    pinError = null;
    pin = '';
    pinConfirm = '';
    pinMode = hasPin() ? 'verify' : 'set';
  }

  async function submitPin(): Promise<void> {
    pinError = null;
    if (pinMode === 'set') {
      if (pin.length < 4) {
        pinError = 'Use pelo menos 4 dígitos.';
        return;
      }
      if (pin !== pinConfirm) {
        pinError = 'Os PINs não coincidem.';
        return;
      }
      try {
        await setPin(pin);
      } catch (e) {
        pinError = e instanceof Error ? e.message : 'Não foi possível salvar o PIN.';
        return;
      }
      onReveal();
      pinOpen = false;
      pin = '';
      pinConfirm = '';
      return;
    }
    if (await verifyPin(pin)) {
      onReveal();
      pinOpen = false;
      pin = '';
    } else {
      pinError = 'PIN incorreto.';
    }
  }

  function save(): void {
    if (!lastEnded) return;
    formError = null;
    if (accuracy !== null && accuracy !== undefined) {
      if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
        formError = 'Acurácia deve ficar entre 0 e 100%.';
        return;
      }
    }
    if (reaction !== null && reaction !== undefined) {
      if (!Number.isFinite(reaction) || reaction < 0) {
        formError = 'Tempo de reação não pode ser negativo.';
        return;
      }
    }
    const acc = accuracy !== null && accuracy !== undefined ? accuracy : null;
    const rt = reaction !== null && reaction !== undefined ? Math.round(reaction) : null;
    onSaveRatings(lastEnded.id, {
      ratings: { focus, calm, alert },
      accuracyPct: acc,
      reactionMs: rt,
      beatPerceived,
      guess,
      notes: notes.trim()
    });
    saved = true;
  }

  function stamp(): string {
    return new Date().toISOString().slice(0, 10);
  }

  function exportCsv(): void {
    downloadText(`neurosound-sessions-${stamp()}.csv`, `\uFEFF${toCsv(records)}`, 'text/csv');
  }

  function exportJson(): void {
    downloadText(`neurosound-sessions-${stamp()}.json`, toJson(records), 'application/json');
  }

  async function importFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    importError = null;
    try {
      const incoming = parseImport(await file.text());
      onRecordsChange(mergeRecords(incoming));
    } catch (err) {
      importError = err instanceof Error ? err.message : 'Falha ao importar.';
    } finally {
      input.value = '';
    }
  }

  function clearAll(): void {
    if (!confirm('Apagar todas as sessões salvas? Esta ação não pode ser desfeita.')) return;
    clearRecords();
    onRecordsChange([]);
  }
</script>

<section class="card sessions">
  <div class="card-head">
    <h2>Registro de sessões</h2>
    <div class="session-actions">
      {#if records.length}
        <span class="pill">
          <strong>{records.length}</strong>
          {records.length === 1 ? 'sessão' : 'sessões'}
        </span>
      {/if}
      {#if revealed}
        <button class="btn" onclick={onHide}>Ocultar condições</button>
      {:else}
        <button
          class="btn"
          onclick={openPin}
          disabled={locked}
          title={locked ? 'Encerre a sessão para revelar as condições' : undefined}
        >
          Revelar condições
        </button>
      {/if}
    </div>
  </div>

  <div class="card-body">
    {#if !$storageStatus.available}
      <div class="note warn" role="status" style="margin-bottom:16px">
        <span>
          <strong>Este navegador não está permitindo salvar.</strong> As sessões continuam na
          memória desta aba, mas serão perdidas ao fechar. Exporte os dados antes de sair.
        </span>
      </div>
    {/if}

    {#if pinOpen && !revealed}
      <form
        class="pin-box"
        onsubmit={(e) => {
          e.preventDefault();
          void submitPin();
        }}
      >
        <div class="section-label">
          {pinMode === 'set' ? 'Definir PIN de experimentador' : 'PIN de experimentador'}
        </div>
        <div class="split">
          <input
            class="input"
            type="password"
            inputmode="numeric"
            autocomplete="off"
            placeholder="PIN"
            aria-label="PIN"
            bind:value={pin}
          />
          {#if pinMode === 'set'}
            <input
              class="input"
              type="password"
              inputmode="numeric"
              autocomplete="off"
              placeholder="Repita o PIN"
              aria-label="Repita o PIN"
              bind:value={pinConfirm}
            />
          {/if}
        </div>
        {#if pinError}
          <p class="hint" style="color:var(--danger); margin:8px 0 0">{pinError}</p>
        {/if}
        <div class="session-actions" style="margin-top:10px">
          <button class="btn" type="submit">
            {pinMode === 'set' ? 'Definir e revelar' : 'Revelar'}
          </button>
          <button class="btn" type="button" onclick={() => (pinOpen = false)}>Cancelar</button>
        </div>
        <p class="hint" style="margin:8px 0 0">
          O PIN fica no localStorage deste navegador. Ele evita revelação acidental — não é
          segurança criptográfica forte. Defina-o antes de entregar a tela ao participante.
        </p>
      </form>
    {/if}

    <div class="session-grid">
      <div>
        <div class="section-label">Sessão cega</div>
        <div class="blind-status" class:on={blind}>
          <span class="dot" class:live={blind}></span>
          <div>
            <strong>{blind ? 'Ativa' : 'Desligada'}</strong>
            <p class="hint" style="margin:2px 0 0">
              {#if blind}
                {currentCode
                  ? `Código em andamento: ${currentCode}`
                  : 'A condição é sorteada ao iniciar e fica oculta no registro.'}
              {:else}
                Ligue em “Condição experimental” para ocultar a condição durante a sessão.
              {/if}
            </p>
          </div>
        </div>

        <div class="section-label" style="margin-top:16px">Código do participante</div>
        <input
          class="input"
          placeholder="ex.: P01"
          aria-label="Código do participante"
          maxlength="24"
          bind:value={participant}
        />
        <p class="hint" style="margin:6px 0 0">
          Necessário para parear ativa × sham na análise. Se estiver vazio, o app pede o código
          (ou gera um) ao clicar em <strong>Modo participante</strong>. Sessões sem código não
          entram no teste pareado.
        </p>

        {#if lastEnded}
          <div class="ratings">
            <div class="section-label" style="margin-top:18px">Resultado da última sessão</div>
            <p class="hint" style="margin:0 0 10px">
              <b>{lastEnded.id}</b> · {minutes(lastEnded)} · condição
              {conditionLabel(lastEnded)}
            </p>
            <div class="ratings-row">
              <Slider
                label="Foco"
                bind:value={focus}
                min={0}
                max={10}
                step={1}
                digits={0}
                onInput={edited}
              />
              <Slider
                label="Calma"
                bind:value={calm}
                min={0}
                max={10}
                step={1}
                digits={0}
                onInput={edited}
              />
              <Slider
                label="Alerta"
                bind:value={alert}
                min={0}
                max={10}
                step={1}
                digits={0}
                onInput={edited}
              />
            </div>
            <div class="split" style="margin-top:12px">
              <div class="field">
                <label class="field-label" for="ns-acc">Acurácia da tarefa</label>
                <input
                  id="ns-acc"
                  class="input"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="%"
                  bind:value={accuracy}
                  oninput={edited}
                />
              </div>
              <div class="field">
                <label class="field-label" for="ns-rt">Tempo de reação</label>
                <input
                  id="ns-rt"
                  class="input"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="ms"
                  bind:value={reaction}
                  oninput={edited}
                />
              </div>
            </div>
            <div class="split" style="margin-top:12px">
              <div class="field">
                <label class="field-label" for="ns-beat">Você ouviu o batimento?</label>
                <select
                  id="ns-beat"
                  class="input"
                  bind:value={beatPerceived}
                  onchange={edited}
                >
                  <option value="">Não respondido</option>
                  <option value="yes">Sim</option>
                  <option value="no">Não</option>
                  <option value="unsure">Não sei</option>
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="ns-guess">Qual condição você acha que recebeu?</label>
                <select id="ns-guess" class="input" bind:value={guess} onchange={edited}>
                  <option value="">Não respondido</option>
                  <option value="active">Ativa</option>
                  <option value="sham">Sham</option>
                  <option value="unsure">Não sei</option>
                </select>
              </div>
            </div>
            <p class="hint" style="margin:8px 0 0">
              Pergunte ao participante antes de revelar a condição. O palpite alimenta o índice de
              cegamento de Bang no script de análise.
            </p>
            <div class="field" style="margin-top:12px">
              <label class="field-label" for="ns-notes">Notas</label>
              <textarea
                id="ns-notes"
                class="input"
                rows="2"
                placeholder="sono, cafeína, intercorrências…"
                bind:value={notes}
                oninput={edited}
              ></textarea>
            </div>
            <div class="session-actions" style="margin-top:10px">
              <button class="btn" onclick={save}>Salvar resultado</button>
              {#if saved}
                <span class="pill" style="color:#d8fff7; border-color:rgba(94,234,212,0.35)">
                  salvo ✓
                </span>
              {/if}
            </div>
            {#if formError}
              <p class="hint" role="alert" style="color:var(--danger); margin:8px 0 0">
                {formError}
              </p>
            {/if}
            <p class="hint" style="margin:8px 0 0">
              Auto-relato é exploratório. Para a hipótese primária, use uma tarefa externa
              (N-Back) e registre a acurácia aqui.
            </p>
          </div>
        {/if}
      </div>

      <div>
        <div class="section-label">Histórico</div>
        {#if records.length === 0}
          <p class="empty" style="padding:22px 12px">
            Nenhuma sessão registrada. Cada início de sessão cria um registro com todos os
            parâmetros — mesmo as interrompidas.
          </p>
        {:else}
          <div class="session-list">
            {#each records as r (r.id)}
              <div class="session-row">
                <div style="min-width:0">
                  <div class="row-top">
                    <span class="code">{r.id}</span>
                    <span class="cond {conditionClass(r)}">{conditionLabel(r)}</span>
                    {#if !r.endedAt}
                      <span class="cond blind">interrompida</span>
                    {/if}
                  </div>
                  <div class="meta">
                    {r.participant || 'sem participante'} · {r.protocolName} · {minutes(r)} ·
                    {formatDate(r.startedAt)} · DSP {shortWorkletHash(r.dspVersion)}
                  </div>
                </div>
                <div class="row-actions">
                  <button
                    class="btn"
                    onclick={() => onEditResult(r)}
                    disabled={locked}
                    title={locked ? 'Encerre a sessão para editar o resultado' : undefined}
                  >
                    Resultado
                  </button>
                  <button
                    class="btn"
                    onclick={() => onLoad(r)}
                    disabled={locked}
                    title={locked ? 'Encerre a sessão para carregar parâmetros' : undefined}
                  >
                    Carregar
                  </button>
                </div>
              </div>
            {/each}
          </div>
        {/if}

        <div class="session-actions" style="margin-top:12px; flex-wrap:wrap">
          <button class="btn" onclick={exportCsv} disabled={!records.length}>Exportar CSV</button>
          <button class="btn" onclick={exportJson} disabled={!records.length}>Exportar JSON</button>
          <button
            class="btn"
            onclick={() => fileInput?.click()}
            disabled={locked}
            title={locked ? 'Encerre a sessão para importar dados' : undefined}
          >
            Importar
          </button>
          <button
            class="btn"
            onclick={clearAll}
            disabled={!records.length || locked}
            title={locked ? 'Encerre a sessão para limpar o histórico' : undefined}
          >
            Limpar
          </button>
          <input
            bind:this={fileInput}
            type="file"
            accept="application/json,.json"
            onchange={importFile}
            hidden
          />
        </div>
        {#if importError}
          <p class="hint" role="alert" style="color:var(--danger); margin:8px 0 0">
            {importError}
          </p>
        {/if}
        <p class="hint" style="margin:8px 0 0">
          CSV para análise (Python/R/Excel). JSON preserva tudo e permite reimportar em outro
          navegador. Cada sessão nova grava o SHA-256 do worklet na coluna
          <code>dspVersion</code>; registros antigos ficam com o campo vazio.
        </p>
      </div>
    </div>
  </div>
</section>
