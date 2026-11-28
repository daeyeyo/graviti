"use client";

import { useMemo } from "react";
import { CheckCircle2, Grid2x2, Layers, Sparkles } from "lucide-react";
import { OBJEKT_CLASSES } from "@/lib/mockObjekts";
import type { Objekt } from "@/types/cosmo";

interface ObjektStatsStripProps {
  objekts: Objekt[];
  sourceLabel: string;
  isDemoData: boolean;
}

const FIRST_GRID_SLOTS = ["101", "102", "103", "104", "105", "106", "107", "108"];

const CLASS_BAR_COLORS: Record<string, string> = {
  First: "bg-violet-500",
  Special: "bg-rose-500",
  Double: "bg-sky-500",
  Premier: "bg-amber-500",
};

export function ObjektStatsStrip({
  objekts,
  sourceLabel,
  isDemoData,
}: ObjektStatsStripProps) {
  const stats = useMemo(() => {
    const total = objekts.length;
    const uniqueCollections = new Set(
      objekts.map((o) => `${o.artist}-${o.season}-${o.member}-${o.collectionNo}`)
    ).size;
    const transferableCount = objekts.filter((o) => o.transferable).length;

    const classCounts: Record<string, number> = {
      First: 0,
      Special: 0,
      Double: 0,
      Premier: 0,
    };
    for (const item of objekts) {
      classCounts[item.class] = (classCounts[item.class] ?? 0) + 1;
    }

    // Group First-class 101-108 slots by (artist, season, member) to calculate Grid completion
    const gridMap = new Map<
      string,
      { label: string; ownedSlots: Set<string> }
    >();

    for (const item of objekts) {
      if (item.class !== "First") continue;
      const numericPrefix = item.collectionNo.replace(/[^0-9]/g, "").slice(0, 3);
      if (!FIRST_GRID_SLOTS.includes(numericPrefix)) continue;

      const key = `${item.artist}|${item.season}|${item.member}`;
      const existing = gridMap.get(key) ?? {
        label: `${item.memberNo ? `${item.memberNo} ` : ""}${item.member} • ${item.season}`,
        ownedSlots: new Set<string>(),
      };
      existing.ownedSlots.add(numericPrefix);
      gridMap.set(key, existing);
    }

    const grids = Array.from(gridMap.values()).sort(
      (a, b) => b.ownedSlots.size - a.ownedSlots.size
    );
    const completedGrids = grids.filter((g) => g.ownedSlots.size >= 8).length;
    const topInProgress =
      grids.find((g) => g.ownedSlots.size < 8) ?? grids[0] ?? null;

    const totalSlotsOwned = grids.reduce((sum, g) => sum + g.ownedSlots.size, 0);
    const totalSlotsPossible = grids.length * 8;
    const overallGridPct =
      totalSlotsPossible > 0
        ? Math.round((totalSlotsOwned / totalSlotsPossible) * 100)
        : 0;

    return {
      total,
      uniqueCollections,
      transferableCount,
      classCounts,
      gridsCount: grids.length,
      completedGrids,
      topInProgress,
      overallGridPct,
    };
  }, [objekts]);

  return (
    <section className="grid gap-3 md:grid-cols-3">
      {/* Card 1: Total Owned */}
      <div className="graviti-card rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
            <Layers className="h-3.5 w-3.5 text-violet-400" />
            Total Objekts Owned
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
              isDemoData
                ? "border-violet-500/35 bg-violet-500/12 text-violet-200"
                : "border-emerald-500/35 bg-emerald-500/12 text-emerald-300"
            }`}
          >
            {sourceLabel}
          </span>
        </div>

        <div className="mt-2.5 flex items-baseline gap-2.5">
          <span className="text-2xl font-semibold tracking-tight text-zinc-50">
            {stats.total}
          </span>
          <span className="text-xs text-zinc-400">
            {stats.uniqueCollections} unique • {stats.transferableCount} transferable
          </span>
        </div>
      </div>

      {/* Card 2: Class Breakdown */}
      <div className="graviti-card rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-violet-400" />
            Class Breakdown
          </span>
          <span className="text-[11px] text-zinc-500">4 tiers</span>
        </div>

        {/* Mini proportional bar */}
        <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          {OBJEKT_CLASSES.map((cls) => {
            const count = stats.classCounts[cls] ?? 0;
            const pct = stats.total > 0 ? (count / stats.total) * 100 : 0;
            if (pct === 0) return null;
            return (
              <div
                key={cls}
                style={{ width: `${pct}%` }}
                className={CLASS_BAR_COLORS[cls] ?? "bg-violet-500"}
                title={`${cls}: ${count}`}
              />
            );
          })}
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
          {OBJEKT_CLASSES.map((cls) => (
            <div
              key={cls}
              className="rounded-lg border border-white/[0.06] bg-[#09090b] px-1.5 py-1"
            >
              <p className="text-[10px] text-zinc-500">{cls}</p>
              <p className="font-mono text-xs font-semibold text-zinc-100">
                {stats.classCounts[cls] ?? 0}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Card 3: Grid Completion Progress */}
      <div className="graviti-card rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
            <Grid2x2 className="h-3.5 w-3.5 text-violet-400" />
            Grid Progress (First 101–108)
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-violet-300">
            <CheckCircle2 className="h-3 w-3" />
            {stats.completedGrids}/{stats.gridsCount} Complete
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-400 transition-all duration-300"
            style={{ width: `${stats.overallGridPct}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px]">
          <span className="truncate text-zinc-400">
            {stats.topInProgress
              ? `${stats.topInProgress.label} (${stats.topInProgress.ownedSlots.size}/8)`
              : "Collect First Class 101–108"}
          </span>
          <span className="shrink-0 font-mono text-zinc-300">
            {stats.overallGridPct}%
          </span>
        </div>
      </div>
    </section>
  );
}
