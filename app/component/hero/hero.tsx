import { site } from "../../content";
import LogoPop from "./logo-pop";
import LogoWord from "./logo-word";

const links = [
  { label: "GitHub", href: site.githubUrl, external: true },
  { label: "Resume", href: site.resumeUrl, external: true },
  { label: "Email", href: `mailto:${site.email}`, external: false },
];

// A one-time entrance on page load: each block fades up out of a slight blur, one after another.
// @starting-style runs it on first paint, before JavaScript; browsers without it show the content as is.
const enter =
  "transition-[opacity,translate,filter] duration-[900ms] ease-[cubic-bezier(0.19,1,0.22,1)] starting:opacity-0 motion-safe:starting:translate-y-3 motion-safe:starting:blur-[3px]";

const underline = "underline decoration-1 underline-offset-[5px] transition-colors";

const inText = `${underline} decoration-foreground/40 hover:decoration-foreground`;

/** Turns each [text](address) in a paragraph into a link, and each [text](logo:name) into a word with a logo. */
function withLinks(paragraph: string) {
  // Splitting on two groups gives: text, label, address, text, label, address, ..., text.
  return paragraph.split(/\[([^\]]+)\]\(([^)]+)\)/).map((part, i, parts) => {
    if (i % 3 === 2) return null;
    if (i % 3 === 0) return part;
    const href = parts[i + 1];
    const logo = site.linkLogos[href];
    if (logo && href.startsWith("logo:")) {
      return (
        <LogoWord key={i} logo={logo} className={inText}>
          {part}
        </LogoWord>
      );
    }
    return (
      <a
        key={i}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${inText} ${logo ? "group/logo relative inline-block" : ""}`}
      >
        {part}
        {logo && <LogoPop logo={logo} />}
      </a>
    );
  });
}

export default function Hero() {
  return (
    <section className="pt-12 pb-24 sm:pt-16 sm:pb-32">
      {/* Holds the space for the image animation. Put it inside, sized to fill (absolute inset-0). */}
      <div
        className={`relative aspect-[960/273] w-full overflow-hidden bg-foreground/5 ${enter} motion-safe:starting:translate-y-0 motion-safe:starting:scale-[0.985]`}
      />

      <h1 className={`mt-8 text-2xl leading-tight font-semibold delay-[120ms] sm:mt-10 sm:text-3xl ${enter}`}>
        {site.name}
      </h1>

      <div className="mt-3 max-w-[84ch] space-y-5 font-secondary text-pretty leading-normal font-normal sm:mt-4">
        <p className={`delay-[200ms] ${enter}`}>{site.headline}</p>
        <p className={`delay-[280ms] ${enter}`}>{site.intro}</p>
        {site.about.map((paragraph, i) => (
          <p key={paragraph} className={enter} style={{ transitionDelay: `${360 + i * 80}ms` }}>
            {withLinks(paragraph)}
          </p>
        ))}
      </div>

      <p className={`mt-8 font-secondary font-normal text-muted delay-[520ms] ${enter}`}>
        {links.map(({ label, href, external }, i) => (
          <span key={label}>
            {i > 0 && ", "}
            <a
              href={href}
              {...(external && { target: "_blank", rel: "noopener noreferrer" })}
              className={`${underline} hover:text-foreground`}
            >
              {label}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
}
