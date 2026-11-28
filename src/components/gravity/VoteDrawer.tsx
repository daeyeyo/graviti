"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ShieldCheck,
  Sparkles,
  Vote,
  X,
} from "lucide-react";
import { createCosmoClient } from "@/lib/cosmoClient";
import { useGravitiStore } from "@/lib/store";
import type {
  GravityCandidate,
  GravityPoll,
  GravityVoteReceipt,
} from "@/types/cosmo";

interface VoteDrawerProps {
  open: boolean;
  poll: GravityPoll | null;
  candidate: GravityCandidate | null;
  availableComo: number;
  isDemoMode: boolean;
  onClose: () => void;
  onVoteSuccess: (receipt: GravityVoteReceipt) => void;
}

export function VoteDrawer({
  open,
  poll,
  candidate,
  availableComo,
  isDemoMode,
  onClose,
  onVoteSuccess,
}: VoteDrawerProps) {
  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const apiBaseUrl = useGravitiStore((s) => s.apiBaseUrl);

  const [amount, setAmount] = useState<number>(1);
  const [step, setStep] = useState<"configure" | "confirm" | "receipt">(
    "configure"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<GravityVoteReceipt | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmount(availableComo > 0 ? Math.min(5, availableComo) : 0);
    setStep("configure");
    setError(null);
    setReceipt(null);
    setSubmitting(false);
  }, [open, poll?.id, candidate?.id, availableComo]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !poll || !candidate) return null;

  const safeAmount = Math.max(
    0,
    Math.min(availableComo, Math.floor(Number.isFinite(amount) ? amount : 0))
  );
  const remainingAfterVote = Math.max(0, availableComo - safeAmount);

  const applyQuickFill = (ratio: number) => {
    if (availableComo <= 0) {
      setAmount(0);
      return;
    }
    const next = Math.max(1, Math.floor(availableComo * ratio));
    setAmount(Math.min(availableComo, next));
  };

  const handleConfirmVote = async () => {
    if (safeAmount <= 0) {
      setError("Select at least 1 COMO to cast your vote.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let voteReceipt: GravityVoteReceipt;
      if (!isDemoMode && bearerToken.trim()) {
        const client = createCosmoClient({ bearerToken, apiBaseUrl });
        voteReceipt = await client.gravity.castVote(
          poll.id,
          candidate.id,
          safeAmount
        );
      } else {
        // Demo simulation mode
        await new Promise((resolve) => setTimeout(resolve, 450));
        voteReceipt = {
          txHash: `0xsim${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`,
          pollId: poll.id,
          candidateId: candidate.id,
          comoSpent: safeAmount,
          votedAt: new Date().toISOString(),
        };
      }

      setReceipt(voteReceipt);
      setStep("receipt");
      onVoteSuccess(voteReceipt);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit Gravity vote transaction."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyHash = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(receipt.txHash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Cast Gravity Vote"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#121215] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
              <Vote className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Cast {poll.artist} COMO
              </h2>
              <p className="text-[11px] text-zinc-400">
                {poll.type} Gravity • {isDemoMode ? "Demo Simulation" : "Live Relay"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close vote drawer"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Target Poll & Candidate */}
          <div className="rounded-xl border border-white/[0.08] bg-[#09090b] p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              {poll.title}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-violet-400" />
              <h3 className="text-sm font-semibold text-zinc-100">
                {candidate.title}
              </h3>
            </div>
            {candidate.description && (
              <p className="mt-1 text-xs text-zinc-400">
                {candidate.description}
              </p>
            )}
          </div>

          {step !== "receipt" && (
            <>
              {/* Balance Card */}
              <div className="flex items-center justify-between rounded-xl border border-violet-500/25 bg-violet-500/[0.08] px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-violet-200">
                  <Coins className="h-4 w-4 text-violet-400" />
                  <span>Available {poll.artist} COMO</span>
                </div>
                <span className="font-mono text-sm font-semibold text-white">
                  {availableComo.toLocaleString()} COMO
                </span>
              </div>

              {/* Amount Input + Slider + Quick Fill */}
              {step === "configure" && (
                <div className="space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="como-vote-amount"
                        className="text-xs font-medium text-zinc-300"
                      >
                        COMO Amount to Commit
                      </label>
                      <span className="font-mono text-xs text-violet-300">
                        {safeAmount} COMO
                      </span>
                    </div>

                    <input
                      id="como-vote-amount"
                      type="number"
                      min={availableComo > 0 ? 1 : 0}
                      max={availableComo}
                      disabled={availableComo <= 0}
                      value={safeAmount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/[0.08] bg-[#09090b] px-3.5 py-2.5 font-mono text-sm font-semibold text-zinc-100 focus:border-violet-500 focus:outline-none disabled:opacity-50"
                    />
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, availableComo)}
                    step={1}
                    disabled={availableComo <= 0}
                    value={safeAmount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    aria-label="COMO slider"
                    className="h-1.5 w-full cursor-pointer accent-violet-500 disabled:opacity-40"
                  />

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={availableComo <= 0}
                      onClick={() => applyQuickFill(0.1)}
                      className="rounded-lg border border-white/[0.08] bg-[#09090b] py-1.5 text-xs font-medium text-zinc-300 hover:border-violet-500/40 hover:text-white disabled:opacity-40"
                    >
                      10%
                    </button>
                    <button
                      type="button"
                      disabled={availableComo <= 0}
                      onClick={() => applyQuickFill(0.5)}
                      className="rounded-lg border border-white/[0.08] bg-[#09090b] py-1.5 text-xs font-medium text-zinc-300 hover:border-violet-500/40 hover:text-white disabled:opacity-40"
                    >
                      50%
                    </button>
                    <button
                      type="button"
                      disabled={availableComo <= 0}
                      onClick={() => applyQuickFill(1)}
                      className="rounded-lg border border-violet-500/35 bg-violet-500/12 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 disabled:opacity-40"
                    >
                      MAX
                    </button>
                  </div>
                </div>
              )}

              {/* Transaction Preview */}
              <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#09090b] p-4 text-xs">
                <div className="flex items-center gap-1.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
                  <span>Transaction Preview</span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>Token</span>
                  <span className="font-medium text-zinc-200">
                    {poll.artist} COMO
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>Vote Commit</span>
                  <span className="font-mono font-semibold text-violet-300">
                    -{safeAmount.toLocaleString()} COMO
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 text-zinc-400">
                  <span>Remaining Balance</span>
                  <span className="font-mono font-medium text-zinc-100">
                    {remainingAfterVote.toLocaleString()} COMO
                  </span>
                </div>
              </div>

              {step === "confirm" && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
                  Confirm committing{" "}
                  <strong>{safeAmount.toLocaleString()} COMO</strong> to{" "}
                  <strong>{candidate.title}</strong>. Gravity votes cannot be
                  reversed once confirmed.
                </div>
              )}
            </>
          )}

          {step === "receipt" && receipt && (
            <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <div>
                <h3 className="text-base font-semibold text-zinc-50">
                  Vote Confirmed
                </h3>
                <p className="mt-1 text-xs text-emerald-200">
                  Committed {receipt.comoSpent.toLocaleString()} {poll.artist}{" "}
                  COMO to {candidate.title}.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-white/[0.1] bg-[#09090b] p-3 text-left text-xs">
                <div className="flex items-center justify-between text-zinc-400">
                  <span>Timestamp</span>
                  <span className="text-zinc-200">
                    {new Date(receipt.votedAt).toLocaleTimeString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-zinc-400">
                  <span>Tx Hash</span>
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="inline-flex items-center gap-1 rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-zinc-200 hover:bg-violet-500/25"
                  >
                    <span>
                      {receipt.txHash.slice(0, 10)}…{receipt.txHash.slice(-6)}
                    </span>
                    {copiedHash ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-white/[0.08] bg-[#0d0d10] p-4">
          {step === "configure" && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-white/[0.1] py-2.5 text-xs font-medium text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={safeAmount <= 0}
                onClick={() => {
                  setError(null);
                  setStep("confirm");
                }}
                className="flex-1 rounded-xl bg-violet-600 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500 disabled:opacity-40"
              >
                Review Vote
              </button>
            </div>
          )}

          {step === "confirm" && (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep("configure")}
                className="flex-1 rounded-xl border border-white/[0.1] py-2.5 text-xs font-medium text-zinc-300 hover:text-white disabled:opacity-40"
              >
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmVote}
                className="flex-1 rounded-xl bg-violet-600 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500 disabled:opacity-50"
              >
                {submitting
                  ? "Casting Vote..."
                  : `Confirm ${safeAmount.toLocaleString()} COMO`}
              </button>
            </div>
          )}

          {step === "receipt" && (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
