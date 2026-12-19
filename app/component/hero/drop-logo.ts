const GRAVITY = 2600; // px per second, per second
const JUMP_PX = 56;
const BOUNCES = [0.2, 0.05]; // heights, as a share of the fall
const REST_MS = 400; // catching its breath before it walks
const WALK_SPEED = 60; // px per second
const WALK_MS = 3000;
const FADE_MS = 350; // still walking
const STEP_MS = 450; // both legs, like the footer's stickers
const PX = 2; // one pixel of the logo, as sized in content.ts
const LEG = 4;

// Half a throw each: slowing down on the way up, speeding up on the way down.
const RISE = "cubic-bezier(0.33, 0.67, 0.67, 1)";
const FALL = "cubic-bezier(0.33, 0, 0.67, 0.33)";

const airtime = (height: number) => Math.sqrt((2 * height) / GRAVITY) * 1000;

/** Two legs under the logo, a quarter in from each side. They tuck up behind it while stepping. */
function addLegs(body: HTMLElement, width: number, color: string) {
  const cols = width / PX;
  return [Math.round(cols * 0.25), Math.round(cols * 0.75) - 1].map((col) => {
    const leg = document.createElement("span");
    leg.style.cssText = `position:absolute;bottom:0;left:${col * PX}px;width:${PX}px;height:${LEG}px;background:${color}`;
    body.prepend(leg); // Before the logo, so it is painted behind it.
    return leg;
  });
}

/**
 * Throws a copy of a logo off the top of its word. It jumps, falls to the bottom of the window, bounces,
 * lands on its feet, walks for a few seconds and vanishes. With reduced motion it only fades in and out where it is.
 */
export function dropLogo(img: HTMLImageElement, word: HTMLElement, legColor = "var(--foreground)") {
  const { width, height } = img; // Its laid-out size, without any transform.
  const box = word.getBoundingClientRect();
  const left = box.left + (box.width - width) / 2;
  const top = box.top + 4 - height; // Where it stands on the word. See logo-pop.tsx.

  const copy = document.createElement("div");
  copy.setAttribute("aria-hidden", "true");
  copy.style.cssText = `position:fixed;z-index:50;pointer-events:none;left:${left}px;top:${top}px;width:${width}px;height:${height + LEG}px`;
  const logo = img.cloneNode() as HTMLImageElement;
  logo.className = "";
  logo.style.cssText = `position:relative;display:block;max-width:none;width:${width}px;height:${height}px`;
  copy.append(logo);
  document.body.append(copy);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const fade = copy.animate({ opacity: [0, 1, 1, 0] }, { duration: 2000 });
    fade.onfinish = () => copy.remove();
    return;
  }

  const legs = addLegs(copy, width, legColor);
  const floor = Math.max(window.innerHeight - height - LEG - top, 0);
  const fall = floor + JUMP_PX;

  // Each step is how high it is, when it gets there, and how it moves on from there.
  const steps = [{ y: 0, at: 0, easing: RISE }];
  let at = airtime(JUMP_PX);
  steps.push({ y: -JUMP_PX, at, easing: FALL });
  at += airtime(fall);
  steps.push({ y: floor, at, easing: RISE });
  for (const share of BOUNCES) {
    const bounce = fall * share;
    at += airtime(bounce);
    steps.push({ y: floor - bounce, at, easing: FALL });
    at += airtime(bounce);
    steps.push({ y: floor, at, easing: RISE });
  }

  copy.animate(
    steps.map(({ y, at: time, easing }) => ({ translate: `0 ${y}px`, offset: time / at, easing })),
    { duration: at, fill: "forwards" },
  );

  // Drifts towards the middle of the window, so it never leaves the side, and turns over once on the way.
  const side = left + width / 2 < window.innerWidth / 2 ? 1 : -1;
  const drift = side * (20 + Math.random() * 60);
  copy.animate(
    { transform: ["none", `translateX(${drift}px) rotate(${side * 360}deg)`] },
    { duration: at, easing: "cubic-bezier(0.2, 0.5, 0.5, 1)", fill: "forwards" },
  );

  // Then walks towards the side with more room, so it is still in view when it vanishes.
  const way = left + drift + width / 2 < window.innerWidth / 2 ? 1 : -1;
  const delay = at + REST_MS;
  const duration = WALK_MS + FADE_MS;
  const goal = drift + (way * WALK_SPEED * duration) / 1000;
  copy.animate(
    { transform: [`translateX(${drift}px)`, `translateX(${goal}px)`] },
    { delay, duration, fill: "forwards" },
  );
  const fade = copy.animate(
    { opacity: [1, 0], filter: ["blur(0)", "blur(6px)"] },
    { delay: delay + WALK_MS, duration: FADE_MS, easing: "ease-in", fill: "forwards" },
  );
  fade.onfinish = () => copy.remove();

  legs.forEach((leg, i) =>
    leg.animate(
      { translate: ["0 0", `0 ${-PX}px`, "0 0", "0 0"] },
      { delay: delay + (i * STEP_MS) / 2, duration: STEP_MS, iterations: Infinity },
    ),
  );
  logo.animate(
    { translate: ["0 0", "0 -1px", "0 0"] },
    { delay, duration: STEP_MS / 2, iterations: Infinity },
  );
}
