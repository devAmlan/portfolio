"use client";

import { useEffect, useRef, useState } from "react";

/*
 * A cozy isometric pixel-art office across the bottom of the page.
 *
 * Seen from above at an angle: dark plank floors, rugs, desks with glowing monitors and brass
 * lamps, glass partitions, bookshelves, server racks with blinking lights, a whiteboard, plants and
 * a lounge. The developer sits at the middle desk, back to us, typing, with a name tag over them.
 * The dark theme is the office at night, lit by lamps and screens; the light theme is daytime.
 *
 * How it is drawn:
 * - The art has its own low resolution and is scaled up with crisp pixels (4 CSS px per art pixel
 *   on wide screens, 3 or 2 on narrower ones).
 * - Grid units map to the screen 2:1 isometric: one unit is 16 art px across and 8 down.
 * - Boxes are drawn face by face: each screen pixel is mapped back onto the face's plane, which
 *   keeps edges crisp and lets faces carry textures (planks, book spines, screens).
 * - Light is a pass over the finished picture: a dim ambient plus warm pools around lamps and cool
 *   ones around screens. Screens, bulbs and LEDs are marked as glowing and skip it.
 * - The still scene is rendered once per size or theme. Each frame (at FPS) only redraws the code
 *   on the screens, the typing hands, steam and the LEDs.
 */

const H = 92; // art pixels tall
const FPS = 10;
const TW = 8; // half a tile's width
const TH = 4; // half a tile's height

/* ---------- Small helpers ---------- */

