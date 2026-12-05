<script lang="ts">
  interface Props {
    analyser?: AnalyserNode | null;
    playing?: boolean;
  }

  let { analyser = null, playing = false }: Props = $props();

  let canvas: HTMLCanvasElement | undefined = $state();
  let freqBuf = new Float32Array(0);
  let timeBuf = new Float32Array(0);

  const FMIN = 30;
  const FMAX = 8000;
  const DBMIN = -100;
  const DBMAX = -6;

  function draw(g: CanvasRenderingContext2D, w: number, h: number) {
    g.clearRect(0, 0, w, h);

    const specH = Math.round(h * 0.58);
    const waveY = specH + 6;
    const waveH = h - waveY;

    // grid
    g.strokeStyle = 'rgba(255,255,255,0.05)';
    g.lineWidth = 1;
    g.font = '9px ui-sans-serif, system-ui, sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.textAlign = 'center';
    for (const f of [50, 100, 250, 500, 1000, 2000, 4000, 8000]) {
      const x = (Math.log(f / FMIN) / Math.log(FMAX / FMIN)) * w;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, specH);
      g.stroke();
      g.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, x, specH + 11);
    }

    // Do not read the analyser while paused: the overlay is all that shows.
    const a = playing ? analyser : null;
    if (a) {
      if (freqBuf.length !== a.frequencyBinCount) freqBuf = new Float32Array(a.frequencyBinCount);
      if (timeBuf.length !== a.fftSize) timeBuf = new Float32Array(a.fftSize);
      a.getFloatFrequencyData(freqBuf);
      a.getFloatTimeDomainData(timeBuf);

      const sr = a.context.sampleRate;
      const binHz = sr / a.fftSize;

      // spectrum as a filled log-frequency curve
      g.beginPath();
      g.moveTo(0, specH);
      for (let x = 0; x <= w; x++) {
        const f = FMIN * Math.pow(FMAX / FMIN, x / w);
        const bin = Math.min(freqBuf.length - 1, Math.max(0, Math.round(f / binHz)));
        const db = Math.max(DBMIN, Math.min(DBMAX, freqBuf[bin]));
        const y = specH * (1 - (db - DBMIN) / (DBMAX - DBMIN));
        g.lineTo(x, y);
      }
      g.lineTo(w, specH);
      g.closePath();
      const grad = g.createLinearGradient(0, 0, 0, specH);
      grad.addColorStop(0, 'rgba(94,234,212,0.42)');
      grad.addColorStop(1, 'rgba(129,140,248,0.04)');
      g.fillStyle = grad;
      g.fill();
      g.strokeStyle = 'rgba(94,234,212,0.75)';
      g.lineWidth = 1.2;
      g.stroke();
    }

    // waveform strip
    g.strokeStyle = 'rgba(255,255,255,0.07)';
    g.beginPath();
    g.moveTo(0, waveY + waveH / 2);
    g.lineTo(w, waveY + waveH / 2);
    g.stroke();

    if (a && timeBuf.length) {
      g.beginPath();
      const mid = waveY + waveH / 2;
      const amp = waveH * 0.46;
      const step = Math.max(1, Math.floor(timeBuf.length / w));
      for (let x = 0, i = 0; i < timeBuf.length; i += step, x++) {
        const y = mid - timeBuf[i] * amp * 2.2;
        if (x === 0) g.moveTo(0, y);
        else g.lineTo((x / (timeBuf.length / step)) * w, y);
      }
      g.strokeStyle = 'rgba(129,140,248,0.85)';
      g.lineWidth = 1.1;
      g.stroke();
    }

    if (!playing) {
      g.fillStyle = 'rgba(6,9,17,0.55)';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.font = '600 11px ui-sans-serif, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('análise em tempo real pausada', w / 2, h / 2);
    }
  }

  $effect(() => {
    const c = canvas;
    if (!c) return;
    const isPlaying = playing;
    const g = c.getContext('2d');
    if (!g) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = c.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      c.width = Math.max(1, Math.round(w * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);

    let raf = 0;
    let last = -Infinity;
    const loop = (now: number) => {
      if (isPlaying || now - last >= 100) {
        last = now;
        draw(g, w, h);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  });
</script>

<canvas bind:this={canvas} class="scope" aria-label="Analisador de espectro"></canvas>

<style>
  .scope {
    display: block;
    width: 100%;
    height: 200px;
  }
</style>
