type Entrance = {
  /** Seconds before it starts. */
  delay?: number;
  duration?: number;
};

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const HIDDEN = { opacity: 0, y: 8, filter: "blur(10px)" };
const SHOWN = { opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } };

/** Plays once, a little after the top comes into view. */
export const ONCE_IN_VIEW = { once: true, margin: "0px 0px -15% 0px" } as const;

/** Comes out of a blur as soon as it is added to the page. Spread onto a motion element. */
export const blurIn = ({ delay = 0, duration = 0.6 }: Entrance = {}) => ({
  initial: HIDDEN,
  animate: SHOWN,
  transition: { duration, ease: EASE_OUT, delay },
});

/** The same, but once it is scrolled into view. */
export const blurInView = ({ delay = 0, duration = 0.6 }: Entrance = {}) => ({
  initial: HIDDEN,
  whileInView: SHOWN,
  viewport: ONCE_IN_VIEW,
  transition: { duration, ease: EASE_OUT, delay },
});
