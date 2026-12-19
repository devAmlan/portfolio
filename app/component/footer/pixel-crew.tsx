"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

/*
 * Little pixel stickers with legs that wander along the footer line.
 * They walk, stop, hop now and then, and turn around at the edges and at each other.
 * Pick one up to drag it; let go mid-move to throw it.
 */

/*
 * The pixel sticker design guide. Every sticker is the same shaded tile, built by `tile()` below:
 *
 *   .LLLLLLLLLLL.   row 0     light top edge
 *   .LBBBBBBBBBD.   row 1     light left edge, dark right edge, base colour between
 *   LLBBBBBBBBBDD   row 2     arm nubs: light on the left, dark on the right
 *   .LB#######BD.   rows 3-7  the face: a 7 x 5 glyph zone, one base pixel in from each edge
 *   .LB#######BD.
 *   .LB#######BD.
 *   .LB#######BD.
 *   .LB#######BD.
 *   .DDDDDDDDDDD.   row 8     dark bottom edge
 *   ..D.D...D.D..   row 9     four still feet in the dark colour, two pairs
 *
 * Every sticker is COLS x ROWS (13 x 10) sprite pixels, each PX (3) CSS pixels square: 39 x 30 px,
 * plus LEG (4) px of walking legs below, so 39 x 34 px on screen. It walks on two legs under the
 * feet, in the page's text colour. In development a sticker of any other size logs a warning.
 *
 * Making a new one:
 * - Colours: the logo's main colour as base, a lighter tint as light, a darker shade as dark,
 *   and a glyph colour that reads on the base (the logo's own, e.g. black on JS, white on TS).
 * - Face: five 7-wide strings, "#" for glyph and "." for base. Two letters are 3 x 5 each with
 *   one column between them (cols 0-2 and 4-6); a symbol is centred in the zone.
 * - Keep the frame; only the colours and the face change.
 * - When the logo is a shape rather than letters on a square (Docker's whale), draw that shape
 *   instead of the tile. It still gets the 13 x 10 size, light top and left edges, dark right
 *   and bottom edges, four still feet and the walking legs under them.
 *
 * Listed in order of priority: narrow screens show only as many as fit, from the top.
 */
type Sprite = {
  name: string;
  /** Each letter in a row picks a colour from the palette; "." is empty. */
  palette: Record<string, string>;
  rows: string[];
  /** Columns the legs hang from and their colour. Default: two legs, in the page's text colour. */
  legs?: { cols: number[]; color?: string };
};

/** The one sticker size, in sprite pixels. */
const COLS = 13;
const ROWS = 10;

const INK = "#111111";
const PAPER = "#f7f7f5";

/** The shaded tile from the guide above, with `face` (five 7-wide rows, "#" = glyph) on it. */
function tile(
  colors: { base: string; light: string; dark: string; glyph: string },
  face: [string, string, string, string, string],
): Pick<Sprite, "palette" | "rows"> {
  const body = (inner: string, left = ".", right = ".") => `${left}L${inner}D${right}`;
  return {
    palette: { B: colors.base, L: colors.light, D: colors.dark, G: colors.glyph },
    rows: [
      ".LLLLLLLLLLL.",
      body("BBBBBBBBB"),
      body("BBBBBBBBB", "L", "D"),
      ...face.map((row) => body(`B${row.replaceAll("#", "G").replaceAll(".", "B")}B`)),
      ".DDDDDDDDDDD.",
      "..D.D...D.D..",
    ],
  };
}

