"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_COSMO_API_BASE_URL, DEMO_STREAMS } from "@/lib/cosmoClient";
import type {
  LiveStreamSource,
  StreamHistoryEntry,
  StreamPreset,
  TheaterLayoutMode,
  TheaterSettings,
} from "@/types/cosmo";

export type AuthModalTab = "token" | "stream" | "preferences";

interface GravitiState {
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;

  // Auth & API Adapter config
  bearerToken: string;
  apiBaseUrl: string;
  setBearerToken: (token: string) => void;
  setApiBaseUrl: (url: string) => void;
  clearAuth: () => void;

  // Live Stream state
  activeStream: LiveStreamSource | null;
  savedPresets: StreamPreset[];
  streamHistory: StreamHistoryEntry[];
  setActiveStream: (stream: LiveStreamSource | null) => void;
  addPreset: (preset: Omit<StreamPreset, "id" | "createdAt">) => StreamPreset;
  removePreset: (id: string) => void;
  pushHistory: (entry: Omit<StreamHistoryEntry, "id" | "lastPlayedAt">) => void;
  clearHistory: () => void;

  // Theater & Shell preferences
  settings: TheaterSettings;
  updateSettings: (patch: Partial<TheaterSettings>) => void;
  toggleSidebar: () => void;
  toggleChat: () => void;
  setLayoutMode: (mode: TheaterLayoutMode) => void;

  // Modal UI state (not persisted)
  authModalOpen: boolean;
  authModalTab: AuthModalTab;
  openAuthModal: (tab?: AuthModalTab) => void;
  closeAuthModal: () => void;
}

const DEFAULT_SETTINGS: TheaterSettings = {
  layoutMode: "portrait",
  useProxy: true,
  lowLatencyMode: true,
  showStats: false,
  chatOpen: true,
  sidebarCollapsed: false,
  volume: 0.9,
  muted: false,
  videoFit: "contain",
};

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const useGravitiStore = create<GravitiState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      bearerToken: "",
      apiBaseUrl: DEFAULT_COSMO_API_BASE_URL,
      setBearerToken: (token) => set({ bearerToken: token.trim() }),
      setApiBaseUrl: (url) =>
        set({ apiBaseUrl: url.trim() || DEFAULT_COSMO_API_BASE_URL }),
      clearAuth: () => set({ bearerToken: "" }),

      activeStream: null,
      savedPresets: DEMO_STREAMS,
      streamHistory: [],

      setActiveStream: (stream) => {
        set({ activeStream: stream });
        if (stream) {
          get().pushHistory({
            title: stream.title,
            url: stream.url,
            artist: stream.artist,
            roomId: stream.roomId,
            useProxy: stream.useProxy,
          });
        }
      },

      addPreset: (preset) => {
        const created: StreamPreset = {
          ...preset,
          id: makeId("preset"),
          createdAt: new Date().toISOString(),
        };
        set((state) => {
          const withoutDuplicate = state.savedPresets.filter(
            (item) => item.url !== preset.url
          );
          return { savedPresets: [created, ...withoutDuplicate] };
        });
        return created;
      },

      removePreset: (id) =>
        set((state) => ({
          savedPresets: state.savedPresets.filter((item) => item.id !== id),
        })),

      pushHistory: (entry) =>
        set((state) => {
          const nextEntry: StreamHistoryEntry = {
            ...entry,
            id: makeId("hist"),
            lastPlayedAt: new Date().toISOString(),
          };
          const filtered = state.streamHistory.filter(
            (item) => item.url !== entry.url
          );
          return { streamHistory: [nextEntry, ...filtered].slice(0, 12) };
        }),

      clearHistory: () => set({ streamHistory: [] }),

      settings: DEFAULT_SETTINGS,
      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),
      toggleSidebar: () =>
        set((state) => ({
          settings: {
            ...state.settings,
            sidebarCollapsed: !state.settings.sidebarCollapsed,
          },
        })),
      toggleChat: () =>
        set((state) => ({
          settings: {
            ...state.settings,
            chatOpen: !state.settings.chatOpen,
          },
        })),
      setLayoutMode: (mode) =>
        set((state) => ({
          settings: { ...state.settings, layoutMode: mode },
        })),

      authModalOpen: false,
      authModalTab: "token",
      openAuthModal: (tab = "token") =>
        set({ authModalOpen: true, authModalTab: tab }),
      closeAuthModal: () => set({ authModalOpen: false }),
    }),
    {
      name: "graviti-store-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        bearerToken: state.bearerToken,
        apiBaseUrl: state.apiBaseUrl,
        savedPresets: state.savedPresets,
        streamHistory: state.streamHistory,
        settings: state.settings,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
