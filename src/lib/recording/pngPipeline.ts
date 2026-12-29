import type { FrameManifestEntry } from "@/types/recording";

const MAX_PENDING_QUEUE = 4;
const MAX_FALLBACK_IN_MEMORY_FRAMES = 120;

export interface PngPipelineOptions {
  stream: MediaStream;
  targetFps: number;
  startMonotonicMs: number;
  framesDirHandle: FileSystemDirectoryHandle | null;
  onStatsUpdate?: (stats: PngPipelineStats) => void;
  onBackpressureWarning?: (message: string) => void;
}

export interface PngPipelineStats {
  capturedFrames: number;
  droppedFrames: number;
  actualWidth: number;
  actualHeight: number;
}

export interface PngPipelineResult {
  capturedFrames: number;
  droppedFrames: number;
  actualWidth: number;
  actualHeight: number;
  entries: FrameManifestEntry[];
  fallbackFrameUrls: { filename: string; url: string }[];
  failedWrites: number;
}

type VideoWithRvfc = HTMLVideoElement & {
  requestVideoFrameCallback?: (
    cb: (now: number, metadata: VideoFrameCallbackMetadata) => void
  ) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

interface QueuedFrameJob {
  frameNumber: number;
  timestampMs: number;
  captureDelayMs: number;
  bitmap: ImageBitmap | null;
  fallbackCanvas: HTMLCanvasElement | null;
  width: number;
  height: number;
}

export class LosslessPngPipeline {
  private options: PngPipelineOptions;
  private video: VideoWithRvfc;
  private offscreen: OffscreenCanvas | null = null;
  private fallbackCanvas: HTMLCanvasElement | null = null;
  private queue: QueuedFrameJob[] = [];
  private isProcessingQueue = false;
  private isRunning = false;
  private isPaused = false;
  private rvfcHandle: number | null = null;
  private intervalHandle: number | null = null;
  private frameCounter = 0;
  private droppedCounter = 0;
  private failedWrites = 0;
  private actualWidth = 0;
  private actualHeight = 0;
  private entries: FrameManifestEntry[] = [];
  private fallbackFrameUrls: { filename: string; url: string }[] = [];
  private warnedBackpressure = false;
  private drainResolvers: (() => void)[] = [];

  constructor(options: PngPipelineOptions) {
    this.options = options;
    this.video = document.createElement("video") as VideoWithRvfc;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.srcObject = options.stream;
  }

  async start(): Promise<void> {
    await this.video.play();
    this.isRunning = true;
    this.isPaused = false;

    if (typeof this.video.requestVideoFrameCallback === "function") {
      this.scheduleRvfc();
    } else {
      const intervalMs = Math.max(16, Math.round(1000 / this.options.targetFps));
      this.intervalHandle = window.setInterval(() => {
        if (!this.isRunning || this.isPaused) return;
        this.captureFrame(performance.now());
      }, intervalMs);
    }
  }

  pause(): void {
    this.isPaused = true;
  }

  resume(): void {
    if (!this.isRunning) return;
    this.isPaused = false;
  }

  async stopAndDrain(): Promise<PngPipelineResult> {
    this.isRunning = false;
    this.isPaused = false;

    if (
      this.rvfcHandle !== null &&
      typeof this.video.cancelVideoFrameCallback === "function"
    ) {
      this.video.cancelVideoFrameCallback(this.rvfcHandle);
      this.rvfcHandle = null;
    }

    if (this.intervalHandle !== null) {
      window.clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }

    if (this.isProcessingQueue || this.queue.length > 0) {
      await new Promise<void>((resolve) => {
        this.drainResolvers.push(resolve);
      });
    }

    this.video.pause();
    this.video.srcObject = null;

    return {
      capturedFrames: this.frameCounter,
      droppedFrames: this.droppedCounter,
      actualWidth: this.actualWidth,
      actualHeight: this.actualHeight,
      entries: this.entries,
      fallbackFrameUrls: this.fallbackFrameUrls,
      failedWrites: this.failedWrites,
    };
  }

  private scheduleRvfc(): void {
    if (!this.isRunning || typeof this.video.requestVideoFrameCallback !== "function") {
      return;
    }
    this.rvfcHandle = this.video.requestVideoFrameCallback((now) => {
      if (!this.isRunning) return;
      if (!this.isPaused) {
        this.captureFrame(now);
      }
      this.scheduleRvfc();
    });
  }

  private captureFrame(nowMs: number): void {
    const width = this.video.videoWidth;
    const height = this.video.videoHeight;
    if (width <= 0 || height <= 0) return;

    this.actualWidth = width;
    this.actualHeight = height;

    // Backpressure: drop frame opportunity instead of stalling main thread / Lenis / GSAP
    if (this.queue.length >= MAX_PENDING_QUEUE) {
      this.droppedCounter += 1;
      if (!this.warnedBackpressure) {
        this.warnedBackpressure = true;
        this.options.onBackpressureWarning?.(
          "Encoding PNG tertinggal dari frame rate capture; sebagian frame dilewati agar video dan animasi tetap mulus."
        );
      }
      this.emitStats();
      return;
    }

    const frameNumber = ++this.frameCounter;
    const timestampMs = Math.max(0, nowMs - this.options.startMonotonicMs);

    if (typeof createImageBitmap === "function" && typeof OffscreenCanvas !== "undefined") {
      createImageBitmap(this.video)
        .then((bitmap) => {
          if (!this.isRunning && this.queue.length >= MAX_PENDING_QUEUE) {
            bitmap.close();
            return;
          }
          const captureDelayMs = Math.max(0, performance.now() - nowMs);
          this.enqueue({
            frameNumber,
            timestampMs,
            captureDelayMs,
            bitmap,
            fallbackCanvas: null,
            width,
            height,
          });
        })
        .catch(() => {
          this.droppedCounter += 1;
          this.emitStats();
        });
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      this.droppedCounter += 1;
      this.emitStats();
      return;
    }
    ctx.drawImage(this.video, 0, 0, width, height);
    this.enqueue({
      frameNumber,
      timestampMs,
      captureDelayMs: Math.max(0, performance.now() - nowMs),
      bitmap: null,
      fallbackCanvas: canvas,
      width,
      height,
    });
  }

  private enqueue(job: QueuedFrameJob): void {
    this.queue.push(job);
    this.emitStats();
    if (!this.isProcessingQueue) {
      void this.processQueue();
    }
  }

  private async processQueue(): Promise<void> {
    this.isProcessingQueue = true;

    while (this.queue.length > 0) {
      const job = this.queue.shift();
      if (!job) continue;

      try {
        const blob = await this.encodeJobToPng(job);
        const filename = `frame_${String(job.frameNumber).padStart(6, "0")}.png`;

        if (blob) {
          if (this.options.framesDirHandle) {
            const fileHandle = await this.options.framesDirHandle.getFileHandle(
              filename,
              { create: true }
            );
            const writable = await fileHandle.createWritable();
            await writable.write(blob);
            await writable.close();
          } else if (
            this.fallbackFrameUrls.length < MAX_FALLBACK_IN_MEMORY_FRAMES
          ) {
            const url = URL.createObjectURL(blob);
            this.fallbackFrameUrls.push({ filename, url });
          }

          this.entries.push({
            frameNumber: job.frameNumber,
            filename,
            timestampMs: Number(job.timestampMs.toFixed(2)),
            captureDelayMs: Number(job.captureDelayMs.toFixed(2)),
            width: job.width,
            height: job.height,
          });
        }
      } catch {
        this.failedWrites += 1;
      } finally {
        job.bitmap?.close();
        if (job.fallbackCanvas) {
          job.fallbackCanvas.width = 0;
          job.fallbackCanvas.height = 0;
        }
      }
    }

    this.isProcessingQueue = false;
    if (!this.isRunning && this.drainResolvers.length > 0) {
      const resolvers = this.drainResolvers.splice(0);
      resolvers.forEach((r) => r());
    }
  }

  private async encodeJobToPng(job: QueuedFrameJob): Promise<Blob | null> {
    if (job.bitmap && typeof OffscreenCanvas !== "undefined") {
      if (
        !this.offscreen ||
        this.offscreen.width !== job.width ||
        this.offscreen.height !== job.height
      ) {
        this.offscreen = new OffscreenCanvas(job.width, job.height);
      }
      const ctx = this.offscreen.getContext("2d");
      if (!ctx) return null;
      ctx.clearRect(0, 0, job.width, job.height);
      ctx.drawImage(job.bitmap, 0, 0, job.width, job.height);
      return this.offscreen.convertToBlob({ type: "image/png" });
    }

    const canvas = job.fallbackCanvas ?? this.fallbackCanvas;
    if (!canvas) return null;

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  private emitStats(): void {
    this.options.onStatsUpdate?.({
      capturedFrames: this.frameCounter,
      droppedFrames: this.droppedCounter,
      actualWidth: this.actualWidth,
      actualHeight: this.actualHeight,
    });
  }
}
