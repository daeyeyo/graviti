"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createCosmoClient } from "@/lib/cosmoClient";
import type { LiveChatMessage, LiveStreamSource } from "@/types/cosmo";

export type ChatConnectionMode = "websocket" | "polling" | "demo" | "idle";
export type ChatConnectionStatus =
  | "connected"
  | "connecting"
  | "disconnected"
  | "demo";

const DEMO_CHAT_POOL: Omit<LiveChatMessage, "id" | "timestamp">[] = [
  {
    author: "Yooyeon",
    handle: "@yooyeon.cosmo",
    content: "WAVs! Can everyone hear the stream clearly tonight?",
    isArtist: true,
    avatarColor: "#8b5cf6",
  },
  {
    author: "wav_orbit",
    handle: "@orbit_24",
    content: "Audio & 1080p video look super crisp in Theater mode!",
    isArtist: false,
    avatarColor: "#38bdf8",
  },
  {
    author: "seoul_como",
    handle: "@seoulcomo",
    content: "Recording the acoustic snippet with Graviti right now ✨",
    isArtist: false,
    avatarColor: "#34d399",
  },
  {
    author: "Haseul",
    handle: "@haseul.artms",
    content: "Thank you for tuning in today — stay hydrated!",
    isArtist: true,
    avatarColor: "#a78bfa",
  },
  {
    author: "nebula_objekt",
    handle: "@nebula01",
    content: "9:16 portrait view feels just like mobile COSMO.",
    isArtist: false,
    avatarColor: "#f472b6",
  },
];

