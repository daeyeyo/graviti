"use client";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function getCurrentTauriWindow() {
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  return getCurrentWindow();
}

export async function setWindowAlwaysOnTop(
  alwaysOnTop: boolean
): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    const win = await getCurrentTauriWindow();
    await win.setAlwaysOnTop(alwaysOnTop);
    return true;
  } catch {
    return false;
  }
}

export async function toggleMiniPlayerWindow(
  enable: boolean
): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    const [{ LogicalSize }, win] = await Promise.all([
      import("@tauri-apps/api/dpi"),
      getCurrentTauriWindow(),
    ]);
    await win.setAlwaysOnTop(enable);
    if (enable) {
      await win.setMinSize(new LogicalSize(360, 600));
      await win.setSize(new LogicalSize(420, 740));
    } else {
      await win.setMinSize(new LogicalSize(1024, 680));
      await win.setSize(new LogicalSize(1440, 900));
    }
    return true;
  } catch {
    return false;
  }
}

export async function minimizeDesktopWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    const win = await getCurrentTauriWindow();
    await win.minimize();
  } catch {
    // ignore outside Tauri
  }
}

export async function toggleMaximizeDesktopWindow(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    const win = await getCurrentTauriWindow();
    await win.toggleMaximize();
    return await win.isMaximized();
  } catch {
    return false;
  }
}

export async function isDesktopWindowMaximized(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    const win = await getCurrentTauriWindow();
    return await win.isMaximized();
  } catch {
    return false;
  }
}

export async function closeDesktopWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    const win = await getCurrentTauriWindow();
    await win.close();
  } catch {
    // ignore outside Tauri
  }
}

export async function saveRecordingToDisk(
  blob: Blob,
  filename: string
): Promise<{ savedToDisk: boolean; path?: string; error?: string }> {
  if (!isTauriRuntime()) {
    return { savedToDisk: false };
  }
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    const buffer = await blob.arrayBuffer();
    const bytes = Array.from(new Uint8Array(buffer));
    const savedPath = await invoke<string>("save_recording_to_disk", {
      filename,
      data: bytes,
    });
    return { savedToDisk: true, path: savedPath };
  } catch (err) {
    return {
      savedToDisk: false,
      error:
        err instanceof Error ? err.message : "Failed to save recording to disk.",
    };
  }
}
