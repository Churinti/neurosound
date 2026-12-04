<script lang="ts">
  interface Props {
    open: boolean;
    title: string;
    description?: string;
    mode: 'set' | 'verify';
    submitLabel?: string;
    onSubmit: (pin: string) => Promise<string | null>;
    onCancel: () => void;
  }

  let {
    open,
    title,
    description = '',
    mode,
    submitLabel = 'Confirmar',
    onSubmit,
    onCancel
  }: Props = $props();

  let pin = $state('');
  let confirmPin = $state('');
  let error = $state<string | null>(null);
  let busy = $state(false);

  // Reset every time the dialog is opened.
  $effect(() => {
    if (open) {
      pin = '';
      confirmPin = '';
      error = null;
      busy = false;
    }
  });

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    error = null;
    if (pin.length < 4) {
      error = 'Use pelo menos 4 caracteres.';
      return;
    }
    if (mode === 'set' && pin !== confirmPin) {
      error = 'Os PINs não coincidem.';
      return;
    }
    busy = true;
    try {
      const message = await onSubmit(pin);
      if (message) error = message;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  }

  function backdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) onCancel();
  }
</script>

{#if open}
  <div class="modal-backdrop" role="presentation" onclick={backdrop}>
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="pin-dialog-title">
      <form class="modal-form" onsubmit={submit}>
        <h2 id="pin-dialog-title">{title}</h2>
      {#if description}
        <p class="hint modal-desc">{description}</p>
      {/if}

      <div class="field">
        <label class="field-label" for="pin-dialog-input">PIN de experimentador</label>
        <input
          id="pin-dialog-input"
          class="input"
          type="password"
          inputmode="numeric"
          autocomplete="off"
          placeholder="PIN"
          bind:value={pin}
        />
      </div>

      {#if mode === 'set'}
        <div class="field">
          <label class="field-label" for="pin-dialog-confirm">Repita o PIN</label>
          <input
            id="pin-dialog-confirm"
            class="input"
            type="password"
            inputmode="numeric"
            autocomplete="off"
            placeholder="Repita o PIN"
            bind:value={confirmPin}
          />
        </div>
      {/if}

      {#if error}
        <p class="hint modal-error">{error}</p>
      {/if}

      <div class="modal-actions">
        <button class="btn primary" type="submit" disabled={busy}>
          {busy ? 'Verificando…' : submitLabel}
        </button>
        <button class="btn" type="button" onclick={onCancel} disabled={busy}>Cancelar</button>
      </div>

      <p class="hint modal-foot">
        O PIN fica no localStorage deste navegador. Ele evita saída ou revelação acidental — não é
        segurança criptográfica forte.
      </p>
      </form>
    </div>
  </div>
{/if}
