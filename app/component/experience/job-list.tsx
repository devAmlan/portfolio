"use client";

import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import { jobs, type Job } from "../../content";
import { blurInView, ONCE_IN_VIEW } from "../motion-presets";

const STAGGER = 0.14; // seconds between jobs

function JobItem({ job: { company, role, start, end, summary, color, href, icon }, delay }: { job: Job; delay: number }) {
  const dates = `${start} – ${end}`;

  return (
    <li className="group/job relative grid grid-cols-[32px_1fr] gap-x-4 pb-10 last:pb-0 sm:grid-cols-[36px_1fr] sm:gap-x-6 sm:pb-12">
      {/* The company's logo. Decorative: the name is beside it. */}
      <div aria-hidden>
        <motion.div
          {...blurInView({ delay, duration: 0.7 })}
          className="relative grid size-8 place-items-center overflow-hidden rounded-[4px] text-base leading-none font-semibold text-white sm:size-9"
          style={{ backgroundColor: color }}
        >
          {icon ? <Image src={icon} alt="" fill sizes="36px" className="object-cover" /> : company.charAt(0)}
          {/* Keeps a black or white logo from melting into the page. */}
          <span className="absolute inset-0 rounded-[inherit] inset-ring inset-ring-foreground/15" />
        </motion.div>
      </div>

      {/* The line down to the next company. */}
      <motion.span
        aria-hidden
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={ONCE_IN_VIEW}
        transition={{ duration: 1, ease: [0.645, 0.045, 0.355, 1], delay: delay + 0.25 }}
        className="absolute top-[42px] bottom-2.5 left-[15.5px] w-px origin-top bg-foreground/20 group-last/job:hidden sm:top-[46px] sm:left-[17.5px]"
      />

      <motion.div {...blurInView({ delay: delay + 0.12, duration: 0.7 })} className="min-w-0 font-inter font-normal">
        <div className="sm:flex sm:items-baseline sm:justify-between sm:gap-6">
          <h3 className="font-jakarta text-base leading-snug font-medium text-balance wrap-break-word">
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className="group/link">
                {company}
                <ArrowUpRight
                  aria-hidden
                  className="ml-1 inline-block size-4 align-[-2px] text-muted transition-[color,translate] duration-300 ease-out group-hover/link:text-accent-text motion-safe:group-hover/link:translate-x-0.5 motion-safe:group-hover/link:-translate-y-0.5"
                />
              </a>
            ) : (
              company
            )}
          </h3>
          {/* On small screens the dates move below the role. */}
          <p className="hidden shrink-0 font-mono text-xs text-muted sm:block">{dates}</p>
        </div>
        <p className="text-sm leading-normal text-muted">{role}</p>
        <p className="mt-0.5 font-mono text-xs leading-normal text-muted sm:hidden">{dates}</p>
        <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-pretty">{summary}</p>
      </motion.div>
    </li>
  );
}

export default function JobList() {
  return (
    <ol className="mt-8 sm:mt-10">
      {jobs.map((job, i) => (
        <JobItem key={`${job.company} ${job.start}`} job={job} delay={i * STAGGER} />
      ))}
    </ol>
  );
}
