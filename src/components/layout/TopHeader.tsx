"use client";

import { usePathname } from "next/navigation";
import { KeyRound, Plus, Radio } from "lucide-react";
import { useGravitiStore } from "@/lib/store";

const ROUTE_META: Record<string, { title: string; subtitle: string }> = {
  "/live": {
    title: "Idol Live Theater",
    subtitle: "Adaptive HLS Playback & Stream Recorder",
  },
  "/objekts": {
    title: "Objekts Binder",
    subtitle: "Digital Photocard Collection Explorer",
  },
  "/gravity": {
    title: "Gravity Voting",
    subtitle: "Phase 3 Module",
  },
};

export function TopHeader() {
  const pathname = usePathname();
  const hasHydrated = useGravitiStore((s) => s.hasHydrated);
  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const activeStream = useGravitiStore((s) => s.activeStream);
  const openAuthModal = useGravitiStore((s) => s.openAuthModal);

  const meta = ROUTE_META[pathname] ?? {
    title: "Graviti",
    subtitle: "COSMO Open Client",
  };

  const hasToken = hasHydrated && bearerToken.length > 0;

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#09090b]/90 px-4 backdrop-blur-md lg:px-6">
      {/* Left Title & Context */}
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-100 sm:text-base">
          {meta.title}
        </h1>
        <span className="hidden rounded-md border border-white/[0.08] bg-[#121215] px-2 py-0.5 text-[11px] font-medium text-zinc-400 sm:inline-flex">
          {meta.subtitle}
        </span>
      </div>

      {/* Right Status & Quick Actions */}
      <div className="flex items-center gap-2.5">
        {activeStream && (
          <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-[#121215] px-2.5 py-1 text-xs text-zinc-300 md:flex">
            <Radio className="h-3.5 w-3.5 text-emerald-400" />
            <span className="max-w-[180px] truncate">{activeStream.title}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => openAuthModal("stream")}
          className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#121215] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.16] hover:bg-[#18181c] hover:text-white sm:inline-flex"
        >
          <Plus className="h-3.5 w-3.5 text-violet-400" />
          <span>Custom Stream</span>
        </button>

        <button
          type="button"
          onClick={() => openAuthModal("token")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            hasToken
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15"
              : "border-violet-500/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              hasToken ? "bg-emerald-400" : "bg-violet-400"
            }`}
          />
          <KeyRound className="h-3.5 w-3.5" />
          <span>{hasToken ? "Token Active" : "Connect COSMO"}</span>
        </button>
      </div>
    </header>
  );
}
