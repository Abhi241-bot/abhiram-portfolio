/**
 * Generated, animated monochrome visuals for the project cards. They replace the
 * reference author's demo videos, which shouldn't appear under someone else's
 * projects. Each visual is a small canvas animation drawn in the site's grey palette,
 * labelled with the project's key metric. It only animates while visible.
 */
import type { Project } from "@/lib/content";

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, seed: number[]) => void;

const BG = "#161616";
const GRID = "rgba(255,255,255,0.05)";
const LINE = "rgba(220,220,220,0.85)";
const DIM = "rgba(200,200,200,0.35)";
const FAINT = "rgba(200,200,200,0.15)";

function rng(n: number, s = 7) {
  const out: number[] = [];
  let x = s;
  for (let i = 0; i < n; i++) {
    x = (x * 16807) % 2147483647;
    out.push((x - 1) / 2147483646);
  }
  return out;
}

function grid(ctx: CanvasRenderingContext2D, w: number, h: number, step = 24) {
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = 0; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
}

function path(ctx: CanvasRenderingContext2D, pts: [number, number][], color = LINE, width = 1.5) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

/** Deterministic smooth noise in [-1, 1]. */
const wave = (x: number, s: number[]) =>
  Math.sin(x * 1.3 + s[0] * 6) * 0.5 + Math.sin(x * 2.7 + s[1] * 6) * 0.3 + Math.sin(x * 5.1 + s[2] * 6) * 0.2;