function hash(n: number, salt = 0) {
  const s = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

type RGB = [number, number, number];

const rgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

const mixRGB = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/* ---------- Palettes ---------- */

const NIGHT = {
  night: true,
  ambient: 0.46,
  floor: ["#4d3120", "#563823", "#5e3e27", "#472c1c"].map(rgb),
  rug: { border: rgb("#6b2e29"), inner: rgb("#80392f"), pattern: rgb("#b98a4e") },
  rugBlue: { border: rgb("#2c3d55"), inner: rgb("#374b68"), pattern: rgb("#a8b6c8") },
  wood: rgb("#b0743f"),
  woodDark: rgb("#7a4a27"),
  shelf: rgb("#5f3b22"),
  metal: rgb("#2b2d33"),
  chair: rgb("#25272e"),
  glass: rgb("#4a6f7c"),
  glassFrame: rgb("#1a1e24"),
  server: rgb("#191b20"),
  leaf: ["#2e6a38", "#3e8746", "#255530", "#4f9b52"].map(rgb),
  pot: rgb("#c7b59b"),
  board: rgb("#e7e4dc"),
  boardFrame: rgb("#8f969e"),
  sofa: rgb("#3e5c66"),
  cushion: rgb("#d9a85a"),
  books: ["#8b3a3a", "#3a5f8b", "#c9a24a", "#4f7a4a", "#7a4f8b", "#d2cfc4", "#a5552f", "#2f6f73"].map(rgb),
  screen: rgb("#0f2a2f"),
  bulb: rgb("#fff2c4"),
};

type Palette = typeof NIGHT;

const DAY: Palette = {
  ...NIGHT,
  night: false,
  ambient: 1,
  floor: ["#b98a5e", "#c29366", "#ad7e54", "#b48560"].map(rgb),
  glass: rgb("#9fc6d4"),
  glassFrame: rgb("#5c6670"),
  bulb: rgb("#e9e2cf"),
};

/* ---------- The picture buffer and isometric drawing ---------- */

type Light = { x: number; y: number; r: number; tint: RGB };
type Paint = RGB | { c: RGB; a?: number; glow?: boolean } | null;
type Fill = (u: number, v: number, du: number, dv: number, x: number, y: number) => Paint;
type Faces = { top: Fill; left: Fill; right: Fill };

class Picture {
  w: number;
  ox: number;
  oy = 0;
  px: Float32Array; // r, g, b per pixel
  glow: Uint8Array; // 1 where a pixel shines on its own and skips lighting

  constructor(w: number) {
    this.w = w;
    this.ox = Math.floor(w / 2);
    this.px = new Float32Array(w * H * 3);
    this.glow = new Uint8Array(w * H);
  }

  set(x: number, y: number, c: RGB, alpha = 1, glow = false) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= H) return;
    const k = y * this.w + x;
    const i = k * 3;
    if (alpha >= 1) {
      this.px[i] = c[0];
      this.px[i + 1] = c[1];
      this.px[i + 2] = c[2];
      this.glow[k] = glow ? 1 : 0;
    } else {
      this.px[i] += (c[0] - this.px[i]) * alpha;
      this.px[i + 1] += (c[1] - this.px[i + 1]) * alpha;
      this.px[i + 2] += (c[2] - this.px[i + 2]) * alpha;
    }
  }

  /** Grid point to screen. */
  sx(gx: number, gy: number) {
    return this.ox + (gx - gy) * TW;
  }
  sy(gx: number, gy: number, z = 0) {
    return this.oy + (gx + gy) * TH - z;
  }

  /** Screen point on the floor to grid. */
  grid(x: number, y: number) {
    const a = (x - this.ox) / TW;
    const b = (y - this.oy) / TH;
    return { gx: (a + b) / 2, gy: (b - a) / 2 };
  }

  private bounds(points: [number, number][]) {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    return {
      x0: Math.max(0, Math.floor(Math.min(...xs)) - 1),
      x1: Math.min(this.w - 1, Math.ceil(Math.max(...xs)) + 1),
      y0: Math.max(0, Math.floor(Math.min(...ys)) - 1),
      y1: Math.min(H - 1, Math.ceil(Math.max(...ys)) + 1),
    };
  }

  private paint(x: number, y: number, f: Paint) {
    if (!f) return;
    if (Array.isArray(f)) this.set(x, y, f);
    else this.set(x, y, f.c, f.a ?? 1, f.glow);
  }

  /** A horizontal face at height z; `fill(u, v)` gets the position on it in grid units. */
  top(gx: number, gy: number, dx: number, dy: number, z: number, fill: Fill) {
    const b = this.bounds([
      [this.sx(gx, gy), this.sy(gx, gy, z)],
      [this.sx(gx + dx, gy), this.sy(gx + dx, gy, z)],
      [this.sx(gx + dx, gy + dy), this.sy(gx + dx, gy + dy, z)],
      [this.sx(gx, gy + dy), this.sy(gx, gy + dy, z)],
    ]);
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++) {
        const a = (x + 0.5 - this.ox) / TW;
        const c = (y + 0.5 - this.oy + z) / TH;
        const u = (a + c) / 2 - gx;
        const v = (c - a) / 2 - gy;
        if (u >= 0 && u < dx && v >= 0 && v < dy) this.paint(x, y, fill(u, v, dx, dy, x, y));
      }
  }

  /** The face toward the lower left (the plane gy = const), gx to gx + dx, z0 to z0 + dz. */
  left(gx: number, gyPlane: number, dx: number, z0: number, dz: number, fill: Fill) {
    const b = this.bounds([
      [this.sx(gx, gyPlane), this.sy(gx, gyPlane, z0)],
      [this.sx(gx + dx, gyPlane), this.sy(gx + dx, gyPlane, z0 + dz)],
      [this.sx(gx, gyPlane), this.sy(gx, gyPlane, z0 + dz)],
      [this.sx(gx + dx, gyPlane), this.sy(gx + dx, gyPlane, z0)],
    ]);
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++) {
        const g = (x + 0.5 - this.ox) / TW + gyPlane;
        const z = this.oy + (g + gyPlane) * TH - (y + 0.5);
        const u = g - gx;
        const v = z - z0;
        if (u >= 0 && u < dx && v >= 0 && v < dz) this.paint(x, y, fill(u, v, dx, dz, x, y));
      }
  }

  /** The face toward the lower right (the plane gx = const), gy to gy + dy, z0 to z0 + dz. */
  right(gxPlane: number, gy: number, dy: number, z0: number, dz: number, fill: Fill) {
    const b = this.bounds([
      [this.sx(gxPlane, gy), this.sy(gxPlane, gy, z0)],
      [this.sx(gxPlane, gy + dy), this.sy(gxPlane, gy + dy, z0 + dz)],
      [this.sx(gxPlane, gy), this.sy(gxPlane, gy, z0 + dz)],
      [this.sx(gxPlane, gy + dy), this.sy(gxPlane, gy + dy, z0)],
    ]);
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++) {
        const g = gxPlane - (x + 0.5 - this.ox) / TW;
        const z = this.oy + (gxPlane + g) * TH - (y + 0.5);
        const u = g - gy;
        const v = z - z0;
        if (u >= 0 && u < dy && v >= 0 && v < dz) this.paint(x, y, fill(u, v, dy, dz, x, y));
      }
  }

  /** A solid box, shaded: lit top with a bright front edge, mid left face, dark right face. */
  box(gx: number, gy: number, z: number, dx: number, dy: number, dz: number, c: RGB, faces: Partial<Faces> = {}) {
    const edge = shade(c, 1.2);
    this.left(gx, gy + dy, dx, z, dz, faces.left ?? (() => shade(c, 0.78)));
    this.right(gx + dx, gy, dy, z, dz, faces.right ?? (() => shade(c, 0.6)));
    this.top(gx, gy, dx, dy, z + dz, faces.top ?? ((u, v, du, dv) => (u > du - 0.09 || v > dv - 0.09 ? edge : c)));
  }

  /** A sprite from a letter map, bottom-centre at a screen point. */
  sprite(rows: string[], colors: Record<string, RGB>, x: number, y: number) {
    const w = rows[0].length;
    const left = Math.round(x - w / 2);
    const topY = Math.round(y - rows.length);
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < w; dx++) {
        const c = colors[row[dx]];
        if (c) this.set(left + dx, topY + dy, c);
      }
    });
  }

  /** Dim the room, then add pools of light. */
  light(p: Palette, lights: Light[]) {
    const { w } = this;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < w; x++) {
        const k = y * w + x;
        if (this.glow[k]) continue;
        let r = p.ambient;
        let g = p.ambient;
        let b = p.ambient;
        for (const l of lights) {
          const d = Math.hypot((x - l.x) * 0.75, y - l.y) / l.r;
          if (d >= 1) continue;
          const f = (1 - d) * (1 - d);
          r += f * l.tint[0];
          g += f * l.tint[1];
          b += f * l.tint[2];
        }
        const i = k * 3;
        this.px[i] *= r;
        this.px[i + 1] *= g;
        this.px[i + 2] *= b;
      }
  }

  /** Fade the top rows into the page so the room has no hard edge. */
  fadeTop(bg: RGB, rows: number) {
    for (let y = 0; y < rows; y++) {
      const t = 1 - y / rows;
      for (let x = 0; x < this.w; x++) this.set(x, y, bg, t * t);
    }
  }

  toImage(ctx: CanvasRenderingContext2D) {
    const img = ctx.createImageData(this.w, H);
    for (let k = 0; k < this.w * H; k++) {
      img.data[k * 4] = Math.min(255, this.px[k * 3]);
      img.data[k * 4 + 1] = Math.min(255, this.px[k * 3 + 1]);
      img.data[k * 4 + 2] = Math.min(255, this.px[k * 3 + 2]);
      img.data[k * 4 + 3] = 255;
    }
    return img;
  }
}

