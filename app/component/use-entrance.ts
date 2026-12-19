import { useEffect, useRef } from "react";

/**
 * Plays an entrance once for each child of the returned ref, as it comes into view. The motion itself is in
 * index.css, under [data-entrance]. Children are only hidden here, so without JavaScript they are simply shown.
 */
export function useEntrance<T extends HTMLElement>(staggerMs: number) {
  const parent = useRef<T>(null);

  useEffect(() => {
    const items = [...parent.current!.children] as HTMLElement[];
    // Anything already on screen stays as it is rather than vanishing and coming back.
    const waiting = items.filter((item) => item.getBoundingClientRect().top > window.innerHeight);
    waiting.forEach((item) => (item.dataset.entrance = "waiting"));

    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach(({ target }, i) => {
            const item = target as HTMLElement;
            item.style.setProperty("--entrance-delay", `${i * staggerMs}ms`);
            item.dataset.entrance = "playing";
            observer.unobserve(item);
          });
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    waiting.forEach((item) => observer.observe(item));

    return () => {
      observer.disconnect();
      waiting.forEach((item) => delete item.dataset.entrance);
    };
  }, [staggerMs]);

  return parent;
}
