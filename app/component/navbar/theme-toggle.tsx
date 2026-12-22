"use client";

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage can be blocked; the theme still applies for this visit.
  }
}

// Both icons share the slot; the outgoing one turns away as the other turns in.
const icon =
  "origin-center transition-[opacity,rotate,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity";

export default function ThemeToggle() {
  return (
    <button
      type="button"
      aria-label="Switch theme"
      onClick={toggleTheme}
      className="-mr-2.5 grid size-10 cursor-pointer touch-manipulation place-items-center rounded-full transition-[scale] duration-150 ease-out motion-safe:active:scale-90"
    >
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="size-5 fill-none stroke-current stroke-[1.6]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g className={`${icon} scale-50 rotate-90 opacity-0 dark:scale-100 dark:rotate-0 dark:opacity-100`}>
          <circle cx="10" cy="10" r="3.5" />
          <path d="M10 1v2M10 17v2M1 10h2M17 10h2M3.6 3.6 5 5M15 15l1.4 1.4M3.6 16.4 5 15M15 5l1.4-1.4" />
        </g>
        <path
          className={`${icon} dark:scale-50 dark:-rotate-90 dark:opacity-0`}
          d="M17 11.5A7.2 7.2 0 1 1 8.5 3 5.7 5.7 0 0 0 17 11.5Z"
        />
      </svg>
    </button>
  );
}