/* ---------- People ---------- */

/** Seated, seen from behind, facing up-right toward the monitor. */
const SEATED = [
  "....hhhh.....",
  "...hhhhhh....",
  "..hhhhhhhh...",
  "..hhhhhhhH...",
  "..hhhhhhHs...",
  "...hhhhHss...",
  "....hhHs.....",
  ".....ss......",
  "...tttttt....",
  "..ttttttttt..",
  ".Tttttttttaa.",
  ".Tttttttt.aa.",
  ".Tttttttt....",
  ".Tttttttt....",
  ".TTtttttt....",
  "..TTttttp....",
  "..ppppppppp..",
  "...pppppppp..",
];

/** Standing, three-quarter back view, one arm raised to the whiteboard. */
const STANDING = [
  "...hhhh.....",
  "..hhhhhh....",
  "..hhhhhhs...",
  "..hhhhhss...",
  "...hhhs.....",
  "....ss...k..",
  "..tttttt.a..",
  ".tttttttaa..",
  ".Ttttttt....",
  ".Ttttttt....",
  ".Ttttttt....",
  "..tttttt....",
  "..pp..pp....",
  "..pp..pp....",
  "..pp..pp....",
  "..pp..pp....",
  "..oo..oo....",
];

type Person = { hair: string; hairLit: string; skin: string; top: string; pants: string };

function personColors(p: Person) {
  const top = rgb(p.top);
  return {
    h: rgb(p.hair),
    H: rgb(p.hairLit),
    s: rgb(p.skin),
    t: top,
    T: shade(top, 0.7),
    a: shade(top, 0.9),
    k: rgb(p.skin),
    p: rgb(p.pants),
    o: rgb("#1c1c20"),
  };
}

const PEOPLE: Person[] = [
  { hair: "#2a1d16", hairLit: "#5a3d2b", skin: "#d9a27b", top: "#2f3644", pants: "#1f2229" },
  { hair: "#c98b4a", hairLit: "#e2a965", skin: "#f0c39c", top: "#5b7f6a", pants: "#2c3138" },
  { hair: "#121212", hairLit: "#3a3a3a", skin: "#8d5a3b", top: "#9a4a3c", pants: "#2a2a33" },
  { hair: "#6b4a3a", hairLit: "#8f6a55", skin: "#e8b48f", top: "#c9a24a", pants: "#26303a" },
];

/* ---------- Furniture ---------- */

type Anim = {
  screens: { x: number; y: number; u: number; v: number; seed: number }[];
  leds: { x: number; y: number; seed: number }[];
  hands: { x: number; y: number; color: RGB }[];
  steam: { x: number; y: number }[];
};

type Kit = { c: Picture; p: Palette; lights: Light[]; anim: Anim };

function rug(c: Picture, gx: number, gy: number, dx: number, dy: number, r: Palette["rug"]) {
  c.top(gx, gy, dx, dy, 0, (u, v) => {
    const e = Math.min(u, v, dx - u, dy - v);
    if (e < 0.18) return r.border;
    if (e < 0.3) return r.pattern;
    const d = (Math.floor(u * 3) + Math.floor(v * 3)) % 4 === 0 && e > 0.5;
    return d ? mixRGB(r.inner, r.pattern, 0.45) : r.inner;
  });
}

