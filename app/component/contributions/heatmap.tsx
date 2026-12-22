"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { EASE_OUT, ONCE_IN_VIEW } from "../motion-presets";
import type { Day } from "./get-contributions";

// One per GitHub level, from no contributions to the most.
const SHADES = [
  "color-mix(in srgb, var(--foreground) 8%, transparent)",
  "color-mix(in srgb, var(--accent) 35%, var(--background))",
  "color-mix(in srgb, var(--accent) 58%, var(--background))",
  "color-mix(in srgb, var(--accent) 80%, var(--background))",
  "var(--accent)",
];

const WEEK_DELAY = 0.012; // seconds between columns, oldest first
const week = {
  hidden: { opacity: 0, y: 6 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

const MIN_LABEL_GAP = 3; // columns a month's name needs

// Dates have no time zone, so they are read and written as UTC.
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

const contributions = (count: number) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? "contribution" : "contributions"}`;

const ordinals = new Intl.PluralRules("en-US", { type: "ordinal" });
const SUFFIXES: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" };

/** In GitHub's words, e.g. "3 contributions on May 4th." */
function describe({ date, count }: Day) {
  const day = Number(date.slice(8));
  const suffix = SUFFIXES[ordinals.select(day)] ?? "th";
  return `${count ? contributions(count) : "No contributions"} on ${format(date, { month: "long" })} ${day}${suffix}.`;
}

const TIP_ROOM = 120; // px a centred tooltip needs on each side
type Tip = { day: Day; x: number; y: number; shift: string };

/** The columns where a new month starts, leaving out names that would run into the next one or off the end. */
function getMonths(days: Day[], offset: number, columns: number) {
  return days
    .map(({ date }, i) => ({ date, column: Math.floor((i + offset) / 7) }))
    .filter(({ date }, i) => i === 0 || date.slice(0, 7) !== days[i - 1].date.slice(0, 7))
    .filter(({ column }, i, all) => (all[i + 1]?.column ?? columns) - column >= MIN_LABEL_GAP);
}

export default function Heatmap({ days }: { days: Day[] }) {
  const [tip, setTip] = useState<Tip | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const isOpen = tip !== null;

  // After a tap the tooltip stays, until the next tap somewhere else.
  useEffect(() => {
    if (!isOpen) return;
    const close = ({ target }: Event) => {
      if (!(target as HTMLElement).dataset.day) setTip(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [isOpen]);

  const offset = new Date(days[0].date).getUTCDay(); // rows run Sunday to Saturday
  const columns = Math.ceil((days.length + offset) / 7);
  const total = `${contributions(days.reduce((sum, { count }) => sum + count, 0))} in the last year`;

  function handlePointerOver({ target }: PointerEvent) {
    const cell = target as HTMLElement;
    const index = cell.dataset.day;
    if (!index) return setTip(null);
    const box = cell.getBoundingClientRect();
    const around = frame.current!.getBoundingClientRect();
    const middle = box.left + box.width / 2 - around.left;
    const day = days[Number(index)];
    const y = box.top - around.top;
    // Centred over the square, or lined up with its side near the ends of the calendar.
    if (middle < TIP_ROOM) setTip({ day, x: box.left - around.left, y, shift: "0" });
    else if (middle > around.width - TIP_ROOM) setTip({ day, x: box.right - around.left, y, shift: "-100%" });
    else setTip({ day, x: middle, y, shift: "-50%" });
  }

  return (
    <div ref={frame} className="relative mt-8 sm:mt-10">
      {/* Scrolls sideways on small screens. Reversed so that it starts at the most recent days. */}
      <div onScroll={() => setTip(null)} className="flex flex-row-reverse overflow-x-auto pb-2">
        <motion.div
          role="img"
          aria-label={`GitHub activity: ${total}`}
          onPointerOver={handlePointerOver}
          onPointerLeave={({ pointerType }) => pointerType === "mouse" && setTip(null)}
          initial="hidden"
          whileInView="shown"
          viewport={ONCE_IN_VIEW}
          transition={{ staggerChildren: WEEK_DELAY }}
          className="grid min-w-full shrink-0 gap-[3px]"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(11px, 1fr))` }}
        >
          {getMonths(days, offset, columns).map(({ date, column }) => (
            <span
              key={date}
              className="mb-1.5 w-0 font-mono text-xs font-normal whitespace-nowrap text-muted"
              style={{ gridRow: 1, gridColumn: column + 1 }}
            >
              {format(date, { month: "short" })}
            </span>
          ))}
          {Array.from({ length: columns }, (_, column) => (
            <motion.div key={column} variants={week} className="grid content-start gap-[3px]" style={{ gridRow: 2 }}>
              {Array.from({ length: 7 }, (_, row) => {
                const i = column * 7 + row - offset;
                if (!days[i]) return <span key={row} className="aspect-square" />;
                return (
                  <span
                    key={row}
                    data-day={i}
                    className="aspect-square rounded-[2px] outline-foreground/60 hover:outline-1"
                    style={{ backgroundColor: SHADES[days[i].level] }}
                  />
                );
              })}
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Outside the scrolling part, which would cut it off. */}
      {tip && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-10 rounded-md bg-[#25292e] px-2 py-1 font-secondary text-xs leading-normal font-normal whitespace-nowrap text-white dark:bg-[#3d444d]"
          style={{ left: tip.x, top: tip.y - 6, transform: `translate(${tip.shift}, -100%)` }}
        >
          {describe(tip.day)}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-4 font-secondary text-xs font-normal text-muted">
        <p>{total}</p>
        <div aria-hidden className="flex shrink-0 items-center gap-[3px]">
          <span className="mr-1">Less</span>
          {SHADES.map((shade) => (
            <span key={shade} className="size-[11px] rounded-[2px]" style={{ backgroundColor: shade }} />
          ))}
          <span className="ml-1">More</span>
        </div>
      </div>
    </div>
  );
}
