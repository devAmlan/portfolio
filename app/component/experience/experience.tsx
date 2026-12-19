import JobList from "./job-list";

export default function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-heading" className="scroll-mt-8 pb-24 sm:pb-32">
      <h2 id="experience-heading" className="text-2xl leading-tight font-semibold sm:text-3xl">
        Experience
      </h2>

      <JobList />
    </section>
  );
}