function plant(k: Kit, gx: number, gy: number, size = 1) {
  const { c, p } = k;
  c.box(gx, gy, 0, 0.55 * size, 0.55 * size, 7 * size, p.pot);
  const x = c.sx(gx + 0.27 * size, gy + 0.27 * size);
  const y = c.sy(gx + 0.27 * size, gy + 0.27 * size, 7 * size);
  // Leaves: short arcs fanning out and up from the pot.
  const n = Math.round(14 * size);
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (hash(gx * 13 + i, gy) - 0.5) * 2.6;
    const len = (5 + hash(i, gx) * 8) * size;
    const col = p.leaf[Math.floor(hash(i, gy + gx) * p.leaf.length)];
    for (let s = 0; s < len; s++) {
      const lx = x + Math.cos(ang) * s;
      const ly = y - 1 + Math.sin(ang) * s * 0.9 + (s * s) / (len * 2.2);
      c.set(lx, ly, s > len * 0.5 ? shade(col, 1.15) : col);
      if (s > 1 && s < len - 1) c.set(lx + 1, ly, col);
    }
  }
}

function bookshelf(k: Kit, gx: number, gy: number, dx = 2.4) {
  const { c, p } = k;
  const height = 30;
  c.box(gx, gy, 0, dx, 0.6, height, p.shelf, {
    left: (u, v) => {
      const board = v % 7.5;
      if (u < 0.1 || u > dx - 0.1 || board < 1.2 || v > height - 1.2) return shade(p.shelf, 0.85);
      // Book spines: a colour per slot, varying heights, some gaps.
      const slot = Math.floor(u * 8);
      const row = Math.floor(v / 7.5);
      const n = slot * 7 + row * 31 + Math.floor(gx * 5);
      if (hash(n, 2) < 0.12) return shade(p.shelf, 0.45);
      const tall = 3.5 + hash(n, 3) * 2.6;
      if (board > 1.2 + tall) return shade(p.shelf, 0.45);
      const col = p.books[Math.floor(hash(n, 4) * p.books.length)];
      return (u * 8) % 1 < 0.2 ? shade(col, 0.7) : col;
    },
  });
}

function server(k: Kit, gx: number, gy: number) {
  const { c, p, anim } = k;
  const height = 32;
  c.box(gx, gy, 0, 1.1, 0.9, height, p.server, {
    left: (u, v) => {
      const unit = v % 4;
      if (u < 0.08 || u > 1.02 || v > height - 1 || unit < 0.8) return shade(p.server, 0.75);
      return (u * 10) % 1 < 0.35 && u < 0.6 ? shade(p.server, 1.6) : shade(p.server, 1.25);
    },
  });
  // LEDs on the front, animated per frame.
  for (let v = 3; v < height - 2; v += 4)
    for (const u of [0.72, 0.86])
      anim.leds.push({
        x: Math.round(c.sx(gx + u, gy + 0.9)),
        y: Math.round(c.sy(gx + u, gy + 0.9, v)),
        seed: v * 7 + u * 100 + gx,
      });
}

function whiteboard(k: Kit, gx: number, gy: number) {
  const { c, p } = k;
  c.box(gx + 0.2, gy, 0, 0.12, 0.12, 14, p.boardFrame);
  c.box(gx + 2.6, gy, 0, 0.12, 0.12, 14, p.boardFrame);
  const ink = rgb("#3f63b5");
  const red = rgb("#c9524a");
  c.box(gx, gy, 14, 2.9, 0.1, 18, p.boardFrame, {
    left: (u, v) => {
      if (u < 0.08 || u > 2.82 || v < 0.8 || v > 17.2) return p.boardFrame;
      // Scribbles: two boxes and an arrow, lines of notes, a red circle.
      const inBox = (u0: number, v0: number) =>
        u > u0 && u < u0 + 0.7 && v > v0 && v < v0 + 4 && (u < u0 + 0.08 || u > u0 + 0.62 || v < v0 + 0.8 || v > v0 + 3.2);
      if (inBox(0.3, 11) || inBox(1.5, 11)) return ink;
      if (u > 1 && u < 1.5 && Math.abs(v - 13) < 0.5) return ink;
      if ((Math.abs(v - 7.5) < 0.5 || Math.abs(v - 5) < 0.5) && u > 0.3 && u < 0.3 + (v > 6 ? 1.4 : 0.9)) return ink;
      const dr = Math.hypot((u - 2.35) * 8, v - 5.5);
      if (dr > 2.2 && dr < 3.1) return red;
      return p.board;
    },
  });
  c.box(gx + 0.1, gy + 0.1, 14, 2.7, 0.3, 1, p.boardFrame); // tray
}

function sofa(k: Kit, gx: number, gy: number) {
  const { c, p } = k;
  c.box(gx, gy, 0, 3, 0.5, 13, p.sofa); // back
  c.box(gx, gy + 0.5, 0, 3, 1.1, 6, p.sofa); // seat
  c.box(gx - 0.35, gy, 0, 0.4, 1.6, 9, shade(p.sofa, 0.9));
  c.box(gx + 3, gy, 0, 0.4, 1.6, 9, shade(p.sofa, 0.9));
  c.box(gx + 0.3, gy + 0.5, 6, 0.6, 0.3, 5, p.cushion);
  // Coffee table with a book and a mug.
  c.box(gx + 0.6, gy + 2.3, 0, 1.8, 0.9, 5, p.wood);
  c.box(gx + 0.9, gy + 2.5, 5, 0.6, 0.4, 1, p.books[1]);
  c.box(gx + 1.9, gy + 2.6, 5, 0.18, 0.18, 2, rgb("#e3ddd3"));
}

