import { useEffect, useState } from "react";

const TYPE_MS = 55;
const ERASE_MS = 25;
const HOLD_MS = 1800;

/** Types out each example, holds it, erases it and moves on. Stands still for reduced motion. */
export function useTypedExamples(examples: string[], isOn: boolean) {
  const [text, setText] = useState(examples[0]);

  useEffect(() => {
    if (!isOn || examples.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let example = 0;
    let length = 0;
    let isErasing = false;
    let timer: number;

    function tick() {
      length += isErasing ? -1 : 1;
      setText(examples[example].slice(0, length));
      let wait = isErasing ? ERASE_MS : TYPE_MS;
      if (!isErasing && length === examples[example].length) {
        isErasing = true;
        wait = HOLD_MS;
      } else if (isErasing && length === 0) {
        isErasing = false;
        example = (example + 1) % examples.length;
        wait = 300;
      }
      timer = window.setTimeout(tick, wait);
    }

    timer = window.setTimeout(tick, TYPE_MS);
    return () => window.clearTimeout(timer);
  }, [examples, isOn]);

  return text;
}
