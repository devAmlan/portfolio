import type { Metadata } from "next";
import { Corben } from "next/font/google";
import { site } from "./content";
import "./index.css";

const corben = Corben({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-corben",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${site.name} | ${site.role}`,
  description: site.intro,
};

// Dark is the default. Runs before first paint so a saved light theme never flashes.
const themeScript = `try {
  if (localStorage.getItem("theme") === "light") document.documentElement.dataset.theme = "light";
} catch (e) {}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" className={corben.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
