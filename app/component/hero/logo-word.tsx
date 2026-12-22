"use client";

import type { MouseEvent } from "react";
import { dropLogo } from "./drop-logo";
import LogoPop, { type Logo } from "./logo-pop";

const NEXT_MS = 350; // before another logo comes up on the word
const SHOWN_MS = 2000; // after a tap, for a logo that stays
const SPRING = "cubic-bezier(0.34, 1.5, 0.64, 1)";

const matches = (query: string) => window.matchMedia(query).matches;

/** For a logo that stays on its word: a hop if hovering has already brought it up, or a short visit on a tap. */
function greet(img: HTMLImageElement, isUp: boolean, isStill: boolean) {
  if (isUp) {
    if (!isStill) img.animate({ translate: ["0 0", "0 -6px", "0 0"] }, { duration: 320, easing: "ease-out" });
    return;
  }
  img.animate(
    isStill
      ? { translate: ["0 0", "0 0"] }
      : [
          { translate: "0 100%", easing: SPRING },
          { translate: "0 0", offset: 0.2 },
          { translate: "0 0", offset: 0.9, easing: "ease-in" },
          { translate: "0 100%" },
        ],
    { duration: SHOWN_MS },
  );
}

/**
 * A word that goes nowhere. Its logo comes up on hover, and a click or tap drops it to the bottom of the window
 * to walk away, unless the logo stays.
 */
export default function LogoWord({ logo, className, children }: { logo: Logo; className: string; children: string }) {
  function click({ currentTarget: word }: MouseEvent<HTMLButtonElement>) {
    const img = word.querySelector("img")!;
    const isUp = matches("(hover: hover)");
    const isStill = matches("(prefers-reduced-motion: reduce)");

    if (logo.stays) return greet(img, isUp, isStill);

    dropLogo(img, word, logo.legs);
    // If one was standing there it has now left, so the next has to come up from below.
    if (!isUp || isStill) return;
    img.animate(
      // No end position, so it goes wherever the hover styles say: up, or still hidden if the pointer has gone.
      [{ translate: "0 100%", offset: 0 }],
      { delay: NEXT_MS, duration: 400, easing: SPRING, fill: "backwards" },
    );
  }

  return (
    <button
      type="button"
      onClick={click}
      className={`group/logo relative inline-block cursor-pointer touch-manipulation ${className}`}
    >
      {children}
      <LogoPop logo={logo} />
    </button>
  );
}
