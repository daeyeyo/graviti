"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import {
  Activity,
  Camera,
  CircleDot,
  Download,
  Maximize2,
  MessageSquare,
  Minimize2,
  Monitor,
  Pause,
  PictureInPicture2,
  Pin,
  PinOff,
  Play,
  Radio,
  RefreshCw,
  Settings2,
  Smartphone,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  AlertTriangle,
} from "lucide-react";
import { useStreamRecorder } from "@/hooks/useStreamRecorder";
import { DEMO_STREAMS } from "@/lib/cosmoClient";
import { useGravitiStore } from "@/lib/store";
import { isTauriRuntime, toggleMiniPlayerWindow } from "@/lib/tauriDesktop";
import type { LiveQualityLevel } from "@/types/cosmo";

interface StreamStats {
  resolution: string;
  bitrateKbps: number;
  bufferSec: number;
  latencySec: number;
  levelLabel: string;
}

function formatDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LivePlayer() {
  const activeStream = useGravitiStore((s) => s.activeStream);
  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const settings = useGravitiStore((s) => s.settings);
  const setActiveStream = useGravitiStore((s) => s.setActiveStream);
  const updateSettings = useGravitiStore((s) => s.updateSettings);
  const setLayoutMode = useGravitiStore((s) => s.setLayoutMode);
  const toggleChat = useGravitiStore((s) => s.toggleChat);
  const openAuthModal = useGravitiStore((s) => s.openAuthModal);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isTauri, setIsTauri] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [qualityLevels, setQualityLevels] = useState<LiveQualityLevel[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(-1);
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [stats, setStats] = useState<StreamStats>({
    resolution: "—",
    bitrateKbps: 0,
    bufferSec: 0,
    latencySec: 0,
    levelLabel: "Auto",
  });

  const {
    isRecording,
    durationSec,
    recordedBytes,
    error: recorderError,
    lastSavedPath,
    clips,
    startRecording,
    stopRecording,
    captureSnapshot,
    downloadClip,
    clearClips,
  } = useStreamRecorder(videoRef, activeStream?.title ?? "graviti-live");

  useEffect(() => {
    setIsTauri(isTauriRuntime());
  }, []);

  const resolvedPlaybackUrl = useMemo(() => {
    if (!activeStream) return "";
    const shouldProxy = activeStream.useProxy && settings.useProxy;
    if (!shouldProxy) return activeStream.url;
    return `/api/proxy?url=${encodeURIComponent(activeStream.url)}`;
  }, [activeStream, settings.useProxy]);

  // Sync volume & mute to video element
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = settings.volume;
    video.muted = settings.muted;
  }, [settings.volume, settings.muted]);

  // Initialize hls.js or native HLS playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeStream || !resolvedPlaybackUrl) {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      setQualityLevels([]);
      setSelectedLevel(-1);
      setPlayerError(null);
      setIsPlaying(false);
      return;
    }

    setPlayerError(null);
    setIsBuffering(true);
    setQualityLevels([]);
    setSelectedLevel(-1);

    let networkRetries = 0;
    let mediaRetries = 0;

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: settings.lowLatencyMode,
        backBufferLength: 30,
        maxBufferLength: settings.lowLatencyMode ? 12 : 30,
        xhrSetup: (xhr) => {
          if (bearerToken && activeStream.useProxy && settings.useProxy) {
            xhr.setRequestHeader("x-cosmo-token", bearerToken);
          }
          if (activeStream.customHeaders) {
            for (const [k, v] of Object.entries(activeStream.customHeaders)) {
              xhr.setRequestHeader(k, v);
            }
          }
        },
      });

      hlsRef.current = hls;

      hls.on(Hls.Events.MEDIA_ATTACHED, () => {
        hls.loadSource(resolvedPlaybackUrl);
      });

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        const mapped: LiveQualityLevel[] = data.levels.map((lvl, idx) => ({
          index: idx,
          height: lvl.height,
          width: lvl.width,
          bitrate: lvl.bitrate,
          label: lvl.height
            ? `${lvl.height}p`
            : `${Math.round(lvl.bitrate / 1000)} kbps`,
        }));
        setQualityLevels(mapped);
        setIsBuffering(false);
        void video.play().catch(() => {
          // Autoplay may be blocked by browser policy until user interacts
        });
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const level = hls.levels[data.level];
        if (!level) return;
        setStats((prev) => ({
          ...prev,
          resolution:
            level.width && level.height ? `${level.width}×${level.height}` : "—",
          bitrateKbps: Math.round(level.bitrate / 1000),
          levelLabel: level.height ? `${level.height}p` : `L${data.level}`,
        }));
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;

        if (
          data.type === Hls.ErrorTypes.NETWORK_ERROR &&
          networkRetries < 2
        ) {
          networkRetries += 1;
          setIsBuffering(true);
          hls.startLoad();
          return;
        }

        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < 2) {
          mediaRetries += 1;
          if (mediaRetries === 2) hls.swapAudioCodec();
          hls.recoverMediaError();
          return;
        }

        setIsBuffering(false);
        setPlayerError(
          data.details
            ? `Stream error (${data.details}). Try toggling CORS Proxy or retrying.`
            : "Fatal HLS stream playback error."
        );
      });

      hls.attachMedia(video);

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }

    // Native Safari HLS fallback
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = resolvedPlaybackUrl;
      void video.play().catch(() => {});
      return () => {
        video.removeAttribute("src");
        video.load();
      };
    }

    setPlayerError("HLS playback is not supported in this browser.");
    setIsBuffering(false);
  }, [
    activeStream,
    resolvedPlaybackUrl,
    bearerToken,
    settings.lowLatencyMode,
    settings.useProxy,
    reloadNonce,
  ]);

  // Periodic buffer & latency stats update
  useEffect(() => {
    if (!activeStream || !settings.showStats) return;

    const interval = setInterval(() => {
      const video = videoRef.current;
      const hls = hlsRef.current;
      if (!video) return;

      let bufferSec = 0;
      if (video.buffered.length > 0) {
        const end = video.buffered.end(video.buffered.length - 1);
        bufferSec = Math.max(0, end - video.currentTime);
      }

      const latencySec = hls?.latency ?? 0;

      setStats((prev) => ({
        ...prev,
        resolution:
          video.videoWidth && video.videoHeight
            ? `${video.videoWidth}×${video.videoHeight}`
            : prev.resolution,
        bufferSec: Number(bufferSec.toFixed(1)),
        latencySec: Number(Math.max(0, latencySec).toFixed(1)),
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [activeStream, settings.showStats]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const jumpToLiveEdge = useCallback(() => {
    const video = videoRef.current;
    const hls = hlsRef.current;
    if (!video) return;
    if (hls && typeof hls.liveSyncPosition === "number" && hls.liveSyncPosition > 0) {
      video.currentTime = hls.liveSyncPosition;
    } else if (video.seekable.length > 0) {
      video.currentTime = video.seekable.end(video.seekable.length - 1);
    }
    void video.play().catch(() => {});
  }, []);

  const handleSelectQuality = (levelIndex: number) => {
    setSelectedLevel(levelIndex);
    setQualityMenuOpen(false);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // ignore PiP rejection
    }
  };

  const toggleMiniPlayer = async () => {
    const next = !alwaysOnTop;
    const applied = await toggleMiniPlayerWindow(next);
    if (applied) {
      setAlwaysOnTop(next);
      if (next) {
        setLayoutMode("portrait");
        if (settings.chatOpen) toggleChat();
      }
    }
  };

  const launchFirstDemo = () => {
    const first = DEMO_STREAMS[0];
    if (!first) return;
    setActiveStream({
      id: first.id,
      url: first.url,
      title: first.name,
      artist: first.artist,
      useProxy: first.useProxy,
      isDemo: first.isDemo,
    });
  };

  const isPortrait = settings.layoutMode === "portrait";

  return (
    <div className="space-y-3">
      {/* Theater Stage Container */}
      <div
        ref={containerRef}
        className="graviti-card relative flex flex-col overflow-hidden rounded-2xl"
      >
        {/* Top Control Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0d0d10] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                activeStream
                  ? "border border-emerald-500/35 bg-emerald-500/12 text-emerald-300"
                  : "border border-white/[0.08] bg-white/[0.04] text-zinc-400"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeStream ? "animate-live-dot bg-emerald-400" : "bg-zinc-500"
                }`}
              />
              {activeStream ? "LIVE" : "STANDBY"}
            </span>

            <span className="truncate text-xs font-medium text-zinc-200 sm:text-sm">
              {activeStream ? activeStream.title : "No Stream Connected"}
            </span>

            {activeStream?.artist && (
              <span className="hidden rounded-md border border-violet-500/30 bg-violet-500/12 px-2 py-0.5 text-[10px] font-semibold text-violet-300 sm:inline-block">
                {activeStream.artist}
              </span>
            )}

            {isRecording && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-red-300">
                <CircleDot className="h-3 w-3 animate-pulse text-red-400" />
                REC {formatDuration(durationSec)} • {formatBytes(recordedBytes)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Aspect Mode Switch */}
            <div className="flex rounded-lg border border-white/[0.08] bg-[#09090b] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setLayoutMode("portrait")}
                title="9:16 Portrait Idol View"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors ${
                  isPortrait
                    ? "bg-violet-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Smartphone className="h-3 w-3" />
                <span>9:16</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode("theater")}
                title="16:9 Widescreen Theater View"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors ${
                  !isPortrait
                    ? "bg-violet-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Monitor className="h-3 w-3" />
                <span>16:9</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  videoFit:
                    settings.videoFit === "contain" ? "cover" : "contain",
                })
              }
              title="Toggle video fit (Contain / Cover)"
              className="rounded-lg border border-white/[0.08] bg-[#09090b] px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-white/[0.16] hover:text-white"
            >
              {settings.videoFit === "contain" ? "Fit" : "Fill"}
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ showStats: !settings.showStats })}
              title="Toggle HLS Telemetry HUD"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                settings.showStats
                  ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                  : "border-white/[0.08] bg-[#09090b] text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Activity className="h-3 w-3" />
              <span className="hidden sm:inline">Stats</span>
            </button>

            <button
              type="button"
              onClick={toggleChat}
              title={settings.chatOpen ? "Hide Live Chat" : "Show Live Chat"}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                settings.chatOpen
                  ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                  : "border-white/[0.08] bg-[#09090b] text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <MessageSquare className="h-3 w-3" />
              <span className="hidden sm:inline">Chat</span>
            </button>

            {isTauri && (
              <button
                type="button"
                onClick={() => void toggleMiniPlayer()}
                title={
                  alwaysOnTop
                    ? "Exit Always-on-Top Mini Player"
                    : "Pin Always-on-Top 9:16 Mini Player"
                }
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  alwaysOnTop
                    ? "border-violet-500/45 bg-violet-600 text-white"
                    : "border-white/[0.08] bg-[#09090b] text-zinc-300 hover:border-violet-500/40 hover:text-violet-200"
                }`}
              >
                {alwaysOnTop ? (
                  <PinOff className="h-3 w-3" />
                ) : (
                  <Pin className="h-3 w-3 text-violet-400" />
                )}
                <span>{alwaysOnTop ? "Pinned" : "Mini Pin"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Video Viewport Stage */}
        <div className="relative flex min-h-[380px] flex-1 items-center justify-center bg-[#060608] p-2 sm:min-h-[520px] sm:p-4">
          {!activeStream ? (
            <div className="flex max-w-md flex-col items-center px-4 py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-500/30 bg-violet-500/12 text-violet-400">
                <Radio className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-zinc-100">
                Ready for Live Broadcast
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                Connect an adaptive <code className="text-zinc-300">.m3u8</code>{" "}
                stream URL, enter a COSMO room ID, or launch a public HLS demo
                to test 9:16 Portrait mode and live recording.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={launchFirstDemo}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Launch Demo HLS Stream</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("stream")}
                  className="rounded-xl border border-white/[0.1] bg-[#121215] px-4 py-2 text-xs font-medium text-zinc-300 hover:border-white/[0.2] hover:text-white"
                >
                  Open Custom Stream Modal
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`relative overflow-hidden rounded-xl border border-white/[0.08] bg-black transition-all duration-200 ${
                isPortrait
                  ? "aspect-[9/16] h-[520px] max-h-[72vh] w-auto shadow-[0_0_50px_-15px_rgba(139,92,246,0.35)] sm:h-[580px]"
                  : "aspect-video w-full max-w-5xl"
              }`}
            >
              <video
                ref={videoRef}
                playsInline
                crossOrigin="anonymous"
                onClick={togglePlayPause}
                onPlay={() => {
                  setIsPlaying(true);
                  setIsBuffering(false);
                }}
                onPause={() => setIsPlaying(false)}
                onWaiting={() => setIsBuffering(true)}
                onPlaying={() => setIsBuffering(false)}
                className={`h-full w-full cursor-pointer ${
                  settings.videoFit === "cover"
                    ? "object-cover"
                    : "object-contain"
                }`}
              />

              {/* Buffering Overlay */}
              {isBuffering && !playerError && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
                  <div className="flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#121215]/90 px-3.5 py-1.5 text-xs text-zinc-200">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-violet-400" />
                    <span>Buffering stream...</span>
                  </div>
                </div>
              )}

              {/* Error Overlay */}
              {playerError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-5 text-center backdrop-blur-sm">
                  <AlertTriangle className="h-8 w-8 text-amber-400" />
                  <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-zinc-200">
                    {playerError}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReloadNonce((n) => n + 1)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-500"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry Stream</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings({ useProxy: !settings.useProxy })
                      }
                      className="rounded-lg border border-white/[0.12] bg-[#121215] px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
                    >
                      Switch Proxy ({settings.useProxy ? "OFF" : "ON"})
                    </button>
                  </div>
                </div>
              )}

              {/* Stats HUD */}
              {settings.showStats && (
                <div className="pointer-events-none absolute left-3 top-3 rounded-xl border border-white/[0.1] bg-[#09090b]/85 p-2.5 font-mono text-[11px] text-zinc-300 backdrop-blur-md">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <span className="text-zinc-500">RES</span>
                    <span>{stats.resolution}</span>
                    <span className="text-zinc-500">BITRATE</span>
                    <span>
                      {stats.bitrateKbps ? `${stats.bitrateKbps} kbps` : "—"}
                    </span>
                    <span className="text-zinc-500">BUFFER</span>
                    <span>{stats.bufferSec}s</span>
                    <span className="text-zinc-500">LATENCY</span>
                    <span>{stats.latencySec}s</span>
                    <span className="text-zinc-500">PROXY</span>
                    <span>{settings.useProxy ? "Active" : "Direct"}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Player Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#0d0d10] px-4 py-2.5">
          {/* Left Transport + Volume */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!activeStream}
              onClick={togglePlayPause}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-100 transition-colors hover:bg-violet-600 disabled:opacity-40"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              disabled={!activeStream}
              onClick={jumpToLiveEdge}
              className="rounded-lg border border-white/[0.08] bg-[#09090b] px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-violet-500/40 hover:text-violet-200 disabled:opacity-40"
            >
              Live Edge
            </button>

            <div className="hidden items-center gap-1.5 pl-1 sm:flex">
              <button
                type="button"
                onClick={() => updateSettings({ muted: !settings.muted })}
                aria-label={settings.muted ? "Unmute" : "Mute"}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              >
                {settings.muted || settings.volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.muted ? 0 : settings.volume}
                onChange={(e) =>
                  updateSettings({
                    volume: Number(e.target.value),
                    muted: Number(e.target.value) === 0,
                  })
                }
                aria-label="Volume"
                className="h-1 w-20 cursor-pointer accent-violet-500"
              />
            </div>
          </div>

          {/* Right Recorder, Snapshot, Quality & Display */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Record / Stop */}
            <button
              type="button"
              disabled={!activeStream}
              onClick={isRecording ? stopRecording : startRecording}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                isRecording
                  ? "border-red-500/50 bg-red-500/20 text-red-200 hover:bg-red-500/30"
                  : "border-white/[0.08] bg-[#09090b] text-zinc-200 hover:border-violet-500/40 hover:text-violet-200"
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  <span>Stop Rec</span>
                </>
              ) : (
                <>
                  <CircleDot className="h-3.5 w-3.5 text-red-400" />
                  <span>Record</span>
                </>
              )}
            </button>

            {/* PNG Snapshot */}
            <button
              type="button"
              disabled={!activeStream}
              onClick={captureSnapshot}
              title="Capture PNG frame snapshot"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#09090b] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-white/[0.16] hover:text-white disabled:opacity-40"
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Snap</span>
            </button>

            {/* Quality Selector */}
            <div className="relative">
              <button
                type="button"
                disabled={qualityLevels.length === 0}
                onClick={() => setQualityMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#09090b] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-white/[0.16] hover:text-white disabled:opacity-40"
              >
                <Settings2 className="h-3.5 w-3.5 text-violet-400" />
                <span>
                  {selectedLevel === -1
                    ? `Auto (${stats.levelLabel})`
                    : (qualityLevels.find((l) => l.index === selectedLevel)
                        ?.label ?? "Auto")}
                </span>
              </button>

              {qualityMenuOpen && qualityLevels.length > 0 && (
                <div className="absolute bottom-full right-0 z-20 mb-2 w-40 overflow-hidden rounded-xl border border-white/[0.1] bg-[#121215] p-1 shadow-xl">
                  <button
                    type="button"
                    onClick={() => handleSelectQuality(-1)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      selectedLevel === -1
                        ? "bg-violet-600 text-white"
                        : "text-zinc-300 hover:bg-white/[0.06]"
                    }`}
                  >
                    <span>Auto</span>
                    <span className="text-[10px] opacity-75">ABR</span>
                  </button>
                  {qualityLevels
                    .slice()
                    .sort((a, b) => b.height - a.height)
                    .map((lvl) => (
                      <button
                        key={lvl.index}
                        type="button"
                        onClick={() => handleSelectQuality(lvl.index)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                          selectedLevel === lvl.index
                            ? "bg-violet-600 text-white"
                            : "text-zinc-300 hover:bg-white/[0.06]"
                        }`}
                      >
                        <span>{lvl.label}</span>
                        <span className="font-mono text-[10px] opacity-70">
                          {Math.round(lvl.bitrate / 1000)}k
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!activeStream}
              onClick={togglePiP}
              title="Picture-in-Picture"
              className="hidden h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#09090b] text-zinc-300 hover:text-white disabled:opacity-40 sm:inline-flex"
            >
              <PictureInPicture2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#09090b] text-zinc-300 hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {lastSavedPath && (
          <div className="border-t border-emerald-500/25 bg-emerald-500/10 px-4 py-2 font-mono text-[11px] text-emerald-300">
            Saved directly to disk: {lastSavedPath}
          </div>
        )}

        {recorderError && (
          <div className="border-t border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs text-amber-300">
            Recorder: {recorderError}
          </div>
        )}
      </div>

      {/* Recorded Clips Tray */}
      {clips.length > 0 && (
        <section className="graviti-card rounded-2xl p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-zinc-200">
              Captured Session Clips ({clips.length})
            </h3>
            <button
              type="button"
              onClick={clearClips}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-red-300"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear Clips</span>
            </button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {clips.map((clip) => (
              <div
                key={clip.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#09090b] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs text-zinc-200">
                    {clip.filename}
                  </p>
                  <p className="truncate text-[11px] text-zinc-500">
                    {formatDuration(clip.durationSec)} •{" "}
                    {formatBytes(clip.sizeBytes)}
                    {clip.savedPath ? ` • Saved to ${clip.savedPath}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadClip(clip)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/12 px-2.5 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
