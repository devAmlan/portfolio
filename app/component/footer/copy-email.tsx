"use client";

import { useEffect, useRef, useState } from "react";

const labels = { idle: "Copy email", copied: "Copied", failed: "Copy failed" };
type Status = keyof typeof labels;

const HOLD_MS = 1600;

/** Copies the address and says so on the button itself, then goes back to its label. */
export default function CopyEmail({ email, className = "" }: { email: string; className?: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    let result: Status = "copied";
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      result = "failed"; // Blocked, or the page is not on https.
    }
    setStatus(result);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("idle"), HOLD_MS);
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={labels.idle}
        className={`grid cursor-pointer touch-manipulation motion-safe:active:scale-[0.97] ${className}`}
      >
        {/* Every label shares one cell, so the button never changes width. */}
        {(Object.keys(labels) as Status[]).map((key) => (
          <span
            key={key}
            aria-hidden
            className={`col-start-1 row-start-1 text-left transition-[opacity,translate,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-right ${
              key === status
                ? "opacity-100"
                : `opacity-0 motion-safe:blur-[2px] ${key === "idle" ? "motion-safe:-translate-y-1.5" : "motion-safe:translate-y-1.5"}`
            } ${key === "copied" ? "text-accent-text" : ""} ${key === "idle" ? "underline decoration-1 underline-offset-[5px]" : ""}`}
          >
            {labels[key]}
          </span>
        ))}
      </button>
      <span role="status" className="sr-only">
        {status !== "idle" && labels[status]}
      </span>
    </>
  );
}
