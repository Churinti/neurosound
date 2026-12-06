<a id="top"></a>

<p align="center">
  <img
    src="docs/assets/neurosound-logo.png"
    alt="NeuroSound — aTIS: stylized brain with sound waves and rings on a dark background"
    width="720"
  />
</p>

# 🎧 NeuroSound — aTIS

**A real-time neuroacoustic synthesizer for research:** binaural beats, isochronic monaural modulation, theta–gamma coupling, fractional ITD, sham conditions, blind allocation, and a session log — plus a harness that measures the rendered audio with FFT.

[![Version](https://img.shields.io/badge/version-1.3.0-5eead4?style=flat-square)](#identity)
[![Demo](https://img.shields.io/badge/demo-neurosound.singularislabs.com.br-5eead4?style=flat-square)](https://neurosound.singularislabs.com.br/)
[![Status](https://img.shields.io/badge/status-research%20prototype-fbbf24?style=flat-square)](#science)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178c6?style=flat-square&logo=typescript&logoColor=white)](#stack)
[![Svelte](https://img.shields.io/badge/Svelte-5.60-ff3e00?style=flat-square&logo=svelte&logoColor=white)](#stack)
[![Vite](https://img.shields.io/badge/Vite-8.4.1-646cff?style=flat-square&logo=vite&logoColor=white)](#stack)
[![Node](https://img.shields.io/badge/Node-20.19%2B%20%7C%2022.12%2B-339933?style=flat-square&logo=node.js&logoColor=white)](#prerequisites)
[![License](https://img.shields.io/badge/license-AGPL--3.0-5eead4?style=flat-square)](LICENSE)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088ff?style=flat-square)](.github/workflows/ci.yml)
[![Backend](https://img.shields.io/badge/backend-none-8d9db6?style=flat-square)](#api)
[![Support](https://img.shields.io/badge/support-Pix%20%7C%20BMC-ff69b4?style=flat-square)](docs/SUPPORT.md)

> **Research prototype.** Not a medical device, not registered with Anvisa (the Brazilian health agency), and makes no clinical claims. Acoustic stimulation effects are subtle, diffuse, and individually variable. It does not replace treatment and does not increase intelligence.

[Português (BR)](README.md) · **English**

> ▶️ **Demo:** **[https://neurosound.singularislabs.com.br/](https://neurosound.singularislabs.com.br/)**
> — runs in the browser, needs no install, and asks for a click to start audio. Use headphones and
> start at low volume.

> 📖 **New here?** The [full usage guide](docs/HELP.md) (in Portuguese) covers every
> control, participant mode, export, and the statistical analysis. In the app, the **Help**
> shortcut (top bar and footer) opens a quick version at `/ajuda.html`.

> 💚 **Voluntary support.** The app is free, ad-free, and has no paywall. If it helped your
> study, you can [support the project](docs/SUPPORT.md) via Pix or
> [Buy Me a Coffee](https://buymeacoffee.com/cervejahulc). Support **does not buy** influence
> over results, scientific priority, or mentions in publications.

---

<a id="toc"></a>

## 🧭 Table of Contents

- [1. Project identity](#identity)
- [2. Technologies and stack](#stack)
- [3. Architecture](#architecture)
- [4. Features](#features)
- [5. Prerequisites and dependencies](#prerequisites)
- [6. Installation and configuration](#installation)
- [7. Running the project](#running)
- [8. Tests](#tests)
- [9. API and endpoints](#api)
- [10. Available scripts](#scripts)
- [11. Contributing](#contributing)
- [12. License](#license)
- [13. Distribution and support](#distribution)
- [14. Limitations and roadmap](#limitations)
- [15. Documentation](#documentation)
- [16. Scientific notice](#science)
- [17. References](#references)
- [Full usage guide (HELP)](docs/HELP.md)

---

<a id="identity"></a>

## 🎯 1. Project identity

| Field | Value |
|---|---|
| **Real name** | NeuroSound (`package.json` → `"name": "neurosound"`) |
| **Subtitle** | aTIS — Acoustic Temporal Interference Stimulation |
| **Version** | `1.3.0` |
| **Type** | Single-page web app (SPA), local-first |
| **UI language** | Brazilian Portuguese (`pt-BR`) |
| **Status** | Research prototype; neither a medical nor a commercial product |
| **Repository** | [`github.com/Churinti/neurosound`](https://github.com/Churinti/neurosound) |
| **Demo** | [`neurosound.singularislabs.com.br`](https://neurosound.singularislabs.com.br/) |
| **License** | AGPL-3.0-or-later (see [section 12](#license)) |

### The problem it solves

Binaural-beat synthesizers are often black boxes: you cannot tell which frequency was actually delivered, at what level, whether there were clicks, or whether the “sham” was a real control. NeuroSound exists to make the stimulus **reproducible and auditable**:

- the DSP is explicit and tested against rendered audio;
- every session records the exact 9 parameters used;
- blind mode draws the condition and hides it;
- paired active × sham analysis is done by a dependency-free script.

### Who it is for

- researchers who want a controlled pilot of acoustic stimulation;
- experimenters who need sham, blinding, and logging;
- audio developers interested in Web Audio + AudioWorklet;
- curious people who want to understand what these stimuli do — and do not do.

<!-- inferred: the target audience is not formalized in a product document; it was inferred from README, SCOPE.md, and VALIDATION-PROTOCOL.md. -->

### What it is — and what it is not

| It is | It is not |
|---|---|
| A precision synthesizer with protocols, sham, and diagnostics | A medical device or therapy |
| A research tool with logging and paired analysis | Proof of cortical “entrainment” |
| An engineering analogy to tTIS | A physical replication of electrical tTIS |
| A local-first app with no account and no backend | A SaaS product or subscription service |

### Interface

<p align="center">
  <a href="https://neurosound.singularislabs.com.br/">
    <img
      src="docs/assets/neurosound-screenshot.png"
      alt="Screenshot of the NeuroSound main screen: acoustic field, protocols, transport, analysis, and parameters"
      width="100%"
    />
  </a>
  <br />
  <sub>Main screen — <a href="https://neurosound.singularislabs.com.br/">open the demo</a> and listen at low volume.</sub>
</p>

<p align="center">
  <img
    src="docs/assets/neurosound-field.gif"
    alt="Acoustic-field animation: the envelope focus sweeps across the head from left to right, with beat rings"
    width="640"
  />
  <br />
  <sub>Acoustic field looping over 2.5 s (2 Hz envelope, 0.4 Hz movement).</sub>
</p>

---

<a id="stack"></a>

## 🧱 2. Technologies and stack

| Layer | Technology | Version | Role |
|---|---|---|---|
| UI | **Svelte 5** (runes) | `^5.60.0` | Reactive components, local state |
| Build/dev server | **Vite** | `^8.4.1` | Bundling, HMR, static build |
| Svelte plugin | `@sveltejs/vite-plugin-svelte` | `^7.3.2` | Svelte compilation inside Vite |
| Language | **TypeScript** | `^6.0.3` | Strict typing (`strict: true`) |
| Type checking | `svelte-check` | `^4.7.9` | Type diagnostics in `.svelte`/`.ts` |
| Testing | **Vitest** | `^5.1.2` | Unit tests for domain code (DSP, sessions, profile) |
| Audio | **Web Audio API / AudioWorklet** | browser-native | Real-time synthesis |
| Visualization | Canvas 2D + `AnalyserNode` | browser-native | Acoustic field, scope, meters |
| Persistence | `localStorage` | browser-native | Sessions, profile, PIN, stats |
| Analysis | **Python 3** (standard library) | 3.8+ | Paired active × sham script |
| Database | — | — | **None** |
| Backend | — | — | **None** |
| Docker | — | — | **None** |
| CI/CD | **GitHub Actions** | versioned workflow | `npm ci`, `check`, `test`, `build`, and `py_compile` |
| External services | — | — | None required; telemetry is optional |

### Declared dependencies

```json
{
  "devDependencies": {
    "@sveltejs/vite-plugin-svelte": "^7.3.2",
    "@types/node": "^26.6.11",
    "svelte": "^5.60.0",
    "svelte-check": "^4.7.9",
    "typescript": "^6.0.3",
    "vite": "^8.4.1",
    "vitest": "^5.1.2"
  }
}
```

> There are no production `dependencies`: everything the app uses at runtime is project code or a browser API. The final bundle is static.

---

<a id="architecture"></a>

## 🏗️ 3. Architecture

### Pattern

**Local-first SPA, without SvelteKit**, split into three layers:

1. **Presentation** — Svelte components (`src/components/*`) and `App.svelte`.
2. **Domain/state** — `src/lib/*`: protocols, audio engine, sessions, profile, analysis.
3. **DSP** — `public/atis-processor.js`, a self-contained AudioWorklet (no imports), served verbatim.

There is no formal MVC, Clean Architecture, or Hexagonal layout. The architecture is deliberately small: a research app, not a multi-tenant product.

### Commented directory tree

```text
Projeto Neurosound/
├── index.html                  # HTML shell; mounts #app and loads src/main.ts
├── package.json                # Name, version, scripts, devDependencies
├── package-lock.json           # npm lockfile
├── vite.config.ts              # Port 5173, host: true, target es2022
├── svelte.config.js            # vitePreprocess()
├── tsconfig.json               # strict, ES2022, moduleResolution bundler
├── .env.example                # VITE_TELEMETRY_URL (empty by default)
├── .gitignore                  # node_modules, dist, .vite, logs, .env
├── LICENSE                     # AGPL-3.0 (official text)
├── .github/
│   └── workflows/
│       └── ci.yml              # check + build + py_compile on GitHub Actions
│
├── public/
│   ├── atis-processor.js       # AudioWorkletProcessor: full DSP, no imports
│   ├── ajuda.html              # Static quick help, opened by the Help shortcut
│   ├── apoie.html              # Support page (Pix/Buy Me a Coffee/institutional), no external scripts
│   └── favicon.svg             # Tab icon derived from the app mark
│
├── src/
│   ├── main.ts                 # mount(App) into #app
│   ├── App.svelte              # Global state, tabs, participant mode, transport
│   ├── app.css                 # Design system, layout, component styles
│   ├── vite-env.d.ts           # Vite types
│   │
│   ├── components/
│   │   ├── HeadStage.svelte    # Acoustic-field canvas (envelope focus)
│   │   ├── Scope.svelte        # Spectrum analyzer (FFT)
│   │   ├── Slider.svelte       # Control with unit and formatting
│   │   ├── Diagnostics.svelte  # UI for the 16-test harness
│   │   ├── Sessions.svelte     # History, PIN, CSV/JSON, post-session ratings
│   │   ├── Profile.svelte      # Local profile + opt-in telemetry + data
│   │   ├── ParticipantView.svelte # Minimal participant screen
│   │   └── PinDialog.svelte    # PIN modal for entering/leaving participant mode
│   │
│   └── lib/
│       ├── protocols.ts        # Types, ranges, 5 protocols, DEFAULT_PARAMS
│       ├── engine.ts           # AtisEngine: AudioContext, worklet, fade, meters
│       ├── analysis.ts         # FFT, envelope, correlation, centroid, etc.
│       ├── selftest.ts         # 16 diagnostics in OfflineAudioContext (48 and 44.1 kHz)
│       ├── session.ts          # Blind allocation, codes, PIN, storage, CSV/JSON
│       ├── worklet.ts          # SHA-256 of the loaded worklet (provenance)
│       └── profile.ts          # Profile, stats, payload, opt-in sending
│
├── scripts/
│   ├── analyze_sessions.py     # Paired active × sham analysis (no dependencies)
│   └── worklet-hash.mjs        # Prints the worklet SHA-256 (Node)
│
└── docs/
    ├── assets/
    │   ├── neurosound-logo.png       # Logo used in the README
    │   ├── neurosound-screenshot.png # Main interface screenshot
    │   └── neurosound-field.gif      # Acoustic field loop (2.5 s)
    ├── DECISIONS.md            # v1 → v2 fixes, with technical rationale
    ├── DISCOVERY.md            # How to find out whether something works
    ├── HELP.md                 # Full usage guide (controls, sessions, analysis)
    ├── PRIVACY.md              # What is stored, sent, and how to delete it
    ├── SCOPE.md                # In/out of scope (includes taVNS)
    ├── SUPPORT.md              # Support model, page configuration, and limits
    ├── VALIDATION-PROTOCOL.md  # Study design, power, blinding, analysis
    ├── ideia0.txt              # Original conversation
    ├── NeuroSound-SDD.txt      # SDD v1 (historical)
    └── tTIS-review.pdf         # Local reference (not versioned; see the notice in section 12)
```

### Main flow

```text
User
  │
  ├─ chooses protocol/mode/parameters
  │        │
  │        ▼
  │   App.svelte (Svelte 5 state)
  │        │
  │        ├─ AtisEngine.applyParams() ──► AudioParam.setTargetAtTime()
  │        │                                  │
  │        │                                  ▼
  │        │                         atis-processor.js (DSP)
  │        │                                  │
  │        │                                  ├─► AnalyserNode ─► Scope/meters
  │        │                                  └─► destination (headphones)
  │        │
  │        ├─ startSession() ──► session.ts ──► localStorage
  │        │        │
  │        │        └─ blind mode: nextCondition() (balanced queue)
  │        │
  │        └─ stop ──► updateRecord() ──► CSV/JSON ──► analyze_sessions.py
  │
  └─ Profile tab ──► profile.ts ──► localStorage
                         │
                         └─ (opt-in + endpoint) ──► POST aggregate JSON
```

### Architecture decisions

| Decision | Reason |
|---|---|
| Self-contained worklet in `public/` | Can be loaded by both `AudioContext` and `OfflineAudioContext` without a bundler |
| No SvelteKit | No routes, SSR, or backend; a static SPA is enough |
| `$state` in `App.svelte` | The app is small; global stores would be unnecessary ceremony |
| `setTargetAtTime` on every parameter | Avoids discontinuities even with 60 UI events/s |
| Per-sample limiter in the worklet | The v1 block limiter let the first transient through |
| `localStorage` persistence | Zero infrastructure; fine for a pilot, not for sensitive data |
| Separate Python analysis | The browser is not the place for reproducible statistics |

---

<a id="features"></a>

## ✨ 4. Features

### 4.1 Synthesis and DSP

| Feature | Description |
|---|---|
| Binaural beat | L/R carriers with a Δf offset; the beat is resolved in the brainstem |
| Monaural modulation | Isochronic envelope generated from its own phase accumulator |
| Hybrid mode | 40 Hz beat nested inside theta cycles (6 Hz) |
| Theta–gamma CFC | Adjustable coupling depth and frequency |
| Fractional ITD | Up to ±0.7 ms interaural delay with linear interpolation |
| Smooth ILD | Spatial movement capped at ±4.5 dB (never silences one ear) |
| Noise | Pink, brown, or white; independent generators per ear |
| Limiter | Per-sample, 1 ms attack, 150 ms release, `tanh` soft clip |
| Fade | 2 s fade-in and 1.2 s fade-out; absolute silence gate |
| Timer | 10, 20, or 30 min; stops automatically |

### 4.2 Protocols

| ID | Name | Band | Mode | Session | Evidence | Rationale |
|---|---|---|---|---|---|---|
| `focus` | Focus | Gamma 40 Hz | Monaural | 20 min | ASSR established | Isochronic 40 Hz yields a robust ASSR; binaural above ~30 Hz is fragile |
| `flow` | Flow | Alpha 10 Hz | Binaural | 20 min | Limited | 10 Hz is where the olivary complex resolves phase most accurately |
| `learn` | Learn | Theta–Gamma 6/40 | Hybrid | 25 min | Theoretical basis | Nests 40 Hz inside 6 Hz cycles (theta–gamma model) |
| `calm` | Calm | Theta 6 Hz | Binaural | 15 min | Limited | 180 Hz carrier sits in the peak ITD-sensitivity range |
| `sleep` | Sleep | Delta 2 Hz | Binaural | 30 min | Not established | Low carrier (150 Hz) + brown noise to reduce listening fatigue |

The label appears in the interface next to the rationale. The full note and DOIs are in
[`docs/REFERENCES.md`](docs/REFERENCES.md).

### 4.3 Blind mode and session log

- **Balanced allocation:** queue persisted in blocks of 2 (one `active`, one `sham`), balancing every two sessions.
- **Random session code:** `NS-XXXX` in Crockford base32; it does not encode the condition.
- **Hidden condition:** the UI shows “blind session”, not “active/sham”.
- **Locked parameters:** during a blind session, structural controls are inert.
- **Experimenter PIN:** SHA-256 hash in `localStorage`; protects against accidental reveal/exit, not strong security.
- **Full record:** condition, sham, headphone confirmation, protocol, mode, noise, 9 parameters, start/end/duration, self-report, accuracy, RT, “did you hear the beat?”, condition guess, notes, and the **SHA-256 of the worklet** that produced the stimulus.
- **Export:** CSV (32 columns, including `headphones`, `beatPerceived`, `guess`, and `dspVersion`) for analysis; JSON for backup/reimport.
- **Reuse:** **Load** restores any configuration; **Result** reopens the outcome form for an old session.
- **Abandoned sessions:** a record without `endedAt` (tab closed without stopping) stays in history as “interrupted”.

### 4.4 Paired analysis

`scripts/analyze_sessions.py`:

- groups by `participant`;
- averages each condition (`active` × `sham`);
- computes Δ, bootstrap 95% CI, `d_z`, and an approximate p-value;
- emits a practical-equivalence verdict (±0.2);
- computes the **Bang blinding index** per condition from the recorded guess;
- warns when n < 20 and when n < 88 (the protocol's power target).

### 4.5 Profile and privacy

- Optional fields: display name, age range, experience, goal, headphones, notes.
- **Never sent** in telemetry; they stay in `localStorage`.
- **Opt-in telemetry, off by default.** Nothing is sent unless the switch is on and `VITE_TELEMETRY_URL` is configured.
- **Exact payload preview** before sending; JSON export as a fallback.
- **Delete stats** and **delete everything** (profile + sessions + stats).
- Full export (profile + sessions) as JSON.

### 4.6 Participant mode

- Full-screen, minimal: timer, start/stop, volume, and session code.
- **Headphone confirmation + L/R check** before start is unlocked; the result is stored in the record.
- **Forces blind mode** on entry.
- **Does not show** condition, parameters, analysis, history, or tabs.
- **Exit requires the experimenter PIN**; if none exists, it is set on entry.
- If the participant exits mid-session, the session is stopped and recorded.
- Volume is the only adjustable control; the final value is written to the record.

### 4.7 Diagnostics and visualization

- **16 tests** running the real worklet in `OfflineAudioContext`, at 48 kHz and 44.1 kHz (see [section 8](#tests)).
- **HeadStage:** acoustic-field canvas, envelope focus, and carriers.
- **Scope:** 30 Hz–8 kHz spectrum via `AnalyserNode`.
- **Meters:** RMS and peak in dBFS.
- **Safety notice:** volume, SPL not measured, 60-minute limit.

---

<a id="prerequisites"></a>

## ✅ 5. Prerequisites and dependencies

| Requirement | Minimum version | Note |
|---|---|---|
| **Node.js** | 20.19+ or 22.12+ | Vite 8 requirement; there is no `engines` field in `package.json` <!-- inferred --> |
| **npm** | 10+ | Ships with Node; the project uses `package-lock.json` <!-- inferred --> |
| **Browser** | Recent Chrome/Edge/Firefox; Safari 14.5+ | Requires `AudioWorklet` (error message in `engine.ts`) |
| **Headphones** | — | The stimulus depends on binaural delivery |
| **Python** | 3.8+ | Only for `scripts/analyze_sessions.py`; standard library |
| **Database** | — | Not applicable |
| **External services** | — | None required |
| **Docker** | — | Not applicable |

> The app does not measure SPL. Safe volume depends on the headphones, their sensitivity, and the system volume. Calibrate manually and start low.

---

<a id="installation"></a>

## ⚙️ 6. Installation and configuration

### 6.1 Install dependencies

```bash
npm install
```

### 6.2 Configure environment variables

The only environment file is `.env` (example in `.env.example`).

**Linux/macOS:**

```bash
cp .env.example .env
```

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_TELEMETRY_URL` | No | empty | URL that receives `POST application/json` with aggregate stats. Empty = sending disabled; the Profile tab can still export JSON. |

Example `.env`:

```dotenv
VITE_TELEMETRY_URL=https://your-collector.example/neurosound/telemetry
```

> Without `VITE_TELEMETRY_URL`, the **Send now** button is disabled. Telemetry must also be enabled in the Profile tab — and it starts disabled.

### 6.3 Database

There is no database, migration, ORM, or seed. Persistence is the browser's `localStorage`. To “reset” the app, use **Profile → Your data → Delete everything** or clear the `neurosound.*` keys in devtools.

---

<a id="running"></a>

## ▶️ 7. Running the project

### Development

```bash
npm run dev
```

Vite starts at `http://localhost:5173` (port and `host: true` are set in `vite.config.ts`).

### Production build

```bash
npm run build
```

Output goes to `dist/` (static HTML + CSS + JS).

### Preview the build

```bash
npm run preview
```

### Deployment

Public deployment is automatic: every push to `main` triggers
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs `npm run check` and
`npm test`, builds at the root (empty `BASE_PATH`), and publishes to **GitHub Pages** with the
custom domain declared in `public/CNAME`:

**https://neurosound.singularislabs.com.br/**

The subdomain's DNS is a `CNAME` to `churinti.github.io`, and GitHub Pages issues the HTTPS
certificate. Vite's `base` comes from `BASE_PATH` (empty = `/`, used by the demo and local dev).
The workflow also checks that `dist/atis-processor.js`, `dist/ajuda.html`, `dist/apoie.html`, and
`dist/CNAME` exist before publishing. For another static host, build without `BASE_PATH` and
serve `dist/`.

There is no Docker, serverless function, or database.

### Docker

Not applicable. The repository contains no `Dockerfile` or `docker-compose.yml`.

---

<a id="tests"></a>

## 🧪 8. Tests

### 8.1 Type checking

```bash
npm run check
```

Runs `svelte-check --tsconfig ./tsconfig.json`. Current state: **0 errors, 0 warnings**.

### 8.2 Unit tests

```bash
npm test
```

Runs `vitest run` over the domain modules. Current state: **35 tests, 4 files, all green**.

| File | Covers |
|---|---|
| `src/lib/analysis.test.ts` | FFT, spectrum, envelope, decimation, correlation, and edge cases (n=0/1, `decimate(x, 0)`, empty overlap) |
| `src/lib/session.test.ts` | Import normalization and limits, balanced blind allocation, PIN, CSV/JSON, method columns (`headphones`, `beatPerceived`, `guess`), orphan-session recovery, and record removal |
| `src/lib/profile.test.ts` | Aggregate telemetry, opt-in, timeout, and payload with no personal data |
| `src/lib/report.test.ts` | Per-session report (condition hidden while sealed), study report, and descriptive Bang index |

Use `npm run test:watch` for interactive mode during development.

### 8.3 End-to-end (E2E) tests

```bash
npx playwright install chromium   # once
npm run test:e2e
```

Playwright runs against the production build served by `vite preview` and covers the headphone gate, the 30 Hz guardrail, the session cycle, the blind post-session flow, orphan recovery, the study report, and participant mode. Current state: **6 tests, all green**. Use `npm run test:e2e:ui` for interactive mode.

### 8.4 Build

```bash
npm run build
```

Validates the production compilation. Current state: build succeeds.

### 8.5 In-app audio diagnostics

Open the app, scroll to **Signal diagnostics**, and click **Run**. The 16 tests render the real worklet in `OfflineAudioContext` at **48 kHz and 44.1 kHz** and measure the result:

| # | ID | Test | Criterion |
|---|---|---|---|
| 1 | `headroom` | Headroom and finiteness | peak ≤ 0.98, no NaN |
| 2 | `dc` | DC offset | < 0.001 |
| 3 | `continuity` | Phase continuity (no clicks) | Δ ≤ analytic bound |
| 4 | `beat-mono` | Beat frequency (envelope) | Δf ± 0.4 Hz |
| 5 | `binaural-offset` | Interaural frequency difference | Δf ± 0.3 Hz |
| 6 | `itd` | Fractional ITD | expected lag ± 2 samples, corr > 0.9 |
| 7 | `limiter` | Output limiter | peak ≤ 0.98 |
| 8 | `purity` | Spectral purity | out-of-band ≤ −35 dB |
| 9 | `noise-colour` | Noise colour | brown centroid < 0.7 × white |
| 10 | `mono-identity` | Stereo identity in monaural mode | correlation > 0.999 |
| 11 | `sham-silent` | Silent sham | \|fR − fL\| < 0.2 Hz |
| 12 | `sham-detuned` | Detuned sham | Δf energy < 10% of active |
| 13 | `fade` | Fade-in/out gate | absolute silence (< 1e-6) |
| 14 | `continuity-44k` | Phase continuity at 44.1 kHz | Δ ≤ analytic bound |
| 15 | `beat-mono-44k` | Monaural beat at 44.1 kHz | Δf ± 0.4 Hz |
| 16 | `itd-44k` | Fractional ITD at 44.1 kHz | expected lag ± 2 samples, corr > 0.9 |

### 8.6 Manual analysis test

The script was validated with synthetic CSV and with CSV exported by the app. Example:

```bash
python scripts/analyze_sessions.py sessions.csv --metric accuracyPct --boot 2000
```

### 8.7 What does not exist

- No coverage report.
- Audio diagnostics run on demand in the browser, not during `npm run build`.
- E2E tests use `--mute-audio` and do not measure rendered audio; that verification remains the 16-test diagnostic.
- CI covers types, unit tests, build, E2E, and the Python script.

The workflow lives in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) and runs on pushes to `main`, pull requests, and manual dispatch.

---

<a id="api"></a>

## 🔌 9. API and endpoints

### 9.1 Application API

**None.** The app is a static SPA with no server, HTTP routes, authentication, or database. All logic runs in the browser.

### 9.2 Telemetry contract (optional)

The only possible endpoint is the one configured in `VITE_TELEMETRY_URL`. The app does not include the server.

| Method | URL | Content-Type | Auth | Body |
|---|---|---|---|---|
| `POST` | value of `VITE_TELEMETRY_URL` | `application/json` | none | aggregate payload below |

- Success: any `2xx` response.
- Failure: a non-`2xx` response raises an error in the UI and does not update “last sent”.
- No cookies, no identifying headers, no query parameters.

Example body:

```json
{
  "schema": "neurosound.telemetry.v1",
  "appVersion": "1.3.0",
  "generatedAt": "2026-12-03T18:00:00.000Z",
  "locale": "pt-BR",
  "stats": {
    "appOpens": 12,
    "diagnosticsRuns": 3,
    "sessionsStarted": 8
  },
  "sessions": {
    "total": 8,
    "completed": 7,
    "interrupted": 1,
    "totalMinutes": 140,
    "blind": 6,
    "byProtocol": { "focus": 5, "flow": 3 },
    "byMode": { "monaural": 6, "binaural": 2 },
    "byNoise": { "pink": 8 },
    "byCondition": { "active": 4, "sham": 4 }
  }
}
```

> The payload does **not** include profile, participant code, session code, session dates, parameters, notes, self-report, or results. Details in [`docs/PRIVACY.md`](docs/PRIVACY.md).

---

<a id="scripts"></a>

## 🛠️ 10. Available scripts

### 10.1 `package.json`

| Script | Command | What it does |
|---|---|---|
| `npm run dev` | `vite` | Development server with HMR on port 5173 |
| `npm run build` | `vite build` | Production build into `dist/` |
| `npm run preview` | `vite preview` | Serves the production build locally |
| `npm run check` | `svelte-check --tsconfig ./tsconfig.json` | Type and accessibility checking |
| `npm test` | `vitest run` | Unit tests (single run) |
| `npm run test:watch` | `vitest` | Unit tests in watch mode |
| `npm run hash:worklet` | `node scripts/worklet-hash.mjs` | Prints the SHA-256 of the worklet in `public/` |

### 10.2 Session analysis

```bash
python scripts/analyze_sessions.py <csv> [options]
```

| Option | Default | Description |
|---|---|---|
| `csv` | — | CSV exported by NeuroSound |
| `--metric` | `accuracyPct` | Numeric column: `accuracyPct`, `reactionMs`, `focus`, `calm`, `alert` |
| `--boot` | `10000` | Bootstrap resamples |
| `--seed` | `42` | Bootstrap seed |
| `--lower-is-better` | off | Flips the sign (e.g., reaction time) |

Examples:

```bash
# primary outcome
python scripts/analyze_sessions.py sessions.csv --metric accuracyPct

# reaction time (lower is better)
python scripts/analyze_sessions.py sessions.csv --metric reactionMs --lower-is-better

# exploratory self-report
python scripts/analyze_sessions.py sessions.csv --metric focus --boot 20000
```

The script prints the per-participant table, mean Δ, 95% CI, `d_z`, approximate p-value, and a verdict:

| 95% CI of `d_z` | Reading |
|---|---|
| entirely above +0.2 | consistent positive effect |
| entirely below −0.2 | consistent negative effect |
| entirely within ±0.2 | practical equivalence |
| crosses 0 and/or ±0.2 | inconclusive — **not** proof of absence |

### 10.3 Worklet hash

```bash
npm run hash:worklet
```

The app computes the same SHA-256 at runtime from the bytes the browser actually loaded, and stores it in every new session (JSON field `dspVersion`, CSV column of the same name). An exported CSV can therefore be tied to the exact DSP that produced the audio, even if the app version does not change. Legacy records keep the field empty.

---

<a id="contributing"></a>

## 🤝 11. Contributing

> **Current state:** the public repository is [`github.com/Churinti/neurosound`](https://github.com/Churinti/neurosound), with CI and GitHub Pages deploy. Contributions follow the branch + pull request flow described below.

### How to contribute

1. Create a descriptive branch:

   ```bash
   git checkout -b feat/my-change
   ```

2. Install and run the checks:

   ```bash
   npm install
   npm run check
   npm test
   npm run build
   ```

3. Test in the browser, including diagnostics (16/16) and, if you touch sessions/blinding, the full flow of allocation, PIN, and export.

4. Open a pull request describing **what changed, why, and how it was verified**.

### Conventions

- **Commits:** no convention identified. Suggested: [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`). <!-- inferred -->
- **Branches:** no convention identified. Suggested: `feat/…`, `fix/…`, `docs/…`. <!-- inferred -->
- **Formatting:** no Prettier/ESLint configured. The code uses 2 spaces, single quotes, and semicolons.

### Project guardrails

A contribution is rejected if it:

- makes medical, clinical, or “intelligence boost” claims;
- adds taVNS or any electrical stimulation (out of scope — see `docs/SCOPE.md`);
- introduces a fake paywall/trial without a payment backend and license server;
- breaks the self-contained worklet or the 16 diagnostics;
- sends personal data without explicit consent and minimization.

---

<a id="license"></a>

## 📄 12. License

The code in this repository is distributed under the **GNU Affero General Public License v3.0 or later** (`AGPL-3.0-or-later`). The full text is in [`LICENSE`](LICENSE).

Copyright (C) 2026 NeuroSound contributors.

This means:

- you may use, study, modify, and redistribute the code;
- distributed modified versions remain under the AGPL;
- if a modified version is offered as a network service, users must be able to obtain the corresponding source (AGPL §13);
- there is no warranty, and the license does not turn the project into a medical product.

The app remains free and without a paywall. The AGPL prevents a closed version from being sold as if it were this project. When publishing an instance, keep a visible link to the repository/source.

Third-party dependencies keep their own licenses:

| Dependency | License |
|---|---|
| Svelte | MIT |
| Vite | MIT |
| TypeScript | Apache-2.0 |
| `@sveltejs/vite-plugin-svelte` | MIT |
| `svelte-check` | MIT |
| Vitest | MIT |

> `docs/tTIS-review.pdf` is third-party reference material. Its origin and license are not declared, so it is **neither versioned nor redistributed** by this repository and is **not** relicensed by the project's AGPL. It stays in the local environment until the rights are confirmed.

---

<a id="distribution"></a>

## 💳 13. Distribution and support

**There is no trial, paywall, billing, or license check.** The app is fully functional without payment. There are no ads either.

### Why there is no trial/paywall

A “trial that asks for purchase later” is only honest if there is:

- a real payment backend;
- a license server that validates the purchase;
- a legal entity to issue invoices and provide support;
- a product validated enough to be sold.

None of that exists in this project. A client-side-only paywall would be trivially bypassed (clear `localStorage` or edit the bundle), would create a false sense of a commercial product, and would contradict the **research prototype** positioning. We prefer to state what it is: an open tool for study, with no charge.

### Why there are no ads

Banner and display ads were ruled out for three reasons:

- **Privacy:** the app states that it uses no cookies, fingerprinting, or tracking. An ad network requires a consent banner (LGPD), third-party cookies, and a rewritten policy.
- **Security:** ad scripts run with access to the DOM and to `localStorage`, where sessions, notes, and research results live.
- **Return:** at the current traffic level, display ads bring in a few dollars a month — less than a single institutional contract.

### Voluntary support

The project accepts voluntary support, with no strings attached that affect the science:

- a static page at `public/apoie.html` (route `/apoie.html`), opened from the **Support the project** link in the footer;
- **no third-party scripts, cookies, or analytics** on that page;
- Pix with an amount selector (R$ 5, R$ 10, R$ 20, or custom) and a BR Code generated in the browser;
- **Buy Me a Coffee** ([`buymeacoffee.com/cervejahulc`](https://buymeacoffee.com/cervejahulc)) as a link only, with no widget;
- optional institutional contact;
- support **does not buy** influence over results, scientific priority, or publication mentions.

How to configure the page and what each channel means: [`docs/SUPPORT.md`](docs/SUPPORT.md).

### Real paths

| Path | Status | What it would require |
|---|---|---|
| Voluntary support (Pix/Buy Me a Coffee) | Pix and BMC configured; institutional to be defined | Pix key and links in `public/apoie.html` |
| Institutional support | On request | Contract, scope, invoice (MEI/CNPJ) |
| Google Play subscription | Future | Play listing, Play Billing, validation backend |
| Display ads | Ruled out | Contradicts privacy and pays little |

Any real charge is a separate project — not a hidden switch in the UI.

---

<a id="limitations"></a>

## ⚠️ 14. Limitations and roadmap

### Current limitations

| Limitation | Consequence |
|---|---|
| Does not measure SPL | Real eardrum level is unknown; calibration is manual |
| Does not measure neurophysiology | Cannot claim “entrainment” without EEG/ASSR |
| `localStorage` is not secure | Any same-origin script (or devtools) can read the data |
| PIN is not strong authentication | Protects against accidents, not adversaries |
| Silent sham is detectable | Silence is not blind by nature |
| Self-report is exploratory | Sensitive to expectation; does not replace a task |
| Small samples | n < 20 is a pilot; the protocol estimates n ≈ 88 for d_z = 0.3 |
| No backend | No sync, multi-user, or automatic backup |
| No PWA/background audio | On mobile, audio may stop in the background |
| No polarity check | The “left/right” test confirms routing, not the headphone's absolute polarity |
| Blinding is not guaranteed | The guess is recorded and the Bang index is descriptive; sham can still be detectable |

### Plausible roadmap

- [ ] Installable PWA + background audio session.
- [ ] Hearing-threshold test to estimate headphone gain.
- [ ] Third arm (silence) in blind allocation.
- [ ] Export with study metadata (pre-registration, protocol version).
- [ ] HTML report for the paired analysis.
- [x] v1.1 hardening: git, AGPL-3.0 license, CI, worklet SHA-256, and 44.1 kHz tests.
- [x] v1.2 method layer: evidence label, 30 Hz guardrail, headphone check,
      “did you hear the beat?”, condition guess, and Bang index.
- [x] v1.3 engineering layer: Playwright E2E, guided post-session flow,
      orphan recovery, local `.md` reports, Wake Lock, and citation package.

> Checked items are implemented. The rest is intent, not commitment. The detailed
> plan with priorities and completion criteria is in
> [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

<a id="documentation"></a>

## 📚 15. Documentation

| Document | Content |
|---|---|
| [`LICENSE`](LICENSE) | Full AGPL-3.0 text |
| [`CHANGELOG.md`](CHANGELOG.md) | What changed in each version, including what did **not** change |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to contribute, evidence policy, and PR checklist |
| [`SECURITY.md`](SECURITY.md) | How to report vulnerabilities and what is out of scope |
| [`CITATION.cff`](CITATION.cff) | Citation metadata in Citation File Format |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Prioritized plan (P0–P3) and completion criteria |
| [`docs/RELEASING.md`](docs/RELEASING.md) | Tag, GitHub Release, and Zenodo DOI |
| [`docs/HELP.md`](docs/HELP.md) | Usage guide: controls, protocols, participant mode, data, and analysis (in Portuguese) |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | v1 → v2 fixes, with calculations and rationale |
| [`docs/DISCOVERY.md`](docs/DISCOVERY.md) | How to find out whether something works; mistakes that kill discovery |
| [`docs/PRIVACY.md`](docs/PRIVACY.md) | `localStorage` keys, payload, retention, LGPD, controls |
| [`docs/REFERENCES.md`](docs/REFERENCES.md) | Readings, design, findings, and what each study does (or does not) support |
| [`docs/PREREGISTRATION.md`](docs/PREREGISTRATION.md) | Pre-registration template and CONSORT-pilot mapping |
| [`docs/SCOPE.md`](docs/SCOPE.md) | In/out of scope; why taVNS is out |
| [`docs/SUPPORT.md`](docs/SUPPORT.md) | Support model, Pix/Buy Me a Coffee configuration, and what support does not buy |
| [`docs/VALIDATION-PROTOCOL.md`](docs/VALIDATION-PROTOCOL.md) | Study design, power, tasks, blinding, analysis |
| [`docs/ideia0.txt`](docs/ideia0.txt) | Original conversation that started the project |
| [`docs/NeuroSound-SDD.txt`](docs/NeuroSound-SDD.txt) | SDD v1 (historical) |
| `docs/tTIS-review.pdf` | tTIS electrical hardware review — local reference, not redistributed |

---

<a id="science"></a>

## 🔬 16. Scientific notice

NeuroSound starts from **tTIS** (temporal interference transcranial stimulation), where two kHz currents physically cross in tissue and generate a low-frequency envelope at a deep target.

In audio, the physics of the beat is similar — but **the interference site is not**. In **monaural** mode, the Δf envelope physically exists at the cochlea. In **binaural** mode, each ear receives a continuous tone and the beat is generated by phase comparison in the brainstem: there is no acoustic envelope in the air. aTIS is therefore an **engineering analogy**, not a replication of tTIS.

### The “beam” is perceptual, not physical

The beam metaphor is **not** Chladni/cymatics. Standing-wave patterns require a wavelength compatible with the structure and rigid boundary conditions. At 40 Hz, the wavelength is ~8.6 m in air and ~38 m in soft tissue — far larger than a head. The skull is curved, layered, and fluid-filled, and bone conduction excites the cochlea diffusely, not a point in the cortex.

Physical sound focusing would require ultrasound (tFUS/LIFU, ~250–650 kHz, wavelengths of a few millimeters) with phased arrays, skull aberration correction, and neuronavigation — another technique, with another safety and regulatory profile. NeuroSound **does not do this**. It controls the **perceived spatial image** through fractional ITD (±0.7 ms) and mild ILD (±4.5 dB), plus the temporal envelope. The “perceived direction” label in the interface reflects that distinction.

### Method before results

The app does not sell “entrainment”. It records what was delivered and what the
participant reported:

- **evidence label per preset**, from “ASSR established” to “not established”;
- **30 Hz guardrail**: in binaural mode, Δf above ~30 Hz stops being a beat;
- **headphone confirmation and L/R check** before every session;
- **“did you hear the beat?”** and **condition guess** in the result form;
- **Bang blinding index** computed by the analysis script;
- **pre-registration template** with hypothesis, n, primary outcome, and analysis plan.

What the literature honestly supports:

- frequencies and envelopes can modulate **arousal, attention, and consolidation**;
- effects are small, state-dependent, and individually variable;
- there is **no** basis for “injecting logic”, “raising IQ”, or “selectively stimulating” a deep structure through headphones;
- “acoustic vagus stimulation” has no demonstrated mechanistic basis — sound does not selectively stimulate the ABVN.

The app was built so you can **test** hypotheses, not confirm them. If the result does not appear, that is the result.

---

<a id="references"></a>

## 📚 17. References

A curated list for the app's decisions; **not** a systematic review. The evidence
label is a conservative reading, not a clinical verdict.

- Oster, G. (1973). Auditory beats in the brain. *Scientific American*, 229(4), 94–102. [doi](https://doi.org/10.1038/scientificamerican1073-94)
- Schwarz, D. W., & Taylor, P. (2005). Human auditory steady state responses to binaural and monaural beats. *Clinical Neurophysiology*, 116(3), 658–668. [doi](https://doi.org/10.1016/j.clinph.2004.09.014)
- Garcia-Argibay, M., Santed, M. A., & Reales, J. M. (2019). Efficacy of binaural auditory beats in cognition, anxiety, and pain perception: a meta-analysis. *Psychological Research*, 83(2), 357–372. [doi](https://doi.org/10.1007/s00426-018-1066-8)
- Ingendoh, R. M., Posny, E. S., & Heine, A. (2023). Binaural beats to entrain the brain? A systematic review. *PLOS ONE*, 18(5), e0286023. [doi](https://doi.org/10.1371/journal.pone.0286023)
- Fatima, I., et al. (2026). Efficacy of theta binaural beat therapy on pain, cognition and anxiety in adults: a systematic review and meta-analysis of randomized controlled trials. *Explore*. [doi](https://doi.org/10.1016/j.explore.2026.103471)
- Ngo, H.-V. V., Martinetz, T., Born, J., & Mölle, M. (2013). Auditory closed-loop stimulation of the sleep slow oscillation enhances memory. *Neuron*, 78(3), 545–553. [doi](https://doi.org/10.1016/j.neuron.2013.03.006)
- Esfahani, M. J., et al. (2023). Closed-loop auditory stimulation of sleep slow oscillations: basic principles and best practices. *Neuroscience & Biobehavioral Reviews*, 153, 105379. [doi](https://doi.org/10.1016/j.neubiorev.2023.105379)
- Dudysová, D., et al. (2024). Closed-loop auditory stimulation of slow-wave sleep in chronic insomnia: a pilot study. *Journal of Sleep Research*, 33(5), e14179. [doi](https://doi.org/10.1111/jsr.14179)
- Perrault, A. A., et al. (2025). Closed-loop auditory stimulation (CLAS) does not improve sleep or declarative memory in chronic insomnia [Preprint]. *medRxiv*. [doi](https://doi.org/10.1101/2025.03.04.25321710)
- Hajós, M., et al. (2024). Safety, tolerability, and efficacy estimate of evoked gamma oscillation in mild to moderate Alzheimer's disease. *Frontiers in Neurology*, 15, 1343588. [doi](https://doi.org/10.3389/fneur.2024.1343588)
- Lisman, J. E., & Jensen, O. (2013). The theta-gamma neural code. *Neuron*, 77(6), 1002–1016. [doi](https://doi.org/10.1016/j.neuron.2013.03.007)
- Bang, H., Ni, L., & Davis, C. E. (2004). Assessment of blinding in clinical trials. *Controlled Clinical Trials*, 25(2), 143–156. [doi](https://doi.org/10.1016/j.cct.2003.10.016)
- Eldridge, S. M., et al. (2016). CONSORT 2010 statement: extension to randomised pilot and feasibility trials. *BMJ*, 355, i5239. [doi](https://doi.org/10.1136/bmj.i5239)
- Grossman, N., et al. (2017). Noninvasive deep brain stimulation via temporally interfering electric fields. *Cell*, 169(6), 1029–1041.e16. [doi](https://doi.org/10.1016/j.cell.2017.05.024)

The full table, with design, finding, and limitation for each study, is in
[`docs/REFERENCES.md`](docs/REFERENCES.md).

---

<p align="center">
  <sub>NeuroSound · aTIS v1.3 · research prototype · no clinical claims</sub>
  <br />
  <sub><a href="docs/SUPPORT.md">Support the project</a></sub>
</p>

<!--
Files analyzed for this README:
- package.json, package-lock.json (version metadata), vite.config.ts, svelte.config.js, tsconfig.json, index.html, .env.example, .gitignore
- src/main.ts, src/App.svelte, src/app.css, src/vite-env.d.ts
- src/lib/protocols.ts, engine.ts, analysis.ts, selftest.ts, session.ts, worklet.ts, profile.ts
- src/lib/analysis.test.ts, session.test.ts, profile.test.ts
- src/components/HeadStage.svelte, Scope.svelte, Slider.svelte, Diagnostics.svelte, Sessions.svelte, Profile.svelte, ParticipantView.svelte, PinDialog.svelte
- public/atis-processor.js, public/ajuda.html, public/apoie.html, public/favicon.svg
- docs/assets/neurosound-logo.png, docs/assets/neurosound-screenshot.png, docs/assets/neurosound-field.gif
- scripts/analyze_sessions.py, scripts/worklet-hash.mjs
- .github/workflows/ci.yml, .github/workflows/deploy.yml, LICENSE
- docs/DECISIONS.md, docs/DISCOVERY.md, docs/HELP.md, docs/PRIVACY.md, docs/REFERENCES.md, docs/PREREGISTRATION.md, docs/SCOPE.md, docs/SUPPORT.md, docs/VALIDATION-PROTOCOL.md
- previous README.md

Information that could not be extracted:
- Docker: no Dockerfile or docker-compose.yml.
- Database: no schema, migrations, ORM, or connection.
- Test coverage: there is a local Vitest suite (`npm test`) but no coverage report.
- Public remote: configured after the initial analysis at https://github.com/Churinti/neurosound.
- Production: GitHub Pages at https://neurosound.singularislabs.com.br/ (custom domain in `public/CNAME`). Telemetry endpoint is not configured in the repository (`VITE_TELEMETRY_URL` is deploy-time only).
- License/origin of docs/tTIS-review.pdf: not declared; the PDF is not versioned, not redistributed, and not relicensed by the project's AGPL.
-->
