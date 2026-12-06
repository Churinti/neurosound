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
  let dialogEl = $state<HTMLDivElement | undefined>(undefined);
  let firstInput = $state<HTMLInputElement | undefined>(undefined);
  let previousFocus: HTMLElement | null = null;

  // Reset every time the dialog is opened.
  $effect(() => {
    if (open) {
      pin = '';
      confirmPin = '';
      error = null;
      busy = false;
    }
  });

  // Move focus into the dialog and restore it to the opener on close.
  $effect(() => {
    if (!open) return;
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => firstInput?.focus(), 0);
    return () => {
      window.clearTimeout(timer);
      previousFocus?.focus?.();
    };
  });

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!busy) onCancel();
      return;
    }
    if (event.key !== 'Tab' || !dialogEl) return;
    const focusable = Array.from(
      dialogEl.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialogEl)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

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
  <div class="modal-backdrop" role="presentation" onclick={backdrop} onkeydown={onKeydown}>
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-dialog-title"
      aria-describedby={description ? 'pin-dialog-desc' : undefined}
      bind:this={dialogEl}
    >
      <form class="modal-form" onsubmit={submit}>
        <h2 id="pin-dialog-title">{title}</h2>
      {#if description}
        <p id="pin-dialog-desc" class="hint modal-desc">{description}</p>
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
          bind:this={firstInput}
          bind:value={pin}
          aria-describedby={error ? 'pin-dialog-error' : undefined}
          data-testid="pin-input"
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
            data-testid="pin-confirm"
          />
        </div>
      {/if}

      {#if error}
        <p id="pin-dialog-error" class="hint modal-error" role="alert">{error}</p>
      {/if}

      <div class="modal-actions">
        <button class="btn primary" type="submit" disabled={busy} data-testid="pin-submit">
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
