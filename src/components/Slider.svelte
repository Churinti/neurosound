<script lang="ts">
  interface Props {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit?: string;
    digits?: number;
    hint?: string;
    onInput?: () => void;
  }

  let {
    label,
    value = $bindable(),
    min,
    max,
    step,
    unit = '',
    digits = 2,
    hint = '',
    onInput
  }: Props = $props();

  const id = `sl-${Math.random().toString(36).slice(2, 8)}`;

  function trim(v: number): string {
    const s = v.toFixed(digits);
    return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  }

  // ITD is authored in seconds but shown in milliseconds.
  const isTime = $derived(unit === 's');
  const display = $derived(isTime ? trim(value * 1000) : trim(value));
  const shownUnit = $derived(isTime ? 'ms' : unit);
</script>

<div class="slider">
  <div class="slider-head">
    <label for={id}>{label}</label>
    <output for={id}>
      {display}<span class="unit">{shownUnit}</span>
    </output>
  </div>
  <input
    {id}
    type="range"
    {min}
    {max}
    {step}
    bind:value
    aria-label={label}
    oninput={onInput}
  />
  {#if hint}
    <p class="hint" style="margin:0">{hint}</p>
  {/if}
</div>