function glassWall(k: Kit, gx: number, gy: number, dx: number) {
  const { c, p } = k;
  const height = 34;
  c.left(gx, gy, dx, 0, height, (u, v, du) => {
    if (u < 0.06 || u > du - 0.06 || v > height - 1.5 || v < 1.5 || Math.abs((u % 1.5) - 0.75) < 0.04) return p.glassFrame;
    const streak = (u * 16 + v) % 22 < 2; // a faint reflection
    return { c: streak ? shade(p.glass, 1.7) : p.glass, a: streak ? 0.45 : 0.3 };
  });
}

function pendant(k: Kit, gx: number, gy: number, z: number) {
  const { c, p, lights } = k;
  const x = Math.round(c.sx(gx, gy));
  const y = Math.round(c.sy(gx, gy, z));
  for (let yy = 0; yy < y - 2; yy++) c.set(x, yy, rgb("#14161a"));
  for (let i = -3; i <= 3; i++) c.set(x + i, y - 2 + (Math.abs(i) === 3 ? 1 : 0), rgb("#2e3036"));
  for (let i = -2; i <= 2; i++) c.set(x + i, y - 1, rgb("#3a3d44"));
  for (let i = -1; i <= 1; i++) c.set(x + i, y, p.bulb, 1, p.night);
  if (p.night) lights.push({ x, y: y + 18, r: 46, tint: [0.5, 0.33, 0.16] });
}

function cabinet(k: Kit, gx: number, gy: number) {
  const { c, p } = k;
  const grey = rgb("#59616b");
  c.box(gx, gy, 0, 0.9, 0.7, 16, grey, {
    left: (u, v) => (v % 5.3 < 0.7 ? shade(grey, 0.6) : Math.abs(u - 0.45) < 0.12 && v % 5.3 > 3.6 && v % 5.3 < 4.3 ? rgb("#b9c0c7") : shade(grey, 0.8)),
  });
  // A little plant and a stack of paper on top.
  c.box(gx + 0.1, gy + 0.1, 16, 0.3, 0.3, 2.5, p.pot);
  const x = c.sx(gx + 0.25, gy + 0.25);
  const y = c.sy(gx + 0.25, gy + 0.25, 18.5);
  for (let i = -2; i <= 2; i++) c.set(x + i, y - 1 - (Math.abs(i) === 1 ? 1 : 0), p.leaf[(i + 2) % p.leaf.length]);
  c.set(x, y - 3, p.leaf[3]);
  c.box(gx + 0.5, gy + 0.25, 16, 0.32, 0.32, 1.2, rgb("#e8e4da"));
}

function floorLamp(k: Kit, gx: number, gy: number) {
  const { c, p, lights } = k;
  c.box(gx - 0.15, gy - 0.15, 0, 0.4, 0.4, 1, p.metal);
  const x = Math.round(c.sx(gx + 0.05, gy + 0.05));
  const y = Math.round(c.sy(gx + 0.05, gy + 0.05, 1));
  for (let i = 0; i < 24; i++) c.set(x, y - i, p.metal);
  const cream = rgb("#e8d6b0");
  for (let r = 0; r < 6; r++) for (let i = -2 - (r >> 1); i <= 2 + (r >> 1); i++) c.set(x + i, y - 30 + r, r === 0 ? shade(cream, 1.05) : r > 3 ? shade(cream, 0.85) : cream, 1, p.night);
  if (p.night) lights.push({ x, y: y - 18, r: 44, tint: [0.75, 0.5, 0.25] });
}

