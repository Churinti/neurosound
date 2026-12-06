<script lang="ts">
  interface Props {
    playing: boolean;
    busy: boolean;
    remaining: number;
    code: string | null;
    volume: number;
    error: string | null;
    headphonesConfirmed: boolean;
    onHeadphones: (value: boolean) => void;
    onTestChannel: (side: 'left' | 'right') => void;
    onToggle: () => void;
    onVolume: (value: number) => void;
    onExit: () => void;
  }

  let {
    playing,
    busy,
    remaining,
    code,
    volume,
    error,
    headphonesConfirmed,
    onHeadphones,
    onTestChannel,
    onToggle,
    onVolume,
    onExit
  }: Props = $props();

  const timeLeft = $derived(
    `${String(Math.floor(Math.max(0, remaining) / 60)).padStart(2, '0')}:${String(
      Math.max(0, remaining) % 60
    ).padStart(2, '0')}`
  );
</script>

<div class="participant">
  <header class="participant-top">
    <div class="participant-brand">
      <span class="dot" class:live={playing}></span>
      NeuroSound · sessão
    </div>
    <button class="btn ghost" onclick={onExit} data-testid="participant-exit">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <rect x="4" y="10" width="16" height="10" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke-linecap="round" />
      </svg>
      Sair
    </button>
  </header>

  <main class="participant-main">
    <p class="participant-label">{playing ? 'Sessão em andamento' : 'Pronto para começar'}</p>
    <div class="participant-time" class:running={playing}>{timeLeft}</div>
    <p class="participant-code">
      {#if code}
        Sessão <strong>{code}</strong> · condição oculta
      {:else}
        O código da sessão aparece ao iniciar
      {/if}
    </p>

    <div class="participant-prep">
      <label class="participant-check">
        <input
          type="checkbox"
          checked={headphonesConfirmed}
          disabled={playing || busy}
          onchange={(event) => onHeadphones((event.currentTarget as HTMLInputElement).checked)}
          data-testid="participant-check"
        />
        <span>Estou usando fones de ouvido e o som sai nos dois lados.</span>
      </label>
      {#if !playing}
        <div class="participant-actions">
          <button class="btn ghost" onclick={() => onTestChannel('left')} disabled={busy}>
            Testar L
          </button>
          <button class="btn ghost" onclick={() => onTestChannel('right')} disabled={busy}>
            Testar R
          </button>
        </div>
      {/if}
    </div>

    <button
      class="participant-play"
      class:stop={playing}
      onclick={onToggle}
      disabled={busy || !headphonesConfirmed}
      data-testid="participant-transport"
    >
      {#if busy}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-6.2-8.6" stroke-linecap="round" />
        </svg>
        <span>Iniciando…</span>
      {:else if playing}
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </svg>
        <span>Encerrar</span>
      {:else}
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
        <span>Iniciar</span>
      {/if}
    </button>

    {#if !headphonesConfirmed}
      <p class="participant-code">Confirme o uso de fones para liberar o início.</p>
    {/if}

    <label class="participant-volume">
      <span>Volume</span>
      <input
        type="range"
        min="0"
        max="0.9"
        step="0.01"
        value={volume}
        oninput={(event) => onVolume(Number(event.currentTarget.value))}
      />
      <output>{Math.round(volume * 100)}%</output>
    </label>
  </main>

  <footer class="participant-foot">
    {#if error}
      <p class="err">{error}</p>
    {/if}
    <p><strong>Comece com volume baixo.</strong> Pare se sentir desconforto, dor, tontura ou zumbido.</p>
    <p>Use fones de ouvido. Esta tela não mostra a condição experimental nem os parâmetros.</p>
  </footer>
</div>
