import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Feedback-to-Fix",
  description: "Turn customer reviews into a ranked list of problems, backed by real quotes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-page text-ink antialiased">{children}</body>
    </html>
  );
}