/** A desk with a monitor, keyboard, mug and maybe a lamp and a plant, and a person in a chair. */
function workstation(k: Kit, gx: number, gy: number, person: Person, opts: { lamp?: boolean; plant?: boolean; rugTone?: "red" | "blue" } = {}) {
  const { c, p, lights, anim } = k;
  if (opts.rugTone) rug(c, gx - 0.8, gy - 0.6, 5.2, 4.6, opts.rugTone === "red" ? p.rug : p.rugBlue);

  // Desk: a top on a drawer unit and a leg.
  const z = 12;
  const brass = rgb("#c8963f");
  c.box(gx + 0.05, gy + 0.1, 0, 0.9, 1.2, z - 2, p.woodDark, {
    left: (u, v) =>
      Math.abs(v - 5) < 0.6
        ? shade(p.woodDark, 0.6)
        : Math.abs(u - 0.45) < 0.12 && v % 5 > 2.5 && v % 5 < 3.3
          ? brass
          : shade(p.woodDark, 0.85),
  });
  c.box(gx + 3.0, gy + 0.1, 0, 0.15, 1.2, z - 2, p.woodDark);
  c.box(gx, gy, z - 2, 3.3, 1.45, 2, p.wood);

  // Monitor, screen facing down-left; its pixels are recorded so frames can draw code on them.
  const seed = Math.floor(gx * 31 + gy * 17);
  c.box(gx + 1.45, gy + 0.35, z, 0.4, 0.25, 1, p.metal);
  c.box(gx + 1.58, gy + 0.4, z + 1, 0.12, 0.1, 3, p.metal);
  c.box(gx + 0.8, gy + 0.3, z + 4, 1.85, 0.12, 12, p.metal, {
    left: (u, v, du, dv, x, y) => {
      if (u < 0.1 || u > du - 0.1 || v < 1 || v > dv - 1) return shade(p.metal, 0.95);
      anim.screens.push({ x, y, u: Math.floor((u - 0.1) * 8), v: Math.floor(dv - 1 - v), seed });
      return { c: p.screen, glow: true };
    },
  });
  if (p.night) lights.push({ x: c.sx(gx + 1.7, gy + 0.9), y: c.sy(gx + 1.7, gy + 0.9, z + 6), r: 34, tint: [0.12, 0.32, 0.36] });

  // Keyboard and mouse.
  c.box(gx + 1.0, gy + 0.85, z, 1.2, 0.35, 0.6, rgb("#2b2e35"), {
    top: (u, v) => ((u * 12) % 1 < 0.5 && (v * 3) % 1 < 0.5 ? rgb("#4a4e58") : rgb("#2b2e35")),
  });
  c.box(gx + 2.4, gy + 0.9, z, 0.2, 0.25, 0.6, rgb("#3a3d44"));

  // A mug with steam.
  c.box(gx + 2.75, gy + 0.3, z, 0.22, 0.22, 3, rgb("#e3ddd3"), { top: () => rgb("#4a2c1d") });
  anim.steam.push({ x: Math.round(c.sx(gx + 2.86, gy + 0.41)), y: Math.round(c.sy(gx + 2.86, gy + 0.41, z + 3)) });

  // A brass desk lamp on the back-left corner.
  if (opts.lamp) {
    c.box(gx + 0.2, gy + 0.2, z, 0.35, 0.35, 1, rgb("#8a6324"));
    const bx = Math.round(c.sx(gx + 0.37, gy + 0.37));
    const by = Math.round(c.sy(gx + 0.37, gy + 0.37, z + 1));
    for (let i = 0; i < 9; i++) c.set(bx + Math.floor(i / 3), by - i, rgb("#8a6324"));
    const hx = bx + 4;
    const hy = by - 10;
    for (let i = -2; i <= 3; i++) c.set(hx + i, hy, rgb("#c8963f"));
    for (let i = -3; i <= 4; i++) c.set(hx + i, hy + 1, rgb("#d9a84c"));
    for (let i = -3; i <= 4; i++) c.set(hx + i, hy + 2, rgb("#a8792f"));
    for (let i = -1; i <= 2; i++) c.set(hx + i, hy + 3, p.bulb, 1, p.night);
    if (p.night) lights.push({ x: hx, y: hy + 10, r: 42, tint: [0.95, 0.62, 0.3] });
  }

  if (opts.plant) {
    const g0 = gx + 0.15;
    c.box(g0, gy + 1.0, z, 0.3, 0.3, 3, p.pot);
    const x = Math.round(c.sx(g0 + 0.15, gy + 1.15));
    const y = Math.round(c.sy(g0 + 0.15, gy + 1.15, z + 3));
    for (let i = 0; i < 7; i++) c.set(x - 3 + i, y - 1 - (i % 3 === 1 ? 1 : 0), p.leaf[i % p.leaf.length]);
    c.set(x, y - 3, p.leaf[1]);
    c.set(x - 1, y - 2, p.leaf[3]);
  }

  // Chair seat, the person, then the chair back in front of them.
  const cgx = gx + 1.35;
  const cgy = gy + 2.0;
  c.box(cgx + 0.4, cgy + 0.4, 0, 0.12, 0.12, 6, p.metal);
  c.box(cgx, cgy, 6, 1.0, 1.0, 1.5, p.chair);
  const sx = c.sx(cgx + 0.55, cgy + 0.6);
  const sy = c.sy(cgx + 0.55, cgy + 0.6, 7.5);
  const colors = personColors(person);
  c.sprite(SEATED, colors, sx, sy);
  c.box(cgx + 0.2, cgy + 1.0, 7.5, 0.6, 0.14, 5, shade(p.chair, 1.25));
  anim.hands.push({ x: Math.round(sx + 5), y: Math.round(sy - SEATED.length + 11), color: colors.s });
  return { head: { x: sx, y: sy - SEATED.length } };
}

/* ---------- The room ---------- */