function makeMessageId(): string {
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function useLiveChat(
  stream: LiveStreamSource | null,
  bearerToken: string,
  apiBaseUrl: string
) {
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [status, setStatus] = useState<ChatConnectionStatus>("disconnected");
  const [demoEnabled, setDemoEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const cursorRef = useRef<string | undefined>(undefined);

  const connectionMode: ChatConnectionMode = useMemo(() => {
    if (!stream) return "idle";
    if (stream.chatWsUrl) return "websocket";
    if (stream.roomId && bearerToken.trim().length > 0) return "polling";
    if (stream.isDemo && demoEnabled) return "demo";
    return "idle";
  }, [stream, bearerToken, demoEnabled]);

  useEffect(() => {
    setMessages([]);
    setError(null);
    cursorRef.current = undefined;

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    if (!stream || connectionMode === "idle") {
      setStatus("disconnected");
      return;
    }

    // 1. WebSocket adapter mode
    if (connectionMode === "websocket" && stream.chatWsUrl) {
      let disposed = false;
      let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
      let attempt = 0;

      const connect = () => {
        if (disposed || !stream.chatWsUrl) return;
        setStatus("connecting");
        try {
          const ws = new WebSocket(stream.chatWsUrl);
          wsRef.current = ws;

          ws.onopen = () => {
            attempt = 0;
            setStatus("connected");
            setError(null);
            if (bearerToken) {
              ws.send(
                JSON.stringify({
                  type: "auth",
                  token: bearerToken,
                  roomId: stream.roomId,
                })
              );
            }
          };

          ws.onmessage = (event) => {
            try {
              const payload = JSON.parse(String(event.data)) as Partial<
                LiveChatMessage & { message?: string; text?: string }
              >;
              const content = payload.content ?? payload.message ?? payload.text;
              if (!content) return;
              const incoming: LiveChatMessage = {
                id: payload.id ?? makeMessageId(),
                author: payload.author ?? "COSMO User",
                handle: payload.handle,
                avatarColor: payload.avatarColor,
                content,
                timestamp: payload.timestamp ?? new Date().toISOString(),
                isArtist: Boolean(payload.isArtist),
                isPinned: Boolean(payload.isPinned),
              };
              setMessages((prev) => [...prev.slice(-199), incoming]);
            } catch {
              // ignore malformed chat frames
            }
          };

          ws.onerror = () => {
            setError("WebSocket chat encountered a connection error.");
          };

          ws.onclose = () => {
            if (disposed) return;
            setStatus("disconnected");
            const delay = Math.min(10000, 1500 * Math.pow(2, attempt));
            attempt += 1;
            reconnectTimer = setTimeout(connect, delay);
          };
        } catch (err) {
          setStatus("disconnected");
          setError(
            err instanceof Error ? err.message : "Failed to open chat socket."
          );
        }
      };

      connect();

      return () => {
        disposed = true;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        if (wsRef.current) {
          wsRef.current.close();
          wsRef.current = null;
        }
      };
    }

    // 2. COSMO REST Polling adapter mode
    if (connectionMode === "polling" && stream.roomId) {
      const client = createCosmoClient({ bearerToken, apiBaseUrl });
      const roomId = stream.roomId;
      let cancelled = false;
      const controller = new AbortController();

      const poll = async () => {
        if (cancelled) return;
        setStatus((prev) => (prev === "connected" ? prev : "connecting"));
        try {
          const res = await client.live.getChatMessages(
            roomId,
            cursorRef.current,
            controller.signal
          );
          if (cancelled) return;
          setStatus("connected");
          setError(null);
          if (res.nextCursor) cursorRef.current = res.nextCursor;
          if (res.messages.length > 0) {
            setMessages((prev) => {
              const seen = new Set(prev.map((m) => m.id));
              const fresh = res.messages.filter((m) => !seen.has(m.id));
              return [...prev, ...fresh].slice(-200);
            });
          }
        } catch (err) {
          if (cancelled) return;
          setStatus("disconnected");
          setError(
            err instanceof Error ? err.message : "Chat polling failed."
          );
        }
      };

      void poll();
      const interval = setInterval(() => void poll(), 3000);

      return () => {
        cancelled = true;
        controller.abort();
        clearInterval(interval);
      };
    }

    // 3. Simulated Demo chat mode (explicitly badged)
    if (connectionMode === "demo") {
      setStatus("demo");
      const seed: LiveChatMessage[] = [
        {
          id: makeMessageId(),
          author: "Graviti System",
          content: `Connected to demo stream (${stream.title}). Simulated chat feed is active.`,
          timestamp: new Date().toISOString(),
          isArtist: false,
          isSystem: true,
        },
        {
          id: makeMessageId(),
          author: stream.artist === "ARTMS" ? "HeeJin" : "Seoyeon",
          handle: stream.artist === "ARTMS" ? "@heejin.artms" : "@seoyeon.s1",
          content: "Welcome to the Graviti Live Theater preview!",
          timestamp: new Date().toISOString(),
          isArtist: true,
          avatarColor: "#8b5cf6",
        },
      ];
      setMessages(seed);

      let index = 0;
      const timer = setInterval(() => {
        const template = DEMO_CHAT_POOL[index % DEMO_CHAT_POOL.length];
        index += 1;
        if (!template) return;
        setMessages((prev) => [
          ...prev.slice(-149),
          {
            ...template,
            id: makeMessageId(),
            timestamp: new Date().toISOString(),
          },
        ]);
      }, 4500);

      return () => clearInterval(timer);
    }
  }, [stream, bearerToken, apiBaseUrl, connectionMode]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const content = rawText.trim();
      if (!content || !stream) return;

      const optimistic: LiveChatMessage = {
        id: makeMessageId(),
        author: "You",
        handle: "@graviti.local",
        content,
        timestamp: new Date().toISOString(),
        isArtist: false,
        avatarColor: "#8b5cf6",
      };

      if (connectionMode === "websocket" && wsRef.current?.readyState === 1) {
        wsRef.current.send(JSON.stringify({ type: "message", content }));
        setMessages((prev) => [...prev.slice(-199), optimistic]);
        return;
      }

      if (connectionMode === "polling" && stream.roomId && bearerToken) {
        const client = createCosmoClient({ bearerToken, apiBaseUrl });
        try {
          const sent = await client.live.sendChatMessage(
            stream.roomId,
            content
          );
          setMessages((prev) => [...prev.slice(-199), sent]);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Unable to send chat message."
          );
        }
        return;
      }

      // Local/demo append
      setMessages((prev) => [...prev.slice(-199), optimistic]);
    },
    [stream, connectionMode, bearerToken, apiBaseUrl]
  );

  const clearMessages = useCallback(() => setMessages([]), []);

  return {
    messages,
    connectionMode,
    status,
    error,
    demoEnabled,
    setDemoEnabled,
    sendMessage,
    clearMessages,
  };
}
