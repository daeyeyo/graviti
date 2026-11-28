import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Graviti — Open COSMO Client",
  description:
    "Modular open-source desktop & web client for the COSMO (Modhaus) ecosystem: Idol Live Theater, Stream Recorder, Objekts Binder, and Gravity Voting.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#09090b] text-zinc-100 antialiased selection:bg-violet-500/30 selection:text-violet-100">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
