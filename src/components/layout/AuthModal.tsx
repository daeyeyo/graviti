"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileUp,
  KeyRound,
  Link2,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { createCosmoClient, DEFAULT_COSMO_API_BASE_URL } from "@/lib/cosmoClient";
import { useGravitiStore, type AuthModalTab } from "@/lib/store";
import type { ArtistSlug } from "@/types/cosmo";

const ARTIST_OPTIONS: ArtistSlug[] = ["tripleS", "ARTMS", "idntt", "Custom"];

interface CapturedStreamPayload {
  url?: string;
  hlsUrl?: string;
  streamUrl?: string;
  playbackUrl?: string;
  title?: string;
  artist?: string;
  memberName?: string;
  roomId?: string;
  chatWsUrl?: string;
}

interface CapturedSessionPayload {
  bearerToken?: string;
  token?: string;
  accessToken?: string;
  apiBaseUrl?: string;
  baseUrl?: string;
  hlsUrl?: string;
  streamUrl?: string;
  chatWsUrl?: string;
  roomId?: string;
  title?: string;
  artist?: string;
  latestStream?: CapturedStreamPayload | null;
  liveRooms?: CapturedStreamPayload[];
  profile?: {
    nickname?: string;
  } | null;
}

function isJsonObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

export function AuthModal() {
  const router = useRouter();
  const isOpen = useGravitiStore((s) => s.authModalOpen);
  const activeTab = useGravitiStore((s) => s.authModalTab);
  const openAuthModal = useGravitiStore((s) => s.openAuthModal);
  const closeAuthModal = useGravitiStore((s) => s.closeAuthModal);

  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const apiBaseUrl = useGravitiStore((s) => s.apiBaseUrl);
  const settings = useGravitiStore((s) => s.settings);
  const streamHistory = useGravitiStore((s) => s.streamHistory);

  const setBearerToken = useGravitiStore((s) => s.setBearerToken);
  const setApiBaseUrl = useGravitiStore((s) => s.setApiBaseUrl);
  const clearAuth = useGravitiStore((s) => s.clearAuth);
  const setActiveStream = useGravitiStore((s) => s.setActiveStream);
  const addPreset = useGravitiStore((s) => s.addPreset);
  const updateSettings = useGravitiStore((s) => s.updateSettings);
  const clearHistory = useGravitiStore((s) => s.clearHistory);

  // Token tab local state
  const [tokenInput, setTokenInput] = useState(bearerToken);
  const [baseUrlInput, setBaseUrlInput] = useState(apiBaseUrl);
  const [showToken, setShowToken] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyState, setVerifyState] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  // Quick Import Captured Session state
  const [importOpen, setImportOpen] = useState(false);
  const [importRaw, setImportRaw] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Custom Stream tab local state
  const [streamUrl, setStreamUrl] = useState("");
  const [streamTitle, setStreamTitle] = useState("");
  const [streamArtist, setStreamArtist] = useState<ArtistSlug>("tripleS");
  const [streamUseProxy, setStreamUseProxy] = useState(settings.useProxy);
  const [saveAsPreset, setSaveAsPreset] = useState(true);
  const [streamError, setStreamError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTokenInput(bearerToken);
      setBaseUrlInput(apiBaseUrl);
      setStreamUseProxy(settings.useProxy);
      setVerifyState(null);
      setStreamError(null);
    }
  }, [isOpen, bearerToken, apiBaseUrl, settings.useProxy]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeAuthModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeAuthModal]);

  if (!isOpen) return null;

  const handleSaveToken = () => {
    setBearerToken(tokenInput);
    setApiBaseUrl(baseUrlInput || DEFAULT_COSMO_API_BASE_URL);
    setVerifyState({
      kind: "success",
      message: tokenInput.trim()
        ? "Token saved to local browser storage."
        : "Token cleared.",
    });
  };

  const handleVerifyToken = async () => {
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setVerifyState({
        kind: "error",
        message: "Enter a Bearer token first.",
      });
      return;
    }

    setVerifying(true);
    setVerifyState(null);
    const client = createCosmoClient({
      bearerToken: trimmed,
      apiBaseUrl: baseUrlInput || DEFAULT_COSMO_API_BASE_URL,
    });
    const result = await client.auth.verifyToken();
    setVerifying(false);

    if (result.valid) {
      setBearerToken(trimmed);
      setApiBaseUrl(baseUrlInput || DEFAULT_COSMO_API_BASE_URL);
      setVerifyState({
        kind: "success",
        message: result.profile?.nickname
          ? `Verified as ${result.profile.nickname}`
          : "COSMO token verified and saved.",
      });
    } else {
      setVerifyState({
        kind: "error",
        message:
          result.error ??
          "Verification failed. Token can still be saved for manual proxy injection.",
      });
    }
  };

  const applyCapturedSession = (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setVerifyState({
        kind: "error",
        message: "Paste a captured_session.json snippet or Bearer token first.",
      });
      return;
    }

    // Case 1: Raw Bearer token or Authorization header line
    if (!trimmed.startsWith("{")) {
      const cleanedToken = trimmed
        .replace(/^authorization\s*:\s*/i, "")
        .replace(/^bearer\s+/i, "")
        .trim();

      if (!cleanedToken || cleanedToken.includes(" ")) {
        setVerifyState({
          kind: "error",
          message:
            "Input does not look like valid JSON or a Bearer token string.",
        });
        return;
      }

      setTokenInput(cleanedToken);
      setBearerToken(cleanedToken);
      setImportOpen(false);
      setImportRaw("");
      setVerifyState({
        kind: "success",
        message: "Imported Bearer token into Graviti store.",
      });
      return;
    }

    // Case 2: JSON payload from tools/captured_session.json
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      setVerifyState({
        kind: "error",
        message: "Invalid JSON format. Check your pasted captured_session.json.",
      });
      return;
    }

    if (!isJsonObject(parsed)) {
      setVerifyState({
        kind: "error",
        message: "Expected a JSON object from captured_session.json.",
      });
      return;
    }

    const session = parsed as CapturedSessionPayload;
    const importedPieces: string[] = [];

    const nextToken = (
      session.bearerToken ??
      session.token ??
      session.accessToken ??
      ""
    )
      .replace(/^bearer\s+/i, "")
      .trim();

    if (nextToken) {
      setTokenInput(nextToken);
      setBearerToken(nextToken);
      importedPieces.push("Bearer token");
    }

    const nextBaseUrl = (session.apiBaseUrl ?? session.baseUrl ?? "").trim();
    if (nextBaseUrl) {
      setBaseUrlInput(nextBaseUrl);
      setApiBaseUrl(nextBaseUrl);
      importedPieces.push("API base URL");
    }

    const firstRoom = Array.isArray(session.liveRooms)
      ? session.liveRooms[0]
      : undefined;
    const streamCandidate: CapturedStreamPayload | undefined =
      session.latestStream ??
      firstRoom ??
      (session.hlsUrl || session.streamUrl
        ? {
            hlsUrl: session.hlsUrl,
            streamUrl: session.streamUrl,
            chatWsUrl: session.chatWsUrl,
            roomId: session.roomId,
            title: session.title,
            artist: session.artist,
          }
        : undefined);

    const nextStreamUrl = (
      streamCandidate?.url ??
      streamCandidate?.hlsUrl ??
      streamCandidate?.streamUrl ??
      streamCandidate?.playbackUrl ??
      ""
    ).trim();

    if (nextStreamUrl) {
      const nextTitle =
        streamCandidate?.title ||
        (streamCandidate?.memberName
          ? `${streamCandidate.memberName} Live`
          : "Captured COSMO Stream");

      setStreamUrl(nextStreamUrl);
      setStreamTitle(nextTitle);
      if (streamCandidate?.artist) {
        setStreamArtist(streamCandidate.artist);
      }

      addPreset({
        name: nextTitle,
        url: nextStreamUrl,
        artist: streamCandidate?.artist,
        roomId: streamCandidate?.roomId,
        chatWsUrl: streamCandidate?.chatWsUrl,
        useProxy: settings.useProxy,
      });

      setActiveStream({
        id: `captured-${Date.now().toString(36)}`,
        url: nextStreamUrl,
        title: nextTitle,
        artist: streamCandidate?.artist,
        roomId: streamCandidate?.roomId,
        chatWsUrl: streamCandidate?.chatWsUrl,
        useProxy: settings.useProxy,
      });

      importedPieces.push(`stream "${nextTitle}"`);
    }

    if (importedPieces.length === 0) {
      setVerifyState({
        kind: "error",
        message:
          "No bearerToken, apiBaseUrl, or stream URL found in the JSON payload.",
      });
      return;
    }

    setImportRaw("");
    setImportOpen(false);
    setVerifyState({
      kind: "success",
      message: `Imported ${importedPieces.join(", ")}.`,
    });

    if (nextStreamUrl) {
      closeAuthModal();
      router.push("/live");
    }
  };

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportRaw(text);
    applyCapturedSession(text);
    event.target.value = "";
  };

  const handleLaunchCustomStream = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedUrl = streamUrl.trim();
    if (!trimmedUrl) {
      setStreamError("Please enter a valid .m3u8 HLS stream URL.");
      return;
    }
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setStreamError("Stream URL must start with http:// or https://.");
        return;
      }
    } catch {
      setStreamError("Invalid URL format.");
      return;
    }

    const title = streamTitle.trim() || "Custom HLS Stream";
    if (saveAsPreset) {
      addPreset({
        name: title,
        url: trimmedUrl,
        artist: streamArtist,
        useProxy: streamUseProxy,
      });
    }

    setActiveStream({
      id: `custom-${Date.now().toString(36)}`,
      url: trimmedUrl,
      title,
      artist: streamArtist,
      useProxy: streamUseProxy,
    });

    closeAuthModal();
    router.push("/live");
  };

  const tabs: { id: AuthModalTab; label: string; icon: typeof KeyRound }[] = [
    { id: "token", label: "COSMO Auth", icon: KeyRound },
    { id: "stream", label: "Custom Stream", icon: Link2 },
    { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Graviti Connection & Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="graviti-card graviti-violet-glow max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Graviti Connection &amp; Controls
              </h2>
              <p className="text-xs text-zinc-400">
                Local-first credentials &amp; stream configuration
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/[0.08] bg-[#0d0d10] px-3 pt-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => openAuthModal(tab.id)}
                className={`flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-violet-500 text-violet-300"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5">
          {activeTab === "token" && (
            <div className="space-y-4">
              {/* Quick Import Captured Session */}
              <div className="rounded-xl border border-violet-500/25 bg-violet-500/[0.06] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                    <span className="text-xs font-semibold text-violet-200">
                      Quick Import Captured Session
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#09090b] px-2 py-1 text-[11px] font-medium text-zinc-300 hover:text-white"
                    >
                      <FileUp className="h-3 w-3" />
                      <span>Load JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportOpen((prev) => !prev)}
                      className="rounded-lg border border-violet-500/35 bg-violet-500/15 px-2.5 py-1 text-[11px] font-medium text-violet-200 hover:bg-violet-500/25"
                    >
                      {importOpen ? "Hide Paste" : "Paste Snippet"}
                    </button>
                  </div>
                </div>

                {importOpen && (
                  <div className="mt-2.5 space-y-2">
                    <textarea
                      rows={4}
                      value={importRaw}
                      onChange={(e) => setImportRaw(e.target.value)}
                      placeholder='Paste tools/captured_session.json or "Bearer eyJ..."'
                      className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] p-2.5 font-mono text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-zinc-400">
                        Auto-fills token, API base URL &amp; active `.m3u8` stream
                      </span>
                      <button
                        type="button"
                        onClick={() => applyCapturedSession(importRaw)}
                        className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-500"
                      >
                        Import Session
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="cosmo-bearer-input"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  COSMO Bearer Token
                </label>
                <div className="relative">
                  <input
                    id="cosmo-bearer-input"
                    type={showToken ? "text" : "password"}
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] py-2.5 pl-3 pr-10 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
                    aria-label={showToken ? "Hide token" : "Show token"}
                  >
                    {showToken ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="cosmo-base-url"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  API Base URL
                </label>
                <input
                  id="cosmo-base-url"
                  type="url"
                  value={baseUrlInput}
                  onChange={(e) => setBaseUrlInput(e.target.value)}
                  placeholder={DEFAULT_COSMO_API_BASE_URL}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] leading-relaxed text-zinc-400">
                Tokens are stored exclusively in your browser&apos;s{" "}
                <code className="text-zinc-300">localStorage</code> and
                forwarded server-side through{" "}
                <code className="text-zinc-300">/api/cosmo/...</code> and{" "}
                <code className="text-zinc-300">/api/proxy</code>.
              </p>

              {verifyState && (
                <div
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                    verifyState.kind === "success"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {verifyState.kind === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{verifyState.message}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    clearAuth();
                    setTokenInput("");
                    setVerifyState({
                      kind: "success",
                      message: "Stored token removed.",
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] px-3 py-2 text-xs font-medium text-zinc-400 hover:border-red-500/30 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={handleVerifyToken}
                    className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] disabled:opacity-50"
                  >
                    {verifying ? "Verifying..." : "Verify Token"}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToken}
                    className="rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500"
                  >
                    Save Credentials
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "stream" && (
            <form onSubmit={handleLaunchCustomStream} className="space-y-4">
              <div>
                <label
                  htmlFor="custom-stream-url"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  HLS Manifest URL (.m3u8)
                </label>
                <input
                  id="custom-stream-url"
                  type="url"
                  required
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  placeholder="https://example.com/live/master.m3u8"
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="custom-stream-title"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    Stream Label
                  </label>
                  <input
                    id="custom-stream-title"
                    type="text"
                    value={streamTitle}
                    onChange={(e) => setStreamTitle(e.target.value)}
                    placeholder="e.g. Seoyeon Live"
                    className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-stream-artist"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    Artist Tag
                  </label>
                  <select
                    id="custom-stream-artist"
                    value={streamArtist}
                    onChange={(e) => setStreamArtist(e.target.value)}
                    className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-xs text-zinc-100 focus:border-violet-500 focus:outline-none"
                  >
                    {ARTIST_OPTIONS.map((artist) => (
                      <option key={artist} value={artist}>
                        {artist}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-white/[0.06] bg-[#09090b] p-3">
                <label className="flex cursor-pointer items-center justify-between text-xs text-zinc-300">
                  <span>Route through Graviti CORS Proxy (/api/proxy)</span>
                  <input
                    type="checkbox"
                    checked={streamUseProxy}
                    onChange={(e) => setStreamUseProxy(e.target.checked)}
                    className="h-4 w-4 accent-violet-500"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between text-xs text-zinc-300">
                  <span>Save stream to quick presets</span>
                  <input
                    type="checkbox"
                    checked={saveAsPreset}
                    onChange={(e) => setSaveAsPreset(e.target.checked)}
                    className="h-4 w-4 accent-violet-500"
                  />
                </label>
              </div>

              {streamError && (
                <p className="text-xs text-red-400">{streamError}</p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeAuthModal}
                  className="rounded-lg border border-white/[0.08] px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Launch in Theater</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === "preferences" && (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-lg border border-white/[0.06] bg-[#09090b] p-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-zinc-200">
                      Default Aspect Mode
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Choose 9:16 mobile idol framing or 16:9 widescreen theater
                    </p>
                  </div>
                  <div className="flex rounded-lg border border-white/[0.08] bg-[#121215] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => updateSettings({ layoutMode: "portrait" })}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        settings.layoutMode === "portrait"
                          ? "bg-violet-600 text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      9:16
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSettings({ layoutMode: "theater" })}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        settings.layoutMode === "theater"
                          ? "bg-violet-600 text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      16:9
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between border-t border-white/[0.06] pt-2.5">
                  <div>
                    <p className="text-xs font-medium text-zinc-200">
                      Default to CORS Proxy
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Required for recording &amp; snapshots on cross-origin streams
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.useProxy}
                    onChange={(e) =>
                      updateSettings({ useProxy: e.target.checked })
                    }
                    className="h-4 w-4 accent-violet-500"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between border-t border-white/[0.06] pt-2.5">
                  <div>
                    <p className="text-xs font-medium text-zinc-200">
                      Low-Latency HLS Buffering
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Reduces live edge delay when supported by manifest
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.lowLatencyMode}
                    onChange={(e) =>
                      updateSettings({ lowLatencyMode: e.target.checked })
                    }
                    className="h-4 w-4 accent-violet-500"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#09090b] px-3.5 py-3">
                <div>
                  <p className="text-xs font-medium text-zinc-200">
                    Stream History ({streamHistory.length})
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Recently connected streams stored locally
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearHistory}
                  disabled={streamHistory.length === 0}
                  className="rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-xs text-zinc-400 hover:border-red-500/30 hover:text-red-300 disabled:opacity-40"
                >
                  Clear History
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
