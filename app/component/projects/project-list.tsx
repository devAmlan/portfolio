"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { projects, type Project } from "../../content";
import { openFile, type OpenFile } from "./file-animation";

function Print({ image, sizes }: { image?: string; sizes: string }) {
  if (!image) return null;
  return <Image src={image} alt="" fill sizes={sizes} className="object-cover object-top" />;
}

// The front of a project folder. The mask cuts the thumb notch; the ring and inset shadows light its edges.
const EDGE = "color-mix(in srgb, var(--foreground) 14%, transparent)";
const sleeve: CSSProperties = {
  background: [
    `radial-gradient(circle at 50% 0, transparent 26px, ${EDGE} 26.5px 27px, transparent 27.5px)`,
    "linear-gradient(color-mix(in srgb, var(--foreground) 5%, transparent), transparent 55%)",
    "var(--surface)",
  ].join(", "),
  boxShadow: `inset 0 1px ${EDGE}, inset 0 0 0 1px color-mix(in srgb, var(--foreground) 6%, transparent)`,
  maskImage: "radial-gradient(circle at 50% 0, transparent 25.5px, black 26.5px)",
};

const CARD_SIZES = "(min-width: 640px) 420px, 90vw";

function ProjectCard({
  project: { title, description, stack, year, color, image },
  onOpen,
}: {
  project: Project;
  onOpen: (print: HTMLElement) => void;
}) {
  const print = useRef<HTMLDivElement>(null);

  return (
    // The whole card is clickable; the button in the heading is what keyboards and screen readers use.
    <article
      onClick={() => print.current && onOpen(print.current)}
      className="group flex h-full cursor-pointer touch-manipulation flex-col transition-[scale] duration-150 ease-out motion-safe:active:scale-[0.985]"
    >
      {/* The print: sits behind the sleeve and slides up out of it. */}
      <div
        ref={print}
        className="relative mx-5 aspect-[8/5] translate-y-4 overflow-hidden transition-transform duration-300 ease-out group-hover:translate-y-0 group-has-focus-visible:translate-y-0 motion-reduce:transition-none sm:mx-7"
        style={{ backgroundColor: color }}
      >
        <Print image={image} sizes={CARD_SIZES} />
      </div>

      {/* The sleeve. The shadow sits on a wrapper because the mask would cut it off. */}
      <div className="relative -mt-8 flex flex-1 flex-col drop-shadow-[0_-2px_7px_rgb(0_0_0/0.28)]">
        <div style={sleeve} className="flex flex-1 flex-col rounded-t-[4px] rounded-b-[12px] px-5 pt-11 pb-5 sm:px-7 sm:pb-6">
          <h3 className="text-xl leading-tight font-semibold">
            <button type="button" aria-haspopup="dialog" className="cursor-pointer text-left">
              {title}
            </button>
          </h3>
          <p className="mt-1.5 mb-7 font-secondary text-sm leading-normal font-normal text-pretty text-muted">
            {description}
          </p>
          <p className="mt-auto flex justify-between gap-4 border-t border-foreground/10 pt-4 font-secondary text-xs font-normal text-muted">
            <span>{stack}</span>
            <span className="tabular-nums">{year}</span>
          </p>
        </div>
      </div>
    </article>
  );
}

export default function ProjectList() {
  const [active, setActive] = useState<Project | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useRef<OpenFile | null>(null);
  const busy = useRef(false);

  async function open(project: Project, print: HTMLElement) {
    if (busy.current) return;
    busy.current = true;
    file.current = await openFile(print, () => {
      flushSync(() => setActive(project));
      return dialog.current!;
    });
  }

  function handleClosed() {
    file.current?.dispose();
    file.current = null;
    busy.current = false;
    setActive(null);
  }

  async function close() {
    await file.current?.close();
    dialog.current?.close();
  }

  function handleCancel(event: SyntheticEvent) {
    event.preventDefault();
    close();
  }

  return (
    <>
      <ul className="mt-8 grid gap-x-8 gap-y-12 sm:mt-10 sm:grid-cols-2 sm:gap-y-16">
        {projects.map((project) => (
          <li key={project.title}>
            <ProjectCard project={project} onOpen={(print) => open(project, print)} />
          </li>
        ))}
      </ul>

      {active && (
        <dialog
          ref={dialog}
          aria-labelledby="open-project-title"
          onCancel={handleCancel}
          onClose={handleClosed}
          className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent text-foreground backdrop:bg-transparent"
        >
          <div data-file="scrim" className="absolute inset-0 bg-black/60" />

          {/* The page inside the file. It is full size throughout and clipped to the file's shape. */}
          <div data-file="page" className="absolute inset-0 overflow-y-auto overscroll-contain bg-surface">
            <div data-file="content" className="mx-auto max-w-[1008px] px-6 pt-6 pb-16 sm:pt-12 sm:pb-24">
              <button
                type="button"
                onClick={close}
                className="-ml-2 flex min-h-11 cursor-pointer touch-manipulation items-center gap-2 px-2 font-secondary font-normal text-muted transition-colors hover:text-foreground"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  className="size-4 fill-none stroke-current stroke-[1.6]"
                  strokeLinecap="round"
                >
                  <path d="m4 4 12 12M16 4 4 16" />
                </svg>
                Close
              </button>

              <h2
                id="open-project-title"
                className="mt-8 text-4xl leading-tight font-semibold text-balance sm:mt-12 sm:text-5xl"
              >
                {active.title}
              </h2>
              <p className="mt-4 max-w-[60ch] font-secondary text-base leading-normal font-normal sm:text-lg">
                {active.description}
              </p>
              <a
                href={active.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-block py-2 font-secondary text-base font-normal text-accent-text underline decoration-1 underline-offset-[5px]"
              >
                Visit project
              </a>

              <div
                className="relative mt-10 aspect-[8/5] overflow-hidden sm:mt-14"
                style={{ backgroundColor: active.color }}
              >
                <Print image={active.image} sizes="(min-width: 1008px) 960px, 100vw" />
              </div>
              <p className="mt-5 flex justify-between gap-4 font-secondary font-normal text-muted">
                <span>{active.stack}</span>
                <span>{active.year}</span>
              </p>
            </div>
          </div>

          {/* The file's cover: a copy of the print, hinged on its left edge. */}
          <div
            data-file="cover"
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 origin-top-left perspective-[1400px]"
          >
            <div
              data-file="cover-face"
              className="relative size-full origin-left overflow-hidden backface-hidden"
              style={{ backgroundColor: active.color }}
            >
              <Print image={active.image} sizes={CARD_SIZES} />
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
