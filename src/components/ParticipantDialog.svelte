<script lang="ts">
  import { newCode } from '../lib/session';

  interface Props {
    open: boolean;
    value: string;
    onSubmit: (code: string) => void;
    onCancel: () => void;
  }

  let { open, value, onSubmit, onCancel }: Props = $props();

  let code = $state('');
  let error = $state<string | null>(null);
  let dialogEl = $state<HTMLDivElement | undefined>(undefined);
  let firstInput = $state<HTMLInputElement | undefined>(undefined);
  let previousFocus: HTMLElement | null = null;

  // Reset every time the dialog opens, keeping the current code if any.
  $effect(() => {
    if (open) {
      code = value;
      error = null;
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
      onCancel();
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

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      error = 'Informe um código para o participante.';
      return;
    }
    if (trimmed.length > 24) {
      error = 'Use no máximo 24 caracteres.';
      return;
    }
    onSubmit(trimmed);
  }

  function generate(): void {
    code = newCode().replace(/^NS-/, 'P-');
    error = null;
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
      aria-labelledby="participant-dialog-title"
      aria-describedby="participant-dialog-desc"
      bind:this={dialogEl}
    >
      <form class="modal-form" onsubmit={submit}>
        <h2 id="participant-dialog-title">Código do participante</h2>

        <p id="participant-dialog-desc" class="hint modal-desc">
          O código identifica o participante no registro local e pareia as sessões ativa × sham.
          Ele não é enviado a servidor. Se preferir, o app pode gerar um.
        </p>

        <div class="field">
          <label class="field-label" for="participant-dialog-input">Código</label>
          <input
            id="participant-dialog-input"
            class="input"
            type="text"
            autocomplete="off"
            maxlength="24"
            placeholder="ex.: P01"
            bind:this={firstInput}
            bind:value={code}
            aria-describedby={error ? 'participant-dialog-error' : undefined}
            data-testid="participant-code"
          />
        </div>

        {#if error}
          <p id="participant-dialog-error" class="hint modal-error" role="alert">{error}</p>
        {/if}

        <div class="modal-actions">
          <button class="btn primary" type="submit" data-testid="participant-code-submit">
            Continuar
          </button>
          <button class="btn" type="button" onclick={generate}>Gerar código</button>
          <button class="btn" type="button" onclick={onCancel}>Cancelar</button>
        </div>

        <p class="hint modal-foot">
          Você pode trocar o código depois na aba Sessão, em <strong>Participante</strong>. O
          código não entra na telemetria nem na análise além do pareamento.
        </p>
      </form>
    </div>
  </div>
{/if}