function buildScene(w: number, p: Palette, bg: RGB) {
  const c = new Picture(w);
  const lights: Light[] = [];
  const anim: Anim = { screens: [], leds: [], hands: [], steam: [] };
  const k: Kit = { c, p, lights, anim };

  // The plank floor: boards run along gx, staggered. A pixel is a seam where its board differs
  // from the pixel above it, which keeps every seam a clean single pixel.
  const seamColor = shade(p.floor[3], 0.62);
  const board = (x: number, y: number) => {
    const { gx, gy } = c.grid(x + 0.5, y + 0.5);
    const row = Math.floor(gy * 1.4);
    const seg = Math.floor((gx + hash(row, 1) * 4) / 3.2);
    return { row, seg };
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < w; x++) {
      const b = board(x, y);
      const up = board(x, y - 1);
      const seam = b.row !== up.row || b.seg !== up.seg;
      const grain = hash(x * 7 + y * 13, 5) > 0.93 ? 0.92 : 1;
      c.set(x, y, seam ? seamColor : shade(p.floor[Math.floor(hash(b.row * 53 + b.seg, 2) * 3)], grain));
    }

  // Things placed by screen position (x from the centre, y from the top), drawn back to front.
  const items: { depth: number; draw: () => void }[] = [];
  const add = (x: number, y: number, draw: (gx: number, gy: number) => void) => {
    const { gx, gy } = c.grid(c.ox + x, y);
    items.push({ depth: gx + gy, draw: () => draw(gx, gy) });
  };

  let head = { x: c.ox, y: 40 };
  // The developer's corner.
  add(-24, 50, (gx, gy) => {
    head = workstation(k, gx, gy, PEOPLE[0], { lamp: true, plant: true, rugTone: "red" }).head;
  });
  add(-60, 34, (gx, gy) => bookshelf(k, gx, gy));
  add(-74, 70, (gx, gy) => plant(k, gx, gy, 1.3));
  add(-90, 46, (gx, gy) => floorLamp(k, gx, gy));
  add(30, 30, (gx, gy) => server(k, gx, gy));
  add(47, 34, (gx, gy) => server(k, gx, gy));
  add(14, 30, (gx, gy) => cabinet(k, gx, gy));
  add(-4, 24, (gx, gy) => pendant(k, gx, gy, 20));
  add(26, 80, (gx, gy) => plant(k, gx, gy, 0.9));

  // A meeting corner to the right, someone at the whiteboard.
  add(78, 54, (gx, gy) => {
    whiteboard(k, gx, gy);
    c.sprite(STANDING, personColors(PEOPLE[1]), c.sx(gx + 1.3, gy + 1.0), c.sy(gx + 1.3, gy + 1.0));
  });
  add(118, 66, (gx, gy) => plant(k, gx, gy, 1.1));
  add(-112, 22, (gx, gy) => glassWall(k, gx, gy, 3));
  add(134, 22, (gx, gy) => glassWall(k, gx, gy, 3));

  // More neighbourhoods outward on wide screens, each with a few extras around it.
  const kinds = [
    (gx: number, gy: number) => workstation(k, gx, gy, PEOPLE[2], { lamp: true, rugTone: "blue" }),
    (gx: number, gy: number) => sofa(k, gx, gy),
    (gx: number, gy: number) => workstation(k, gx, gy, PEOPLE[3], { plant: true, rugTone: "red" }),
    (gx: number, gy: number) => {
      bookshelf(k, gx, gy, 3);
    },
  ];
  const extras = [
    (gx: number, gy: number) => floorLamp(k, gx, gy),
    (gx: number, gy: number) => cabinet(k, gx, gy),
    (gx: number, gy: number) => plant(k, gx, gy, 1.2),
  ];
  const hood = (x: number, i: number, dir: 1 | -1) => {
    add(x, 48 + (i % 2) * 8, kinds[(dir === 1 ? i + 1 : i) % kinds.length]);
    add(x + 30, 22, (gx, gy) => pendant(k, gx, gy, 18));
    add(x + 52 * dir, 74, (gx, gy) => plant(k, gx, gy, 1));
    add(x - 30 * dir, 34, extras[i % extras.length]);
    add(x + 50 * dir, 22, (gx, gy) => glassWall(k, gx, gy, 3));
  };
  for (let i = 0, x = -170; x > -w / 2 - 60; i++, x -= 92) hood(x, i, -1);
  for (let i = 0, x = 190; x < w / 2 + 60; i++, x += 92) hood(x, i, 1);

  items.sort((a, b) => a.depth - b.depth).forEach((it) => it.draw());

  c.light(p, lights);
  c.fadeTop(bg, 12);
  return { picture: c, anim, head };
}

/* ---------- Animation ---------- */

const CODE = ["#7fd1b9", "#e6c07b", "#8fb8ff", "#e38f8f", "#c8ccd4", "#c39ae8"];

type Scene = { image: ImageData; anim: Anim };

