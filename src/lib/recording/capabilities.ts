import type {
  BrowserCapabilities,
  RecordingFpsTarget,
  RecordingQualityPreset,
  RecordingResolutionTarget,
} from "@/types/recording";

const MIME_CANDIDATES: readonly { mime: string; label: string }[] = [
  { mime: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", label: "H.264 + AAC (MP4)" },
  { mime: "video/mp4;codecs=avc1.42E01E", label: "H.264 (MP4)" },
  { mime: "video/webm;codecs=vp9,opus", label: "VP9 + Opus (WebM)" },
  { mime: "video/webm;codecs=vp9", label: "VP9 (WebM)" },
  { mime: "video/webm;codecs=av1,opus", label: "AV1 + Opus (WebM)" },
  { mime: "video/webm;codecs=av1", label: "AV1 (WebM)" },
  { mime: "video/webm;codecs=vp8,opus", label: "VP8 + Opus (WebM)" },
  { mime: "video/webm;codecs=vp8", label: "VP8 (WebM)" },
  { mime: "video/webm", label: "WebM (Default)" },
];

export function detectRecordingCapabilities(): BrowserCapabilities {
  if (typeof window === "undefined") {
    return {
      getDisplayMedia: false,
      mediaRecorder: false,
      supportedMimeTypes: [],
      preferredMimeType: null,
      preferredCodecLabel: "Tidak tersedia",
      requestVideoFrameCallback: false,
      offscreenCanvas: false,
      webWorkers: false,
      fileSystemAccess: false,
    };
  }

  const hasGetDisplayMedia = Boolean(
    navigator.mediaDevices &&
      typeof navigator.mediaDevices.getDisplayMedia === "function"
  );

  const hasMediaRecorder = typeof MediaRecorder !== "undefined";

  const supportedMimeTypes: string[] = [];
  let preferredMimeType: string | null = null;
  let preferredCodecLabel = "Tidak tersedia";

  if (hasMediaRecorder && typeof MediaRecorder.isTypeSupported === "function") {
    for (const candidate of MIME_CANDIDATES) {
      if (MediaRecorder.isTypeSupported(candidate.mime)) {
        supportedMimeTypes.push(candidate.mime);
        if (!preferredMimeType) {
          preferredMimeType = candidate.mime;
          preferredCodecLabel = candidate.label;
        }
      }
    }
  } else if (hasMediaRecorder) {
    preferredMimeType = "video/webm";
    preferredCodecLabel = "WebM (Default)";
  }

  const hasRvfc =
    typeof HTMLVideoElement !== "undefined" &&
    "requestVideoFrameCallback" in HTMLVideoElement.prototype;

  const hasOffscreenCanvas = typeof OffscreenCanvas !== "undefined";
  const hasWorkers = typeof Worker !== "undefined";
  const hasFileSystemAccess =
    "showDirectoryPicker" in window &&
    typeof (window as Window & { showDirectoryPicker?: unknown })
      .showDirectoryPicker === "function";

  return {
    getDisplayMedia: hasGetDisplayMedia,
    mediaRecorder: hasMediaRecorder,
    supportedMimeTypes,
    preferredMimeType,
    preferredCodecLabel,
    requestVideoFrameCallback: hasRvfc,
    offscreenCanvas: hasOffscreenCanvas,
    webWorkers: hasWorkers,
    fileSystemAccess: hasFileSystemAccess,
  };
}

export function buildVideoTrackConstraints(
  resolution: RecordingResolutionTarget,
  fps: RecordingFpsTarget
): MediaTrackConstraints {
  const base: MediaTrackConstraints = {
    frameRate: { ideal: fps, max: fps },
  };

  switch (resolution) {
    case "1080p":
      return { ...base, width: { ideal: 1920 }, height: { ideal: 1080 } };
    case "1440p":
      return { ...base, width: { ideal: 2560 }, height: { ideal: 1440 } };
    case "2160p":
      return { ...base, width: { ideal: 3840 }, height: { ideal: 2160 } };
    case "native":
    default:
      return base;
  }
}

export function getRequestedBitrateBps(preset: RecordingQualityPreset): number {
  switch (preset) {
    case "high":
      return 25_000_000;
    case "very-high":
      return 50_000_000;
    case "maximum":
    default:
      return 90_000_000;
  }
}