const SPRITES: Sprite[] = [
  {
    name: "React",
    // The React atom itself, no block around it, in the JavaScript sticker's 13 x 10 frame: three
    // cyan orbits round a nucleus, walking on two cyan legs under the lower orbit.
    palette: { C: "#61dafb" },
    rows: [
      "...CC...CC...",
      "...C.C.C.C...",
      "...C..C..C...",
      "..CCCCCCCCC..",
      "CC.CC.C.CC.CC",
      "CC.CC.C.CC.CC",
      "..CCCCCCCCC..",
      "...C..C..C...",
      "...C.C.C.C...",
      "...CC...CC...",
    ],
    legs: { cols: [3, 9], color: "#61dafb" },
  },
  {
    name: "TypeScript",
    ...tile({ base: "#3178c6", light: "#6a9fe0", dark: "#235a97", glyph: PAPER }, [
      "###.###",
      ".#..#..",
      ".#..###",
      ".#....#",
      ".#..###",
    ]),
  },
  {
    name: "Node.js",
    // The Node.js hexagon, outlined in white.
    ...tile({ base: "#6cc24a", light: "#a3dd7f", dark: "#3e8a2c", glyph: PAPER }, [
      "...#...",
      ".##.##.",
      ".#...#.",
      ".##.##.",
      "...#...",
    ]),
  },
  {
    name: "Claude",
    // The Claude Code mascot's face: two tall eyes.
    ...tile({ base: "#d97757", light: "#eba48a", dark: "#b85b3d", glyph: "#1d1410" }, [
      ".......",
      ".#...#.",
      ".#...#.",
      ".#...#.",
      ".......",
    ]),
  },
  {
    name: "JavaScript",
    ...tile({ base: "#f9c74f", light: "#fde39a", dark: "#e09a2f", glyph: INK }, [
      "..#.###",
      "..#.#..",
      "..#.###",
      "#.#...#",
      ".#..###",
    ]),
  },
  {
    name: "Docker",
    // The whale itself rather than a tile, drawn from the Docker icon: containers on its back, the
    // spout rising at the back, one white eye. The guide's 13 x 10, shading and four still feet.
    palette: { B: "#2496ed", L: "#6cbcf5", D: "#1a6fb0", W: PAPER },
    rows: [
      "....B.B......",
      "..B.B.B..B..B",
      "..........LD.",
      "LLLLLLLLLLBD.",
      "LBBBBBBBBBBD.",
      "LBBBWBBBBBBD.",
      "LBBBBBBBBBBD.",
      ".LBBBBBBBBD..",
      "..DDDDDDDD...",
      "..D.D..D.D...",
    ],
    legs: { cols: [3, 8] },
  },
  {
    name: "AWS",
    // The orange smile-arrow.
    ...tile({ base: "#232f3e", light: "#3e5068", dark: "#151c26", glyph: "#ff9900" }, [
      ".......",
      ".......",
      ".....##",
      "#.....#",
      ".#####.",
    ]),
  },
];

if (process.env.NODE_ENV !== "production") {
  for (const { name, rows } of SPRITES) {
    if (rows.length !== ROWS || rows.some((row) => row.length !== COLS)) {
      console.warn(`Pixel sticker "${name}" is not ${COLS} x ${ROWS}; see the design guide in pixel-crew.tsx.`);
    }
  }
}

// All lengths in CSS pixels.
const PX = 3; // one sprite pixel
const LEG = 4;
const HEIGHT = 96; // room above the line for hops
const ROOM = 64; // line length each sticker needs; narrow screens show fewer stickers

const GRAVITY = 2200;
const WALK_SPEED = 38;
const HOP = 380;
const MAX_THROW = 1600;
const MIN_THROW = 150; // slower than this on release is a drop, not a throw: no sound
const THROW_WINDOW = 80; // ms of pointer movement that set the throw's velocity
const GAP = 6; // how close two stickers get before one turns around

type Body = {
  x: number; // left edge
  y: number; // feet; 0 is the line
  vx: number;
  vy: number;
  w: number;
  h: number;
  dir: 1 | -1;
  state: "walk" | "idle" | "air" | "drag";
  until: number; // when to switch between walking and idling
  step: number; // leg cycle
};

const random = (min: number, max: number) => min + Math.random() * (max - min);
const flip = (body: Body) => (body.dir = body.dir === 1 ? -1 : 1);

// Pixel rows become runs of rects so each sprite is a handful of elements.
function spriteRects({ palette, rows }: Sprite) {
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const key = row[x];
      let end = x + 1;
      while (row[end] === key) end++;
      if (key !== ".") rects.push({ x, y, w: end - x, fill: palette[key] });
      x = end;
    }
  });
  return rects;
}

const sizeOf = ({ rows }: Sprite) => ({ w: rows[0].length * PX, h: rows.length * PX + LEG });

const transformOf = (body: Body) => `translate(${body.x} ${HEIGHT + body.y - body.h})`;

/*
 * A short chiptune "boing" for a throw, made with Web Audio so there is no file to load: a square
 * wave that sweeps up, then fades out in about a fifth of a second. Harder throws sound higher.
 */
function playThrow(audio: AudioContext, strength: number) {
  const now = audio.currentTime;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.type = "square";
  const from = 220 + strength * 180;
  tone.frequency.setValueAtTime(from, now);
  tone.frequency.exponentialRampToValueAtTime(from * 3, now + 0.09);
  tone.frequency.exponentialRampToValueAtTime(from * 2, now + 0.18);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05 + strength * 0.04, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  tone.connect(gain).connect(audio.destination);
  tone.start(now);
  tone.stop(now + 0.21);
}

