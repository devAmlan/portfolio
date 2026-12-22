"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

const SRC = "/hero/hands.png"; // Brightness only: white is solid dots, black is none.
const TOUCH = { x: 0.479, y: 0.535 }; // Where the fingers meet, as a share of the picture.

const CELL = 3; // px from dot to dot
const SMALL_CELL = 2; // on phones, so the fingers can still be made out
const SMALL_WIDTH = 560;
const DOT = 0.7; // of a cell

const BACKDROP = 0.45; // how dense the dots behind the hands get, at the top and bottom edges
const BACKDROP_ALPHA = 0.13;

const REVEAL_SECONDS = 2.2;
const REVEAL_EDGE = 0.35; // how gradually the dots fill in
const FRAME_MS = 1000 / 15; // slow enough for the dots to look like pixels switching

// The order dots switch on in as an area gets brighter.
const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54,
  22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29,
  53, 21,
].map((order) => (order + 0.5) / 64);

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** The picture's brightness, one value from 0 to 1 per cell. */
function sample(image: HTMLImageElement, columns: number, rows: number) {
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, columns, rows);
  const { data } = context.getImageData(0, 0, columns, rows);
  return Float32Array.from({ length: columns * rows }, (_, i) => data[i * 4] / 255);
}

/**
 * Two hands reaching for each other, drawn in dots over a faint backdrop of the same. They fill in from the outside towards the fingertips, then a
 * slow light keeps passing over them. With reduced motion they are drawn once and stay still.
 */
export default function DitherHands() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const isStill = useReducedMotion();

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext("2d")!;
    const image = new Image();
    let cells = new Float32Array();
    let columns = 0;
    let rows = 0;
    let size = 0; // of a cell, in the canvas's own pixels
    let revealed = isStill ? 1 : 0;
    let isVisible = false;
    let frame = 0;
    let last = 0;

    function draw(seconds: number) {
      const style = getComputedStyle(element);
      const dot = Math.max(1, Math.round(size * DOT));
      const backdrop = new Path2D();
      const shade = new Path2D();
      const light = new Path2D();
      const spark = new Path2D();
      const glow = 0.075 + 0.02 * Math.sin(seconds * 1.6);

      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const base = cells[row * columns + column];
          const x = column / columns;
          const y = row / rows;
          const threshold = BAYER[(row % 8) * 8 + (column % 8)];
          if (base < 0.02) {
            // Fades out towards the middle, along an edge that slowly rolls.
            const roll = 0.1 * Math.sin(x * 11 + seconds * 0.5) + 0.06 * Math.sin(x * 23 - seconds * 0.7);
            const density = BACKDROP * clamp((Math.abs(y - 0.5) * 2 - 0.45 + roll) / 0.55);
            if (density > threshold) backdrop.rect(column * size, row * size, dot, dot);
            continue;
          }
          const distance = Math.abs(x - TOUCH.x) / (x < TOUCH.x ? TOUCH.x : 1 - TOUCH.x);
          const shown = clamp((revealed * (1 + REVEAL_EDGE) - (1 - distance)) / REVEAL_EDGE);
          const wave = 1 + 0.16 * Math.sin(x * 9 + y * 3 - seconds * 1.1);
          const value = base * shown * wave;
          if (value <= threshold) continue;

          const reach = Math.hypot(x - TOUCH.x, ((y - TOUCH.y) * rows) / columns);
          const path = reach < glow * (0.6 + threshold) ? spark : value < 0.42 ? shade : light;
          path.rect(column * size, row * size, dot, dot);
        }
      }

      context.clearRect(0, 0, element.width, element.height);
      context.fillStyle = style.getPropertyValue("--foreground");
      context.globalAlpha = BACKDROP_ALPHA;
      context.fill(backdrop);
      context.fillStyle = style.getPropertyValue("--accent");
      context.globalAlpha = 0.5;
      context.fill(shade);
      context.globalAlpha = 1;
      context.fill(light);
      context.fillStyle = style.getPropertyValue("--foreground");
      context.fill(spark);
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS) return;
      last = now;
      draw(now / 1000);
    }

    function update() {
      cancelAnimationFrame(frame);
      if (!cells.length) return;
      if (isStill) draw(0);
      else if (isVisible) frame = requestAnimationFrame(tick);
    }

    function fit() {
      if (!image.naturalWidth || !element.clientWidth) return;
      const ratio = window.devicePixelRatio || 1;
      element.width = Math.round(element.clientWidth * ratio);
      element.height = Math.round(element.clientHeight * ratio);
      size = Math.max(2, Math.round((element.clientWidth < SMALL_WIDTH ? SMALL_CELL : CELL) * ratio));
      columns = Math.ceil(element.width / size);
      rows = Math.ceil(element.height / size);
      cells = sample(image, columns, rows);
      draw(isStill ? 0 : performance.now() / 1000); // Resizing clears the canvas, so fill it in the same frame.
      update();
    }

    const resizing = new ResizeObserver(fit);
    const theme = new MutationObserver(update); // The colours change with it.
    const viewport = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      update();
    });
    let reveal: ReturnType<typeof animate> | undefined;

    image.onload = () => {
      resizing.observe(element);
      viewport.observe(element);
      theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
      if (isStill) return;
      reveal = animate(0, 1, {
        duration: REVEAL_SECONDS,
        ease: "easeInOut",
        onUpdate: (value) => (revealed = value),
      });
    };
    image.src = SRC;

    return () => {
      image.onload = null;
      cancelAnimationFrame(frame);
      reveal?.stop();
      resizing.disconnect();
      viewport.disconnect();
      theme.disconnect();
    };
  }, [isStill]);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label="Two hands reaching for each other, their fingertips almost touching"
      className="absolute inset-0 size-full"
    />
  );
}
