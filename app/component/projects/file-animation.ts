/**
 * Opens a project like a file taken from its folder:
 *   1. the print lifts clear of the sleeve (on the card itself, so the sleeve still covers it)
 *   2. it moves to the centre of the screen
 *   3. its cover swings open on the left edge
 *   4. the page inside grows to fill the screen, then its content fades in
 * Closing plays 4 to 1 backwards from wherever the animation is.
 */

const LIFT_MS = 240;
const LIFT_PX = 40; // the sleeve overlaps the print by 32px
const TOTAL_MS = 900;
const CENTRED_AT = 0.4; // share of TOTAL_MS at which the file reaches the centre
const CLOSE_RATE = 1.6;

const MOVE = "cubic-bezier(0.25, 1, 0.5, 1)";
const GROW = "cubic-bezier(0.645, 0.045, 0.355, 1)";

type Box = { x: number; y: number; width: number; height: number };

export type OpenFile = {
  /** Plays the animation backwards. Resolves once the file is back at the folder. */
  close: () => Promise<void>;
  /** Puts the page back as it was. Call after the dialog has closed. */
  dispose: () => void;
};

/** Folder, centre of the screen, full screen. */
function route(print: HTMLElement): [Box, Box, Box] {
  const from = print.getBoundingClientRect();
  const { innerWidth: vw, innerHeight: vh } = window;
  const ratio = from.width / from.height;
  const width = Math.min(vw - 32, (vh - 64) * ratio, 720);
  const height = width / ratio;
  return [
    from,
    { x: (vw - width) / 2, y: (vh - height) / 2, width, height },
    { x: 0, y: 0, width: vw, height: vh },
  ];
}

// The page and the cover follow the same route with the same timing, so they stay attached.
function along(boxes: [Box, Box, Box], toStyle: (box: Box) => Keyframe): Keyframe[] {
  const [folder, centre, full] = boxes.map(toStyle);
  return [
    { ...folder, easing: MOVE },
    { ...centre, offset: CENTRED_AT, easing: GROW },
    full,
  ];
}

function pageFrames(boxes: [Box, Box, Box]) {
  const { width: vw, height: vh } = boxes[2];
  return along(boxes, ({ x, y, width, height }) => ({
    clipPath: `inset(${y}px ${vw - x - width}px ${vh - y - height}px ${x}px)`,
  }));
}

function coverFrames(boxes: [Box, Box, Box], base: Box) {
  return along(boxes, ({ x, y, width, height }) => ({
    transform: `translate(${x}px, ${y}px) scale(${width / base.width}, ${height / base.height})`,
  }));
}

function lockScroll() {
  const { style, clientWidth } = document.documentElement;
  const scrollbar = window.innerWidth - clientWidth;
  style.overflow = "hidden";
  style.paddingRight = `${scrollbar}px`;
  return () => {
    style.overflow = "";
    style.paddingRight = "";
  };
}

function showDialog(dialog: HTMLDialogElement) {
  const unlock = lockScroll();
  dialog.showModal();
  // Left alone, browsers may focus the scrolling page instead of its close button.
  dialog.querySelector("button")?.focus({ preventScroll: true });
  return unlock;
}

export async function openFile(
  print: HTMLElement,
  renderDialog: () => HTMLDialogElement,
): Promise<OpenFile> {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const dialog = renderDialog();
    dialog.querySelector<HTMLElement>('[data-file="cover"]')!.hidden = true;
    const unlock = showDialog(dialog);
    const fade = dialog.animate({ opacity: [0, 1] }, { duration: 150, fill: "both" });
    return {
      close: async () => {
        fade.reverse();
        await fade.finished;
      },
      dispose: unlock,
    };
  }

  const lift = print.animate(
    { translate: `0 -${LIFT_PX}px` },
    { duration: LIFT_MS, easing: MOVE, fill: "forwards" },
  );
  await lift.finished;

  const dialog = renderDialog();
  const part = (name: string) => dialog.querySelector<HTMLElement>(`[data-file="${name}"]`)!;
  const unlock = showDialog(dialog);

  const boxes = route(print);
  const base = boxes[0];
  const cover = part("cover");
  cover.style.width = `${base.width}px`;
  cover.style.height = `${base.height}px`;
  print.style.visibility = "hidden";

  // Every animation is padded to TOTAL_MS so they stay in step when played backwards.
  const play = (
    el: HTMLElement,
    frames: Keyframe[],
    { delay = 0, duration = TOTAL_MS, easing = "linear" } = {},
  ) =>
    el.animate(frames, {
      delay,
      duration,
      easing,
      endDelay: TOTAL_MS - delay - duration,
      fill: "both",
    });

  const page = play(part("page"), pageFrames(boxes));
  const coverMove = play(cover, coverFrames(boxes, base));
  const animations = [
    page,
    coverMove,
    play(part("scrim"), [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }),
    play(part("cover-face"), [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-100deg)" }], {
      delay: 240,
      duration: 420,
      easing: GROW,
    }),
    play(part("content"), [{ opacity: 0 }, { opacity: 1 }], { delay: 640, duration: 260 }),
  ];

  let closing: Promise<void> | undefined;

  async function playBackwards() {
    // The window may have been resized since opening, so aim for where the folder is now.
    const now = route(print);
    (page.effect as KeyframeEffect).setKeyframes(pageFrames(now));
    (coverMove.effect as KeyframeEffect).setKeyframes(coverFrames(now, base));
    for (const animation of animations) {
      animation.updatePlaybackRate(-CLOSE_RATE);
      animation.play();
    }
    await Promise.all(animations.map((animation) => animation.finished));
    print.style.visibility = "";
  }

  return {
    close: () => (closing ??= playBackwards()),
    dispose: () => {
      unlock();
      print.style.visibility = "";
      lift.reverse();
      lift.finished.then(() => lift.cancel());
    },
  };
}
