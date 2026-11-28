"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Copy,
  KeyRound,
  Minus,
  Plus,
  Radio,
  Square,
  X,
} from "lucide-react";
import { useGravitiStore } from "@/lib/store";
import {
  closeDesktopWindow,
  isDesktopWindowMaximized,
  isTauriRuntime,
  minimizeDesktopWindow,
  toggleMaximizeDesktopWindow,
} from "@/lib/tauriDesktop";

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
    subtitle: "Event & Grand Gravity COMO Voting",
  },
};

export function TopHeader() {
  const pathname = usePathname();
  const hasHydrated = useGravitiStore((s) => s.hasHydrated);
  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const activeStream = useGravitiStore((s) => s.activeStream);
  const openAuthModal = useGravitiStore((s) => s.openAuthModal);

  const [isTauri, setIsTauri] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const tauri = isTauriRuntime();
    setIsTauri(tauri);
    if (tauri) {
      void isDesktopWindowMaximized().then(setIsMaximized);
    }
  }, []);

  const meta = ROUTE_META[pathname] ?? {
    title: "Graviti",
    subtitle: "COSMO Open Client",
  };

  const hasToken = hasHydrated && bearerToken.length > 0;

  const handleToggleMaximize = async () => {
    const next = await toggleMaximizeDesktopWindow();
    setIsMaximized(next);
  };

  return (
    <header
      data-tauri-drag-region={isTauri ? "" : undefined}
      className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#09090b]/90 px-4 backdrop-blur-md lg:px-6"
    >
      {/* Left Title & Context */}
      <div
        data-tauri-drag-region={isTauri ? "" : undefined}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-100 sm:text-base">
          {meta.title}
        </h1>
        <span className="hidden rounded-md border border-white/[0.08] bg-[#121215] px-2 py-0.5 text-[11px] font-medium text-zinc-400 sm:inline-flex">
          {meta.subtitle}
        </span>
      </div>

      {/* Right Status, Quick Actions & Desktop Window Controls */}
      <div className="flex shrink-0 items-center gap-2">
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

        {isTauri && (
          <div className="ml-1 flex items-center gap-1 border-l border-white/[0.08] pl-2.5">
            <button
              type="button"
              onClick={() => void minimizeDesktopWindow()}
              aria-label="Minimize window"
              title="Minimize"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-zinc-100"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleToggleMaximize()}
              aria-label={isMaximized ? "Restore window" : "Maximize window"}
              title={isMaximized ? "Restore" : "Maximize"}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-zinc-100"
            >
              {isMaximized ? (
                <Copy className="h-3 w-3" />
              ) : (
                <Square className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void closeDesktopWindow()}
              aria-label="Close window"
              title="Close"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-red-500/20 hover:text-red-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
