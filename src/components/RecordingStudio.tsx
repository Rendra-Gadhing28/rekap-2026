"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { detectRecordingCapabilities } from "@/lib/recording/capabilities";
import type { PngPipelineStats } from "@/lib/recording/pngPipeline";
import { HybridRecordingSession } from "@/lib/recording/studioController";
import { useAppStore } from "@/store/useAppStore";
import type {
  ActualCaptureInfo,
  BrowserCapabilities,
  RecordingConfig,
  RecordingFpsTarget,
  RecordingQualityPreset,
  RecordingResolutionTarget,
  RecordingSummary,
} from "@/types/recording";

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024))
  );
  const value = bytes / 1024 ** idx;
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const sec = String(totalSec % 60).padStart(2, "0");
  return `${min}:${sec}`;
}

export default function RecordingStudio() {
  const pathname = usePathname();
  const router = useRouter();

  const isStudioOpen = useAppStore((s) => s.isStudioOpen);
  const setIsStudioOpen = useAppStore((s) => s.setIsStudioOpen);
  const recordingState = useAppStore((s) => s.recordingState);
  const setRecordingState = useAppStore((s) => s.setRecordingState);
  const autoplayStatus = useAppStore((s) => s.autoplayStatus);
  const startAutoplay = useAppStore((s) => s.startAutoplay);
  const pauseAutoplay = useAppStore((s) => s.pauseAutoplay);
  const stopAutoplay = useAppStore((s) => s.stopAutoplay);

  const [capabilities, setCapabilities] = useState<BrowserCapabilities | null>(
    null
  );
  const [config, setConfig] = useState<RecordingConfig>({
    resolution: "native",
    fps: 60,
    quality: "very-high",
    enablePngArchive: false,
    includeAudio: false,
  });

  const [dirHandle, setDirHandle] = useState<FileSystemDirectoryHandle | null>(
    null
  );
  const [pngStats, setPngStats] = useState<PngPipelineStats>({
    capturedFrames: 0,
    droppedFrames: 0,
    actualWidth: 0,
    actualHeight: 0,
  });
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [actualInfo, setActualInfo] = useState<ActualCaptureInfo | null>(null);
  const [isBarRevealed, setIsBarRevealed] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [summary, setSummary] = useState<RecordingSummary | null>(null);

  const sessionRef = useRef<HybridRecordingSession | null>(null);
  const finalizingRef = useRef<boolean>(false);
  const isBarHoveredRef = useRef<boolean>(false);

  // Detect capabilities lazily on client
  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setCapabilities(detectRecordingCapabilities());
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  const finalizeCurrentSession = useCallback(
    async (externalMessage?: string) => {
      const session = sessionRef.current;
      if (!session || finalizingRef.current) return;
      finalizingRef.current = true;
      setRecordingState("finalizing");
      stopAutoplay();

      try {
        const result = await session.finalize();
        if (externalMessage) {
          result.warningMessage = externalMessage;
        }
        setSummary(result);
        setRecordingState("completed");
        setIsStudioOpen(true);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Gagal menyelesaikan penyimpanan rekaman."
        );
        setRecordingState("error");
        setIsStudioOpen(true);
      } finally {
        sessionRef.current = null;
        setActualInfo(null);
        finalizingRef.current = false;
      }
    },
    [setIsStudioOpen, setRecordingState, stopAutoplay]
  );

  // Elapsed timer while recording
  useEffect(() => {
    if (recordingState !== "recording" && recordingState !== "paused") {
      return;
    }
    const id = window.setInterval(() => {
      if (sessionRef.current) {
        setElapsedMs(sessionRef.current.getElapsedMs());
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [recordingState]);

  // Hide recording bar while recording; reveal only on a large mouse movement spike
  useEffect(() => {
    if (recordingState !== "recording") {
      return;
    }

    let lastX: number | null = null;
    let lastY: number | null = null;
    let windowStartMs = 0;
    let windowDist = 0;
    let hideTimer: number | null = null;

    const scheduleHide = () => {
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        if (!isBarHoveredRef.current) {
          setIsBarRevealed(false);
        }
      }, 2800);
    };

    const revealBar = () => {
      setIsBarRevealed(true);
      scheduleHide();
    };

    const onMouseMove = (e: MouseEvent) => {
      const now = performance.now();
      if (lastX === null || lastY === null) {
        lastX = e.clientX;
        lastY = e.clientY;
        windowStartMs = now;
        return;
      }

      const stepDist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX;
      lastY = e.clientY;

      if (now - windowStartMs > 180) {
        windowStartMs = now;
        windowDist = stepDist;
      } else {
        windowDist += stepDist;
      }

      // Ignore small/slow mouse movements; only trigger on a large movement spike
      if (stepDist >= 90 || windowDist >= 150) {
        windowDist = 0;
        revealBar();
      }
    };

    const onTouchStart = () => {
      revealBar();
    };

    const resetRaf = requestAnimationFrame(() => {
      setIsBarRevealed(false);
    });

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });

    return () => {
      cancelAnimationFrame(resetRaf);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchstart", onTouchStart);
    };
  }, [recordingState]);

  // Synchronize RecordingStudio with CinematicAutoplay transitions
  useEffect(() => {
    const session = sessionRef.current;
    if (!session) return;

    if (autoplayStatus === "countdown" && recordingState === "ready") {
      setRecordingState("countdown");
    } else if (
      autoplayStatus === "playing" &&
      (recordingState === "countdown" || recordingState === "paused")
    ) {
      if (recordingState === "paused") {
        session.resume();
      }
      setRecordingState("recording");
    } else if (autoplayStatus === "paused" && recordingState === "recording") {
      session.pause();
      setRecordingState("paused");
    } else if (
      autoplayStatus === "completed" &&
      recordingState === "recording"
    ) {
      const settleTimer = window.setTimeout(() => {
        void finalizeCurrentSession();
      }, 650);
      return () => window.clearTimeout(settleTimer);
    } else if (
      autoplayStatus === "idle" &&
      (recordingState === "countdown" ||
        recordingState === "recording" ||
        recordingState === "paused")
    ) {
      void finalizeCurrentSession();
    }
  }, [
    autoplayStatus,
    recordingState,
    setRecordingState,
    finalizeCurrentSession,
  ]);

  // Cleanup on unexpected unmount
  useEffect(() => {
    return () => {
      if (sessionRef.current && !finalizingRef.current) {
        void sessionRef.current.finalize();
        sessionRef.current.disposeUrls();
        sessionRef.current = null;
      }
    };
  }, []);

  const handleSelectDirectory = async () => {
    try {
      const picker = (
        window as Window & {
          showDirectoryPicker?: (opts?: {
            mode?: "read" | "readwrite";
          }) => Promise<FileSystemDirectoryHandle>;
        }
      ).showDirectoryPicker;
      if (!picker) return;
      const handle = await picker({ mode: "readwrite" });
      setDirHandle(handle);
      setErrorMessage(null);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setErrorMessage("Akses folder output tidak diizinkan oleh browser.");
    }
  };

  const handleStartRecording = async () => {
    setErrorMessage(null);
    setWarningMessage(null);

    if (summary) {
      setSummary(null);
    }

    if (pathname !== "/") {
      router.push("/");
    }

    setRecordingState("requesting-permission");
    setPngStats({
      capturedFrames: 0,
      droppedFrames: 0,
      actualWidth: 0,
      actualHeight: 0,
    });
    setElapsedMs(0);

    try {
      const session = await HybridRecordingSession.requestAndPrepare(
        config,
        dirHandle,
        {
          onPngStats: (stats) => setPngStats(stats),
          onWarning: (msg) => setWarningMessage(msg),
          onExternalStop: () => {
            void finalizeCurrentSession(
              "Screen sharing dihentikan melalui kontrol browser. Hasil rekaman yang sudah terekam tetap disimpan."
            );
          },
          onRecorderError: (msg) => {
            setWarningMessage(msg);
          },
        }
      );

      sessionRef.current = session;
      setActualInfo(session.actualCapture);
      setRecordingState("preparing");

      await session.start();
      setRecordingState("ready");
      setIsStudioOpen(false);
      startAutoplay();
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Izin perekaman layar ditolak atau dibatalkan."
          : err instanceof Error
            ? err.message
            : "Gagal memulai perekaman layar.";
      setErrorMessage(message);
      setRecordingState("error");
    }
  };

  const handlePause = () => {
    if (recordingState !== "recording") return;
    pauseAutoplay();
  };

  const handleResume = () => {
    if (recordingState !== "paused") return;
    startAutoplay();
  };

  const handleStop = () => {
    void finalizeCurrentSession();
  };

  const isActiveRecordingBar =
    recordingState === "recording" ||
    recordingState === "paused" ||
    recordingState === "finalizing";

  const showRecordingBar =
    isActiveRecordingBar &&
    (recordingState !== "recording" || isBarRevealed);

  const canCloseModal =
    recordingState === "idle" ||
    recordingState === "completed" ||
    recordingState === "error";

  return (
    <>
      {/* Studio Configuration / Summary Modal */}
      {isStudioOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recording-studio-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[16px] border border-ink/15 bg-paper p-6 text-ink shadow-xl md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="recording-studio-title"
                  className="font-display text-3xl font-semibold leading-tight text-ink"
                >
                  Recording Studio
                </h2>
                <p className="mt-1 font-sans text-sm text-slate">
                  Rekam perjalanan 2026 dalam video WebM dan arsip frame PNG
                  lossless secara sinkron.
                </p>
              </div>
              {canCloseModal && (
                <button
                  type="button"
                  onClick={() => {
                    setIsStudioOpen(false);
                    if (recordingState === "error") {
                      setRecordingState("idle");
                    }
                  }}
                  aria-label="Tutup Recording Studio"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[999px] border border-ink/15 bg-white font-sans text-xs font-semibold text-ink hover:bg-ink/5"
                >
                  Tutup
                </button>
              )}
            </div>

            {/* Browser Capability Overview */}
            {capabilities && (
              <div className="mt-5 rounded-[12px] border border-ink/10 bg-white/75 p-4 font-sans text-xs text-slate">
                <p className="font-semibold text-ink">
                  Kemampuan Browser Terdeteksi
                </p>
                <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                  <li>
                    Codec WebM:{" "}
                    <span className="font-semibold text-ink">
                      {capabilities.preferredCodecLabel}
                    </span>
                  </li>
                  <li>
                    Penyimpanan:{" "}
                    <span className="font-semibold text-ink">
                      {capabilities.fileSystemAccess
                        ? "Folder langsung (FS Access)"
                        : "Download browser (fallback)"}
                    </span>
                  </li>
                  <li>
                    Sinkronisasi frame:{" "}
                    <span className="font-semibold text-ink">
                      {capabilities.requestVideoFrameCallback
                        ? "requestVideoFrameCallback"
                        : "Timer fallback"}
                    </span>
                  </li>
                  <li>
                    OffscreenCanvas:{" "}
                    <span className="font-semibold text-ink">
                      {capabilities.offscreenCanvas ? "Didukung" : "Fallback DOM"}
                    </span>
                  </li>
                </ul>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-[10px] border border-[#B9382C]/30 bg-[#B9382C]/10 p-3 font-sans text-xs text-[#7E2119]"
              >
                {errorMessage}
              </div>
            )}

            {/* Completion Summary */}
            {recordingState === "completed" && summary ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-[12px] border border-ink/10 bg-white p-4">
                  <p className="font-sans text-xs font-semibold uppercase tracking-wider text-slate">
                    Sesi Rekaman Selesai
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 font-sans text-xs">
                    <div>
                      <dt className="text-slate">File Video</dt>
                      <dd className="font-semibold text-ink">
                        {summary.videoFilename} ({summary.videoFormat})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate">Resolusi Aktual</dt>
                      <dd className="font-semibold text-ink">
                        {summary.actualWidth} × {summary.actualHeight}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate">Codec</dt>
                      <dd className="font-semibold text-ink">
                        {summary.codecLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate">Ukuran Video & Durasi</dt>
                      <dd className="font-semibold text-ink">
                        {formatBytes(summary.videoBytes)} ·{" "}
                        {formatDuration(summary.durationMs)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate">Status Video</dt>
                      <dd className="font-semibold text-ink">
                        {summary.videoSaved ? "Tersimpan" : "Gagal disimpan"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate">Arsip PNG Lossless</dt>
                      <dd className="font-semibold text-ink">
                        {summary.pngEnabled
                          ? `${summary.pngFrameCount} frame (${summary.observedFps} fps, ${summary.droppedFrames} dilewati)`
                          : "Dinonaktifkan"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate">Lokasi Output</dt>
                      <dd className="font-semibold text-ink">
                        {summary.destinationLabel}
                      </dd>
                    </div>
                  </dl>

                  {summary.warningMessage && (
                    <p className="mt-3 rounded-[8px] bg-paper p-2.5 font-sans text-xs text-slate">
                      {summary.warningMessage}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  {summary.videoDownloadUrl && (
                    <a
                      href={summary.videoDownloadUrl}
                      download={summary.videoFilename}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-[999px] bg-ink px-5 py-2.5 font-sans text-xs font-semibold text-white hover:opacity-90"
                    >
                      Unduh {summary.videoFilename}
                    </a>
                  )}
                  {summary.manifestDownloadUrl && (
                    <a
                      href={summary.manifestDownloadUrl}
                      download={`manifest_${summary.sessionId}.json`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-[999px] border border-ink/20 bg-white px-5 py-2.5 font-sans text-xs font-semibold text-ink hover:bg-ink/5"
                    >
                      Unduh manifest.json
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSummary(null);
                      setRecordingState("idle");
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[999px] border border-ink/20 bg-white px-5 py-2.5 font-sans text-xs font-semibold text-ink hover:bg-ink/5"
                  >
                    Rekaman Baru
                  </button>
                </div>
              </div>
            ) : (
              /* Configuration Form */
              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rec-resolution"
                      className="block font-sans text-xs font-semibold text-ink"
                    >
                      Target Resolusi
                    </label>
                    <select
                      id="rec-resolution"
                      value={config.resolution}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          resolution: e.target
                            .value as RecordingResolutionTarget,
                        }))
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-ink/15 bg-white px-3 font-sans text-sm text-ink"
                    >
                      <option value="native">Native / Maksimum Layar</option>
                      <option value="1080p">1920 × 1080 (FHD)</option>
                      <option value="1440p">2560 × 1440 (QHD)</option>
                      <option value="2160p">3840 × 2160 (UHD 4K)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="rec-fps"
                      className="block font-sans text-xs font-semibold text-ink"
                    >
                      Target Frame Rate
                    </label>
                    <select
                      id="rec-fps"
                      value={config.fps}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          fps: Number(e.target.value) as RecordingFpsTarget,
                        }))
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-ink/15 bg-white px-3 font-sans text-sm text-ink"
                    >
                      <option value={30}>30 FPS</option>
                      <option value={60}>60 FPS</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="rec-quality"
                      className="block font-sans text-xs font-semibold text-ink"
                    >
                      Target Bitrate Video
                    </label>
                    <select
                      id="rec-quality"
                      value={config.quality}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          quality: e.target.value as RecordingQualityPreset,
                        }))
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-ink/15 bg-white px-3 font-sans text-sm text-ink"
                    >
                      <option value="high">High (25 Mbps)</option>
                      <option value="very-high">Very High (50 Mbps)</option>
                      <option value="maximum">Maximum (90 Mbps)</option>
                    </select>
                  </div>

                  <div>
                    <span className="block font-sans text-xs font-semibold text-ink">
                      Folder Output
                    </span>
                    {capabilities?.fileSystemAccess ? (
                      <button
                        type="button"
                        onClick={handleSelectDirectory}
                        className="mt-1.5 flex min-h-[44px] w-full items-center justify-between rounded-[10px] border border-ink/15 bg-white px-3 font-sans text-xs font-semibold text-ink hover:bg-ink/5"
                      >
                        <span className="truncate">
                          {dirHandle ? dirHandle.name : "Pilih folder simpan..."}
                        </span>
                        <span className="ml-2 text-slate">Ubah</span>
                      </button>
                    ) : (
                      <p className="mt-1.5 rounded-[10px] border border-ink/10 bg-white/70 px-3 py-2.5 font-sans text-xs text-slate">
                        Mode unduhan browser (fallback).
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 rounded-[12px] border border-ink/10 bg-white/75 p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={config.enablePngArchive}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          enablePngArchive: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 accent-ink"
                    />
                    <span className="font-sans text-xs leading-relaxed text-ink">
                      <span className="font-semibold">
                        Aktifkan Arsip Frame PNG Lossless
                      </span>
                      <span className="block text-slate">
                        Menyimpan setiap frame PNG tanpa kompresi lossy. Pada
                        resolusi tinggi dapat memakan ruang penyimpanan besar;
                        disarankan memilih folder output terlebih dahulu.
                      </span>
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={config.includeAudio}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          includeAudio: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 accent-ink"
                    />
                    <span className="font-sans text-xs leading-relaxed text-ink">
                      <span className="font-semibold">
                        Sertakan Audio Tab (Opsional)
                      </span>
                      <span className="block text-slate">
                        Merekam audio tab apabila browser dan sumber tangkapan
                        mendukungnya.
                      </span>
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={
                      recordingState === "requesting-permission" ||
                      recordingState === "preparing" ||
                      !capabilities?.getDisplayMedia ||
                      !capabilities?.mediaRecorder
                    }
                    onClick={handleStartRecording}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[999px] bg-ink px-6 py-2.5 font-sans text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {recordingState === "requesting-permission"
                      ? "Menunggu izin browser..."
                      : recordingState === "preparing"
                        ? "Menyiapkan pipeline..."
                        : "Mulai Rekam & Putar"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Dark Cinematic Recording Bar (auto-hidden during recording until large mouse spike) */}
      {isActiveRecordingBar && (
        <div
          role="region"
          aria-label="Status perekaman aktif"
          aria-hidden={!showRecordingBar}
          onMouseEnter={() => {
            isBarHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            isBarHoveredRef.current = false;
          }}
          className={`pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4 transition-all duration-300 ease-out ${
            showRecordingBar
              ? "translate-y-0 opacity-100"
              : "translate-y-6 opacity-0"
          }`}
        >
          <div
            className={`flex flex-wrap items-center gap-3 rounded-[999px] border border-white/15 bg-[#18191C]/92 px-4 py-2 text-white shadow-xl backdrop-blur-md ${
              showRecordingBar ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="flex items-center gap-2 font-sans text-xs">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 rounded-full ${
                  recordingState === "recording"
                    ? "animate-pulse bg-[#E04F44]"
                    : "bg-white/60"
                }`}
              />
              <span className="font-semibold">
                {recordingState === "finalizing"
                  ? "Menyimpan..."
                  : recordingState === "paused"
                    ? "Dijeda"
                    : "Merekam"}
              </span>
              <span className="tabular-nums text-white/80">
                {formatDuration(elapsedMs)}
              </span>
              {actualInfo && (
                <span className="hidden text-white/65 sm:inline">
                  {actualInfo.width}×{actualInfo.height} ·{" "}
                  {actualInfo.codecLabel}
                </span>
              )}
              {config.enablePngArchive && (
                <span className="hidden tabular-nums text-white/65 md:inline">
                  · {pngStats.capturedFrames} PNG
                  {pngStats.droppedFrames > 0
                    ? ` (${pngStats.droppedFrames} skip)`
                    : ""}
                </span>
              )}
            </div>

            {warningMessage && (
              <span className="sr-only">{warningMessage}</span>
            )}

            {recordingState !== "finalizing" && (
              <div className="flex items-center gap-1.5">
                {recordingState === "recording" ? (
                  <button
                    type="button"
                    onClick={handlePause}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-[999px] px-3 py-1 font-sans text-xs font-semibold text-white hover:bg-white/15"
                  >
                    Jeda
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleResume}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-[999px] bg-white px-3 py-1 font-sans text-xs font-semibold text-ink hover:opacity-90"
                  >
                    Lanjutkan
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex min-h-[36px] items-center justify-center rounded-[999px] bg-[#B9382C] px-3.5 py-1 font-sans text-xs font-semibold text-white hover:opacity-90"
                >
                  Berhenti & Simpan
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
