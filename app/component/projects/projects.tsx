import { site } from "../../content";
import ProjectList from "./project-list";

export default function Projects() {
  return (
    <section id="work" aria-labelledby="projects-heading" className="scroll-mt-8 pb-24 sm:pb-32">
      <div className="flex items-baseline justify-between gap-6">
        <h2
          id="projects-heading"
          className="text-2xl leading-tight font-semibold sm:text-3xl"
        >
          Projects
        </h2>
        <a
          href={site.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-secondary font-normal text-muted underline decoration-1 underline-offset-[5px] transition-colors hover:text-foreground"
        >
          More on GitHub
        </a>
      </div>

      <ProjectList />
    </section>
  );
}
