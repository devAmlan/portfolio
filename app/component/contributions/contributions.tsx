import { site } from "../../content";
import { getContributions } from "./get-contributions";
import Heatmap from "./heatmap";

const user = new URL(site.githubUrl).pathname.split("/")[1];

export default async function Contributions() {
  const days = await getContributions(user);
  if (!days.length) return null;

  return (
    <section aria-labelledby="contributions-heading" className="pb-24 sm:pb-32">
      <div className="flex items-baseline justify-between gap-6">
        <h2 id="contributions-heading" className="text-2xl leading-tight font-semibold sm:text-3xl">
          Contributions
        </h2>
        <a
          href={site.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-secondary font-normal text-muted underline decoration-1 underline-offset-[5px] transition-colors hover:text-foreground"
        >
          @{user}
        </a>
      </div>

      <Heatmap days={days} />
    </section>
  );
}
