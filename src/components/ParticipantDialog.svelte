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

  // Reset every time the dialog opens, keeping the current code if any.
  $effect(() => {
    if (open) {
      code = value;
      error = null;
    }
  });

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
  <div class="modal-backdrop" role="presentation" onclick={backdrop}>
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="participant-dialog-title">
      <form class="modal-form" onsubmit={submit}>
        <h2 id="participant-dialog-title">Código do participante</h2>

        <p class="hint modal-desc">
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
            bind:value={code}
          />
        </div>

        {#if error}
          <p class="hint modal-error">{error}</p>
        {/if}

        <div class="modal-actions">
          <button class="btn primary" type="submit">Continuar</button>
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
