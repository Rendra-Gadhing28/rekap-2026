import {
  buildVideoTrackConstraints,
  detectRecordingCapabilities,
  getRequestedBitrateBps,
} from "@/lib/recording/capabilities";
import {
  LosslessPngPipeline,
  type PngPipelineStats,
} from "@/lib/recording/pngPipeline";
import type {
  ActualCaptureInfo,
  RecordingConfig,
  RecordingManifest,
  RecordingSummary,
} from "@/types/recording";

export interface StudioSessionCallbacks {
  onPngStats?: (stats: PngPipelineStats) => void;
  onWarning?: (message: string) => void;
  onExternalStop?: () => void;
  onRecorderError?: (message: string) => void;
}

export class HybridRecordingSession {
  readonly sessionId: string;
  readonly config: RecordingConfig;
  readonly actualCapture: ActualCaptureInfo;

  private stream: MediaStream;
  private recorder: MediaRecorder;
  private pngPipeline: LosslessPngPipeline | null = null;
  private rootDirHandle: FileSystemDirectoryHandle | null;
  private sessionDirHandle: FileSystemDirectoryHandle | null = null;
  private videoWritable: FileSystemWritableFileStream | null = null;
  private writeChain: Promise<void> = Promise.resolve();
  private fallbackChunks: Blob[] = [];
  private fallbackObjectUrls: string[] = [];
  private videoBytes = 0;
  private videoWriteFailed = false;
  private startMonotonicMs = 0;
  private captureStartIso = "";
  private pauseAccumulatedMs = 0;
  private pauseStartedMs: number | null = null;
  private warningMessage: string | null = null;
  private isStopped = false;
  private callbacks: StudioSessionCallbacks;
  private trackEndedHandler: (() => void) | null = null;

  private constructor(params: {
    sessionId: string;
    config: RecordingConfig;
    actualCapture: ActualCaptureInfo;
    stream: MediaStream;
    recorder: MediaRecorder;
    rootDirHandle: FileSystemDirectoryHandle | null;
    sessionDirHandle: FileSystemDirectoryHandle | null;
    videoWritable: FileSystemWritableFileStream | null;
    callbacks: StudioSessionCallbacks;
  }) {
    this.sessionId = params.sessionId;
    this.config = params.config;
    this.actualCapture = params.actualCapture;
    this.stream = params.stream;
    this.recorder = params.recorder;
    this.rootDirHandle = params.rootDirHandle;
    this.sessionDirHandle = params.sessionDirHandle;
    this.videoWritable = params.videoWritable;
    this.callbacks = params.callbacks;
  }

  static async requestAndPrepare(
    config: RecordingConfig,
    rootDirHandle: FileSystemDirectoryHandle | null,
    callbacks: StudioSessionCallbacks
  ): Promise<HybridRecordingSession> {
    const caps = detectRecordingCapabilities();
    if (!caps.getDisplayMedia || !caps.mediaRecorder || !caps.preferredMimeType) {
      throw new Error(
        "Browser ini belum mendukung Screen Capture API atau MediaRecorder WebM."
      );
    }

    const displayOptions: DisplayMediaStreamOptions & {
      preferCurrentTab?: boolean;
    } = {
      video: {
        ...buildVideoTrackConstraints(config.resolution, config.fps),
        displaySurface: "browser",
      },
      audio: config.includeAudio,
      preferCurrentTab: true,
    };

    const stream = await navigator.mediaDevices.getDisplayMedia(displayOptions);
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error("Stream video tidak ditemukan pada capture yang dipilih.");
    }

    const settings = videoTrack.getSettings();
    const actualWidth = settings.width ?? 0;
    const actualHeight = settings.height ?? 0;
    const actualFps =
      typeof settings.frameRate === "number" ? settings.frameRate : null;
    const hasAudio = stream.getAudioTracks().length > 0;
    const requestedBitrateBps = getRequestedBitrateBps(config.quality);

