import * as motion from "motion/react-client";
import { site } from "../../content";
import DitherHands from "./dither-hands";
import LogoPop from "./logo-pop";
import LogoWord from "./logo-word";

const links = [
  { label: "GitHub", href: site.githubUrl, external: true },
  { label: "Resume", href: site.resumeUrl, external: true },
  { label: "Email", href: `mailto:${site.email}`, external: false },
];

// A one-time entrance on page load: each block fades up out of a slight blur, one after another.
const enter = (delay = 0, from: { y?: number; scale?: number } = { y: 12 }) => ({
  initial: { opacity: 0, filter: "blur(3px)", ...from },
  animate: { opacity: 1, filter: "blur(0px)", y: 0, scale: 1, transitionEnd: { filter: "none" } },
  transition: { duration: 0.9, ease: [0.19, 1, 0.22, 1] as const, delay },
});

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
      <motion.div {...enter(0, { scale: 0.985 })} className="relative aspect-[960/273] w-full overflow-hidden bg-surface">
        <DitherHands />
      </motion.div>

      <motion.h1 {...enter(0.12)} className="mt-8 text-2xl leading-tight font-semibold sm:mt-10 sm:text-3xl">
        {site.name}
      </motion.h1>

      <div className="mt-3 max-w-[84ch] space-y-5 font-secondary text-pretty leading-normal font-normal sm:mt-4">
        <motion.p {...enter(0.2)}>{site.headline}</motion.p>
        <motion.p {...enter(0.28)}>{site.intro}</motion.p>
        {site.about.map((paragraph, i) => (
          <motion.p key={paragraph} {...enter(0.36 + i * 0.08)}>
            {withLinks(paragraph)}
          </motion.p>
        ))}
      </div>

      <motion.p {...enter(0.52)} className="mt-8 font-secondary font-normal text-muted">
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
      </motion.p>
    </section>
  );
}
