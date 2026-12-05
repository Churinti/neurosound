<script lang="ts">
  interface Props {
    delta: number;
    itdBias: number;
    spatialDepth: number;
    spatialRate: number;
    playing: boolean;
    level: number;
    accent?: string;
  }

  let {
    delta,
    itdBias,
    spatialDepth,
    spatialRate,
    playing,
    level,
    accent = '#5eead4'
  }: Props = $props();

  let canvas: HTMLCanvasElement | undefined = $state();
  const t0 = performance.now();

  function rgba(hex: string, a: number): string {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = parseInt(full, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

  function draw(g: CanvasRenderingContext2D, w: number, h: number) {
    const t = (performance.now() - t0) / 1000;
    const cx = w / 2;
    const cy = h / 2 + 6;
    const R = Math.min(w * 0.3, h * 0.35);
    const live = playing ? 1 : 0.22;

    g.clearRect(0, 0, w, h);

    // --- head -------------------------------------------------------
    g.save();
    g.translate(cx, cy);

    // faint guidance rings
    g.strokeStyle = 'rgba(255,255,255,0.045)';
    g.lineWidth = 1;
    for (const k of [0.55, 0.8, 1.28]) {
      g.beginPath();
      g.ellipse(0, 0, R * k * 0.92, R * k, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // head outline (top-down, nose up)
    g.beginPath();
    g.ellipse(0, 0, R * 0.82, R * 0.98, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.035)';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.26)';
    g.lineWidth = 1.4;
    g.stroke();

    // nose
    g.beginPath();
    g.moveTo(-R * 0.1, -R * 0.94);
    g.lineTo(0, -R * 1.08);
    g.lineTo(R * 0.1, -R * 0.94);
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.lineWidth = 1.2;
    g.stroke();

    // ears
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(s * R * 0.84, R * 0.06, R * 0.065, R * 0.15, 0, -Math.PI / 2, Math.PI / 2, s < 0);
      g.stroke();
    }

    // headphones
    for (const s of [-1, 1]) {
      g.beginPath();
      g.roundRect(s * R * 0.98 - (s < 0 ? R * 0.1 : 0), R * 0.02 - R * 0.16, R * 0.1, R * 0.32, R * 0.045);
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.14)';
      g.lineWidth = 1;
      g.stroke();
    }

    // --- spatial (perceived) position -------------------------------
    const norm = clamp(itdBias / 0.0007, -1, 1);
    const sweep = clamp(Math.sin(Math.PI * 2 * spatialRate * t) * spatialDepth + norm, -1, 1);
    const px = sweep * R * 0.52;
    const py = -R * 0.06;

    const ph = Math.PI * 2 * (playing ? delta : 1.2) * t;
    const pulse = 0.5 + 0.5 * Math.sin(ph);
    const energy = clamp(level * 5, 0, 1);

    // ear -> focus guides
    for (const s of [-1, 1]) {
      const ex = s * R * 0.88;
      const ey = R * 0.06;
      const grad = g.createLinearGradient(ex, ey, px, py);
      grad.addColorStop(0, rgba(accent, 0.05 + 0.22 * live * (0.4 + 0.6 * pulse)));
      grad.addColorStop(1, rgba(accent, 0.02));
      g.beginPath();
      g.moveTo(ex, ey);
      g.lineTo(px, py);
      g.strokeStyle = grad;
      g.lineWidth = 1.6;
      g.stroke();
    }

    // expanding beat rings
    for (let k = 0; k < 3; k++) {
      const phase = (t * (playing ? delta : 1.2) + k / 3) % 1;
      const rad = R * (0.08 + phase * 0.5);
      g.beginPath();
      g.arc(px, py, rad, 0, Math.PI * 2);
      g.strokeStyle = rgba(accent, (1 - phase) * 0.3 * live);
      g.lineWidth = 1.4;
      g.stroke();
    }

    // focus glow
    const glowR = R * (0.22 + 0.12 * pulse + 0.1 * energy);
    const glow = g.createRadialGradient(px, py, 0, px, py, glowR);
    glow.addColorStop(0, rgba(accent, 0.55 * live * (0.45 + 0.55 * pulse)));
    glow.addColorStop(0.45, rgba(accent, 0.18 * live));
    glow.addColorStop(1, rgba(accent, 0));
    g.beginPath();
    g.arc(px, py, glowR, 0, Math.PI * 2);
    g.fillStyle = glow;
    g.fill();

    g.beginPath();
    g.arc(px, py, R * 0.035 + R * 0.012 * pulse, 0, Math.PI * 2);
    g.fillStyle = rgba(accent, 0.9 * live);
    g.fill();

    // ear dots
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(s * R * 0.88, R * 0.06, 3, 0, Math.PI * 2);
      g.fillStyle = s < 0 ? rgba(accent, 0.85) : rgba('#818cf8', 0.85);
      g.fill();
    }

    g.restore();

    // --- labels -----------------------------------------------------
    g.font = '600 10px ui-sans-serif, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,255,255,0.32)';
    g.fillText('L', cx - R * 1.08, cy + 4);
    g.fillText('R', cx + R * 1.08, cy + 4);
  }

  $effect(() => {
    const c = canvas;
    if (!c) return;
    // Track the prop so the loop switches between live and idle modes.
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
      // Idle mode still updates the visual when sliders move, but at 10 fps
      // instead of 60 fps, so a paused app stops burning CPU/GPU.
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

<canvas bind:this={canvas} class="stage-canvas" aria-label="Visualizador da imagem espacial percebida"></canvas>
