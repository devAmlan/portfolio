import { site } from "../../content";

function ArrowIcon() {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className="size-2.5 fill-none stroke-current stroke-2">
      <path d="M2 10 10 2M3 2h7v7" />
    </svg>
  );
}

const buttonClass = "flex h-[54px] items-center gap-3.5 rounded-full border px-5";

export default function Hero() {
  return (
    <section className="pt-14 pb-24 sm:pt-16 sm:pb-32">
      <div className="flex items-center gap-4">
        <div
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-[20px] bg-linear-to-br from-[#f3a6a0] to-[#a99af0] text-2xl text-[#171717]"
        >
          {site.name.charAt(0)}
        </div>
        <div>
          <h1 className="text-xl">{site.name}</h1>
          <p className="mt-0.5 text-muted">{site.role}</p>
        </div>
      </div>

      <div className="mt-8 max-w-[42rem] text-[17px] leading-relaxed">
        <p>{site.headline}</p>
        <p className="mt-4 text-muted">{site.intro}</p>
        <p className="mt-2 text-muted">
          You can see what I&rsquo;m working on over on{" "}
          <a
            href={site.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent-text underline decoration-1 underline-offset-[6px] hover:decoration-2"
          >
            GitHub
          </a>
          .
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-4">
        <a
          href={`mailto:${site.email}`}
          className={`${buttonClass} border-accent bg-accent text-[#171717] transition-opacity hover:opacity-90`}
        >
          Get in touch
          <ArrowIcon />
        </a>
        <a
          href={site.resumeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${buttonClass} border-line transition-colors hover:border-foreground`}
        >
          View resume (PDF)
          <ArrowIcon />
        </a>
      </div>
    </section>
  );
}
