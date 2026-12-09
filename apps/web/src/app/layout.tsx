import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import "./globals.css";

const norse = localFont({
  src: [
    { path: "../fonts/Norse.otf", weight: "400" },
    { path: "../fonts/NorseBold.otf", weight: "700" },
  ],
  variable: "--font-norse",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "EpicQuest", template: "%s · EpicQuest" },
  description: "Turn chores and to-dos into quests. Earn XP, level up and spend your gold.",
  applicationName: "EpicQuest",
};

export const viewport: Viewport = {
  themeColor: "#110b26",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={norse.variable}>
      <body className="min-h-dvh font-sans text-ink-50 antialiased">
        {children}
        <Toaster theme="dark" position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
