<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import Slider from './components/Slider.svelte';
  import HeadStage from './components/HeadStage.svelte';
  import Scope from './components/Scope.svelte';
  import Diagnostics from './components/Diagnostics.svelte';
  import Sessions from './components/Sessions.svelte';
  import Profile from './components/Profile.svelte';
  import ParticipantView from './components/ParticipantView.svelte';
  import ParticipantDialog from './components/ParticipantDialog.svelte';
  import PinDialog from './components/PinDialog.svelte';
  import { AtisEngine, type ShamKind } from './lib/engine';
  import {
    PARAM_RANGES,
    PROTOCOLS,
    findProtocol,
    type AtisParams,
    type Mode,
    type NoiseType,
    type Protocol
  } from './lib/protocols';
  import {
    APP_VERSION,
    appendRecord,
    hasPin,
    loadBlind,
    loadParticipant,
    loadRecords,
    newCode,
    nextCondition,
    recoverInterrupted,
    removeRecord,
    returnCondition,
    saveBlind,
    saveParticipant,
    setPin,
    updateRecord,
    verifyPin,
    type Condition,
    type SessionOutcome,
    type SessionRecord
  } from './lib/session';
  import { bumpStat } from './lib/profile';
  import { workletSha256 } from './lib/worklet';

  const engine = new AtisEngine();
  const baseUrl = import.meta.env.BASE_URL;

  // Dev-only handle for debugging in the console.
  if (import.meta.env.DEV) (window as any).__neurosound = engine;

  let playing = $state(false);
  let busy = $state(false);
  let stopping = $state(false);
  let error = $state<string | null>(null);
  // The operator must confirm headphones (and the L/R check) for every new
  // session. It is stored in the record, not just shown as a hint.
  let headphonesConfirmed = $state(false);

  // Wall-clock timer: a throttled/background tab must not stretch the session.
  let sessionEndsAt = $state(0);

  let protocolId = $state(PROTOCOLS[0].id);
  let mode = $state<Mode>(PROTOCOLS[0].mode);
  let noiseType = $state<NoiseType>('pink');
  let sham = $state<ShamKind>('off');
  let params = $state<AtisParams>({ ...PROTOCOLS[0].params });
  let sessionMinutes = $state(PROTOCOLS[0].sessionMinutes);
  let remaining = $state(PROTOCOLS[0].sessionMinutes * 60);

  // Blind mode + session log.
  let blind = $state(loadBlind());
  let participant = $state(loadParticipant());
  let records = $state<SessionRecord[]>(loadRecords());
  let currentSession = $state<SessionRecord | null>(null);
  let lastEnded = $state<SessionRecord | null>(null);
  let revealed = $state(false);

  // Navigation + participant mode.
  let tab = $state<'session' | 'profile'>('session');
  let participantMode = $state(false);
  let pinOpen = $state(false);
  let codeOpen = $state(false);
  let pinPurpose = $state<'enter' | 'exit'>('enter');
  let pinMode = $state<'set' | 'verify'>('verify');

  let level = $state(0);
  let peak = $state(0);
  let analyser = $state<AnalyserNode | null>(null);
  let sampleRate = $state(0);

  // Keep the screen awake during a session when the browser supports it. The
  // lock is best-effort: iOS may ignore it and background audio can still stop.
  type ScreenWakeLock = {
    request: (type: 'screen') => Promise<WakeLockSentinel>;
  };
  let wakeLock: WakeLockSentinel | null = null;

  async function acquireWakeLock(): Promise<void> {
    if (wakeLock || typeof navigator === 'undefined') return;
    const api = (navigator as Navigator & { wakeLock?: ScreenWakeLock }).wakeLock;
    if (!api) return;
    try {
      const lock = await api.request('screen');
      wakeLock = lock;
      lock.addEventListener('release', () => {
        if (wakeLock === lock) wakeLock = null;
      });
    } catch {
      wakeLock = null;
    }
  }

  async function releaseWakeLock(): Promise<void> {
    const lock = wakeLock;
    wakeLock = null;
    try {
      await lock?.release();
    } catch {
      /* best effort */
    }
  }

  const protocol = $derived(findProtocol(protocolId));
  const accent = $derived(protocol.accent);
  const modeLabel = $derived(
    mode === 'binaural' ? 'binatural' : mode === 'monaural' ? 'monaural' : 'híbrido'
  );
  const timeLeft = $derived(
    `${String(Math.floor(Math.max(0, remaining) / 60)).padStart(2, '0')}:${String(
      Math.max(0, remaining) % 60
    ).padStart(2, '0')}`
  );
  const rmsDb = $derived(level > 0 ? 20 * Math.log10(level) : -100);
  const peakDb = $derived(peak > 0 ? 20 * Math.log10(peak) : -100);
  // In sham (and in blind mode) the visualiser must not reveal the active rate.
  const beatHz = $derived(blind ? 0.2 : sham === 'off' ? params.deltaFreq : 0.2);
  // In a blind session the DSP controls are inert so the logged snapshot
  // stays truthful. Structural controls (mode, duration, protocol, condition)
  // are frozen during any session so the record matches what was played.
  const locked = $derived(blind && playing);
  const structureLocked = $derived(playing || stopping);
  // Binaural beats are perceptible only up to ~30 Hz. Above that, the same
  // two tones are heard as roughness, not as a beat, so the UI must not let
  // the user believe a 40 Hz binaural beat is being delivered.
  const binauralDeltaUnreliable = $derived(mode === 'binaural' && params.deltaFreq > 30);
  const meterPct = (db: number) => Math.max(0, Math.min(100, ((db + 60) / 60) * 100));

  // Persist the blind preference and participant code across reloads.
  $effect(() => {
    saveBlind(blind);
  });
  $effect(() => {
    saveParticipant(participant);
  });

  // Push live parameter changes into the audio graph (smoothly).
  $effect(() => {
    const snapshot = { ...params };
    const m = mode;
    const n = noiseType;
    const s = sham;
    if (!playing) return;
    engine.setMode(m);
    engine.setNoiseType(n);
    engine.setSham(s);
    engine.applyParams(snapshot, 0.12);
  });

  // Wake Lock lifecycle: acquired while a session runs, released when it ends.
  $effect(() => {
    if (!playing) return;
    void acquireWakeLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquireWakeLock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      void releaseWakeLock();
    };
  });

  // Meter polling (20 Hz is plenty for a VU meter).
  $effect(() => {
    if (!playing) {
      level = 0;
      peak = 0;
      return;
    }
    let raf = 0;
    let last = 0;
    const sample = () => {
      const m = engine.readMeters();
      level = m.rms;
      peak = m.peak;
    };
    sample(); // avoid a blank frame before the first rAF tick
    const loop = (now: number) => {
      if (now - last > 50) {
        last = now;
        sample();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  });

  // Session timer. Recomputed from the wall clock so a throttled tab (or a
  // delayed callback) cannot make the session longer than requested.
  $effect(() => {
    if (!playing) return;
    let fired = false;
    const tick = () => {
      const left = Math.max(0, Math.ceil((sessionEndsAt - Date.now()) / 1000));
      remaining = left;
      if (left <= 0 && !fired) {
        fired = true;
        void stopSession();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  });

  onMount(() => {
    bumpStat('appOpens');
  });

  function requestParticipantMode(): void {
    error = null;
    if (playing) {
      error = 'Encerre a sessão atual antes de entrar no modo participante.';
      return;
    }
    if (!participant.trim()) {
      // No dead-end error: ask for the code (or offer to generate one) and
      // continue straight to the PIN step.
      codeOpen = true;
      return;
    }
    openPinForParticipant();
  }

  function openPinForParticipant(): void {
    pinPurpose = 'enter';
    pinMode = hasPin() ? 'verify' : 'set';
    pinOpen = true;
  }

  function submitParticipantCode(code: string): void {
    participant = code;
    saveParticipant(participant);
    codeOpen = false;
    openPinForParticipant();
  }

  function requestExitParticipantMode(): void {
    pinPurpose = 'exit';
    // If the PIN was wiped externally, allow setting a new one instead of
    // locking the experimenter out of the panel.
    pinMode = hasPin() ? 'verify' : 'set';
    pinOpen = true;
  }

  function enterParticipantMode(): void {
    // Participant mode always blinds the session: the condition is drawn and
    // hidden, and only volume remains adjustable. The headphone check belongs
    // to the participant's screen, so it must be redone there.
    blind = true;
    revealed = false;
    headphonesConfirmed = false;
    participantMode = true;
    tab = 'session';
  }

  async function leaveParticipantMode(): Promise<void> {
    if (playing) await stopSession();
    headphonesConfirmed = false;
    participantMode = false;
  }

  async function handlePin(pin: string): Promise<string | null> {
    if (pinMode === 'set') {
      await setPin(pin);
      pinOpen = false;
      if (pinPurpose === 'enter') enterParticipantMode();
      else await leaveParticipantMode();
      return null;
    }
    if (!(await verifyPin(pin))) return 'PIN incorreto.';
    pinOpen = false;
    if (pinPurpose === 'enter') enterParticipantMode();
    else await leaveParticipantMode();
    return null;
  }

  function selectProtocol(p: Protocol) {
    if (structureLocked) return;
    protocolId = p.id;
    mode = p.mode;
    params = { ...p.params };
    sessionMinutes = p.sessionMinutes;
    remaining = p.sessionMinutes * 60;
  }

  async function startSession() {
    if (busy || stopping) return;
    if (!headphonesConfirmed) {
      error = 'Confirme o uso de fones de ouvido e o teste dos dois canais antes de iniciar.';
      return;
    }
    busy = true;
    error = null;
    let drawn: Condition | null = null;
    let started = false;
    try {
      // Prepare the audio graph first: drawing a blind condition must not be
      // lost if the worklet fails to load.
      await engine.init();

      // In blind mode the condition is drawn from a persisted balanced
      // queue and never shown while the session runs.
      const condition: Condition = blind
        ? nextCondition()
        : sham === 'off'
          ? 'active'
          : 'sham';
      if (blind) drawn = condition;

      const effectiveSham: ShamKind = blind
        ? condition === 'sham'
          ? mode === 'binaural'
            ? 'silent'
            : 'detuned'
          : 'off'
        : sham;

      if (blind) {
        sham = effectiveSham;
        revealed = false;
      }

      engine.setMode(mode);
      engine.setNoiseType(noiseType);
      engine.setSham(effectiveSham);
      engine.applyParams({ ...params }, 0.05);

      const startedAtMs = Date.now();
      await engine.start();
      started = true;

      analyser = engine.analyser;
      sampleRate = engine.sampleRate;
      remaining = sessionMinutes * 60;
      sessionEndsAt = startedAtMs + sessionMinutes * 60_000;
      playing = true;

      const rec: SessionRecord = {
        id: newCode(records.map((r) => r.id)),
        startedAt: new Date(startedAtMs).toISOString(),
        endedAt: '',
        condition,
        sham: effectiveSham,
        blind,
        headphones: headphonesConfirmed,
        participant: participant.trim(),
        protocolId,
        protocolName: protocol.name,
        mode,
        noiseType,
        params: { ...params },
        plannedMinutes: sessionMinutes,
        elapsedSec: 0,
        ratings: null,
        accuracyPct: null,
        reactionMs: null,
        beatPerceived: '',
        guess: '',
        notes: '',
        appVersion: APP_VERSION,
        // Filled in asynchronously; never blocks the audio start.
        dspVersion: ''
      };
      currentSession = rec;
      lastEnded = null;
      // A new session starts sealed: revealing a previous condition must not
      // leak into the next one.
      revealed = false;
      // Persist at start too: an interrupted session is still data.
      records = appendRecord(rec);
      bumpStat('sessionsStarted');

      void workletSha256().then((hash) => {
        if (!hash) return;
        records = updateRecord(rec.id, { dspVersion: hash });
        if (currentSession?.id === rec.id) {
          currentSession = { ...currentSession, dspVersion: hash };
        }
        if (lastEnded?.id === rec.id) {
          lastEnded = records.find((r) => r.id === rec.id) ?? lastEnded;
        }
      });
    } catch (e) {
      // A drawn condition that never played goes back to the queue.
      if (drawn) returnCondition(drawn);
      if (blind) sham = 'off';
      if (started) {
        try {
          await engine.stop();
        } catch {
          /* best effort */
        }
      }
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  }

  async function stopSession() {
    if (stopping) return;
    const rec = currentSession;
    if (!rec && !playing) return;

    stopping = true;
    currentSession = null;
    // Freeze the UI and the timer immediately; the fade runs below.
    playing = false;
    try {
      if (rec) {
        const endedAt = new Date().toISOString();
        const wallSec = Math.round(
          (Date.now() - new Date(rec.startedAt).getTime()) / 1000
        );
        const elapsedSec = Math.max(0, Math.min(rec.plannedMinutes * 60, wallSec));
        // In manual mode the record describes the final state of the DSP.
        // In blind mode the parameters were frozen at the start, so only the
        // volume (which the participant may adjust) is refreshed.
        const patch: Partial<SessionRecord> = {
          endedAt,
          elapsedSec,
          params: blind ? { ...rec.params, masterGain: params.masterGain } : { ...params }
        };
        if (!blind) {
          patch.mode = mode;
          patch.noiseType = noiseType;
        }
        records = updateRecord(rec.id, patch);
        lastEnded = records.find((r) => r.id === rec.id) ?? null;
      }
      await engine.stop();
    } finally {
      stopping = false;
      if (blind) sham = 'off';
      // Headphone confirmation is per session, so a new session cannot inherit
      // a check the participant did not perform.
      headphonesConfirmed = false;
    }
  }

  /** Restore a saved configuration (parameters only, not the condition). */
  function loadRecord(r: SessionRecord) {
    if (structureLocked) return;
    protocolId = r.protocolId;
    mode = r.mode;
    noiseType = r.noiseType;
    // Records are normalised on load, but clamp again in case a caller hands
    // us a record built by hand (tests, dev console).
    const clamped = { ...r.params };
    for (const key of Object.keys(PARAM_RANGES) as (keyof AtisParams)[]) {
      const range = PARAM_RANGES[key];
      const value = clamped[key];
      clamped[key] = Number.isFinite(value)
        ? Math.min(range.max, Math.max(range.min, value))
        : PROTOCOLS[0].params[key];
    }
    params = clamped;
    sessionMinutes = r.plannedMinutes;
    remaining = r.plannedMinutes * 60;
    if (r.participant) participant = r.participant;
    sham = !r.blind || revealed ? r.sham : 'off';
  }

  function saveRatings(id: string, outcome: SessionOutcome) {
    const updated = updateRecord(id, {
      ratings: outcome.ratings,
      accuracyPct: outcome.accuracyPct,
      reactionMs: outcome.reactionMs,
      beatPerceived: outcome.beatPerceived,
      guess: outcome.guess,
      notes: outcome.notes
    });
    records = updated;
    // Refresh the form source so remounting the tab restores the saved values.
    lastEnded = updated.find((r) => r.id === id) ?? lastEnded;
  }

  /** Reopen the outcome form for a session picked from the history. */
  function editResult(r: SessionRecord) {
    if (structureLocked) return;
    lastEnded = r;
  }

  function revealConditions() {
    revealed = true;
  }

  function hideConditions() {
    revealed = false;
  }

  function setRecords(next: SessionRecord[]) {
    records = next;
    if (lastEnded && !next.some((r) => r.id === lastEnded?.id)) lastEnded = null;
  }

  /** Close a session that never reached stopSession (tab closed/crash). */
  function recoverOrphan(id: string) {
    records = recoverInterrupted(id);
    const rec = records.find((r) => r.id === id) ?? null;
    if (rec) {
      lastEnded = rec;
      revealed = false;
    }
  }

  function discardOrphan(id: string) {
    if (!confirm(`Descartar a sessão interrompida ${id}? Esta ação não pode ser desfeita.`)) {
      return;
    }
    records = removeRecord(id);
    if (lastEnded?.id === id) lastEnded = null;
  }

  async function testChannel(side: 'left' | 'right') {
    error = null;
    try {
      await engine.playChannelCheck(side);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  async function toggle() {
    if (busy || stopping) return;
    if (playing) await stopSession();
    else await startSession();
  }

  function setSession(m: number) {
    if (structureLocked) return;
    sessionMinutes = m;
    remaining = m * 60;
  }

  onDestroy(() => {
    void releaseWakeLock();
    void engine.dispose();
  });
</script>

{#if participantMode}
  <ParticipantView
    {playing}
    {busy}
    {remaining}
    code={currentSession?.id ?? null}
    volume={params.masterGain}
    {error}
    {headphonesConfirmed}
    onHeadphones={(value) => (headphonesConfirmed = value)}
    onTestChannel={testChannel}
    onToggle={toggle}
    onVolume={(value) => (params.masterGain = value)}
    onExit={requestExitParticipantMode}
  />
{:else}
  <div class="shell">
  <header class="top">
    <div class="brand">
      <div class="mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
          <path d="M2 12h3l2-6 3 12 3-9 2 5 2-3h5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
      <div>
        <h1>NeuroSound</h1>
        <p>aTIS · acoustic temporal interference</p>
      </div>
    </div>
    <div class="top-right">
      <span class="pill">
        <span class="dot" class:live={playing}></span>
        {playing ? 'Sinal ativo' : 'Em espera'}
      </span>
      <span class="pill">
        {sampleRate ? `${(sampleRate / 1000).toFixed(1).replace('.', ',')} kHz` : 'taxa do dispositivo'} ·
        {modeLabel}
      </span>
      {#if currentSession}
        <span class="pill" style="border-color: rgba(94,234,212,0.35); color: #d8fff7">
          <strong>{currentSession.id}</strong>{currentSession.blind ? ' · cega' : ''}
        </span>
      {/if}
      {#if sham !== 'off' && !blind}
        <span class="pill" style="border-color: rgba(251,191,36,0.45); color: #f3d99a">
          SHAM · {sham === 'silent' ? 'silencioso' : 'destoante'}
        </span>
      {/if}
    </div>
  </header>

  {#if error}
    <div class="err">{error}</div>
  {/if}

  <nav class="tabs" aria-label="Seções">
    <button class:on={tab === 'session'} onclick={() => (tab = 'session')} data-testid="tab-session">
      Sessão
    </button>
    <button class:on={tab === 'profile'} onclick={() => (tab = 'profile')} data-testid="tab-profile">
      Perfil
    </button>
    <span class="tabs-spacer"></span>
    <a class="btn nav-help" href={`${baseUrl}ajuda.html`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.4" stroke-linecap="round" />
        <path d="M12 17h.01" stroke-linecap="round" />
      </svg>
      Ajuda
    </a>
    <button
      class="btn participant-enter"
      onclick={requestParticipantMode}
      disabled={playing || stopping}
      title={playing ? 'Encerre a sessão atual primeiro' : 'Abre a tela mínima para o participante'}
      data-testid="participant-enter"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <circle cx="12" cy="8" r="3.4" />
        <path d="M5 20c0-3.6 3.1-5.6 7-5.6s7 2 7 5.6" stroke-linecap="round" />
      </svg>
      Modo participante
    </button>
  </nav>

  {#if tab === 'session'}
  <main class="grid">
    <div style="display:grid; gap:18px; min-width:0">
      <section class="card stage">
        <div class="card-head">
          <h2>Campo acústico</h2>
          <span class="pill">
            {#if blind}
              <strong>sessão cega</strong> · condição oculta
            {:else if sham === 'off'}
              <strong>{params.deltaFreq.toFixed(1)} Hz</strong> envelope
            {:else}
              <strong>sham</strong> · sem batimento
            {/if}
          </span>
        </div>
        <HeadStage
          delta={beatHz}
          itdBias={params.itdBias}
          spatialDepth={params.spatialDepth}
          spatialRate={params.spatialRate}
          {playing}
          {level}
          {accent}
        />
        <div class="stage-legend">
          <span class="legend-item"><span class="legend-key"></span> foco do envelope</span>
          <span class="legend-item"><span class="legend-key alt"></span> portadora L / R</span>
          <span class="legend-item">{modeLabel} · ITD ±0,7 ms</span>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <h2>Análise</h2>
          <span class="pill">30 Hz – 8 kHz</span>
        </div>
        <div class="card-body" style="padding-top:8px">
          <Scope {analyser} {playing} />
          <div class="meters" style="margin-top:12px">
            <div class="meter">
              <span>RMS</span>
              <span class="bar"><span class="fill" style={`width:${meterPct(rmsDb)}%`}></span></span>
              <span class="val">{rmsDb > -99 ? `${rmsDb.toFixed(0)} dB` : '—'}</span>
            </div>
            <div class="meter">
              <span>Pico</span>
              <span class="bar">
                <span class="fill" class:hot={peakDb > -1} style={`width:${meterPct(peakDb)}%`}></span>
              </span>
              <span class="val">{peakDb > -99 ? `${peakDb.toFixed(0)} dB` : '—'}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-body">
          <div class="note warn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 9v4M12 17h.01" stroke-linecap="round" />
              <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
            </svg>
            <span>
              <strong>Comece com volume baixo.</strong> O app não mede SPL — o nível real depende do
              fone e do volume do sistema. Não use por mais de 60 min seguidos e pare se sentir
              desconforto, dor, tontura ou zumbido.
            </span>
          </div>
        </div>
      </section>
    </div>

    <div style="display:grid; gap:18px; min-width:0">
      <section class="card">
        <div class="card-head">
          <h2>Protocolo</h2>
          <span class="pill">{protocol.band}</span>
        </div>
        <div class="card-body">
          <div class="protocols">
            {#each PROTOCOLS as p (p.id)}
              <button
                class="proto"
                class:active={p.id === protocolId}
                style={`--tone:${p.accent}`}
                onclick={() => selectProtocol(p)}
                aria-pressed={p.id === protocolId}
                disabled={structureLocked}
                title={structureLocked ? 'Encerre a sessão para alterar a estrutura' : undefined}
                data-testid={`protocol-${p.id}`}
              >
                <span class="name"><span class="swatch"></span>{p.name}</span>
                <span class="band">{p.band}</span>
              </button>
            {/each}
          </div>
          <p class="hint" style="margin:12px 0 0">{protocol.rationale}</p>
          <div class="evidence">
            <span class="pill">{protocol.evidence.label}</span>
            <span class="hint" style="margin:0">{protocol.evidence.note}</span>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="transport">
          <button
            class="play"
            class:stop={playing}
            onclick={toggle}
            disabled={busy || stopping || !headphonesConfirmed}
            title={!headphonesConfirmed
              ? 'Confirme o uso de fones de ouvido para liberar o início'
              : undefined}
            data-testid="transport"
          >
            {#if busy}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12a9 9 0 1 1-6.2-8.6" stroke-linecap="round" />
              </svg>
              Iniciando…
            {:else if playing}
              <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
              Encerrar sessão
            {:else}
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
              Iniciar sessão
            {/if}
          </button>
          <div class="timer">
            <div class="time">{timeLeft}</div>
            <div class="label">restante</div>
          </div>
        </div>
        <div class="card-body" style="padding-top:0">
          <div class="segmented">
            {#each [10, 20, 30] as m}
              <button
                class:on={sessionMinutes === m}
                onclick={() => setSession(m)}
                disabled={structureLocked}
                title={structureLocked ? 'Encerre a sessão para alterar a duração' : undefined}
              >
                {m} min
              </button>
            {/each}
          </div>

          <div class="prep">
            <label class="check">
              <input
                type="checkbox"
                bind:checked={headphonesConfirmed}
                disabled={playing || stopping}
                data-testid="headphone-check"
              />
              <span>Estou usando fones de ouvido e confirmei o som nos dois lados.</span>
            </label>
            <div class="session-actions" style="margin-top:8px">
              <button
                class="btn"
                onclick={() => testChannel('left')}
                disabled={playing || stopping}
              >
                Testar esquerda
              </button>
              <button
                class="btn"
                onclick={() => testChannel('right')}
                disabled={playing || stopping}
              >
                Testar direita
              </button>
            </div>
            <p class="hint" style="margin:8px 0 0">
              Sem fones, o batimento binatural se cancela acusticamente. O teste toca um tom
              curto de 440 Hz em um canal e é gravado no registro como confirmação de fones.
            </p>
          </div>
        </div>
      </section>

      <section class="card" class:locked>
        <div class="card-head">
          <h2>Parâmetros</h2>
          <span class="pill">{locked ? 'travado · sessão cega' : 'ao vivo'}</span>
        </div>
        <div class="card-body" inert={locked}>
          <div class="section-label">Modo de entrega</div>
          <div class="segmented">
            <button
              class:on={mode === 'binaural'}
              onclick={() => (mode = 'binaural')}
              data-testid="mode-binaural">Binatural</button
            >
            <button
              class:on={mode === 'monaural'}
              onclick={() => (mode = 'monaural')}
              data-testid="mode-monaural">Monaural</button
            >
            <button
              class:on={mode === 'hybrid'}
              onclick={() => (mode = 'hybrid')}
              data-testid="mode-hybrid">Híbrido</button
            >
          </div>

          {#if binauralDeltaUnreliable}
            <div
              class="note warn"
              role="status"
              style="margin-top:12px; display:block"
              data-testid="guardrail"
            >
              <span>
                <strong>Acima de ~30 Hz o batimento binatural deixa de ser percebido como batimento.</strong>
                Para 40 Hz, use o modo monaural.
              </span>
              <div class="session-actions" style="margin-top:8px">
                <button
                  class="btn"
                  onclick={() => (mode = 'monaural')}
                  disabled={structureLocked}
                  data-testid="use-monaural"
                >
                  Usar monaural
                </button>
              </div>
            </div>
          {/if}

          <div class="split" style="margin-top:16px">
            <Slider
              label="Portadora"
              bind:value={params.carrierFreq}
              min={60}
              max={900}
              step={1}
              digits={0}
              unit="Hz"
            />
            <Slider
              label="Envelope (Δf)"
              bind:value={params.deltaFreq}
              min={0.5}
              max={60}
              step={0.5}
              digits={1}
              unit="Hz"
            />
          </div>

          <div class="section-label" style="margin-top:18px">Acoplamento theta–gamma</div>
          <div class="split">
            <Slider
              label="Theta"
              bind:value={params.cfcFreq}
              min={0.5}
              max={12}
              step={0.1}
              digits={1}
              unit="Hz"
            />
            <Slider
              label="Profundidade"
              bind:value={params.cfcDepth}
              min={0}
              max={1}
              step={0.01}
              digits={2}
            />
          </div>

          <div class="section-label" style="margin-top:18px">Espacialização</div>
          <div class="split">
            <Slider
              label="Movimento"
              bind:value={params.spatialRate}
              min={0}
              max={2}
              step={0.01}
              digits={2}
              unit="Hz"
            />
            <Slider
              label="Amplitude"
              bind:value={params.spatialDepth}
              min={0}
              max={1}
              step={0.01}
              digits={2}
            />
          </div>
          <div style="margin-top:12px">
            <Slider
              label="Direção percebida (ITD)"
              bind:value={params.itdBias}
              min={-0.0007}
              max={0.0007}
              step={0.00005}
              digits={3}
              unit="s"
              hint="Atraso interaural estático: desloca a imagem percebida para a esquerda ou direita — não é um feixe físico."
            />
          </div>

          <div class="section-label" style="margin-top:18px">Mascaramento e volume</div>
          <div class="segmented">
            <button class:on={noiseType === 'pink'} onclick={() => (noiseType = 'pink')}>Rosa</button>
            <button class:on={noiseType === 'brown'} onclick={() => (noiseType = 'brown')}>Marrom</button>
            <button class:on={noiseType === 'white'} onclick={() => (noiseType = 'white')}>Branco</button>
          </div>
          <div class="split" style="margin-top:12px">
            <Slider
              label="Ruído"
              bind:value={params.noiseLevel}
              min={0}
              max={0.3}
              step={0.005}
              digits={3}
            />
            <Slider
              label="Volume"
              bind:value={params.masterGain}
              min={0}
              max={0.9}
              step={0.01}
              digits={2}
            />
          </div>

          <div class="section-label" style="margin-top:18px">Condição experimental</div>
          <div class="segmented" style="grid-template-columns: 1fr 1fr">
            <button
              class:on={!blind}
              onclick={() => (blind = false)}
              disabled={structureLocked}
              title={structureLocked ? 'Encerre a sessão para alterar a condição' : undefined}
            >
              Manual
            </button>
            <button
              class:on={blind}
              onclick={() => (blind = true)}
              disabled={structureLocked}
              title={structureLocked ? 'Encerre a sessão para alterar a condição' : undefined}
              data-testid="blind-toggle"
            >
              Cega
            </button>
          </div>

          {#if blind}
            <p class="hint" style="margin:8px 0 0">
              A condição é sorteada ao iniciar (ativa × sham, balanceado) e fica oculta. O código
              da sessão aparece no topo e no registro; use o PIN para revelar depois.
            </p>
          {:else}
            <div class="segmented" style="grid-template-columns: 1fr 1fr; margin-top:8px">
              <button
                class:on={sham === 'off'}
                onclick={() => (sham = 'off')}
                disabled={structureLocked}
                title={structureLocked ? 'Encerre a sessão para alterar a condição' : undefined}
              >
                Ativa
              </button>
              <button
                class:on={sham !== 'off'}
                onclick={() => (sham = mode === 'binaural' ? 'silent' : 'detuned')}
                disabled={structureLocked}
                title={structureLocked ? 'Encerre a sessão para alterar a condição' : undefined}
              >
                Sham
              </button>
            </div>
            <p class="hint" style="margin:8px 0 0">
              {#if sham === 'off'}
                Batimento ativo. Use “Sham” para o braço controle do protocolo de validação.
              {:else if sham === 'silent'}
                Sham silencioso: remove o offset de Δf e mantém portadora, CFC e ruído.
              {:else}
                Sham destoante: troca o envelope por 0,2 Hz, fora de todas as bandas-alvo.
              {/if}
            </p>
          {/if}
        </div>
      </section>
    </div>
  </main>

  <Sessions
    {records}
    {blind}
    bind:participant
    currentCode={currentSession?.id ?? null}
    {lastEnded}
    {revealed}
    locked={structureLocked}
    onLoad={loadRecord}
    onEditResult={editResult}
    onSaveRatings={saveRatings}
    onReveal={revealConditions}
    onHide={hideConditions}
    onRecordsChange={setRecords}
    onRecoverOrphan={recoverOrphan}
    onDiscardOrphan={discardOrphan}
  />

  <Diagnostics />
  {:else}
    <Profile {records} onRecordsChange={setRecords} locked={structureLocked} />
  {/if}

  <footer>
    <span>
      Protótipo de pesquisa · não é dispositivo médico · sem claims clínicos · Anvisa IEC 60601 não
      aplicável
    </span>
    <span>
      <a href={`${baseUrl}ajuda.html`}>Ajuda</a>
      <span class="foot-sep">·</span>
      <a href={`${baseUrl}apoie.html`}>Apoiar o projeto</a>
      <span class="foot-sep">·</span>
      <a href="https://buymeacoffee.com/cervejahulc" target="_blank" rel="noopener noreferrer"
        >Buy Me a Coffee</a
      >
      <span class="foot-sep">·</span>
      aTIS v1.3 · ITD fracionário · CFC θ–γ · limitador por amostra
    </span>
  </footer>
  </div>
{/if}

<ParticipantDialog
  open={codeOpen}
  value={participant}
  onSubmit={submitParticipantCode}
  onCancel={() => (codeOpen = false)}
/>

<PinDialog
  open={pinOpen}
  mode={pinMode}
  title={pinPurpose === 'enter' ? 'Modo participante' : 'Sair do modo participante'}
  description={pinPurpose === 'enter'
    ? pinMode === 'set'
      ? 'Defina um PIN de experimentador. Ele será exigido para sair do modo participante.'
      : 'Digite o PIN de experimentador para entrar no modo participante.'
    : pinMode === 'set'
      ? 'O PIN não está mais definido. Defina um novo PIN para sair e voltar ao painel completo.'
      : 'Digite o PIN de experimentador para sair e voltar ao painel completo.'}
  submitLabel={pinPurpose === 'enter' ? 'Entrar' : 'Sair'}
  onSubmit={handlePin}
  onCancel={() => (pinOpen = false)}
/>
