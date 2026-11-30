import { useEffect, useRef } from "react";
import skyUrl from "@/assets/scene-sky.jpg";
import palmUrl from "@/assets/palm.png";
import { useDrive } from "@/lib/cockpit/drive";
import type { SceneId } from "@/lib/cockpit/settings-store";

export const STAGE_H = 720;
export const HORIZON = Math.round(STAGE_H * 0.46);
const SKY_HORIZON_FRAC = 0.575; // where the horizon sits in scene-sky.jpg
const ROAD_HALF_M = 5;
const Z_NEAR = 2;
const D = (STAGE_H - HORIZON) * Z_NEAR; // y = HORIZON + D / z

interface Props {
  width: number;
  mode: "night" | "day";
  scene: SceneId;
}

const EXTRA = new Set<SceneId>(["city", "coast", "mountains"]);
type Fn = (v: number) => number;

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Pseudo-3D road rendered on canvas: perspective lanes, palms passing by, moving asphalt,
 * headlight pool at night. Speed comes from the drive store (demo or GPS) and is smoothed
 * per frame so motion stays fluid.
 */
export function RoadScene({ width, mode, scene }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const opts = useRef({ width, mode, scene });
  opts.current = { width, mode, scene };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sky = new Image();
    sky.src = skyUrl;
    const palm = new Image();
    palm.src = palmUrl;

    let raf = 0;
    let last = performance.now();
    let pos = 0; // metres travelled (visual)
    let shown = useDrive.getState().speed;
    let q = 1;

    const resize = () => {
      q = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(opts.current.width * q);
      canvas.height = Math.round(STAGE_H * q);
    };
    resize();
    let lastW = opts.current.width;

    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const { width: W, mode: m, scene: sc } = opts.current;
      if (W !== lastW) {
        lastW = W;
        resize();
      }
      const target = useDrive.getState().speed;
      shown += (target - shown) * Math.min(1, dt * 3);
      pos += (shown / 3.6) * dt * 0.9;

      const H = STAGE_H;
      const CX = W / 2;
      const K = (W * 0.44) / (H - HORIZON);
      const halfAt = (y: number) => (y - HORIZON) * K;
      const yAt = (z: number) => HORIZON + D / z;
      const night = m === "night";

      ctx.setTransform(q, 0, 0, q, 0, 0);

      // Sky + far terrain
      if (sc === "minimal") {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, night ? "#03080d" : "#cfe6ee");
        g.addColorStop(0.46, night ? "#0b2130" : "#9cc9d6");
        g.addColorStop(0.47, night ? "#061019" : "#7aa3b0");
        g.addColorStop(1, night ? "#02060a" : "#5d7f8b");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      } else if (EXTRA.has(sc)) {
        drawBackdrop(ctx, sc, W, H, CX, t / 1000, pos, night, halfAt, yAt);
      } else if (sky.complete && sky.naturalWidth) {
        const s = Math.max(W / sky.naturalWidth, (H - HORIZON) / (sky.naturalHeight * (1 - SKY_HORIZON_FRAC)));
        const iw = sky.naturalWidth * s;
        const ih = sky.naturalHeight * s;
        ctx.drawImage(sky, (W - iw) / 2, HORIZON - ih * SKY_HORIZON_FRAC, iw, ih);
        if (!night) {
          ctx.globalCompositeOperation = "screen";
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, "rgba(120,190,215,0.85)");
          g.addColorStop(0.46, "rgba(200,225,220,0.7)");
          g.addColorStop(1, "rgba(150,140,120,0.55)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = "source-over";
        }
      } else {
        ctx.fillStyle = night ? "#071520" : "#a9cdd8";
        ctx.fillRect(0, 0, W, H);
      }

      // Roadside sand shoulders
      if (sc !== "minimal") {
        ctx.beginPath();
        ctx.moveTo(CX - 2, HORIZON);
        ctx.lineTo(CX + 2, HORIZON);
        ctx.lineTo(CX + halfAt(H) * 1.35, H);
        ctx.lineTo(CX - halfAt(H) * 1.35, H);
        ctx.closePath();
        ctx.fillStyle = EXTRA.has(sc)
          ? sc === "coast"
            ? night ? "rgba(90,85,70,0.7)" : "rgba(214,196,150,0.85)"
            : night ? "rgba(40,44,48,0.8)" : "rgba(110,116,112,0.8)"
          : night ? "rgba(70,72,70,0.55)" : "rgba(196,178,140,0.55)";
        ctx.fill();
      }

      // Asphalt
      ctx.beginPath();
      ctx.moveTo(CX - 1, HORIZON);
      ctx.lineTo(CX + 1, HORIZON);
      ctx.lineTo(CX + halfAt(H), H);
      ctx.lineTo(CX - halfAt(H), H);
      ctx.closePath();
      const ag = ctx.createLinearGradient(0, HORIZON, 0, H);
      if (sc === "minimal") {
        ag.addColorStop(0, night ? "#08141c" : "#516b75");
        ag.addColorStop(1, night ? "#050c12" : "#3a4f57");
      } else {
        ag.addColorStop(0, night ? "#3a4248" : "#6d767c");
        ag.addColorStop(1, night ? "#1b2025" : "#3d454b");
      }
      ctx.fillStyle = ag;
      ctx.fill();

      // Moving transverse texture bands
      ctx.save();
      ctx.clip();
      for (let n = Math.ceil((pos + Z_NEAR * 0.8) / 4); n * 4 - pos < 120; n++) {
        const z = n * 4 - pos;
        const y = yAt(z);
        const y2 = yAt(z + 1.2);
        ctx.fillStyle = hash(n) > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.05)";
        ctx.fillRect(0, y2, W, Math.max(0.5, y - y2));
      }
      ctx.restore();

      // Edge lines
      const lineColor = sc === "minimal" ? "rgba(80,230,220,0.9)" : night ? "rgba(235,240,240,0.85)" : "rgba(250,250,250,0.95)";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(CX + side * 0.5, HORIZON);
        ctx.lineTo(CX + side * halfAt(H) * 0.92, H);
        ctx.lineTo(CX + side * halfAt(H) * 0.88, H);
        ctx.closePath();
        ctx.fillStyle = lineColor;
        ctx.fill();
      }

      // Centre dashes
      ctx.fillStyle = lineColor;
      const dashSp = 12;
      for (let n = Math.ceil((pos + 0.6) / dashSp); n * dashSp - pos < 200; n++) {
        const z1 = n * dashSp - pos;
        const z2 = z1 + 5;
        const y1 = yAt(Math.max(0.6, z1));
        const y2 = yAt(z2);
        if (y2 > H) continue;
        const w1 = halfAt(y1) * 0.022;
        const w2 = halfAt(y2) * 0.022;
        ctx.beginPath();
        ctx.moveTo(CX - w2, y2);
        ctx.lineTo(CX + w2, y2);
        ctx.lineTo(CX + w1, y1);
        ctx.lineTo(CX - w1, y1);
        ctx.closePath();
        ctx.fill();
      }

      // Minimal scene: neon grid
      if (sc === "minimal") {
        ctx.strokeStyle = night ? "rgba(60,210,210,0.22)" : "rgba(30,110,120,0.25)";
        ctx.lineWidth = 1;
        for (let n = Math.ceil(pos / 8); n * 8 - pos < 160; n++) {
          const y = yAt(n * 8 - pos);
          if (y > H) continue;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        }
        for (let i = -14; i <= 14; i++) {
          ctx.beginPath();
          ctx.moveTo(CX, HORIZON);
          ctx.lineTo(CX + i * halfAt(H) * 0.6, H);
          ctx.stroke();
        }
      }

      // Palms (and sparse ones for desert)
      if (EXTRA.has(sc)) drawRoadside(ctx, sc, CX, pos, night, halfAt, yAt);
      if ((sc === "oasis" || sc === "desert") && palm.complete && palm.naturalWidth) {
        const rows =
          sc === "oasis"
            ? [
                { lat: 13, sp: 17, off: 8.5, size: 1.05 },
                { lat: 8, sp: 17, off: 0, size: 1 },
              ]
            : [{ lat: 11, sp: 70, off: 0, size: 0.95 }];
        const aspect = palm.naturalWidth / palm.naturalHeight;
        for (const row of rows) {
          for (const side of [-1, 1]) {
            const shift = row.off + (side > 0 ? row.sp * 0.37 : 0);
            const nMax = Math.floor((pos + 190 - shift) / row.sp);
            const nMin = Math.ceil((pos + 1.4 - shift) / row.sp);
            for (let n = nMax; n >= nMin; n--) {
              const z = n * row.sp + shift - pos;
              const y = yAt(z);
              const pxm = halfAt(y) / ROAD_HALF_M;
              const r = hash(n * 3 + side + row.lat);
              const h = pxm * 9.5 * row.size * (0.85 + r * 0.3);
              const w = h * aspect;
              const x = CX + side * pxm * (row.lat + r * 1.5);
              ctx.globalAlpha = Math.min(1, Math.max(0, (190 - z) / 60));
              if (r > 0.5) {
                ctx.save();
                ctx.translate(x, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(palm, -w / 2, y - h, w, h);
                ctx.restore();
              } else {
                ctx.drawImage(palm, x - w / 2, y - h, w, h);
              }
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      // Night grade + headlights
      if (night) {
        ctx.fillStyle = sc === "minimal" ? "rgba(0,8,14,0.15)" : "rgba(2,12,22,0.42)";
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = "screen";
        // light pool just ahead of the car
        ctx.save();
        ctx.translate(CX, H * 0.54);
        ctx.scale(1, 0.3);
        const hg = ctx.createRadialGradient(0, 0, 10, 0, 0, W * 0.24);
        hg.addColorStop(0, "rgba(210,245,250,0.55)");
        hg.addColorStop(0.55, "rgba(140,220,230,0.18)");
        hg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = hg;
        ctx.fillRect(-W, -H * 2, W * 2, H * 4);
        ctx.restore();
        // soft beams reaching down the road (layered for feathered edges)
        const by = H * 0.6;
        for (const [spread, alpha] of [
          [0.75, 0.05],
          [0.55, 0.07],
          [0.35, 0.09],
        ] as const) {
          const bg = ctx.createLinearGradient(0, by, 0, HORIZON + 18);
          bg.addColorStop(0, `rgba(190,240,245,${alpha})`);
          bg.addColorStop(1, "rgba(190,240,245,0)");
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(CX - halfAt(by) * spread, by);
          ctx.lineTo(CX + halfAt(by) * spread, by);
          ctx.lineTo(CX + 30 * spread, HORIZON + 18);
          ctx.lineTo(CX - 30 * spread, HORIZON + 18);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
      }

      // Vignette for panel legibility
      const vg = ctx.createRadialGradient(CX, H * 0.55, H * 0.35, CX, H * 0.55, W * 0.75);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, night ? "rgba(0,6,12,0.55)" : "rgba(10,30,40,0.18)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ width, height: STAGE_H }}
    />
  );
}

function skyGradient(ctx: CanvasRenderingContext2D, W: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 1);
}

function stars(ctx: CanvasRenderingContext2D, W: number, time: number, count: number) {
  for (let i = 0; i < count; i++) {
    const x = hash(i * 7.3) * W;
    const y = Math.pow(hash(i * 3.1 + 9), 1.6) * HORIZON * 0.85;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * (0.6 + hash(i) * 1.6) + i));
    ctx.fillStyle = `rgba(225,245,255,${0.75 * tw})`;
    const r = hash(i * 11) > 0.9 ? 1.6 : 0.9;
    ctx.fillRect(x, y, r, r);
  }
}

function ground(ctx: CanvasRenderingContext2D, W: number, H: number, top: string, bottom: string) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
}

