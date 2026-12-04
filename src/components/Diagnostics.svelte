<script lang="ts">
  import { onMount } from 'svelte';
  import { runDiagnostics, type DiagnosticResult } from '../lib/selftest';
  import { bumpStat } from '../lib/profile';
  import { workletSha256 } from '../lib/worklet';

  let results = $state<DiagnosticResult[]>([]);
  let running = $state(false);
  let error = $state<string | null>(null);
  let ranAt = $state<string | null>(null);
  let dspHash = $state('');

  onMount(() => {
    void workletSha256().then((hash) => (dspHash = hash));
  });

  const passed = $derived(results.filter((r) => r.passed).length);

  async function run() {
    running = true;
    error = null;
    try {
      results = await runDiagnostics();
      bumpStat('diagnosticsRuns');
      ranAt = new Date().toLocaleTimeString('pt-BR');
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      running = false;
    }
  }
</script>

<section class="card">
  <div class="card-head">
    <h2>Diagnóstico do sinal</h2>
    <div style="display:flex; align-items:center; gap:12px">
      {#if results.length}
        <span class="pill">
          <span class="dot" class:live={passed === results.length}></span>
          <strong>{passed}/{results.length}</strong> aprovados
        </span>
      {/if}
      <button class="btn" onclick={run} disabled={running}>
        {#if running}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-6.2-8.6" stroke-linecap="round" />
          </svg>
          Analisando…
        {:else}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M4 12h4l2-5 3 10 2-5h5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          Executar
        {/if}
      </button>
    </div>
  </div>

  <div class="card-body" style="padding-top:12px">
    {#if error}
      <p class="err">{error}</p>
    {:else if results.length === 0}
      <p class="empty">
        Renderiza o worklet offline e mede o áudio com FFT — beat real, ITD, continuidade de
        fase, pureza espectral e limitador.
      </p>
    {:else}
      <div class="results">
        {#each results as r (r.id)}
          <div class="result" class:pass={r.passed} class:fail={!r.passed}>
            <span class="icon">{r.passed ? '✓' : '✕'}</span>
            <span>{r.name}</span>
            <span class="meta"><b>{r.expected}</b> · {r.measured}</span>
          </div>
        {/each}
      </div>
      {#if ranAt}
        <p class="hint" style="margin:10px 0 0">
          Executado às {ranAt} · OfflineAudioContext 48 kHz e 44,1 kHz
        </p>
      {/if}
      {#if dspHash}
        <p class="hint hash">Worklet SHA-256: <code>{dspHash}</code></p>
      {/if}
    {/if}
  </div>
</section>

<style>
  .result {
    grid-template-columns: 22px 1fr minmax(120px, auto);
  }

  .hash {
    overflow-wrap: anywhere;
  }
</style>
