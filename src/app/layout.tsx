import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { INTRO_CHECK } from "@/components/intro-check";
import "./globals.css";

const newsreader = localFont({ src: "../fonts/newsreader.woff2", weight: "200 800", variable: "--font-newsreader" });
const hanken = localFont({ src: "../fonts/hanken-grotesk.woff2", weight: "100 900", variable: "--font-hanken" });

const title = "Feedback-to-Fix";
const description = "Turn customer reviews into a ranked list of problems, backed by real quotes.";

export const metadata: Metadata = {
  metadataBase: new URL("https://feedback-to-fix.vercel.app"),
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#24272b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${newsreader.variable} ${hanken.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: INTRO_CHECK }} /></head>
      <body className="min-h-svh bg-coal font-sans text-pale antialiased">{children}</body>
    </html>
  );
}