/** Procedural animated backdrops: city skyline, coastal sea, mountain ridges. */
function drawBackdrop(
  ctx: CanvasRenderingContext2D, sc: SceneId, W: number, H: number, CX: number,
  time: number, pos: number, night: boolean, halfAt: Fn, yAt: Fn,
) {
  if (sc === "city") {
    skyGradient(ctx, W, night
      ? [[0, "#04060f"], [0.6, "#151838"], [1, "#3a2a4a"]]
      : [[0, "#8fb8d0"], [0.7, "#c9d9df"], [1, "#e6dccb"]]);
    if (night) stars(ctx, W, time, 60);
    ground(ctx, W, H, night ? "#141820" : "#7d8790", night ? "#07090d" : "#4f575e");
    for (const [layer, par, maxH, shade] of [
      [0, 0.15, 150, night ? "#0d1226" : "#8a9cab"],
      [1, 0.4, 110, night ? "#070a16" : "#62737f"],
    ] as const) {
      const bw = 34 + layer * 14;
      const off = (pos * par) % (bw * 64);
      for (let i = -1; i * bw - off < W + bw; i++) {
        const k = i + Math.floor(off / bw) + layer * 1000;
        const x = i * bw - (off % bw);
        const r = hash(k);
        const bh = maxH * (0.3 + r * 0.7) * (0.6 + 0.4 * Math.min(1, Math.abs(x + bw / 2 - CX) / (W * 0.25)));
        const w = bw * (0.7 + hash(k + 5) * 0.3);
        ctx.fillStyle = shade;
        ctx.fillRect(x, HORIZON - bh, w, bh + 1);
        if (night) {
          for (let wy = HORIZON - bh + 6; wy < HORIZON - 4; wy += 7) {
            for (let wx = x + 4; wx < x + w - 4; wx += 6) {
              const hv = hash(wx * 0.37 + wy * 1.71 + k);
              if (hv < 0.62) continue;
              const flick = hv > 0.985 ? 0.5 + 0.5 * Math.sin(time * 3 + k) : 1;
              ctx.fillStyle = hv > 0.9 ? `rgba(120,230,235,${0.75 * flick})` : `rgba(255,214,140,${0.7 * flick})`;
              ctx.fillRect(wx, wy, 2.5, 3);
            }
          }
        }
      }
    }
    if (night) {
      const glow = ctx.createLinearGradient(0, HORIZON - 120, 0, HORIZON);
      glow.addColorStop(0, "rgba(120,80,160,0)");
      glow.addColorStop(1, "rgba(80,200,210,0.18)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, HORIZON - 120, W, 120);
    }
    return;
  }

  if (sc === "coast") {
    skyGradient(ctx, W, night
      ? [[0, "#020814"], [0.7, "#0b2440"], [1, "#1d4a63"]]
      : [[0, "#5ea9d6"], [0.75, "#b8e0ef"], [1, "#f6e3c2"]]);
    if (night) stars(ctx, W, time, 70);
    // moon / sun over the sea (left side)
    const mx = W * 0.2;
    const my = HORIZON - 95;
    const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 70);
    halo.addColorStop(0, night ? "rgba(230,245,255,0.95)" : "rgba(255,250,225,1)");
    halo.addColorStop(0.3, night ? "rgba(200,235,250,0.35)" : "rgba(255,235,190,0.5)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 80, my - 80, 160, 160);
    // sea fills the lower area; right side becomes land
    ground(ctx, W, H, night ? "#0e3550" : "#3f9fbf", night ? "#03121e" : "#1b5f7c");
    // shimmering reflection column + moving wave crests
    for (let n = Math.ceil(pos / 3); n * 3 - pos < 140; n++) {
      const z = n * 3 - pos;
      const y = yAt(z);
      if (y > H) continue;
      const sway = Math.sin(time * 1.4 + n * 0.9) * 12;
      const len = (halfAt(y) * 0.9 + 20) * (0.5 + hash(n) * 0.5);
      ctx.fillStyle = night ? "rgba(190,235,250,0.18)" : "rgba(255,255,255,0.35)";
      ctx.fillRect(CX - halfAt(y) * 2.2 - len + sway, y, len, Math.max(0.6, (y - HORIZON) * 0.02));
      ctx.fillStyle = night ? "rgba(230,245,255,0.35)" : "rgba(255,248,220,0.55)";
      const rw = 6 + (y - HORIZON) * 0.12;
      ctx.fillRect(mx - rw / 2 + sway * 0.5, y, rw, Math.max(0.6, (y - HORIZON) * 0.015));
    }
    // land on the right
    ctx.beginPath();
    ctx.moveTo(CX + 4, HORIZON);
    ctx.lineTo(W, HORIZON - 14);
    ctx.lineTo(W, H);
    ctx.lineTo(CX + halfAt(H) * 1.2, H);
    ctx.closePath();
    const lg = ctx.createLinearGradient(0, HORIZON, 0, H);
    lg.addColorStop(0, night ? "#1a2326" : "#a89b78");
    lg.addColorStop(1, night ? "#0b0f10" : "#6f6548");
    ctx.fillStyle = lg;
    ctx.fill();
    return;
  }

  // mountains
  skyGradient(ctx, W, night
    ? [[0, "#02040b"], [0.65, "#0c1a2e"], [1, "#24445a"]]
    : [[0, "#4b8cc4"], [0.7, "#a9cfe6"], [1, "#e3eef0"]]);
  if (night) stars(ctx, W, time, 110);
  ground(ctx, W, H, night ? "#0d1a17" : "#5d7a5a", night ? "#050b09" : "#33492f");
  const layers = [
    { par: 0.05, amp: 150, base: 30, col: night ? "#1a2a3c" : "#8ba6bd", snow: true },
    { par: 0.12, amp: 95, base: 8, col: night ? "#0f1b26" : "#5f7d88", snow: false },
    { par: 0.25, amp: 50, base: 0, col: night ? "#08110f" : "#3f5c47", snow: false },
  ];
  layers.forEach((L, li) => {
    const off = pos * L.par;
    const ridge = (x: number) => {
      const u = (x + off) * 0.004 * (1 + li * 0.6) + li * 10;
      const h = 0.5 + 0.3 * Math.sin(u) + 0.15 * Math.sin(u * 2.3 + 1) + 0.08 * Math.sin(u * 5.1 + 2);
      return HORIZON - L.base - L.amp * Math.max(0.05, h);
    };
    ctx.beginPath();
    ctx.moveTo(0, HORIZON + 1);
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, ridge(x));
    ctx.lineTo(W, HORIZON + 1);
    ctx.closePath();
    ctx.fillStyle = L.col;
    ctx.fill();
    if (L.snow) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = night ? "rgba(200,225,240,0.35)" : "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= W; x += 8) ctx.lineTo(x, ridge(x) + 22 + 8 * Math.sin(x * 0.05));
      ctx.lineTo(W, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  });
  // drifting haze
  const hz = ctx.createLinearGradient(0, HORIZON - 60, 0, HORIZON + 10);
  hz.addColorStop(0, "rgba(200,225,235,0)");
  hz.addColorStop(1, night ? "rgba(120,170,190,0.14)" : "rgba(235,245,248,0.45)");
  ctx.fillStyle = hz;
  ctx.fillRect(0, HORIZON - 60, W, 70);
}

/** Objects that pass the car: street lamps (city/coast) or reflector posts (mountains). */
function drawRoadside(ctx: CanvasRenderingContext2D, sc: SceneId, CX: number, pos: number, night: boolean, halfAt: Fn, yAt: Fn) {
  const lamps = sc !== "mountains";
  const sp = lamps ? 26 : 14;
  const sides = sc === "coast" ? [1] : [-1, 1];
  for (const side of sides) {
    const shift = side > 0 ? sp * 0.5 : 0;
    const nMax = Math.floor((pos + 170 - shift) / sp);
    const nMin = Math.ceil((pos + 1.4 - shift) / sp);
    for (let n = nMax; n >= nMin; n--) {
      const z = n * sp + shift - pos;
      const y = yAt(z);
      const pxm = halfAt(y) / ROAD_HALF_M;
      const x = CX + side * pxm * (lamps ? 6.2 : 5.8);
      ctx.globalAlpha = Math.min(1, Math.max(0, (170 - z) / 50));
      if (lamps) {
        const h = pxm * 8;
        ctx.strokeStyle = night ? "#2b3238" : "#5b646a";
        ctx.lineWidth = Math.max(1, pxm * 0.14);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - h);
        ctx.lineTo(x - side * pxm * 1.6, y - h - pxm * 0.25);
        ctx.stroke();
        const lx = x - side * pxm * 1.6;
        const ly = y - h;
        if (night) {
          const r = Math.max(4, pxm * 2.2);
          const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
          g.addColorStop(0, sc === "city" ? "rgba(255,220,160,0.95)" : "rgba(200,245,250,0.95)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
        } else {
          ctx.fillStyle = "#e8eef0";
          ctx.fillRect(lx - pxm * 0.35, ly - pxm * 0.1, pxm * 0.7, pxm * 0.25);
        }
      } else {
        const h = pxm * 1.1;
        const w = Math.max(1, pxm * 0.16);
        ctx.fillStyle = night ? "#c9d2d6" : "#f2f4f4";
        ctx.fillRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = night ? "rgba(255,170,60,0.95)" : "#e08a2a";
        ctx.fillRect(x - w / 2, y - h * 0.85, w, h * 0.18);
      }
    }
  }
  ctx.globalAlpha = 1;
}
