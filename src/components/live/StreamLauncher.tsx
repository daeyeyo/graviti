"use client";

import { useState } from "react";
import {
  Bookmark,
  Clock,
  Hash,
  Link2,
  Play,
  Shield,
  Sparkles,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { createCosmoClient, DEMO_STREAMS } from "@/lib/cosmoClient";
import { useGravitiStore } from "@/lib/store";
import type { LiveStreamSource, StreamPreset } from "@/types/cosmo";

type LauncherMode = "url" | "room";

export function StreamLauncher() {
  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const apiBaseUrl = useGravitiStore((s) => s.apiBaseUrl);
  const activeStream = useGravitiStore((s) => s.activeStream);
  const savedPresets = useGravitiStore((s) => s.savedPresets);
  const streamHistory = useGravitiStore((s) => s.streamHistory);
  const useProxyDefault = useGravitiStore((s) => s.settings.useProxy);

  const setActiveStream = useGravitiStore((s) => s.setActiveStream);
  const addPreset = useGravitiStore((s) => s.addPreset);
  const removePreset = useGravitiStore((s) => s.removePreset);
  const updateSettings = useGravitiStore((s) => s.updateSettings);
  const openAuthModal = useGravitiStore((s) => s.openAuthModal);

  const [mode, setMode] = useState<LauncherMode>("url");
  const [inputValue, setInputValue] = useState("");
  const [labelValue, setLabelValue] = useState("");
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const launchPreset = (preset: StreamPreset) => {
    setError(null);
    const source: LiveStreamSource = {
      id: preset.id,
      url: preset.url,
      title: preset.name,
      artist: preset.artist,
      roomId: preset.roomId,
      chatWsUrl: preset.chatWsUrl,
      useProxy: preset.useProxy,
      isDemo: preset.isDemo,
    };
    setActiveStream(source);
  };

  const handleConnect = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const trimmed = inputValue.trim();

    if (!trimmed) {
      setError(
        mode === "url"
          ? "Paste an .m3u8 HLS stream URL to connect."
          : "Enter an active COSMO live room ID."
      );
      return;
    }

    if (mode === "url") {
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setError("Stream URL must start with http:// or https://.");
          return;
        }
      } catch {
        setError("Invalid stream URL format.");
        return;
      }

      const title =
        labelValue.trim() ||
        trimmed.split("/").pop()?.split("?")[0] ||
        "Live HLS Stream";

      setActiveStream({
        id: `live-${Date.now().toString(36)}`,
        url: trimmed,
        title,
        useProxy: useProxyDefault,
      });
      return;
    }

    // Room ID lookup via CosmoClient
    if (!bearerToken) {
      setError("Connect your COSMO Bearer Token to resolve Room IDs.");
      openAuthModal("token");
      return;
    }

    setLoadingRoom(true);
    try {
      const client = createCosmoClient({ bearerToken, apiBaseUrl });
      const room = await client.live.getRoom(trimmed);
      setActiveStream({
        id: `room-${room.id}`,
        url: room.hlsUrl,
        title: room.title || `${room.memberName} (${room.artist})`,
        artist: room.artist,
        roomId: room.id,
        chatWsUrl: room.chatWsUrl,
        useProxy: useProxyDefault,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resolve COSMO live room."
      );
    } finally {
      setLoadingRoom(false);
    }
  };

  const handleSaveCurrentPreset = () => {
    if (activeStream) {
      addPreset({
        name: activeStream.title,
        url: activeStream.url,
        artist: activeStream.artist,
        roomId: activeStream.roomId,
        chatWsUrl: activeStream.chatWsUrl,
        useProxy: activeStream.useProxy,
      });
      return;
    }

    if (mode === "url" && inputValue.trim()) {
      addPreset({
        name: labelValue.trim() || "Saved Stream",
        url: inputValue.trim(),
        useProxy: useProxyDefault,
      });
    }
  };

  return (
    <section className="graviti-card rounded-2xl p-3.5 sm:p-4">
      <form
        onSubmit={handleConnect}
        className="flex flex-col gap-2.5 lg:flex-row lg:items-center"
      >
        {/* Mode Switcher */}
        <div className="flex shrink-0 rounded-xl border border-white/[0.08] bg-[#09090b] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("url");
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              mode === "url"
                ? "bg-violet-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>HLS URL</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("room");
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              mode === "room"
                ? "bg-violet-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Hash className="h-3.5 w-3.5" />
            <span>Room ID</span>
          </button>
        </div>

        {/* Inputs */}
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={
              mode === "url"
                ? "Paste .m3u8 HLS stream URL..."
                : "Enter COSMO live room ID (e.g. room_01abc)..."
            }
            aria-label={mode === "url" ? "HLS stream URL" : "COSMO room ID"}
            className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
          />

          {mode === "url" && (
            <input
              type="text"
              value={labelValue}
              onChange={(e) => setLabelValue(e.target.value)}
              placeholder="Title (optional)"
              aria-label="Stream title"
              className="w-full rounded-xl border border-white/[0.08] bg-[#09090b] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none sm:w-44"
            />
          )}
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateSettings({ useProxy: !useProxyDefault })}
            title="Toggle CORS & Bearer Header Proxy (/api/proxy)"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
              useProxyDefault
                ? "border-violet-500/40 bg-violet-500/12 text-violet-200"
                : "border-white/[0.08] bg-[#09090b] text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Proxy {useProxyDefault ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCurrentPreset}
            disabled={!activeStream && !inputValue.trim()}
            title="Save current stream to presets"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#09090b] px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.16] hover:text-white disabled:opacity-40"
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Save Preset</span>
          </button>

          <button
            type="submit"
            disabled={loadingRoom}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{loadingRoom ? "Connecting..." : "Connect"}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Quick Presets & History Strip */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-2.5">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
          <Sparkles className="h-3 w-3 text-violet-400" />
          Quick Launch:
        </span>

        {savedPresets.map((preset) => {
          const isPlaying = activeStream?.url === preset.url;
          const isBuiltInDemo = DEMO_STREAMS.some((d) => d.id === preset.id);
          return (
            <div
              key={preset.id}
              className={`group inline-flex items-center rounded-lg border text-xs transition-colors ${
                isPlaying
                  ? "border-violet-500/45 bg-violet-500/15 text-violet-200"
                  : "border-white/[0.08] bg-[#09090b] text-zinc-300 hover:border-white/[0.16] hover:text-white"
              }`}
            >
              <button
                type="button"
                onClick={() => launchPreset(preset)}
                className="flex items-center gap-1.5 px-2.5 py-1"
              >
                {preset.artist && (
                  <span className="rounded bg-white/[0.06] px-1 py-0.5 text-[10px] font-medium text-zinc-400">
                    {preset.artist}
                  </span>
                )}
                <span className="max-w-[200px] truncate">{preset.name}</span>
              </button>
              {!isBuiltInDemo && (
                <button
                  type="button"
                  onClick={() => removePreset(preset.id)}
                  aria-label={`Remove ${preset.name}`}
                  className="pr-2 text-zinc-500 opacity-70 hover:text-red-400 hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}

        {streamHistory.slice(0, 3).map((entry) => {
          if (savedPresets.some((p) => p.url === entry.url)) return null;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() =>
                setActiveStream({
                  id: entry.id,
                  url: entry.url,
                  title: entry.title,
                  artist: entry.artist,
                  roomId: entry.roomId,
                  useProxy: entry.useProxy,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-[#09090b]/70 px-2.5 py-1 text-xs text-zinc-400 transition-colors hover:border-white/[0.14] hover:text-zinc-200"
            >
              <Clock className="h-3 w-3 text-zinc-500" />
              <span className="max-w-[160px] truncate">{entry.title}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
