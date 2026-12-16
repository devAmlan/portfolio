import Link from "next/link";
import { navLinks, site } from "../../content";
import ThemeToggle from "./theme-toggle";

export default function Navbar() {
  return (
    <header className="flex items-center justify-between pt-8 sm:pt-16">
      <Link href="/" aria-label={`${site.name}, home`} className="-ml-1 p-1">
        <svg aria-hidden viewBox="0 0 34 34" className="size-8 fill-none stroke-current stroke-[3]">
          <path d="M3 31 17 3l14 28M17 14v17M9 22h16" />
        </svg>
      </Link>

      <div className="flex items-center gap-4 sm:gap-7">
        <nav aria-label="Main" className="flex gap-4 text-sm text-muted sm:gap-7 sm:text-base">
          {navLinks.map(({ label, href }) => (
            <a key={href} href={href} className="py-2 transition-colors hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
