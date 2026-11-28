"use client";

import { LiveChatPanel } from "@/components/live/LiveChatPanel";
import { LivePlayer } from "@/components/live/LivePlayer";
import { StreamLauncher } from "@/components/live/StreamLauncher";
import { useGravitiStore } from "@/lib/store";

export default function LiveTheaterPage() {
  const hasHydrated = useGravitiStore((s) => s.hasHydrated);
  const chatOpen = useGravitiStore((s) => s.settings.chatOpen);

  const showChat = hasHydrated ? chatOpen : true;

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      <StreamLauncher />

      <div
        className={`grid grid-cols-1 gap-4 ${
          showChat ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""
        }`}
      >
        <LivePlayer />
        {showChat && <LiveChatPanel />}
      </div>
    </div>
  );
}
