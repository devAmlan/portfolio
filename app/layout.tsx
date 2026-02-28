import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "System Status: Pending",
  description: "Portfolio Update v2.0 Beta",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400&family=Playfair+Display:ital,wght@0,400;0,600;0,800;1,400&display=swap"
          rel="stylesheet"
        /> */}
      </head>
      <body>{children}</body>
    </html>
  );
}