const DRAW: Record<Project["visual"], Draw> = {
  // Rotating wireframe icosahedron-ish sphere.
  portfolio(ctx, w, h, t) {
    const cx = w / 2,
      cy = h / 2,
      r = Math.min(w, h) * 0.3;
    ctx.strokeStyle = DIM;
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = t * 0.4 + (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.abs(Math.cos(a)) * r, r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const y = cy - r + (2 * r * i) / 6;
      const rr = Math.sqrt(r * r - (y - cy) ** 2);
      ctx.beginPath();
      ctx.ellipse(cx, y, rr, rr * 0.12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  },

  // Live score stream with a drift threshold that triggers "retrain".
  drift(ctx, w, h, t, s) {
    grid(ctx, w, h);
    const base = h * 0.6;
    const pts: [number, number][] = [];
    for (let x = 0; x <= w; x += 3) {
      const k = (x + t * 40) / 40;
      const drift = Math.max(0, Math.sin((x + t * 40) / 260)) * h * 0.22;
      pts.push([x, base - drift + wave(k, s) * h * 0.06]);
    }
    path(ctx, pts);
    ctx.setLineDash([6, 6]);
    path(ctx, [[0, h * 0.42], [w, h * 0.42]], DIM, 1);
    ctx.setLineDash([]);
    pts.forEach(([x, y]) => {
      if (y < h * 0.42) {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    });
  },

  // Planner → researcher → analyst DAG with packets moving along the edges.
  agents(ctx, w, h, t) {
    const nodes: [number, number, string][] = [
      [w * 0.15, h * 0.45, "plan"],
      [w * 0.45, h * 0.25, "10-K"],
      [w * 0.45, h * 0.45, "SQL"],
      [w * 0.45, h * 0.65, "web"],
      [w * 0.8, h * 0.45, "report"],
    ];
    const edges = [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 4],
      [2, 4],
      [3, 4],
    ];
    ctx.lineWidth = 1;
    edges.forEach(([a, b], i) => {
      const [x1, y1] = nodes[a],
        [x2, y2] = nodes[b];
      path(ctx, [[x1, y1], [x2, y2]], FAINT, 1);
      const p = (t * 0.5 + i * 0.17) % 1;
      ctx.fillStyle = LINE;
      ctx.beginPath();
      ctx.arc(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.font = `${Math.max(9, w * 0.035)}px Bitter, serif`;
    ctx.textAlign = "center";
    nodes.forEach(([x, y, label]) => {
      ctx.fillStyle = BG;
      ctx.strokeStyle = LINE;
      ctx.beginPath();
      ctx.arc(x, y, w * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = DIM;
      ctx.fillText(label, x, y + w * 0.09);
    });
  },

  // Naive vs matched treatment-effect distributions.
  ab(ctx, w, h, t) {
    grid(ctx, w, h);
    const bell = (mu: number, sd: number, color: string, fill: string) => {
      const pts: [number, number][] = [];
      for (let x = 0; x <= w; x += 3) {
        const z = (x / w - mu) / sd;
        pts.push([x, h * 0.8 - Math.exp(-0.5 * z * z) * h * 0.5]);
      }
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.8);
      pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(w, h * 0.8);
      ctx.fill();
      path(ctx, pts, color);
    };
    const shift = Math.sin(t * 0.8) * 0.02;
    bell(0.3 + shift, 0.08, DIM, "rgba(255,255,255,0.03)");
    bell(0.68 - shift, 0.08, LINE, "rgba(255,255,255,0.07)");
    path(ctx, [[0, h * 0.8], [w, h * 0.8]], DIM, 1);
  },

  // Spread z-score bouncing between entry bands.
  pairs(ctx, w, h, t, s) {
    grid(ctx, w, h);
    const mid = h * 0.5;
    ctx.setLineDash([5, 5]);
    [-0.25, 0.25].forEach((b) => path(ctx, [[0, mid + b * h], [w, mid + b * h]], DIM, 1));
    ctx.setLineDash([]);
    path(ctx, [[0, mid], [w, mid]], FAINT, 1);
    const pts: [number, number][] = [];
    for (let x = 0; x <= w; x += 3) {
      const k = (x + t * 30) / 30;
      const decay = x > w * 0.6 ? (x - w * 0.6) / (w * 0.4) : 0;
      pts.push([x, mid + wave(k, s) * h * 0.3 - decay * h * 0.15]);
    }
    path(ctx, pts);
    ctx.fillStyle = DIM;
    ctx.fillRect(w * 0.6, 0, 1, h);
  },

  // Implied-volatility smile that flattens with maturity.
  options(ctx, w, h, t) {
    grid(ctx, w, h);
    for (let m = 0; m < 5; m++) {
      const pts: [number, number][] = [];
      const steep = (1 - m * 0.18) * (1 + Math.sin(t * 0.7) * 0.06);
      for (let x = 0; x <= w; x += 3) {
        const k = x / w - 0.55;
        pts.push([x, h * (0.3 + m * 0.1) + (k * k * 1.6 - k * 0.5) * h * steep]);
      }
      path(ctx, pts, m === 0 ? LINE : DIM, m === 0 ? 1.5 : 1);
    }
  },

  // Factor returns bars, static vs beta-hedged.
  factors(ctx, w, h, t) {
    grid(ctx, w, h);
    const vals = [0.62, 0.35, 0.48, 0.14];
    const bw = w / (vals.length * 2 + 1);
    const base = h * 0.8;
    vals.forEach((v, i) => {
      const grow = Math.min(1, (t % 6) / 1.5);
      const x = bw * (1 + i * 2);
      const bh = v * h * 0.6 * grow;
      ctx.fillStyle = i === 3 ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.08)";
      ctx.fillRect(x, base - bh, bw, bh);
      ctx.strokeStyle = i === 3 ? LINE : DIM;
      ctx.strokeRect(x + 0.5, base - bh + 0.5, bw - 1, bh - 1);
    });
    path(ctx, [[0, base], [w, base]], DIM, 1);
  },

  // Audio waveform + face landmark mesh fused.
  stress(ctx, w, h, t, s) {
    const pts: [number, number][] = [];
    for (let x = 0; x <= w * 0.45; x += 2) {
      const amp = Math.abs(Math.sin(x * 0.05 + t * 2)) * h * 0.18;
      pts.push([x, h * 0.5 + Math.sin(x * 0.6 + t * 9) * amp]);
    }
    path(ctx, pts, DIM, 1);
    const cx = w * 0.72,
      cy = h * 0.48,
      r = Math.min(w, h) * 0.26;
    const lm = rng(40, 11).map((v, i) => {
      const a = (i / 40) * Math.PI * 2;
      const rr = r * (0.55 + v * 0.45);
      return [cx + Math.cos(a) * rr * 0.8, cy + Math.sin(a) * rr + Math.sin(t * 2 + i) * 1.5] as [number, number];
    });
    ctx.strokeStyle = FAINT;
    ctx.beginPath();
    lm.forEach(([x, y], i) => {
      const [x2, y2] = lm[(i + 7) % lm.length];
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
    });
    ctx.stroke();
    ctx.fillStyle = LINE;
    lm.forEach(([x, y]) => ctx.fillRect(x - 1, y - 1, 2, 2));
    path(ctx, [[w * 0.45, h * 0.5], [cx - r * 0.8, cy]], DIM, 1);
    void s;
  },

  // 21-asset network with stress pulses travelling along edges.
  network(ctx, w, h, t) {
    const r = rng(42, 5);
    const nodes = Array.from({ length: 21 }, (_, i) => {
      const a = (i / 21) * Math.PI * 2 + t * 0.05;
      const rr = Math.min(w, h) * (0.22 + r[i] * 0.16);
      return [w / 2 + Math.cos(a) * rr * 1.3, h / 2 + Math.sin(a) * rr] as [number, number];
    });
    for (let i = 0; i < 21; i++) {
      const j = Math.floor(r[21 + i] * 21);
      if (j === i) continue;
      const [x1, y1] = nodes[i],
        [x2, y2] = nodes[j];
      path(ctx, [[x1, y1], [x2, y2]], FAINT, 1);
      const p = (t * 0.3 + r[i]) % 1;
      ctx.fillStyle = DIM;
      ctx.fillRect(x1 + (x2 - x1) * p - 1, y1 + (y2 - y1) * p - 1, 2, 2);
    }
    nodes.forEach(([x, y], i) => {
      const pulse = 2 + Math.max(0, Math.sin(t * 1.5 + i)) * 2.5;
      ctx.fillStyle = LINE;
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  // RMSE by regime for four models.
  regimes(ctx, w, h, t) {
    grid(ctx, w, h);
    const groups = [
      [0.7, 0.62, 0.55, 0.42],
      [0.8, 0.74, 0.58, 0.66],
      [0.6, 0.55, 0.5, 0.44],
    ];
    const gw = w / 3;
    const base = h * 0.82;
    const grow = Math.min(1, (t % 7) / 1.5);
    groups.forEach((g, gi) => {
      const bw = (gw * 0.7) / g.length;
      g.forEach((v, i) => {
        const x = gi * gw + gw * 0.15 + i * bw;
        const bh = v * h * 0.6 * grow;
        const best = v === Math.min(...g);
        ctx.fillStyle = best ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.07)";
        ctx.fillRect(x, base - bh, bw - 2, bh);
      });
    });
    path(ctx, [[0, base], [w, base]], DIM, 1);
  },

  // Segmentation mask sweeping over a city grid.
  research(ctx, w, h, t) {
    const r = rng(200, 3);
    const cell = Math.max(8, w / 22);
    const sweep = ((t * 0.15) % 1.2) * w;
    let k = 0;
    for (let y = 0; y < h; y += cell)
      for (let x = 0; x < w; x += cell) {
        const v = r[k++ % r.length];
        const shade = x < sweep ? Math.floor(v * 4) * 0.08 + 0.04 : 0.03;
        ctx.fillStyle = `rgba(255,255,255,${shade})`;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    path(ctx, [[sweep, 0], [sweep, h]], LINE, 1);
  },
};

/**
 * Animate a project's visual into `canvas`. Returns a dispose function.
 * The canvas is sized to its CSS box; it only animates while on screen.
 */
export function mountProjectVisual(canvas: HTMLCanvasElement, project: Project): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const seed = rng(3, project.id.length * 31 + project.id.charCodeAt(0));
  const draw = DRAW[project.visual];
  let raf = 0;
  let visible = false;
  const start = performance.now() - seed[0] * 10000;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const frame = () => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    if (w > 0 && h > 0) {
      if (Math.abs(canvas.width - w * Math.min(window.devicePixelRatio || 1, 2)) > 2) resize();
      const t = (performance.now() - start) / 1000;
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);
      draw(ctx, w, h, t, seed);
      ctx.font = `${Math.max(10, Math.min(14, w * 0.045))}px Bitter, serif`;
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(230,230,230,0.8)";
      ctx.fillText(project.metric, 10, h - 10);
    }
    if (visible) raf = requestAnimationFrame(frame);
  };

  const io = new IntersectionObserver(([entry]) => {
    const was = visible;
    visible = entry.isIntersecting;
    if (visible && !was) {
      resize();
      raf = requestAnimationFrame(frame);
    } else if (!visible) cancelAnimationFrame(raf);
  });
  io.observe(canvas);
  resize();
  frame();

  return () => {
    visible = false;
    cancelAnimationFrame(raf);
    io.disconnect();
  };
}
