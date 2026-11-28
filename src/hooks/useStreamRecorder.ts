"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { isTauriRuntime, saveRecordingToDisk } from "@/lib/tauriDesktop";
import type { RecordedClip } from "@/types/cosmo";

interface CapturableVideoElement extends HTMLVideoElement {
  captureStream?: (frameRate?: number) => MediaStream;
  mozCaptureStream?: (frameRate?: number) => MediaStream;
}

const MIME_CANDIDATES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4",
];

function selectSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return MIME_CANDIDATES.find((mime) => MediaRecorder.isTypeSupported(mime));
}

function sanitizeFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "graviti-stream"
  );
}

function triggerDownload(url: string, filename: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function useStreamRecorder(
  videoRef: RefObject<HTMLVideoElement | null>,
  streamTitle: string
) {
  const [isRecording, setIsRecording] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [recordedBytes, setRecordedBytes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastSavedPath, setLastSavedPath] = useState<string | null>(null);
  const [clips, setClips] = useState<RecordedClip[]>([]);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number>(0);
  const clipsRef = useRef<RecordedClip[]>([]);

  useEffect(() => {
    clipsRef.current = clips;
  }, [clips]);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    stopTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // ignore already stopped recorder
      }
    }
    setIsRecording(false);
  }, [stopTimer]);

  const startRecording = useCallback(() => {
    setError(null);
    const video = videoRef.current as CapturableVideoElement | null;
    if (!video) {
      setError("No active video element to record.");
      return;
    }

    if (typeof MediaRecorder === "undefined") {
      setError("MediaRecorder API is not supported in this browser.");
      return;
    }

    const captureFn = video.captureStream ?? video.mozCaptureStream;
    if (!captureFn) {
      setError(
        "Stream capture is not supported by this browser. Try Chromium or Firefox."
      );
      return;
    }

    if (video.readyState < 2) {
      setError("Wait for video playback to start before recording.");
      return;
    }

    let mediaStream: MediaStream;
    try {
      mediaStream = captureFn.call(video);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Cannot capture stream (check CORS proxy): ${err.message}`
          : "Cannot capture stream due to cross-origin restrictions."
      );
      return;
    }

    const mimeType = selectSupportedMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(mediaStream, {
            mimeType,
            videoBitsPerSecond: 5_000_000,
          })
        : new MediaRecorder(mediaStream);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Unable to initialize recorder: ${err.message}`
          : "Unable to initialize MediaRecorder."
      );
      return;
    }

    chunksRef.current = [];
    setDurationSec(0);
    setRecordedBytes(0);
    startedAtRef.current = Date.now();
    recorderRef.current = recorder;

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
        setRecordedBytes((prev) => prev + event.data.size);
      }
    };

    recorder.onerror = () => {
      setError("Stream recording encountered an unexpected error.");
      stopTimer();
      setIsRecording(false);
    };

    recorder.onstop = () => {
      stopTimer();
      setIsRecording(false);
      const finalMime = recorder.mimeType || mimeType || "video/webm";
      const blob = new Blob(chunksRef.current, { type: finalMime });
      chunksRef.current = [];

      if (blob.size === 0) {
        setError("Recording produced an empty clip.");
        return;
      }

      const elapsed = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      const ext = finalMime.includes("mp4") ? "mp4" : "webm";
      const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const filename = `${sanitizeFilename(streamTitle)}-${stamp}.${ext}`;
      const blobUrl = URL.createObjectURL(blob);
      const clipId = `clip-${Date.now().toString(36)}`;

      const clip: RecordedClip = {
        id: clipId,
        filename,
        blobUrl,
        durationSec: elapsed,
        sizeBytes: blob.size,
        mimeType: finalMime,
        createdAt: new Date().toISOString(),
        streamTitle,
      };

      setClips((prev) => [clip, ...prev]);

      if (isTauriRuntime()) {
        void saveRecordingToDisk(blob, filename).then((res) => {
          if (res.savedToDisk && res.path) {
            setLastSavedPath(res.path);
            setClips((prev) =>
              prev.map((item) =>
                item.id === clipId ? { ...item, savedPath: res.path } : item
              )
            );
          } else {
            if (res.error) setError(res.error);
            triggerDownload(blobUrl, filename);
          }
        });
      } else {
        triggerDownload(blobUrl, filename);
      }
    };

    try {
      recorder.start(1000);
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setDurationSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }, 500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start MediaRecorder."
      );
      setIsRecording(false);
    }
  }, [videoRef, streamTitle, stopTimer]);

  const captureSnapshot = useCallback(() => {
    setError(null);
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setError("Video frame is not ready for snapshot yet.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Unable to create 2D canvas context for snapshot.");
      return;
    }

    try {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const filename = `${sanitizeFilename(streamTitle)}-${stamp}.png`;

      if (isTauriRuntime()) {
        canvas.toBlob((blob) => {
          if (!blob) {
            setError("Unable to encode PNG snapshot.");
            return;
          }
          void saveRecordingToDisk(blob, filename).then((res) => {
            if (res.savedToDisk && res.path) {
              setLastSavedPath(res.path);
            } else {
              if (res.error) setError(res.error);
              const url = URL.createObjectURL(blob);
              triggerDownload(url, filename);
              URL.revokeObjectURL(url);
            }
          });
        }, "image/png");
      } else {
        const dataUrl = canvas.toDataURL("image/png");
        triggerDownload(dataUrl, filename);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `Snapshot blocked (enable CORS Proxy): ${err.message}`
          : "Snapshot failed due to cross-origin restrictions."
      );
    }
  }, [videoRef, streamTitle]);

  const downloadClip = useCallback((clip: RecordedClip) => {
    triggerDownload(clip.blobUrl, clip.filename);
  }, []);

  const clearClips = useCallback(() => {
    clipsRef.current.forEach((clip) => URL.revokeObjectURL(clip.blobUrl));
    setClips([]);
  }, []);

  useEffect(() => {
    return () => {
      stopTimer();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // ignore cleanup stop errors
        }
      }
      clipsRef.current.forEach((clip) => URL.revokeObjectURL(clip.blobUrl));
    };
  }, [stopTimer]);

  return {
    isRecording,
    durationSec,
    recordedBytes,
    error,
    lastSavedPath,
    clips,
    startRecording,
    stopRecording,
    captureSnapshot,
    downloadClip,
    clearClips,
  };
}
