import { supabase } from "@/integrations/supabase/client";

export interface ProcessingProgress {
  id: string;
  fileName: string;
  stage:
    | "uploading"
    | "compressing"
    | "extracting"
    | "parsing"
    | "checking_duplicates"
    | "categorizing"
    | "saving"
    | "completed"
    | "failed";
  progress: number; // 0-100
  message: string;
  metadata?: {
    fileSize?: number;
    compressedSize?: number;
    extractedTextLength?: number;
    duplicateScore?: number;
    category?: string;
    level?: string;
  };
  timestamp: string;
}

export class RealTimeProcessingService {
  private static subscribers: Map<
    string,
    (progress: ProcessingProgress) => void
  > = new Map();
  private static channel: ReturnType<typeof supabase.channel> | null = null;

  /**
   * Initialize WebSocket connection for real-time updates
   */
  static async initialize() {
    if (this.channel) return;

    this.channel = supabase
      .channel("pdf_processing")
      .on("broadcast", { event: "processing_update" }, (payload) => {
        const progress = payload.payload as ProcessingProgress;
        const callback = this.subscribers.get(progress.id);
        if (callback) {
          callback(progress);
        }
      })
      .subscribe();

    console.log("📡 Real-time processing channel initialized");
  }

  /**
   * Subscribe to processing updates for a specific file
   */
  static subscribe(
    fileId: string,
    callback: (progress: ProcessingProgress) => void,
  ) {
    this.subscribers.set(fileId, callback);
  }

  /**
   * Unsubscribe from processing updates
   */
  static unsubscribe(fileId: string) {
    this.subscribers.delete(fileId);
  }

  /**
   * Broadcast processing update to all subscribers
   */
  static async broadcastUpdate(progress: ProcessingProgress) {
    if (!this.channel) await this.initialize();

    await this.channel.send({
      type: "broadcast",
      event: "processing_update",
      payload: progress,
    });

    console.log(
      `📡 Broadcasted: ${progress.fileName} - ${progress.stage} (${progress.progress}%)`,
    );
  }

  /**
   * Create processing update helper
   */
  static createProgress(
    id: string,
    fileName: string,
    stage: ProcessingProgress["stage"],
    progress: number,
    message: string,
    metadata?: ProcessingProgress["metadata"],
  ): ProcessingProgress {
    return {
      id,
      fileName,
      stage,
      progress,
      message,
      metadata,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Track complete processing workflow
   */
  static async trackProcessingWorkflow(
    fileId: string,
    fileName: string,
    processor: (
      updateProgress: (
        stage: ProcessingProgress["stage"],
        progress: number,
        message: string,
        metadata?: ProcessingProgress["metadata"],
      ) => Promise<void>,
    ) => Promise<{ metadata?: ProcessingProgress["metadata"] }>,
  ) {
    const updateProgress = async (
      stage: ProcessingProgress["stage"],
      progress: number,
      message: string,
      metadata?: ProcessingProgress["metadata"],
    ) => {
      const progressData = this.createProgress(
        fileId,
        fileName,
        stage,
        progress,
        message,
        metadata,
      );
      await this.broadcastUpdate(progressData);
    };

    try {
      await updateProgress("uploading", 0, "Bắt đầu upload file...");
      const result = await processor(updateProgress);
      await updateProgress(
        "completed",
        100,
        "Hoàn thành xử lý!",
        result.metadata,
      );
      return result;
    } catch (error) {
      await updateProgress("failed", 0, `Lỗi: ${error.message}`);
      throw error;
    }
  }

  /**
   * Cleanup when component unmounts
   */
  static cleanup() {
    if (this.channel) {
      this.channel.unsubscribe();
      this.channel = null;
    }
    this.subscribers.clear();
    console.log("📡 Real-time processing service cleaned up");
  }
}
