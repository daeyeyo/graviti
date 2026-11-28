"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  Copy,
  Lock,
  RotateCw,
  Sparkles,
} from "lucide-react";
import type { Objekt } from "@/types/cosmo";

function formatSerial(serialNo: number): string {
  const safe = Math.max(0, Math.floor(serialNo));
  return `#${String(safe).padStart(5, "0")}`;
}

function formatMintDate(iso: string): string {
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

function getClassBadgeStyle(objektClass: string): string {
  switch (objektClass) {
    case "Special":
      return "border-rose-500/40 bg-rose-500/20 text-rose-200";
    case "Double":
      return "border-sky-500/40 bg-sky-500/20 text-sky-200";
    case "Premier":
      return "border-amber-500/40 bg-amber-500/20 text-amber-200";
    default:
      return "border-violet-500/40 bg-violet-500/20 text-violet-200";
  }
}

/** Deterministic 11x11 QR-like SVG matrix derived from tokenId + collectionNo. */
function buildDeterministicQrCells(seedText: string): boolean[][] {
  const size = 11;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const stampFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const row = grid[r0 + r];
        if (row) {
          row[c0 + c] = !(r === 1 && c === 1);
        }
      }
    }
  };

  stampFinder(0, 0);
  stampFinder(0, size - 3);
  stampFinder(size - 3, 0);

  for (let r = 0; r < size; r += 1) {
    const row = grid[r];
    if (!row) continue;
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      row[c] = (hash >>> 24) % 2 === 0;
    }
  }

  return grid;
}

