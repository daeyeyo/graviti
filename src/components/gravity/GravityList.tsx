"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  Clock,
  Coins,
  Crown,
  EyeOff,
  Flame,
  Sparkles,
  Vote,
} from "lucide-react";
import type { GravityCandidate, GravityPoll } from "@/types/cosmo";

export type GravityTab = "active" | "archive";

interface GravityListProps {
  polls: GravityPoll[];
  artistFilter: string;
  onArtistFilterChange: (artist: string) => void;
  tab: GravityTab;
  onTabChange: (tab: GravityTab) => void;
  onSelectCandidate: (poll: GravityPoll, candidate: GravityCandidate) => void;
  loading: boolean;
}

const ARTISTS = ["All", "tripleS", "ARTMS", "idntt"] as const;

function formatCountdown(endsAtIso: string, nowMs: number): string {
  const target = Date.parse(endsAtIso);
  if (Number.isNaN(target)) return "—";
  const diff = Math.max(0, target - nowMs);
  if (diff === 0) return "Closing soon";

  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
  }
  return `${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

function formatCloseDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function GravityList({
  polls,
  artistFilter,
  onArtistFilterChange,
  tab,
  onTabChange,
  onSelectCandidate,
  loading,
}: GravityListProps) {
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    setNowMs(Date.now());
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const artistFiltered =
    artistFilter === "All"
      ? polls
      : polls.filter((p) => p.artist === artistFilter);

  const activePolls = artistFiltered.filter((p) => p.status !== "ended");
  const archivePolls = artistFiltered.filter((p) => p.status === "ended");
  const visiblePolls = tab === "active" ? activePolls : archivePolls;

  return (
    <div className="space-y-4">
      {/* Tabs & Artist Filter Bar */}
      <div className="graviti-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3 sm:p-4">
        <div className="flex rounded-xl border border-white/[0.08] bg-[#09090b] p-1">
          <button
            type="button"
            onClick={() => onTabChange("active")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === "active"
                ? "bg-violet-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Active Polls ({activePolls.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange("archive")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === "archive"
                ? "bg-violet-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            <span>Past Results Archive ({archivePolls.length})</span>
          </button>
        </div>

        <div className="flex rounded-xl border border-white/[0.08] bg-[#09090b] p-0.5 text-xs">
          {ARTISTS.map((artist) => {
            const active = artistFilter === artist;
            return (
              <button
                key={artist}
                type="button"
                onClick={() => onArtistFilterChange(artist)}
                className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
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
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#121215]"
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && visiblePolls.length === 0 && (
        <div className="graviti-card flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <Sparkles className="h-8 w-8 text-zinc-600" />
          <h3 className="mt-3 text-sm font-semibold text-zinc-200">
            No {tab === "active" ? "active Gravity polls" : "past results"} for{" "}
            {artistFilter === "All" ? "any artist" : artistFilter}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-zinc-500">
            Switch tabs or select a different artist filter to inspect other
            Gravity events.
          </p>
        </div>
      )}

      {/* Polls List */}
      {!loading &&
        visiblePolls.map((poll) => {
          const isEnded = poll.status === "ended";
          const showTallies = isEnded || poll.votesRevealed !== false;
          const winnerId =
            poll.winnerCandidateId ??
            (isEnded
              ? poll.candidates
                  .slice()
                  .sort((a, b) => b.voteCount - a.voteCount)[0]?.id
              : undefined);

          return (
            <article
              key={poll.id}
              className="graviti-card overflow-hidden rounded-2xl p-4 sm:p-5"
            >
              {/* Poll Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-violet-500/35 bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold text-violet-200">
                      {poll.artist}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                        poll.type === "Grand"
                          ? "border-amber-500/35 bg-amber-500/12 text-amber-200"
                          : "border-sky-500/35 bg-sky-500/12 text-sky-200"
                      }`}
                    >
                      {poll.type} Gravity
                    </span>
                    {!isEnded ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <span className="animate-live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        LIVE
                      </span>
                    ) : (
                      <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                        FINALIZED
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold tracking-tight text-zinc-50 sm:text-lg">
                    {poll.title}
                  </h3>

                  {poll.description && (
                    <p className="max-w-3xl text-xs leading-relaxed text-zinc-400">
                      {poll.description}
                    </p>
                  )}
                </div>

                {/* Right Timer & Total COMO */}
                <div className="flex shrink-0 flex-row gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#09090b] px-3 py-1.5 font-mono text-xs text-zinc-200">
                    <Clock className="h-3.5 w-3.5 text-violet-400" />
                    <span>
                      {isEnded
                        ? `Closed ${formatCloseDate(poll.endsAt)}`
                        : nowMs > 0
                          ? formatCountdown(poll.endsAt, nowMs)
                          : "—"}
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                    <Coins className="h-3.5 w-3.5 text-violet-400" />
                    <span>
                      Total{" "}
                      <strong className="font-mono text-zinc-100">
                        {poll.totalComoUsed.toLocaleString()}
                      </strong>{" "}
                      COMO
                    </span>
                  </div>
                </div>
              </div>

              {/* Candidate Cards Grid */}
              <div
                className={`mt-4 grid gap-3 ${
                  poll.candidates.length >= 3
                    ? "md:grid-cols-3"
                    : "md:grid-cols-2"
                }`}
              >
                {poll.candidates.map((candidate, index) => {
                  const isWinner = isEnded && winnerId === candidate.id;
                  const accent = candidate.accentColor || "#8b5cf6";
                  const share =
                    candidate.sharePercent ??
                    (poll.totalComoUsed > 0
                      ? Number(
                          ((candidate.voteCount / poll.totalComoUsed) * 100).toFixed(1)
                        )
                      : 0);

                  return (
                    <div
                      key={candidate.id}
                      onClick={() => {
                        if (!isEnded) onSelectCandidate(poll, candidate);
                      }}
                      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-3.5 transition-all ${
                        isWinner
                          ? "border-violet-500/55 bg-violet-500/[0.09] shadow-[0_0_28px_-12px_rgba(139,92,246,0.5)]"
                          : isEnded
                            ? "border-white/[0.07] bg-[#09090b]/80 opacity-85"
                            : "cursor-pointer border-white/[0.08] bg-[#09090b] hover:border-violet-500/45 hover:bg-[#16161b]"
                      }`}
                    >
                      <div>
                        {/* Candidate Artwork */}
                        <div className="relative mb-3 h-28 w-full overflow-hidden rounded-lg border border-white/[0.08]">
                          {candidate.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={candidate.imageUrl}
                              alt={candidate.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              className="flex h-full w-full items-end justify-between p-3"
                              style={{
                                background: `radial-gradient(circle at 25% 20%, ${accent}45 0%, #121215 70%, #09090b 100%)`,
                              }}
                            >
                              <span className="rounded-md border border-white/15 bg-black/40 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-200 backdrop-blur-sm">
                                OPTION {String(index + 1).padStart(2, "0")}
                              </span>
                              <Sparkles
                                className="h-5 w-5 opacity-70"
                                style={{ color: accent }}
                              />
                            </div>
                          )}

                          {isWinner && (
                            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur-md">
                              <Crown className="h-3 w-3" />
                              Winner
                            </span>
                          )}
                        </div>

                        <h4 className="text-sm font-semibold text-zinc-100">
                          {candidate.title}
                        </h4>
                        {candidate.description && (
                          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                            {candidate.description}
                          </p>
                        )}
                      </div>

                      {/* Tallies / Action Footer */}
                      <div className="mt-4 space-y-2.5 pt-2">
                        {showTallies ? (
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="font-mono font-medium text-zinc-200">
                                {candidate.voteCount.toLocaleString()} COMO
                              </span>
                              <span className="font-mono font-semibold text-violet-300">
                                {share}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.max(2, share))}%`,
                                  backgroundColor: isWinner ? "#8b5cf6" : accent,
                                }}
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[11px] text-zinc-400">
                            <EyeOff className="h-3.5 w-3.5 text-zinc-500" />
                            <span>Tallies sealed until poll closes</span>
                          </div>
                        )}

                        {!isEnded && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectCandidate(poll, candidate);
                            }}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-500/12 px-3 py-2 text-xs font-semibold text-violet-200 transition-colors group-hover:bg-violet-600 group-hover:text-white"
                          >
                            <Vote className="h-3.5 w-3.5" />
                            <span>Vote with {poll.artist} COMO</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
    </div>
  );
}