function drawFrame(ctx: CanvasRenderingContext2D, s: Scene, t: number) {
  ctx.putImageData(s.image, 0, 0);

  // Screens: lines of code scroll up as the bottom line gets typed.
  const typed = 200 + t * 6;
  const perLine = 12;
  for (const p of s.anim.screens) {
    if (p.v % 2) continue; // a blank row between lines
    const n = Math.floor(typed / perLine) - p.v / 2 + p.seed;
    const indent = Math.floor(hash(n, 30) * 3);
    const len = 3 + Math.floor(hash(n, 31) * 8);
    const shown = p.v === 0 ? Math.floor(((typed % perLine) / perLine) * (len + 1)) : len;
    const u = p.u - indent;
    let color: string | null = null;
    if (u >= 0 && u < shown && u % 4 !== 3) color = CODE[Math.floor(hash(n * 7 + Math.floor(u / 4), 33) * CODE.length)];
    if (p.v === 0 && u === shown && Math.floor(t * 2) % 2) color = "#e8eaee";
    if (!color) continue;
    ctx.fillStyle = color;
    ctx.fillRect(p.x, p.y, 1, 1);
  }

  // Typing hands.
  const tap = Math.floor(t * 8) % 4;
  for (const h of s.anim.hands) {
    ctx.fillStyle = `rgb(${h.color.map((v) => Math.round(v * 0.75)).join(",")})`;
    ctx.fillRect(h.x + (tap === 1 ? 1 : 0), h.y - (tap === 0 ? 1 : 0), 1, 1);
    ctx.fillRect(h.x + 2 - (tap === 3 ? 1 : 0), h.y - (tap === 2 ? 1 : 0), 1, 1);
  }

  // Steam from the mugs.
  for (const m of s.anim.steam)
    for (let i = 0; i < 3; i++) {
      const rise = (Math.floor(t * 3) + i * 2) % 6;
      ctx.fillStyle = `rgba(230,230,235,${0.5 - rise * 0.08})`;
      ctx.fillRect(m.x + (rise % 2 ? 0 : 1) - 1, m.y - 2 - rise, 1, 1);
    }

  // Server LEDs.
  for (const l of s.anim.leds) {
    const on = hash(Math.floor(t * (2 + hash(l.seed, 40) * 5)) + l.seed, 41) > 0.35;
    const blue = hash(l.seed, 42) > 0.7;
    ctx.fillStyle = blue ? (on ? "#60a5fa" : "#1e3a5f") : on ? "#4ade80" : "#14532d";
    ctx.fillRect(l.x, l.y, 1, 1);
  }
}

/* ---------- Component ---------- */

const scaleFor = (width: number) => (width >= 1200 ? 4 : width >= 700 ? 3 : 2);

export default function PixelOffice({ name, role }: { name: string; role: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState({ scale: 3, tagX: 0, tagY: 0, ready: false });

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scene: Scene | null = null;
    let frame = 0;
    let lastDraw = 0;
    let visible = false;
    const start = performance.now();

    function build() {
      const width = el.parentElement!.clientWidth;
      const scale = scaleFor(width);
      const w = Math.ceil(width / scale);
      el.width = w;
      el.height = H;
      el.style.width = `${w * scale}px`;
      el.style.height = `${H * scale}px`;
      const night = document.documentElement.dataset.theme === "dark";
      const bg = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
      const built = buildScene(w, night ? NIGHT : DAY, rgb(/^#[0-9a-f]{6}$/i.test(bg) ? bg : "#171717"));
      scene = { image: built.picture.toImage(ctx), anim: built.anim };
      setView({ scale, tagX: (built.head.x - w / 2) * scale, tagY: built.head.y * scale, ready: true });
      drawFrame(ctx, scene, reduced.matches ? 3 : (performance.now() - start) / 1000);
    }

    function tick(now: number) {
      if (scene && now - lastDraw >= 1000 / FPS) {
        lastDraw = now;
        drawFrame(ctx, scene, (now - start) / 1000);
      }
      frame = visible && !reduced.matches ? requestAnimationFrame(tick) : 0;
    }

    function run() {
      if (frame || !visible || reduced.matches) return;
      frame = requestAnimationFrame(tick);
    }

    const resize = new ResizeObserver(build);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    const themeWatch = new MutationObserver(build);

    resize.observe(el.parentElement!);
    io.observe(el);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    reduced.addEventListener("change", run);
    return () => {
      resize.disconnect();
      io.disconnect();
      themeWatch.disconnect();
      reduced.removeEventListener("change", run);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="relative overflow-hidden" style={{ height: H * view.scale }}>
      <canvas
        ref={canvas}
        aria-hidden
        style={{ imageRendering: "pixelated" }}
        className="absolute top-0 left-1/2 block max-w-none -translate-x-1/2 select-none"
      />
      {/* A name tag over the developer, like a label in a game. */}
      {view.ready && (
        <div
          className="pointer-events-none absolute -translate-y-full"
          // Up and to the left of the head, but never off the left edge on narrow screens.
          style={{ left: `max(12px, calc(50% + ${view.tagX}px - 150px))`, top: view.tagY - 6 }}
        >
          <div className="flex items-start gap-2 rounded-lg border border-[#e0a84a] bg-[#1c1a17]/90 px-3 py-1.5 font-secondary text-xs leading-snug font-normal whitespace-nowrap text-[#f3efe8] shadow-[0_0_20px_-6px_#e0a84a]">
            <span aria-hidden className="text-[#e98b5a]">
              ✱
            </span>
            <span>
              <span className="block">{name}</span>
              <span className="block text-[#b8b2a7]">{role}</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
