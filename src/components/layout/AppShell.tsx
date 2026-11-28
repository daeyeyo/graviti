"use client";

import type { ReactNode } from "react";
import { AuthModal } from "@/components/layout/AuthModal";
import { SidebarRail } from "@/components/layout/SidebarRail";
import { TopHeader } from "@/components/layout/TopHeader";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#09090b] text-zinc-100">
      <SidebarRail />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader />
        <main className="flex-1 overflow-x-hidden p-4 lg:p-6">{children}</main>
      </div>
      <AuthModal />
    </div>
  );
}
