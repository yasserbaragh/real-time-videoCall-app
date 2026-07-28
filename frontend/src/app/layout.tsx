import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RealTime Call",
  description: "Discord-style group video/audio calls",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-900 text-white min-h-screen">{children}</body>
    </html>
  );
}
