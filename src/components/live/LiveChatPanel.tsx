"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  MessageSquare,
  Radio,
  Send,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useLiveChat } from "@/hooks/useLiveChat";
import { useGravitiStore } from "@/lib/store";

type ChatFilter = "all" | "artist";

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function LiveChatPanel() {
  const activeStream = useGravitiStore((s) => s.activeStream);
  const bearerToken = useGravitiStore((s) => s.bearerToken);
  const apiBaseUrl = useGravitiStore((s) => s.apiBaseUrl);

  const {
    messages,
    connectionMode,
    status,
    error,
    demoEnabled,
    setDemoEnabled,
    sendMessage,
  } = useLiveChat(activeStream, bearerToken, apiBaseUrl);

  const [filter, setFilter] = useState<ChatFilter>("all");
  const [draft, setDraft] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);

  const listRef = useRef<HTMLDivElement | null>(null);

  const visibleMessages =
    filter === "artist" ? messages.filter((m) => m.isArtist) : messages;

  useEffect(() => {
    if (!autoScroll || !listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [visibleMessages.length, autoScroll]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setAutoScroll(distanceFromBottom < 48);
  };

  const scrollToLatest = () => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
    setAutoScroll(true);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    const text = draft;
    setDraft("");
    await sendMessage(text);
  };

  const statusBadge = (() => {
    if (status === "connected") {
      return {
        label: connectionMode === "websocket" ? "WS Live" : "Polling",
        classes: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        icon: Wifi,
      };
    }
    if (status === "connecting") {
      return {
        label: "Connecting",
        classes: "border-amber-500/30 bg-amber-500/10 text-amber-300",
        icon: Radio,
      };
    }
    if (status === "demo") {
      return {
        label: "Demo Feed",
        classes: "border-violet-500/35 bg-violet-500/15 text-violet-300",
        icon: Sparkles,
      };
    }
    return {
      label: "Offline",
      classes: "border-white/[0.08] bg-white/[0.04] text-zinc-400",
      icon: WifiOff,
    };
  })();

  const StatusIcon = statusBadge.icon;

  return (
    <aside className="graviti-card flex h-[540px] flex-col overflow-hidden rounded-2xl lg:h-[680px]">
      {/* Chat Header */}
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-zinc-100">Live Chat</h2>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge.classes}`}
        >
          <StatusIcon className="h-3 w-3" />
          <span>{statusBadge.label}</span>
        </span>
      </div>

      {/* Filter & Adapter Controls */}
      <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0d0d10] px-3 py-2">
        <div className="flex rounded-lg border border-white/[0.08] bg-[#09090b] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              filter === "all"
                ? "bg-violet-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            All ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("artist")}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              filter === "artist"
                ? "bg-violet-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Artist Only
          </button>
        </div>

        {activeStream?.isDemo && (
          <button
            type="button"
            onClick={() => setDemoEnabled((prev) => !prev)}
            className="rounded-md border border-white/[0.08] px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200"
          >
            {demoEnabled ? "Pause Demo" : "Enable Demo"}
          </button>
        )}
      </div>

      {/* Message List */}
      <div className="relative flex-1 overflow-hidden">
        <div
          ref={listRef}
          onScroll={handleScroll}
          className="h-full space-y-2.5 overflow-y-auto p-3.5"
        >
          {!activeStream && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageSquare className="mb-2.5 h-7 w-7 text-zinc-700" />
              <p className="text-xs font-medium text-zinc-400">
                No active live room
              </p>
              <p className="mt-1 max-w-[220px] text-[11px] text-zinc-600">
                Connect a COSMO room ID or demo stream to enable live chat.
              </p>
            </div>
          )}

          {activeStream && visibleMessages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-xs font-medium text-zinc-400">
                {filter === "artist"
                  ? "No artist messages yet"
                  : "Waiting for chat messages"}
              </p>
              <p className="mt-1 max-w-[230px] text-[11px] text-zinc-600">
                {connectionMode === "idle"
                  ? "Raw .m3u8 URLs play video without a room chat endpoint."
                  : "New messages will stream here automatically."}
              </p>
            </div>
          )}

          {visibleMessages.map((msg) => {
            if (msg.isSystem) {
              return (
                <div
                  key={msg.id}
                  className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[11px] text-zinc-400"
                >
                  {msg.content}
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`rounded-xl border p-2.5 text-xs ${
                  msg.isArtist
                    ? "border-violet-500/35 bg-violet-500/12"
                    : "border-white/[0.05] bg-[#09090b]/70"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: msg.avatarColor ?? "#8b5cf6",
                      }}
                    />
                    <span
                      className={`truncate font-semibold ${
                        msg.isArtist ? "text-violet-200" : "text-zinc-200"
                      }`}
                    >
                      {msg.author}
                    </span>
                    {msg.isArtist && (
                      <span className="rounded bg-violet-500/30 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-violet-200">
                        Artist
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-[10px] text-zinc-600">
                    {formatMessageTime(msg.timestamp)}
                  </span>
                </div>
                <p className="break-words leading-relaxed text-zinc-300">
                  {msg.content}
                </p>
              </div>
            );
          })}
        </div>

        {!autoScroll && visibleMessages.length > 0 && (
          <button
            type="button"
            onClick={scrollToLatest}
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-violet-500/40 bg-[#121215]/95 px-3 py-1 text-[11px] font-medium text-violet-200 shadow-lg backdrop-blur-md hover:bg-violet-600 hover:text-white"
          >
            <ArrowDown className="h-3 w-3" />
            <span>Jump to latest</span>
          </button>
        )}
      </div>

      {error && (
        <div className="border-t border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-300">
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-white/[0.08] bg-[#0d0d10] p-3"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={!activeStream}
          placeholder={
            activeStream ? "Send a message..." : "Connect a stream to chat"
          }
          className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#09090b] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!activeStream || !draft.trim()}
          aria-label="Send message"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition-colors hover:bg-violet-500 disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </aside>
  );
}
