import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const display = Space_Grotesk({ variable: "--font-display", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Reel Estate — See the building before you sign",
  description: "What Dubai residents really show about buildings and areas, from public videos.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#faf8f5" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${display.variable} antialiased min-h-screen`}>
        {children}
        <footer className="mx-auto max-w-5xl px-5 pb-28 pt-10 text-center text-xs text-muted">
          Based on public resident videos. Not an official rating. Always visit before you sign.
        </footer>
      </body>
    </html>
  );
}
