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
        <nav aria-label="Main" className="flex gap-4 font-secondary text-sm font-normal text-muted sm:gap-7">
          {navLinks.map(({ label, href }) => (
            <a key={href} href={href} className="group py-2 transition-colors hover:text-foreground">
              <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-[length:100%_1px] motion-reduce:transition-none">
                {label}
              </span>
            </a>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