export function ObjektCard({ objekt }: { objekt: Objekt }) {
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  const accent = objekt.accentColor || "#8b5cf6";
  const bg = objekt.backgroundColor || "#151320";
  const serialLabel = formatSerial(objekt.serialNo);
  const memberTitle = objekt.memberNo
    ? `${objekt.memberNo} ${objekt.member}`
    : objekt.member;

  const qrCells = useMemo(
    () => buildDeterministicQrCells(`${objekt.tokenId}:${objekt.collectionId}`),
    [objekt.tokenId, objekt.collectionId]
  );

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const xPct = ((event.clientX - rect.left) / rect.width) * 100;
    const yPct = ((event.clientY - rect.top) / rect.height) * 100;
    const ry = ((xPct - 50) / 50) * 6;
    const rx = -((yPct - 50) / 50) * 6;
    setTilt({ rx, ry, mx: xPct, my: yPct, active: true });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  };

  const handleCopyTokenId = async (event: React.MouseEvent) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(objekt.tokenId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setFlipped((prev) => !prev);
    }
  };

  const showImage = Boolean(objekt.frontImageUrl) && !imgFailed;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={`${memberTitle} ${objekt.season} ${objekt.collectionNo} ${serialLabel}. Click to flip card.`}
      onClick={() => setFlipped((prev) => !prev)}
      onKeyDown={handleKeyDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="objekt-scene group aspect-[2/3] w-full cursor-pointer select-none focus:outline-none"
      style={{
        transform: tilt.active
          ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.015)`
          : "rotateX(0deg) rotateY(0deg) scale(1)",
        transition: tilt.active
          ? "transform 90ms ease-out"
          : "transform 280ms ease-out",
      }}
    >
      <div className={`objekt-flipper ${flipped ? "is-flipped" : ""}`}>
        {/* FRONT FACE */}
        <div
          className="objekt-face overflow-hidden rounded-2xl border border-white/[0.1] bg-[#121215] shadow-lg transition-colors group-hover:border-violet-500/40"
          style={{
            boxShadow: tilt.active
              ? `0 18px 38px -14px rgba(0,0,0,0.85), 0 0 28px -10px ${accent}55`
              : undefined,
          }}
        >
          {/* Photocard Visual or Stylized Placeholder */}
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={objekt.frontImageUrl}
              alt={`${memberTitle} ${objekt.collectionNo}`}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="relative flex h-full w-full flex-col justify-between overflow-hidden p-3.5"
              style={{
                background: `radial-gradient(circle at 28% 22%, ${accent}38 0%, ${bg} 55%, #09090b 100%)`,
              }}
            >
              {/* Subtle geometric grid backdrop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              />

              {/* Center Member Emblem */}
              <div className="relative my-auto flex flex-col items-center justify-center pr-5 text-center">
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-black/30 font-mono text-lg font-bold tracking-tight text-white shadow-inner backdrop-blur-sm"
                  style={{ boxShadow: `0 0 24px -6px ${accent}` }}
                >
                  {objekt.memberNo || objekt.member.slice(0, 2).toUpperCase()}
                </div>
                <span className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-300/80">
                  {objekt.artist}
                </span>
              </div>
            </div>
          )}

          {/* Hover Holo-Shimmer Layer */}
          <div
            aria-hidden="true"
            className="objekt-holo-overlay pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            style={
              {
                "--mx": `${tilt.mx}%`,
                "--my": `${tilt.my}%`,
              } as React.CSSProperties
            }
          />

          {/* Top-left Class & Transferable Badges */}
          <div className="absolute left-2.5 top-2.5 right-9 flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur-md ${getClassBadgeStyle(
                objekt.class
              )}`}
            >
              {objekt.class}
            </span>

            <span
              title={objekt.transferable ? "Transferable" : "Soulbound / Non-transferable"}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium backdrop-blur-md ${
                objekt.transferable
                  ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-200"
                  : "border-zinc-500/35 bg-zinc-900/75 text-zinc-400"
              }`}
            >
              {objekt.transferable ? (
                <ArrowLeftRight className="h-2.5 w-2.5" />
              ) : (
                <Lock className="h-2.5 w-2.5" />
              )}
              <span className="hidden sm:inline">
                {objekt.transferable ? "Sendable" : "Bound"}
              </span>
            </span>
          </div>

          {/* COSMO Right Collection Spine */}
          <div className="absolute bottom-0 right-0 top-0 flex w-7 flex-col items-center justify-between border-l border-white/[0.1] bg-black/55 py-3 backdrop-blur-md">
            <span className="font-mono text-[9px] font-semibold uppercase tracking-widest text-zinc-300 [writing-mode:vertical-rl]">
              {objekt.season}
            </span>
            <span className="font-mono text-[10px] font-bold tracking-wider text-violet-300 [writing-mode:vertical-rl]">
              {objekt.collectionNo}
            </span>
            <span className="font-mono text-[9px] text-zinc-400 [writing-mode:vertical-rl]">
              {serialLabel}
            </span>
          </div>

          {/* Bottom Gradient Metadata */}
          <div className="absolute bottom-0 left-0 right-7 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 pb-2.5 pt-8">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-zinc-50">
                  {memberTitle}
                </p>
                <p className="truncate text-[10px] text-zinc-400">
                  {objekt.artist} • {objekt.season}
                </p>
              </div>
              <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-100">
                {serialLabel}
              </span>
            </div>
          </div>
        </div>

        {/* BACK FACE */}
        <div className="objekt-face objekt-face-back flex flex-col justify-between overflow-hidden rounded-2xl border border-violet-500/35 bg-[#121215] p-3.5 shadow-xl">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-white/[0.08] pb-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 shrink-0 text-violet-400" />
                <p className="truncate text-xs font-semibold text-zinc-100">
                  {memberTitle}
                </p>
              </div>
              <p className="mt-0.5 text-[10px] text-zinc-400">
                {objekt.artist} • {objekt.season}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${getClassBadgeStyle(
                objekt.class
              )}`}
            >
              {objekt.class}
            </span>
          </div>

          {/* Back Image / QR Stamp */}
          <div className="my-auto flex flex-col items-center justify-center py-2">
            <div className="rounded-xl border border-white/[0.1] bg-white p-2 shadow-inner">
              <svg
                viewBox="0 0 11 11"
                className="h-16 w-16 text-zinc-950 sm:h-20 sm:w-20"
                shapeRendering="crispEdges"
                aria-hidden="true"
              >
                {qrCells.map((row, r) =>
                  row.map((filled, c) =>
                    filled ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c}
                        y={r}
                        width={1}
                        height={1}
                        fill="currentColor"
                      />
                    ) : null
                  )
                )}
              </svg>
            </div>
            <span className="mt-2 font-mono text-[11px] font-semibold tracking-wider text-violet-300">
              {objekt.collectionNo} {serialLabel}
            </span>
          </div>

          {/* Metadata Table */}
          <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5 text-[10px]">
            <div className="flex items-center justify-between text-zinc-400">
              <span>Minted</span>
              <span className="font-medium text-zinc-200">
                {formatMintDate(objekt.mintedAt)}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-400">
              <span>Status</span>
              <span
                className={
                  objekt.transferable ? "text-emerald-300" : "text-zinc-300"
                }
              >
                {objekt.transferable ? "Transferable" : "Non-Transferable"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-zinc-400">
              <span>Token ID</span>
              <button
                type="button"
                onClick={handleCopyTokenId}
                className="inline-flex items-center gap-1 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-200 hover:bg-violet-500/25 hover:text-violet-200"
              >
                <span>
                  {objekt.tokenId.length > 10
                    ? `${objekt.tokenId.slice(0, 6)}…${objekt.tokenId.slice(-3)}`
                    : objekt.tokenId}
                </span>
                {copied ? (
                  <Check className="h-2.5 w-2.5 text-emerald-400" />
                ) : (
                  <Copy className="h-2.5 w-2.5" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-center gap-1 pt-1 text-[9px] text-zinc-500">
              <RotateCw className="h-2.5 w-2.5" />
              <span>Click to flip front</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
