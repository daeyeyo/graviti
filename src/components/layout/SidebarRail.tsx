"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Grid2x2,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Settings,
  Sparkles,
} from "lucide-react";
import { useGravitiStore } from "@/lib/store";

interface NavItem {
  href: string;
  label: string;
  icon: typeof Radio;
  badge?: string;
}

const PRIMARY_NAV: NavItem[] = [
  { href: "/live", label: "Live", icon: Radio },
  { href: "/objekts", label: "Objekts", icon: Layers, badge: "P2" },
  { href: "/gravity", label: "Gravity", icon: Sparkles, badge: "P3" },
];

const UPCOMING_MODULES = [
  { label: "Grid", icon: Grid2x2, phase: "Soon" },
  { label: "Activity", icon: Activity, phase: "Soon" },
];

export function SidebarRail() {
  const pathname = usePathname();
  const hasHydrated = useGravitiStore((s) => s.hasHydrated);
  const collapsed = useGravitiStore((s) => s.settings.sidebarCollapsed);
  const activeStream = useGravitiStore((s) => s.activeStream);
  const toggleSidebar = useGravitiStore((s) => s.toggleSidebar);
  const openAuthModal = useGravitiStore((s) => s.openAuthModal);

  const isCollapsed = hasHydrated ? collapsed : false;

  return (
    <aside
      aria-label="Primary Navigation"
      className={`flex shrink-0 flex-col border-r border-white/[0.08] bg-[#09090b] transition-[width] duration-200 ease-out ${
        isCollapsed ? "w-16" : "w-56"
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-3.5">
        <Link
          href="/live"
          className="flex items-center gap-2.5 overflow-hidden rounded-lg focus:outline-none"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/15 text-violet-400">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="8.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeDasharray="4 2.5"
              />
              <circle cx="12" cy="12" r="3.2" fill="currentColor" />
              <circle cx="18.2" cy="7.2" r="1.5" fill="#c4b5fd" />
            </svg>
          </div>
          {!isCollapsed && (
            <div className="flex items-center gap-2 truncate">
              <span className="text-sm font-semibold tracking-tight text-zinc-100">
                Graviti
              </span>
              <span className="rounded border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-violet-300">
                MVP
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* Primary Modules */}
      <nav className="flex-1 space-y-1 p-2.5">
        {!isCollapsed && (
          <p className="px-2 pb-1.5 pt-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Modules
          </p>
        )}

        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const showLiveIndicator = item.href === "/live" && Boolean(activeStream);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={`group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "border border-violet-500/25 bg-violet-500/12 text-zinc-50"
                  : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
              } ${isCollapsed ? "justify-center px-0" : ""}`}
            >
              <div className="relative flex shrink-0 items-center justify-center">
                <Icon
                  className={`h-4 w-4 ${
                    isActive
                      ? "text-violet-400"
                      : "text-zinc-400 group-hover:text-zinc-200"
                  }`}
                />
                {showLiveIndicator && (
                  <span className="animate-live-dot absolute -right-1 -top-1 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#09090b]" />
                )}
              </div>

              {!isCollapsed && (
                <>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge && (
                    <span className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </Link>
          );
        })}

        {/* Future Modular Roadmap */}
        {!isCollapsed && (
          <div className="pt-4">
            <div className="mb-2 border-t border-white/[0.06]" />
            <p className="px-2 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              Roadmap
            </p>
            {UPCOMING_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.label}
                  className="flex cursor-default items-center gap-3 rounded-lg px-2.5 py-1.5 text-xs text-zinc-600"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="flex-1 truncate">{mod.label}</span>
                  <span className="text-[10px] text-zinc-700">{mod.phase}</span>
                </div>
              );
            })}
          </div>
        )}
      </nav>

      {/* Bottom Controls */}
      <div className="space-y-1 border-t border-white/[0.08] p-2.5">
        <button
          type="button"
          onClick={() => openAuthModal("preferences")}
          title={isCollapsed ? "Settings & Auth" : undefined}
          className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-200 ${
            isCollapsed ? "justify-center px-0" : ""
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Settings</span>}
        </button>

        <button
          type="button"
          onClick={toggleSidebar}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-500 transition-colors hover:bg-white/[0.04] hover:text-zinc-300 ${
            isCollapsed ? "justify-center px-0" : ""
          }`}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 shrink-0" />
              <span>Collapse Rail</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