/** Where the pointer was at one moment of a drag; the last THROW_WINDOW ms of them measure a throw. */
type Sample = { t: number; x: number; y: number };

export default function PixelCrew() {
  const svg = useRef<SVGSVGElement>(null);
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const width = useRef(0);
  const shown = useRef(0); // the first `shown` stickers are on the line, the rest hidden
  const bodies = useRef<Body[]>(
    SPRITES.map((sprite, i) => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      ...sizeOf(sprite),
      dir: i % 2 ? -1 : 1,
      state: "idle",
      until: 0,
      step: 0,
    })),
  );
  const drag = useRef<{ index: number; dx: number; dy: number; samples: Sample[] } | null>(null);
  // Made on the first grab: browsers only let a page start sound after the user does something.
  const audio = useRef<AudioContext | null>(null);
  // Placed once the line's width is known, so nothing renders at a wrong spot first.
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let visible = false;

    function draw(body: Body, node: SVGGElement) {
      node.setAttribute("transform", transformOf(body));
      const lift = body.state === "walk" ? (Math.sin(body.step) > 0 ? 1 : -1) * 1.5 : 0;
      node.children[1].setAttribute("transform", `translate(0 ${-Math.abs(lift) / 2})`);
      node.children[2].setAttribute("transform", `translate(0 ${Math.min(0, lift)})`);
      node.children[3].setAttribute("transform", `translate(0 ${Math.min(0, -lift)})`);
    }

    function update(body: Body, dt: number, now: number) {
      if (body.state === "drag") return;
      const max = width.current - body.w;

      if (body.state === "idle" || body.state === "walk") {
        if (now > body.until) {
          const walk = body.state === "idle" && !reduced.matches;
          body.state = walk ? "walk" : "idle";
          body.until = now + (walk ? random(2, 6) : random(1, 4)) * 1000;
          if (walk && Math.random() < 0.5) flip(body);
        }
        body.vx = body.state === "walk" ? body.dir * WALK_SPEED : 0;
        if (body.state === "walk" && Math.random() < dt * 0.12) {
          body.state = "air"; // a hop now and then
          body.vy = -HOP;
        }
        // Turn around rather than walk into a neighbour.
        if (body.state === "walk") {
          for (const other of bodies.current.slice(0, shown.current)) {
            if (other === body || other.state === "air" || other.state === "drag") continue;
            // Centre to centre, so two that landed overlapping also walk apart.
            const ahead = (other.x + other.w / 2 - (body.x + body.w / 2)) * body.dir;
            if (ahead > 0 && ahead < (body.w + other.w) / 2 + GAP) flip(body);
          }
          body.vx = body.dir * WALK_SPEED;
        }
      }

      body.x += body.vx * dt;
      if (body.x < 0 || body.x > max) {
        body.x = Math.min(Math.max(body.x, 0), max);
        flip(body);
        if (body.state === "air") body.vx *= -0.5;
      }

      if (body.state === "air") {
        body.vy += GRAVITY * dt;
        body.y += body.vy * dt;
        if (Math.abs(body.vx) > WALK_SPEED) body.vx *= Math.exp(-2 * dt);
        if (body.vy > 0 && body.y >= 0) {
          body.y = 0;
          body.vy = 0;
          if (Math.abs(body.vx) > 1) body.dir = body.vx > 0 ? 1 : -1;
          body.state = "walk";
          body.until = performance.now() + random(1, 3) * 1000;
        }
      }

      if (body.state === "walk") body.step += dt * 14;
    }

    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      bodies.current.slice(0, shown.current).forEach((body, i) => {
        update(body, dt, now);
        const node = nodes.current[i];
        if (node) draw(body, node);
      });
      frame = visible ? requestAnimationFrame(tick) : 0;
    }

    // Keep everyone on the line when the page resizes.
    const resize = new ResizeObserver(([entry]) => {
      const first = width.current === 0;
      const before = shown.current;
      width.current = entry.contentRect.width;
      shown.current = Math.max(1, Math.min(SPRITES.length, Math.floor(width.current / ROOM)));
      bodies.current.forEach((body, i) => {
        const node = nodes.current[i];
        if (!node) return;
        node.style.display = i < shown.current ? "" : "none";
        // Newcomers start evenly spread; the rest stay where they are, inside the line.
        body.x =
          first || i >= before
            ? ((i + 0.5) / shown.current) * width.current - body.w / 2
            : Math.min(body.x, width.current - body.w);
        draw(body, node);
      });
      if (first) setPlaced(true);
    });

    // Only run while the footer is on screen.
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });

    resize.observe(svg.current!);
    view.observe(svg.current!);
    return () => {
      resize.disconnect();
      view.disconnect();
      cancelAnimationFrame(frame);
      void audio.current?.close();
      audio.current = null;
    };
  }, []);

  function toLocal(event: PointerEvent) {
    const box = svg.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top - HEIGHT };
  }

  function grab(index: number, event: PointerEvent<SVGGElement>) {
    wakeAudio();
    event.currentTarget.setPointerCapture(event.pointerId);
    const body = bodies.current[index];
    const { x, y } = toLocal(event);
    body.state = "drag";
    body.vx = body.vy = 0;
    drag.current = { index, dx: x - body.x, dy: y - body.y, samples: [{ t: event.timeStamp, x, y }] };
  }

  function move(event: PointerEvent<SVGGElement>) {
    const held = drag.current;
    if (!held) return;
    const body = bodies.current[held.index];
    const { x, y } = toLocal(event);
    held.samples.push({ t: event.timeStamp, x, y });
    while (held.samples[0].t < event.timeStamp - THROW_WINDOW) held.samples.shift();
    body.x = Math.min(Math.max(x - held.dx, 0), width.current - body.w);
    body.y = Math.min(y - held.dy, 0); // never below the line
    nodes.current[held.index]?.setAttribute("transform", transformOf(body));
  }

  // Browsers only let a page start sound inside a user gesture. A mouse press counts, but a touch
  // only counts once the finger lifts, so this runs on both grab and release.
  function wakeAudio() {
    audio.current ??= new AudioContext();
    if (audio.current.state === "suspended") void audio.current.resume();
    return audio.current;
  }

  function release(event: PointerEvent<SVGGElement>) {
    const held = drag.current;
    if (!held) return;
    drag.current = null;
    const body = bodies.current[held.index];

    // The throw is how far the pointer went over the last moments of the drag, so it reads the
    // same on a 60 Hz touchscreen and a 1000 Hz mouse, and a sticker held still is just dropped.
    const recent = held.samples.filter((sample) => sample.t >= event.timeStamp - THROW_WINDOW);
    const first = recent[0];
    const last = recent[recent.length - 1];
    const dt = first && last !== first ? (last.t - first.t) / 1000 : 0;
    const clamp = (v: number) => Math.max(-MAX_THROW, Math.min(MAX_THROW, v));
    body.vx = dt ? clamp((last.x - first.x) / dt) : 0;
    body.vy = dt ? clamp((last.y - first.y) / dt) : 0;
    body.state = "air";

    const speed = Math.hypot(body.vx, body.vy);
    if (event.type === "pointerup" && speed > MIN_THROW) {
      const context = wakeAudio();
      const strength = Math.min(speed / MAX_THROW, 1);
      // Wait for the context to run, or a sound scheduled on a suspended one never plays.
      if (context.state === "running") playThrow(context, strength);
      else void context.resume().then(() => playThrow(context, strength));
    }
  }

  return (
    <svg
      ref={svg}
      aria-hidden
      height={HEIGHT}
      className={`block w-full overflow-visible select-none ${placed ? "" : "invisible"}`}
    >
      {SPRITES.map((sprite, i) => {
        const { w, h } = sizeOf(sprite);
        const cols = sprite.rows[0].length;
        const legs = sprite.legs?.cols ?? [Math.round(cols * 0.25), Math.round(cols * 0.75) - 1];
        return (
          <g
            key={sprite.name}
            ref={(node) => {
              nodes.current[i] = node;
            }}
            onPointerDown={(event) => grab(i, event)}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
            className="cursor-grab touch-none active:cursor-grabbing"
            shapeRendering="crispEdges"
          >
            {/* A bigger hit area than the art, for fingers. */}
            <rect x={-8} y={-8} width={w + 16} height={h + 16} fill="transparent" />
            <g>
              {spriteRects(sprite).map((r, j) => (
                <rect key={j} x={r.x * PX} y={r.y * PX} width={r.w * PX} height={PX} fill={r.fill} />
              ))}
            </g>
            {/* Two sets of legs that step in turn: every other leg in each. */}
            {[0, 1].map((set) => (
              <g key={set} fill={sprite.legs?.color} className={sprite.legs?.color ? undefined : "fill-foreground"}>
                {legs
                  .filter((_, j) => j % 2 === set)
                  .map((col) => (
                    <rect key={col} x={col * PX} y={h - LEG} width={PX} height={LEG} />
                  ))}
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