    const recorderOptions: MediaRecorderOptions = {
      mimeType: caps.preferredMimeType,
      videoBitsPerSecond: requestedBitrateBps,
    };

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, recorderOptions);
    } catch {
      recorder = new MediaRecorder(stream, {
        mimeType: caps.preferredMimeType,
      });
    }

    const sessionId = `rec_${new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, 19)}`;

    let sessionDirHandle: FileSystemDirectoryHandle | null = null;
    let videoWritable: FileSystemWritableFileStream | null = null;

    if (rootDirHandle) {
      sessionDirHandle = await rootDirHandle.getDirectoryHandle(
        `The-Days-We-Keep-Recording-${sessionId}`,
        { create: true }
      );
      const videoHandle = await sessionDirHandle.getFileHandle(
        "recap_2026.webm",
        { create: true }
      );
      videoWritable = await videoHandle.createWritable();
    }

    const actualCapture: ActualCaptureInfo = {
      width: actualWidth,
      height: actualHeight,
      frameRate: actualFps,
      mimeType: recorder.mimeType || caps.preferredMimeType,
      codecLabel: caps.preferredCodecLabel,
      requestedBitrateBps,
      hasAudio,
    };

    return new HybridRecordingSession({
      sessionId,
      config,
      actualCapture,
      stream,
      recorder,
      rootDirHandle,
      sessionDirHandle,
      videoWritable,
      callbacks,
    });
  }

  async start(): Promise<void> {
    this.startMonotonicMs = performance.now();
    this.captureStartIso = new Date().toISOString();

    const videoTrack = this.stream.getVideoTracks()[0];
    if (videoTrack) {
      this.trackEndedHandler = () => {
        if (!this.isStopped) {
          this.callbacks.onExternalStop?.();
        }
      };
      videoTrack.addEventListener("ended", this.trackEndedHandler, {
        once: true,
      });
    }

    this.recorder.ondataavailable = (event: BlobEvent) => {
      if (!event.data || event.data.size === 0) return;
      const chunk = event.data;
      this.videoBytes += chunk.size;

      if (this.videoWritable) {
        const writable = this.videoWritable;
        this.writeChain = this.writeChain
          .then(() => writable.write(chunk))
          .catch(() => {
            this.videoWriteFailed = true;
          });
      } else {
        this.fallbackChunks.push(chunk);
      }
    };

    this.recorder.onerror = () => {
      this.callbacks.onRecorderError?.(
        "Terjadi kesalahan pada MediaRecorder saat merekam."
      );
    };

    this.recorder.start(1000);

    if (this.config.enablePngArchive) {
      let framesDirHandle: FileSystemDirectoryHandle | null = null;
      if (this.sessionDirHandle) {
        framesDirHandle = await this.sessionDirHandle.getDirectoryHandle(
          "frames",
          { create: true }
        );
      }

      this.pngPipeline = new LosslessPngPipeline({
        stream: this.stream,
        targetFps: this.config.fps,
        startMonotonicMs: this.startMonotonicMs,
        framesDirHandle,
        onStatsUpdate: this.callbacks.onPngStats,
        onBackpressureWarning: (msg) => {
          this.warningMessage = msg;
          this.callbacks.onWarning?.(msg);
        },
      });
      await this.pngPipeline.start();
    }
  }

  pause(): void {
    if (this.isStopped) return;
    if (this.pauseStartedMs === null) {
      this.pauseStartedMs = performance.now();
    }
    if (this.recorder.state === "recording") {
      try {
        this.recorder.pause();
      } catch {
        // Some browser/codec combinations do not support pause
      }
    }
    this.pngPipeline?.pause();
  }

  resume(): void {
    if (this.isStopped) return;
    if (this.pauseStartedMs !== null) {
      this.pauseAccumulatedMs += performance.now() - this.pauseStartedMs;
      this.pauseStartedMs = null;
    }
    if (this.recorder.state === "paused") {
      try {
        this.recorder.resume();
      } catch {
        // Ignore if unsupported
      }
    }
    this.pngPipeline?.resume();
  }

  getElapsedMs(): number {
    if (this.startMonotonicMs === 0) return 0;
    const activePauseMs =
      this.pauseStartedMs !== null
        ? performance.now() - this.pauseStartedMs
        : 0;
    return Math.max(
      0,
      performance.now() -
        this.startMonotonicMs -
        this.pauseAccumulatedMs -
        activePauseMs
    );
  }

  async finalize(): Promise<RecordingSummary> {
    this.isStopped = true;
    const durationMs = this.getElapsedMs();
    const captureEndIso = new Date().toISOString();

    const videoTrack = this.stream.getVideoTracks()[0];
    if (videoTrack && this.trackEndedHandler) {
      videoTrack.removeEventListener("ended", this.trackEndedHandler);
      this.trackEndedHandler = null;
    }

    if (this.recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        const onStop = () => {
          this.recorder.removeEventListener("stop", onStop);
          resolve();
        };
        this.recorder.addEventListener("stop", onStop);
        try {
          this.recorder.stop();
        } catch {
          resolve();
        }
      });
    }

    await this.writeChain;

    if (this.videoWritable) {
      try {
        await this.videoWritable.close();
      } catch {
        this.videoWriteFailed = true;
      }
      this.videoWritable = null;
    }

    const pngResult = this.pngPipeline
      ? await this.pngPipeline.stopAndDrain()
      : null;

    this.stream.getTracks().forEach((track) => track.stop());

    const observedFps =
      pngResult && durationMs > 0
        ? Number(((pngResult.capturedFrames / durationMs) * 1000).toFixed(2))
        : 0;

    const finalWidth =
      pngResult && pngResult.actualWidth > 0
        ? pngResult.actualWidth
        : this.actualCapture.width;
    const finalHeight =
      pngResult && pngResult.actualHeight > 0
        ? pngResult.actualHeight
        : this.actualCapture.height;

    const manifest: RecordingManifest = {
      sessionId: this.sessionId,
      captureStartIso: this.captureStartIso,
      captureEndIso,
      durationMs: Math.round(durationMs),
      requestedConfig: this.config,
      actualResolution: { width: finalWidth, height: finalHeight },
      requestedFps: this.config.fps,
      observedFps,
      totalCapturedFrames: pngResult?.capturedFrames ?? 0,
      droppedFrameOpportunities: pngResult?.droppedFrames ?? 0,
      codec: this.actualCapture.mimeType,
      userAgent:
        typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
      frames: pngResult?.entries ?? [],
    };

    let manifestDownloadUrl: string | null = null;
    const manifestJson = JSON.stringify(manifest, null, 2);

    if (this.sessionDirHandle) {
      try {
        const manifestHandle = await this.sessionDirHandle.getFileHandle(
          "manifest.json",
          { create: true }
        );
        const mw = await manifestHandle.createWritable();
        await mw.write(manifestJson);
        await mw.close();
      } catch {
        // Non-fatal manifest write error
      }
    } else if (this.config.enablePngArchive) {
      const mBlob = new Blob([manifestJson], { type: "application/json" });
      manifestDownloadUrl = URL.createObjectURL(mBlob);
      this.fallbackObjectUrls.push(manifestDownloadUrl);
    }

    let videoDownloadUrl: string | null = null;
    if (!this.rootDirHandle && this.fallbackChunks.length > 0) {
      const videoBlob = new Blob(this.fallbackChunks, {
        type: this.actualCapture.mimeType,
      });
      videoDownloadUrl = URL.createObjectURL(videoBlob);
      this.fallbackObjectUrls.push(videoDownloadUrl);
      this.fallbackChunks = [];
    }

    if (pngResult) {
      pngResult.fallbackFrameUrls.forEach((item) => {
        this.fallbackObjectUrls.push(item.url);
      });
    }

    const videoSaved =
      !this.videoWriteFailed &&
      (this.rootDirHandle !== null
        ? this.videoBytes > 0
        : videoDownloadUrl !== null);

    const pngSaved =
      !this.config.enablePngArchive ||
      ((pngResult?.failedWrites ?? 0) === 0 &&
        (pngResult?.capturedFrames ?? 0) > 0);

    return {
      sessionId: this.sessionId,
      videoFilename: "recap_2026.webm",
      videoFormat: "WebM",
      actualWidth: finalWidth,
      actualHeight: finalHeight,
      codecLabel: this.actualCapture.codecLabel,
      videoBytes: this.videoBytes,
      durationMs: Math.round(durationMs),
      pngEnabled: this.config.enablePngArchive,
      pngFrameCount: pngResult?.capturedFrames ?? 0,
      observedFps,
      droppedFrames: pngResult?.droppedFrames ?? 0,
      destinationLabel: this.sessionDirHandle
        ? `${this.rootDirHandle?.name ?? "Folder"}/${this.sessionDirHandle.name}`
        : "Download browser (fallback)",
      usedDirectoryHandle: this.sessionDirHandle !== null,
      videoSaved,
      pngSaved,
      videoDownloadUrl,
      manifestDownloadUrl,
      fallbackPngBatchCount: pngResult?.fallbackFrameUrls.length ?? 0,
      warningMessage: this.warningMessage,
    };
  }

  disposeUrls(): void {
    this.fallbackObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    this.fallbackObjectUrls = [];
  }
}
