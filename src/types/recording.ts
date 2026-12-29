export type RecordingResolutionTarget =
  | "native"
  | "1080p"
  | "1440p"
  | "2160p";

export type RecordingFpsTarget = 30 | 60;

export type RecordingQualityPreset = "high" | "very-high" | "maximum";

export type RecordingState =
  | "idle"
  | "requesting-permission"
  | "preparing"
  | "ready"
  | "countdown"
  | "recording"
  | "paused"
  | "finalizing"
  | "completed"
  | "error";

export interface RecordingConfig {
  resolution: RecordingResolutionTarget;
  fps: RecordingFpsTarget;
  quality: RecordingQualityPreset;
  enablePngArchive: boolean;
  includeAudio: boolean;
}

export interface BrowserCapabilities {
  getDisplayMedia: boolean;
  mediaRecorder: boolean;
  supportedMimeTypes: string[];
  preferredMimeType: string | null;
  preferredCodecLabel: string;
  requestVideoFrameCallback: boolean;
  offscreenCanvas: boolean;
  webWorkers: boolean;
  fileSystemAccess: boolean;
}

export interface ActualCaptureInfo {
  width: number;
  height: number;
  frameRate: number | null;
  mimeType: string;
  codecLabel: string;
  requestedBitrateBps: number;
  hasAudio: boolean;
}

export interface FrameManifestEntry {
  frameNumber: number;
  filename: string;
  timestampMs: number;
  captureDelayMs: number;
  width: number;
  height: number;
}

export interface RecordingManifest {
  sessionId: string;
  captureStartIso: string;
  captureEndIso: string;
  durationMs: number;
  requestedConfig: RecordingConfig;
  actualResolution: { width: number; height: number };
  requestedFps: number;
  observedFps: number;
  totalCapturedFrames: number;
  droppedFrameOpportunities: number;
  codec: string;
  userAgent: string;
  frames: FrameManifestEntry[];
}

export interface RecordingSummary {
  sessionId: string;
  videoFilename: string;
  videoFormat: string;
  actualWidth: number;
  actualHeight: number;
  codecLabel: string;
  videoBytes: number;
  durationMs: number;
  pngEnabled: boolean;
  pngFrameCount: number;
  observedFps: number;
  droppedFrames: number;
  destinationLabel: string;
  usedDirectoryHandle: boolean;
  videoSaved: boolean;
  pngSaved: boolean;
  videoDownloadUrl: string | null;
  manifestDownloadUrl: string | null;
  fallbackPngBatchCount: number;
  warningMessage: string | null;
}
