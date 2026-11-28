"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  KeyRound,
  Layers,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { ObjektCard } from "@/components/objekts/ObjektCard";
import { ObjektFilters } from "@/components/objekts/ObjektFilters";
import { ObjektStatsStrip } from "@/components/objekts/ObjektStatsStrip";
import { createCosmoClient } from "@/lib/cosmoClient";
import { MOCK_OBJEKTS } from "@/lib/mockObjekts";
import { useGravitiStore } from "@/lib/store";
import type { Objekt, ObjektFilter, ObjektLookupMode } from "@/types/cosmo";

const INITIAL_FILTER: ObjektFilter = {
  sort: "newest",
  transferableOnly: false,
  search: "",
};

export default function ObjektsBinderPage() {
  const hasHydrated = useGravitiStore((s) => s.hasHydrated);
  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const apiBaseUrl = useGravitiStore((s) => s.apiBaseUrl);
  const openAuthModal = useGravitiStore((s) => s.openAuthModal);

  const [mode, setMode] = useState<ObjektLookupMode>("account");
  const [lookupQuery, setLookupQuery] = useState("");
  const [resolvedTarget, setResolvedTarget] = useState<{
    address: string;
    nickname?: string;
  } | null>(null);

  const [objekts, setObjekts] = useState<Objekt[]>(MOCK_OBJEKTS);
  const [isDemoData, setIsDemoData] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ObjektFilter>(INITIAL_FILTER);

  const loadAccountObjekts = useCallback(
    async (signal?: AbortSignal) => {
      if (!bearerToken.trim()) {
        setObjekts(MOCK_OBJEKTS);
        setIsDemoData(true);
        setError(null);
        setResolvedTarget(null);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const client = createCosmoClient({ bearerToken, apiBaseUrl });
        const result = await client.objekts.listOwned({}, signal);
        setObjekts(result.objekts);
        setIsDemoData(false);
        setResolvedTarget(
          result.address ? { address: result.address } : null
        );
      } catch (err) {
        if (signal?.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load Objekts from your COSMO account."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [bearerToken, apiBaseUrl]
  );

  useEffect(() => {
    if (!hasHydrated || mode !== "account") return;
    const controller = new AbortController();
    void loadAccountObjekts(controller.signal);
    return () => controller.abort();
  }, [hasHydrated, mode, loadAccountObjekts]);

  const handleLookupSubmit = async () => {
    const trimmed = lookupQuery.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    try {
      const client = createCosmoClient({ bearerToken, apiBaseUrl });
      const result = await client.objekts.lookupByAddressOrId(trimmed);
      setObjekts(result.objekts);
      setIsDemoData(false);
      setResolvedTarget({
        address: result.resolvedAddress,
        nickname: result.nickname,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Public COSMO ID / wallet lookup failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = (nextMode: ObjektLookupMode) => {
    setMode(nextMode);
    setError(null);
    if (nextMode === "account") {
      setResolvedTarget(null);
      void loadAccountObjekts();
    }
  };

  const handleFilterChange = (patch: Partial<ObjektFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilter(INITIAL_FILTER);
  };

  const loadDemoPreview = () => {
    setObjekts(MOCK_OBJEKTS);
    setIsDemoData(true);
    setError(null);
    setResolvedTarget(null);
  };

  const availableSeasons = useMemo(
    () => Array.from(new Set(objekts.map((o) => o.season))).filter(Boolean),
    [objekts]
  );

  const availableMembers = useMemo(() => {
    const relevant = filter.artist
      ? objekts.filter((o) => o.artist === filter.artist)
      : objekts;
    return Array.from(new Set(relevant.map((o) => o.member))).filter(Boolean);
  }, [objekts, filter.artist]);

  const filteredObjekts = useMemo(() => {
    const q = (filter.search ?? "").trim().toLowerCase();

    const matched = objekts.filter((item) => {
      if (filter.artist && item.artist !== filter.artist) return false;
      if (filter.member && item.member !== filter.member) return false;
      if (filter.season && item.season !== filter.season) return false;
      if (filter.class && item.class !== filter.class) return false;
      if (filter.transferableOnly && !item.transferable) return false;

      if (q) {
        const serialPadded = String(item.serialNo).padStart(5, "0");
        const haystack = [
          item.member,
          item.memberNo ?? "",
          item.collectionNo,
          item.season,
          item.artist,
          item.class,
          serialPadded,
          `#${serialPadded}`,
          String(item.serialNo),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sorted = matched.slice();
    const sortOrder = filter.sort ?? "newest";
    sorted.sort((a, b) => {
      if (sortOrder === "serial_asc") {
        return a.serialNo - b.serialNo;
      }
      const timeA = Date.parse(a.mintedAt) || 0;
      const timeB = Date.parse(b.mintedAt) || 0;
      return sortOrder === "oldest" ? timeA - timeB : timeB - timeA;
    });

    return sorted;
  }, [objekts, filter]);

  const sourceLabel = (() => {
    if (isDemoData) return "Demo Preview";
    if (mode === "lookup" && resolvedTarget) {
      return resolvedTarget.nickname
        ? `@${resolvedTarget.nickname}`
        : `${resolvedTarget.address.slice(0, 6)}…${resolvedTarget.address.slice(-4)}`;
    }
    return "Live Account";
  })();

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      {/* Context Banner */}
      {isDemoData && mode === "account" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/25 bg-violet-500/[0.07] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-violet-400" />
            <p className="text-xs text-zinc-200">
              Previewing sample Objekts binder data. Connect your COSMO Bearer
              token or switch to <strong>Lookup ID / Wallet</strong> to inspect
              live on-chain collections.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAuthModal("token")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Connect COSMO</span>
          </button>
        </div>
      )}

      {mode === "lookup" && resolvedTarget && !isDemoData && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] px-4 py-2.5 text-xs text-emerald-200">
          <span>
            Viewing public binder for{" "}
            {resolvedTarget.nickname ? (
              <strong>@{resolvedTarget.nickname} </strong>
            ) : null}
            <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[11px]">
              {resolvedTarget.address}
            </code>
          </span>
          <button
            type="button"
            onClick={handleLookupSubmit}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 px-2.5 py-1 text-[11px] font-medium hover:bg-emerald-500/15"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          {!isDemoData && (
            <button
              type="button"
              onClick={loadDemoPreview}
              className="rounded-lg border border-amber-400/35 bg-black/25 px-3 py-1 text-xs font-medium text-amber-100 hover:bg-black/40"
            >
              Load Demo Binder
            </button>
          )}
        </div>
      )}

      {/* Collection Stats Strip */}
      <ObjektStatsStrip
        objekts={objekts}
        sourceLabel={sourceLabel}
        isDemoData={isDemoData}
      />

      {/* Filter & Search Bar */}
      <ObjektFilters
        mode={mode}
        onModeChange={handleModeChange}
        lookupQuery={lookupQuery}
        onLookupQueryChange={setLookupQuery}
        onLookupSubmit={handleLookupSubmit}
        lookupLoading={loading}
        filter={filter}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        availableSeasons={availableSeasons}
        availableMembers={availableMembers}
        totalCount={objekts.length}
        filteredCount={filteredObjekts.length}
      />

      {/* Objekt Grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[2/3] animate-pulse rounded-2xl border border-white/[0.06] bg-[#121215]"
            />
          ))}
        </div>
      ) : filteredObjekts.length === 0 ? (
        <div className="graviti-card flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <Layers className="h-8 w-8 text-zinc-600" />
          <h3 className="mt-3 text-sm font-semibold text-zinc-200">
            No Objekts match your current filters
          </h3>
          <p className="mt-1 max-w-sm text-xs text-zinc-500">
            Try clearing your search query or adjusting the Artist, Season, or
            Class filters.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-xl border border-violet-500/35 bg-violet-500/15 px-4 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {filteredObjekts.map((objekt) => (
            <ObjektCard
              key={`${objekt.tokenId}-${objekt.collectionId}-${objekt.serialNo}`}
              objekt={objekt}
            />
          ))}
        </div>
      )}
    </div>
  );
}
