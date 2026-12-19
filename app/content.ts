export const site = {
  name: "Amlan",
  role: "Developer · Builder",
  headline: "I build web products that feel right to use.",
  intro:
    "I design, build and ship for the web, and I care about the small details that make a product easy to use.",
  /**
   * More about you, one paragraph each. Shown under the intro. Write links as [text](https://address),
   * and words that only show a logo as [text](logo:name), with the logo in linkLogos below.
   */
  about: [
    "I’m a frontend and full-stack engineer with 3+ years of experience in [React](logo:react), [Next.js](logo:nextjs), [TypeScript](logo:typescript) and [Node.js](logo:nodejs). Most of my work has been on real-time systems, performance and AI-powered products.",
    "Right now I build the frontend of a learning platform at [CCC Digital India](logo:work). On my own time I built [Dither UI](https://ditherui.dev), an open-source library of 100+ animated React components.",
  ],
  /**
   * Pixel logos that pop up over links in the text above on hover, by what is in the link's brackets.
   * Sizes are a whole multiple of the logo's own pixel grid, which keeps it sharp.
   */
  linkLogos: {
    "logo:react": { src: "/logos/react.svg", width: 25, height: 23, legs: "#61dafb" }, // 25 x 23, finer so its rings stay apart
    "logo:nextjs": { src: "/logos/nextjs.svg", width: 26, height: 20 }, // 13 x 10, like the footer's stickers
    "logo:typescript": { src: "/logos/typescript.svg", width: 26, height: 20 },
    "logo:nodejs": { src: "/logos/nodejs.svg", width: 26, height: 20 },
    "logo:work": { src: "/logos/work.svg", width: 30, height: 24, stays: true }, // 15 x 12, someone at a computer
    "https://ditherui.dev": { src: "/logos/dither-ui.svg", width: 16, height: 16 }, // 8 x 8
  } as Record<string, { src: string; width: number; height: number; legs?: string; stays?: boolean }>,
  githubUrl: "https://github.com/devAmlan",
  // TODO: replace with your public email address
  email: "hello@example.com",
  resumeUrl: "https://drive.google.com/file/d/1Vj28xBpoHzHUnbEbZMsDqGMmgLNxVv9y/view",
};

export const navLinks = [
  { label: "Work", href: "#work" },
  { label: "Experience", href: "#experience" },
  { label: "Contact", href: "#contact" },
];

export type Project = {
  title: string;
  description: string;
  stack: string;
  year: string;
  href: string;
  /** Fills the print until there is an image. */
  color: string;
  /** Path under public/, e.g. "/projects/name.png". Landscape, 8:5 works best. */
  image?: string;
};

// TODO: replace these placeholders with real projects
export const projects: Project[] = [
  {
    title: "Project one",
    description: "What it does and who it is for, in a sentence.",
    stack: "Next.js, Postgres",
    year: "2026",
    href: site.githubUrl,
    color: "#2f5d7c",
  },
  {
    title: "Project two",
    description: "What it does and who it is for, in a sentence.",
    stack: "React, Node",
    year: "2026",
    href: site.githubUrl,
    color: "#c9673d",
  },
  {
    title: "Project three",
    description: "What it does and who it is for, in a sentence.",
    stack: "TypeScript",
    year: "2025",
    href: site.githubUrl,
    color: "#66764a",
  },
  {
    title: "Project four",
    description: "What it does and who it is for, in a sentence.",
    stack: "React Native",
    year: "2025",
    href: site.githubUrl,
    color: "#8c5a6e",
  },
];

export type Job = {
  company: string;
  role: string;
  /** Shown as written, e.g. "2023" or "Mar 2023". */
  start: string;
  end: string;
  /** The whole job in a sentence or two. */
  summary: string;
  /** The company's tile. Its initial is set in white, so keep it fairly dark. */
  color: string;
  /** The company's site, if you want its name to link there. */
  href?: string;
  /** Square icon under public/, e.g. "/companies/name.svg" or ".png". Shows the company's initial until set. */
  icon?: string;
};

// Newest first. Keep in step with the resume.
export const jobs: Job[] = [
  {
    company: "CCC Digital India",
    role: "Frontend / Full-Stack Engineer",
    start: "Sept 2024",
    end: "Present",
    summary: "Work on the frontend of a student-facing LMS with AI features, and built a resume builder.",
    color: "#2f5d7c",
    href: "https://cccsnv.com/",
    icon: "/companies/ccc.png",
  },
  {
    company: "Dreamsync",
    role: "Frontend / Full-Stack Developer",
    start: "Jan 2024",
    end: "Sept 2024",
    summary: "Built the audio preview player and real-time updates for a multilingual AI dubbing product.",
    color: "#a64b26",
  },
  {
    company: "Toddle",
    role: "Frontend Intern",
    start: "July 2022",
    end: "June 2023",
    summary: "Worked on class announcements and scheduling, and helped standardize design components across products.",
    color: "#5c6b42",
    href: "https://www.toddleapp.com/",
    icon: "/companies/toddle.png",
  },
];
