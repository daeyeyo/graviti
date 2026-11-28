"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  KeyRound,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { GravityList, type GravityTab } from "@/components/gravity/GravityList";
import { VoteDrawer } from "@/components/gravity/VoteDrawer";
import { createCosmoClient } from "@/lib/cosmoClient";
import {
  createMockGravityPolls,
  MOCK_COMO_BALANCES,
} from "@/lib/mockGravity";
import { useGravitiStore } from "@/lib/store";
import type {
  GravityCandidate,
  GravityPoll,
  GravityVoteReceipt,
} from "@/types/cosmo";

const DISPLAY_ARTISTS = ["tripleS", "ARTMS", "idntt"] as const;

export default function GravityDashboardPage() {
  const hasHydrated = useGravitiStore((s) => s.hasHydrated);
  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const apiBaseUrl = useGravitiStore((s) => s.apiBaseUrl);
  const openAuthModal = useGravitiStore((s) => s.openAuthModal);

  const [polls, setPolls] = useState<GravityPoll[]>([]);
  const [balances, setBalances] =
    useState<Record<string, number>>(MOCK_COMO_BALANCES);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [artistFilter, setArtistFilter] = useState<string>("All");
  const [tab, setTab] = useState<GravityTab>("active");

  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    poll: GravityPoll | null;
    candidate: GravityCandidate | null;
  }>({ open: false, poll: null, candidate: null });

  const [lastReceipt, setLastReceipt] = useState<GravityVoteReceipt | null>(
    null
  );

  const loadGravityData = useCallback(
    async (signal?: AbortSignal) => {
      if (!bearerToken.trim()) {
        setPolls(createMockGravityPolls());
        setBalances(MOCK_COMO_BALANCES);
        setIsDemoMode(true);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const client = createCosmoClient({ bearerToken, apiBaseUrl });
        const [livePolls, comoRes] = await Promise.all([
          client.gravity.listPolls(undefined, signal),
          client.gravity.getComoBalance(signal),
        ]);
        setPolls(livePolls);
        setBalances(comoRes.balanceByArtist);
        setIsDemoMode(false);
      } catch (err) {
        if (signal?.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load Gravity polls or COMO balances."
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
    if (!hasHydrated) return;
    const controller = new AbortController();
    void loadGravityData(controller.signal);
    return () => controller.abort();
  }, [hasHydrated, loadGravityData]);

  const loadDemoFallback = () => {
    setPolls(createMockGravityPolls());
    setBalances(MOCK_COMO_BALANCES);
    setIsDemoMode(true);
    setError(null);
    setLoading(false);
  };

  const totalComo = useMemo(
    () => Object.values(balances).reduce((acc, n) => acc + n, 0),
    [balances]
  );

  const artistBalanceEntries = useMemo(() => {
    const keys = new Set<string>([
      ...DISPLAY_ARTISTS,
      ...Object.keys(balances),
    ]);
    return Array.from(keys).map((artist) => ({
      artist,
      amount: balances[artist] ?? 0,
    }));
  }, [balances]);

  const handleSelectCandidate = (
    poll: GravityPoll,
    candidate: GravityCandidate
  ) => {
    setDrawerState({ open: true, poll, candidate });
  };

  const handleVoteSuccess = (receipt: GravityVoteReceipt) => {
    setLastReceipt(receipt);
    const targetPoll = polls.find((p) => p.id === receipt.pollId);
    if (targetPoll) {
      setBalances((prev) => ({
        ...prev,
        [targetPoll.artist]: Math.max(
          0,
          (prev[targetPoll.artist] ?? 0) - receipt.comoSpent
        ),
      }));
    }

    setPolls((prev) =>
      prev.map((poll) => {
        if (poll.id !== receipt.pollId) return poll;
        const nextTotal = poll.totalComoUsed + receipt.comoSpent;
        const nextCandidates = poll.candidates.map((cand) => {
          const nextVotes =
            cand.id === receipt.candidateId
              ? cand.voteCount + receipt.comoSpent
              : cand.voteCount;
          return {
            ...cand,
            voteCount: nextVotes,
            sharePercent:
              nextTotal > 0
                ? Number(((nextVotes / nextTotal) * 100).toFixed(1))
                : 0,
          };
        });
        return {
          ...poll,
          totalComoUsed: nextTotal,
          candidates: nextCandidates,
        };
      })
    );
  };

  const activeDrawerComo = drawerState.poll
    ? (balances[drawerState.poll.artist] ?? 0)
    : 0;

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      {/* Top COMO Balance Header Strip */}
      <section className="graviti-card graviti-violet-glow rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-500/35 bg-violet-500/15 text-violet-300">
              <Coins className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-zinc-100">
                  COMO Balance
                </h2>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                    isDemoMode
                      ? "border-violet-500/35 bg-violet-500/12 text-violet-200"
                      : "border-emerald-500/35 bg-emerald-500/12 text-emerald-300"
                  }`}
                >
                  {isDemoMode ? "Demo Preview" : "Live Account"}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Total available across artists:{" "}
                <strong className="font-mono text-zinc-100">
                  {totalComo.toLocaleString()} COMO
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {bearerToken.trim() ? (
              <button
                type="button"
                onClick={() => void loadGravityData()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#09090b] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-white/[0.2] hover:text-white disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("token")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Connect COSMO</span>
              </button>
            )}
          </div>
        </div>

        {/* Per-artist COMO cards */}
        <div className="mt-3.5 grid gap-2.5 sm:grid-cols-3">
          {artistBalanceEntries.map((entry) => (
            <div
              key={entry.artist}
              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#09090b] px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                <span className="text-xs font-semibold text-zinc-200">
                  {entry.artist}
                </span>
              </div>
              <span className="font-mono text-sm font-semibold text-violet-300">
                {entry.amount.toLocaleString()}{" "}
                <span className="text-[10px] font-normal text-zinc-500">
                  COMO
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Vote Receipt Banner */}
      {lastReceipt && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Vote recorded: committed{" "}
              <strong>{lastReceipt.comoSpent.toLocaleString()} COMO</strong>{" "}
              <span className="font-mono text-[11px] text-emerald-300/80">
                ({lastReceipt.txHash.slice(0, 12)}…)
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLastReceipt(null)}
            className="text-[11px] text-emerald-300 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* API Error Banner with Demo Fallback */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadDemoFallback}
            className="rounded-lg border border-amber-400/35 bg-black/25 px-3 py-1 text-xs font-medium text-amber-100 hover:bg-black/40"
          >
            Load Demo Polls
          </button>
        </div>
      )}

      {/* Active & Past Gravity Polls */}
      <GravityList
        polls={polls}
        artistFilter={artistFilter}
        onArtistFilterChange={setArtistFilter}
        tab={tab}
        onTabChange={setTab}
        onSelectCandidate={handleSelectCandidate}
        loading={loading}
      />

      {/* Slide-Over Vote Drawer */}
      <VoteDrawer
        open={drawerState.open}
        poll={drawerState.poll}
        candidate={drawerState.candidate}
        availableComo={activeDrawerComo}
        isDemoMode={isDemoMode}
        onClose={() => setDrawerState({ open: false, poll: null, candidate: null })}
        onVoteSuccess={handleVoteSuccess}
      />
    </div>
  );
}
