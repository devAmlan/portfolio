import { ArrowUp, ArrowUpRight } from "lucide-react";
import { site } from "../../content";
import CopyEmail from "./copy-email";
import PixelCrew from "./pixel-crew";
// import PixelOffice from "./pixel-office"; // Parked for reuse elsewhere; see the end of the footer.

const links = [
  { label: "GitHub", href: site.githubUrl, external: true },
  { label: "Resume", href: site.resumeUrl, external: true },
];

const linkClass =
  "underline decoration-1 underline-offset-[5px] transition-colors hover:text-foreground";

export default function Footer() {
  return (
    // Full width so the parked office can span the window; the rest keeps the page's column.
    <footer>
      <div className="mx-auto max-w-[1008px] px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-3 font-secondary font-normal">
          <a
            href={`mailto:${site.email}`}
            className="group inline-flex items-baseline gap-2 font-primary text-xl font-semibold"
          >
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-300 ease-out group-hover:bg-[length:100%_1px]">
              {site.email}
            </span>
            <ArrowUpRight
              aria-hidden
              className="size-[0.85em] shrink-0 self-center text-accent-text transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </a>
          <p className="flex gap-6 text-sm text-muted">
            <CopyEmail email={site.email} className="transition-[color,scale] hover:text-foreground" />
            {links.map(({ label, href, external }) => (
              <a
                key={label}
                href={href}
                {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                className={linkClass}
              >
                {label}
              </a>
            ))}
          </p>
        </div>

        {/* The stickers walk along the line below. */}
        <div className="mt-6">
          <PixelCrew />
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-foreground/10 pt-5 pb-8 font-secondary text-xs font-normal text-muted">
          <p>
            © {new Date().getFullYear()} {site.name}. Built and shipped by hand.
          </p>
          <a href="#" className={`group ${linkClass}`}>
            Back to top
            <ArrowUp
              aria-hidden
              className="ml-1 inline-block size-3.5 align-[-2px] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:-translate-y-0.5"
            />
          </a>
        </div>
      </div>

      {/* Parked for reuse elsewhere: a cozy pixel office across the whole window, with a name tag over the developer.
      <div className="border-t border-foreground/10">
        <PixelOffice name={site.name} role="Developer · Writing code" />
      </div>
      */}
    </footer>
  );
}
