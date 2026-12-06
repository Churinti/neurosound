<script lang="ts">
  import {
    DEFAULT_PROFILE,
    buildTelemetry,
    clearTelemetry,
    exportAllData,
    exportTelemetry,
    loadLastSent,
    loadProfile,
    loadStats,
    loadTelemetryOptIn,
    saveProfile,
    saveTelemetryOptIn,
    sendTelemetry,
    telemetryEndpoint,
    type Profile as ProfileData
  } from '../lib/profile';
  import { clearRecords, storageStatus, type SessionRecord } from '../lib/session';

  interface Props {
    records: SessionRecord[];
    onRecordsChange: (records: SessionRecord[]) => void;
    /** True while a session is running: destructive actions are frozen. */
    locked: boolean;
  }

  let { records, onRecordsChange, locked }: Props = $props();

  let profile = $state<ProfileData>(loadProfile());
  let optIn = $state(loadTelemetryOptIn());
  let stats = $state(loadStats());
  let lastSent = $state<string | null>(loadLastSent());
  let sending = $state(false);
  let message = $state<string | null>(null);
  let messageKind = $state<'ok' | 'err'>('ok');
  let previewOpen = $state(false);

  const endpoint = telemetryEndpoint();
  const payload = $derived(buildTelemetry(records, stats));
  const preview = $derived(JSON.stringify(payload, null, 2));

  // Everything on this tab is local. Profile and consent are persisted as the
  // user edits, but the profile is never part of the telemetry payload.
  $effect(() => {
    saveProfile(profile);
  });
  $effect(() => {
    saveTelemetryOptIn(optIn);
  });

  function notify(text: string, kind: 'ok' | 'err' = 'ok'): void {
    message = text;
    messageKind = kind;
  }

  function selectValue(event: Event): string {
    return (event.currentTarget as HTMLSelectElement).value;
  }

  function refreshStats(): void {
    stats = loadStats();
    lastSent = loadLastSent();
  }

  async function send(): Promise<void> {
    sending = true;
    message = null;
    try {
      await sendTelemetry(payload);
      lastSent = loadLastSent();
      notify('Estatísticas agregadas enviadas.');
    } catch (e) {
      notify(e instanceof Error ? e.message : String(e), 'err');
    } finally {
      sending = false;
    }
  }

  function exportPreview(): void {
    exportTelemetry(payload);
    notify('Prévia exportada em JSON.');
  }

  function exportEverything(): void {
    exportAllData(profile, records);
    notify('Backup completo exportado (perfil + sessões).');
  }

  function wipeStats(): void {
    if (locked) return;
    if (!confirm('Apagar as estatísticas de uso e o registro do último envio?')) return;
    clearTelemetry();
    refreshStats();
    notify('Estatísticas apagadas.');
  }

  function wipeAll(): void {
    if (locked) return;
    if (
      !confirm(
        'Apagar perfil, histórico de sessões e estatísticas deste navegador? Esta ação não pode ser desfeita.'
      )
    ) {
      return;
    }
    clearRecords();
    clearTelemetry();
    onRecordsChange([]);
    profile = { ...DEFAULT_PROFILE };
    optIn = false;
    refreshStats();
    notify('Dados locais apagados.');
  }

  function formatDate(iso: string | null): string {
    if (!iso) return 'nunca';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
</script>

<div class="profile">
  <section class="card">
    <div class="card-head">
      <h2>Perfil local</h2>
      <span class="pill">opcional · nunca enviado</span>
    </div>
    <div class="card-body">
      <p class="hint" style="margin:0 0 14px">
        Estes campos ficam apenas no <code>localStorage</code> deste navegador. Eles não entram no
        envio de estatísticas e não são usados para identificação. Preencha só o que fizer sentido
        para o seu uso.
      </p>

      <div class="profile-grid">
        <div class="field">
          <label class="field-label" for="pf-handle">Como quer ser chamado</label>
          <input
            id="pf-handle"
            class="input"
            maxlength="32"
            placeholder="opcional"
            bind:value={profile.handle}
          />
        </div>

        <div class="field">
          <label class="field-label" for="pf-age">Faixa de idade</label>
          <select
            id="pf-age"
            class="input"
            value={profile.ageRange}
            onchange={(e) => (profile.ageRange = selectValue(e) as ProfileData['ageRange'])}
          >
            <option value="">Prefiro não informar</option>
            <option value="under18">Menos de 18</option>
            <option value="18-24">18–24</option>
            <option value="25-34">25–34</option>
            <option value="35-44">35–44</option>
            <option value="45-54">45–54</option>
            <option value="55-64">55–64</option>
            <option value="65+">65+</option>
          </select>
        </div>

        <div class="field">
          <label class="field-label" for="pf-exp">Experiência com áudio/meditação</label>
          <select
            id="pf-exp"
            class="input"
            value={profile.experience}
            onchange={(e) => (profile.experience = selectValue(e) as ProfileData['experience'])}
          >
            <option value="">Prefiro não informar</option>
            <option value="beginner">Iniciante</option>
            <option value="intermediate">Intermediário</option>
            <option value="advanced">Avançado</option>
          </select>
        </div>

        <div class="field">
          <label class="field-label" for="pf-goal">Objetivo principal</label>
          <select
            id="pf-goal"
            class="input"
            value={profile.goal}
            onchange={(e) => (profile.goal = selectValue(e) as ProfileData['goal'])}
          >
            <option value="">Prefiro não informar</option>
            <option value="focus">Foco / atenção</option>
            <option value="relax">Relaxamento</option>
            <option value="sleep">Sono</option>
            <option value="memory">Memória / aprendizado</option>
            <option value="research">Pesquisa</option>
          </select>
        </div>

        <div class="field">
          <label class="field-label" for="pf-headphones">Fone usado</label>
          <input
            id="pf-headphones"
            class="input"
            maxlength="60"
            placeholder="ex.: Sennheiser HD 560S"
            bind:value={profile.headphones}
          />
        </div>

        <div class="field">
          <label class="field-label" for="pf-notes">Observações</label>
          <input
            id="pf-notes"
            class="input"
            maxlength="120"
            placeholder="ex.: uso à tarde, 20 min"
            bind:value={profile.notes}
          />
        </div>
      </div>

      <div class="profile-save">
        <span class="pill" style="border-color:rgba(94,234,212,0.3); color:#d8fff7">
          salvo localmente ✓
        </span>
        <span class="hint">As alterações são gravadas automaticamente neste navegador.</span>
      </div>
    </div>
  </section>

  <section class="card">
    <div class="card-head">
      <h2>Estatísticas de uso</h2>
      <button
        type="button"
        role="switch"
        aria-checked={optIn}
        class="switch"
        class:on={optIn}
        onclick={() => (optIn = !optIn)}
      >
        <span class="knob"></span>
        <span>{optIn ? 'Ligada' : 'Desligada'}</span>
      </button>
    </div>
    <div class="card-body">
      <p class="hint" style="margin:0 0 14px">
        <strong>Desligada por padrão.</strong> Se você ligar, o app pode enviar apenas contagens
        agregadas para ajudar no desenvolvimento. Nada é enviado sem esta chave ligada e um endpoint
        configurado. Consentimento pré-marcado não é consentimento — por isso a chave começa
        desligada.
      </p>

      <div class="telemetry-lists">
        <div>
          <div class="section-label">O que pode ser enviado</div>
          <ul class="plain-list">
            <li>versão do app e idioma do navegador;</li>
            <li>número de aberturas, sessões iniciadas e diagnósticos executados;</li>
            <li>sessões totais, concluídas e interrompidas;</li>
            <li>minutos totais e contagem por protocolo, modo, ruído e condição;</li>
            <li>data/hora do envio (gerada no momento).</li>
          </ul>
        </div>
        <div>
          <div class="section-label">O que nunca é enviado</div>
          <ul class="plain-list">
            <li>nome, idade, experiência, objetivo, fone ou observações do perfil;</li>
            <li>código do participante ou código da sessão;</li>
            <li>datas de início/fim de cada sessão;</li>
            <li>parâmetros exatos do DSP;</li>
            <li>notas, auto-relato, acurácia ou tempo de reação.</li>
          </ul>
        </div>
      </div>

      <div class="stat-row">
        <span class="stat"><b>{stats.appOpens}</b> aberturas</span>
        <span class="stat"><b>{stats.sessionsStarted}</b> sessões</span>
        <span class="stat"><b>{stats.diagnosticsRuns}</b> diagnósticos</span>
        <span class="stat"><b>{records.length}</b> registros locais</span>
      </div>

      {#if !endpoint}
        <p class="hint" style="margin:12px 0 0">
          Nenhum endpoint configurado. Defina <code>VITE_TELEMETRY_URL</code> no <code>.env</code>
          para habilitar o envio; sem isso, o botão fica desativado e a exportação JSON continua
          disponível.
        </p>
      {:else}
        <p class="hint" style="margin:12px 0 0">
          Endpoint configurado. O envio é um <code>POST application/json</code> com o conteúdo da
          prévia abaixo.
        </p>
      {/if}

      <div class="session-actions" style="margin-top:12px">
        <button class="btn primary" onclick={send} disabled={!optIn || !endpoint || sending}>
          {sending ? 'Enviando…' : 'Enviar agora'}
        </button>
        <button class="btn" onclick={() => (previewOpen = !previewOpen)}>
          {previewOpen ? 'Ocultar prévia' : 'Ver prévia'}
        </button>
        <button class="btn" onclick={exportPreview}>Exportar prévia JSON</button>
        <button
          class="btn"
          onclick={wipeStats}
          disabled={locked}
          title={locked ? 'Encerre a sessão para apagar estatísticas' : undefined}
        >
          Apagar estatísticas
        </button>
      </div>

      {#if previewOpen}
        <pre class="preview">{preview}</pre>
      {/if}

      <p class="hint" style="margin:10px 0 0">
        Último envio: <strong>{formatDate(lastSent)}</strong>. A prévia é gerada no seu navegador a
        partir dos registros locais.
      </p>

      {#if message}
        <p class="profile-message" class:err={messageKind === 'err'}>{message}</p>
      {/if}
    </div>
  </section>

  <section class="card">
    <div class="card-head">
      <h2>Seus dados</h2>
      <span class="pill">local-first</span>
    </div>
    <div class="card-body">
      <p class="hint" style="margin:0 0 12px">
        Não há conta, servidor ou banco de dados neste projeto. Tudo vive no
        <code>localStorage</code>. Exporte antes de limpar o navegador ou trocar de máquina.
      </p>
      {#if !$storageStatus.available}
        <div class="note warn" role="status" style="margin-bottom:12px">
          <span>
            <strong>Este navegador não está permitindo salvar.</strong> Exporte os dados antes de
            fechar a aba; o histórico em memória será perdido.
          </span>
        </div>
      {/if}
      <div class="session-actions" style="flex-wrap:wrap">
        <button class="btn" onclick={exportEverything}>Exportar tudo (JSON)</button>
        <button
          class="btn danger"
          onclick={wipeAll}
          disabled={locked}
          title={locked ? 'Encerre a sessão para apagar os dados' : undefined}
        >
          Apagar tudo
        </button>
      </div>
      <p class="hint" style="margin:10px 0 0">
        “Apagar tudo” remove perfil, histórico de sessões e estatísticas. O PIN e o código do
        participante são mantidos; limpe-os no painel de sessões se necessário.
      </p>
    </div>
  </section>

  <section class="card">
    <div class="card-head">
      <h2>Sobre</h2>
      <span class="pill">v1.3.0 · pesquisa</span>
    </div>
    <div class="card-body">
      <p class="hint" style="margin:0 0 10px">
        NeuroSound é um protótipo de pesquisa em estimulação acústica. Não é dispositivo médico,
        não tem registro na Anvisa e não faz claims clínicos. Os efeitos de estimulação acústica são
        sutis, difusos e individualmente variáveis.
      </p>
      <p class="hint" style="margin:0">
        Stack: Vite 8 · Svelte 5 · TypeScript 6 · Web Audio API (AudioWorklet). Sem backend, sem
        Docker, sem banco de dados. Detalhes em <code>README.md</code>,
        <code>docs/PRIVACY.md</code> e <code>docs/DISCOVERY.md</code>.
      </p>
    </div>
  </section>
</div>
