import type { Metadata } from "next";
import { Cormorant_Garamond, IBM_Plex_Sans, Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import MotionSettings from "./component/motion-settings";
import { site } from "./content";
import "./index.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-plex",
  display: "swap",
});

// The experience section's own set: company names, text, dates.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter-sans", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const fonts = [cormorant, plex, jakarta, inter, jetbrains].map((font) => font.variable).join(" ");

export const metadata: Metadata = {
  title: `${site.name} | ${site.role}`,
  description: site.intro,
};

// Dark is the default. Runs before first paint so a saved light theme never flashes.
const themeScript = `try {
  if (localStorage.getItem("theme") === "light") document.documentElement.dataset.theme = "light";
} catch (e) {}`;

// Entrances start hidden in the HTML, so without JavaScript they have to be shown.
const noScriptStyle = `[style*="opacity:0"], [style*="scaleY(0)"] {
  opacity: 1 !important;
  filter: none !important;
  transform: none !important;
}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" data-scroll-behavior="smooth" className={fonts} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <noscript>
          <style dangerouslySetInnerHTML={{ __html: noScriptStyle }} />
        </noscript>
      </head>
      <body>
        <MotionSettings>{children}</MotionSettings>
      </body>
    </html>
  );
}
