"use client";

import {
  ArrowUpDown,
  RotateCcw,
  Search,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  ARTIST_MEMBERS,
  OBJEKT_CLASSES,
  OBJEKT_SEASONS,
} from "@/lib/mockObjekts";
import type {
  ObjektFilter,
  ObjektLookupMode,
  ObjektSortOrder,
} from "@/types/cosmo";

interface ObjektFiltersProps {
  mode: ObjektLookupMode;
  onModeChange: (mode: ObjektLookupMode) => void;
  lookupQuery: string;
  onLookupQueryChange: (value: string) => void;
  onLookupSubmit: () => void;
  lookupLoading: boolean;
  filter: ObjektFilter;
  onFilterChange: (patch: Partial<ObjektFilter>) => void;
  onResetFilters: () => void;
  availableSeasons: string[];
  availableMembers: string[];
  totalCount: number;
  filteredCount: number;
}

const ARTISTS = ["All", "tripleS", "ARTMS", "idntt"] as const;

export function ObjektFilters({
  mode,
  onModeChange,
  lookupQuery,
  onLookupQueryChange,
  onLookupSubmit,
  lookupLoading,
  filter,
  onFilterChange,
  onResetFilters,
  availableSeasons,
  availableMembers,
  totalCount,
  filteredCount,
}: ObjektFiltersProps) {
  const memberOptions = (() => {
    const map = new Map<string, string>();
    const artistList =
      filter.artist && ARTIST_MEMBERS[filter.artist]
        ? ARTIST_MEMBERS[filter.artist]
        : Object.values(ARTIST_MEMBERS).flat();

    for (const m of artistList ?? []) {
      map.set(m.name, m.code ? `${m.code} ${m.name}` : m.name);
    }
    for (const extra of availableMembers) {
      if (!map.has(extra)) {
        map.set(extra, extra);
      }
    }
    return Array.from(map.entries());
  })();

  const seasonOptions = Array.from(
    new Set([...OBJEKT_SEASONS, ...availableSeasons])
  );

  const hasActiveFilters = Boolean(
    filter.artist ||
      filter.member ||
      filter.season ||
      filter.class ||
      filter.transferableOnly ||
      filter.search
  );

  return (
    <section className="graviti-card space-y-3 rounded-2xl p-3.5 sm:p-4">
      {/* Row 1: Source Mode + Public Wallet/ID Lookup + Search + Sort */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        {/* Source Toggle */}
        <div className="flex shrink-0 rounded-xl border border-white/[0.08] bg-[#09090b] p-1">
          <button
            type="button"
            onClick={() => onModeChange("account")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              mode === "account"
                ? "bg-violet-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>My Account</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange("lookup")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              mode === "lookup"
                ? "bg-violet-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>Lookup ID / Wallet</span>
          </button>
        </div>

        {/* Public Lookup Form (shown in lookup mode) */}
        {mode === "lookup" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onLookupSubmit();
            }}
            className="flex min-w-0 flex-1 gap-2"
          >
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => onLookupQueryChange(e.target.value)}
              placeholder="Enter COSMO nickname or 0x wallet address..."
              aria-label="COSMO ID or wallet address"
              className="min-w-0 flex-1 rounded-xl border border-violet-500/30 bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={lookupLoading || !lookupQuery.trim()}
              className="shrink-0 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500 disabled:opacity-45"
            >
              {lookupLoading ? "Fetching..." : "Inspect"}
            </button>
          </form>
        )}

        {/* Collection Search */}
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={filter.search ?? ""}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            placeholder="Search collection no (101Z), member (S5), or #serial..."
            aria-label="Search Objekts"
            className="w-full rounded-xl border border-white/[0.08] bg-[#09090b] py-2 pl-8 pr-8 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
          />
          {filter.search && (
            <button
              type="button"
              onClick={() => onFilterChange({ search: "" })}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Sort Order */}
        <div className="flex shrink-0 items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-zinc-500" />
          <select
            value={filter.sort ?? "newest"}
            onChange={(e) =>
              onFilterChange({ sort: e.target.value as ObjektSortOrder })
            }
            aria-label="Sort Objekts"
            className="rounded-xl border border-white/[0.08] bg-[#09090b] px-3 py-2 text-xs text-zinc-200 focus:border-violet-500 focus:outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="serial_asc">Sort: Serial Ascending</option>
          </select>
        </div>
      </div>

      {/* Row 2: Artist, Member, Season, Class, Transferable */}
      <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
        {/* Artist Pills */}
        <div className="flex rounded-xl border border-white/[0.08] bg-[#09090b] p-0.5 text-xs">
          {ARTISTS.map((artist) => {
            const active =
              artist === "All" ? !filter.artist : filter.artist === artist;
            return (
              <button
                key={artist}
                type="button"
                onClick={() =>
                  onFilterChange({
                    artist: artist === "All" ? undefined : artist,
                    member: undefined,
                  })
                }
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  active
                    ? "bg-violet-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {artist}
              </button>
            );
          })}
        </div>

        {/* Member Dropdown */}
        <select
          value={filter.member ?? ""}
          onChange={(e) =>
            onFilterChange({ member: e.target.value || undefined })
          }
          aria-label="Filter by Member"
          className="rounded-xl border border-white/[0.08] bg-[#09090b] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-violet-500 focus:outline-none"
        >
          <option value="">Member: All</option>
          {memberOptions.map(([name, label]) => (
            <option key={name} value={name}>
              {label}
            </option>
          ))}
        </select>

        {/* Season Dropdown */}
        <select
          value={filter.season ?? ""}
          onChange={(e) =>
            onFilterChange({ season: e.target.value || undefined })
          }
          aria-label="Filter by Season"
          className="rounded-xl border border-white/[0.08] bg-[#09090b] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-violet-500 focus:outline-none"
        >
          <option value="">Season: All</option>
          {seasonOptions.map((season) => (
            <option key={season} value={season}>
              {season}
            </option>
          ))}
        </select>

        {/* Class Pills */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#09090b] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onFilterChange({ class: undefined })}
            className={`rounded-lg px-2 py-1 font-medium transition-colors ${
              !filter.class
                ? "bg-white/[0.12] text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            All Classes
          </button>
          {OBJEKT_CLASSES.map((cls) => {
            const active = filter.class === cls;
            return (
              <button
                key={cls}
                type="button"
                onClick={() =>
                  onFilterChange({ class: active ? undefined : cls })
                }
                className={`rounded-lg px-2 py-1 font-medium transition-colors ${
                  active
                    ? "bg-violet-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {cls}
              </button>
            );
          })}
        </div>

        {/* Transferable Toggle */}
        <button
          type="button"
          onClick={() =>
            onFilterChange({ transferableOnly: !filter.transferableOnly })
          }
          className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            filter.transferableOnly
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-white/[0.08] bg-[#09090b] text-zinc-400 hover:text-zinc-200"
          }`}
        >
          Transferable Only
        </button>

        {/* Right Count + Reset */}
        <div className="ml-auto flex items-center gap-2 text-xs text-zinc-500">
          <span>
            Showing <strong className="text-zinc-200">{filteredCount}</strong> of{" "}
            {totalCount}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] px-2 py-1 text-[11px] text-zinc-300 hover:border-violet-500/40 hover:text-violet-200"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
