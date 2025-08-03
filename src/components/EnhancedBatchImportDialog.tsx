import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Zap,
  Brain,
  Shield,
  Archive,
  Clock,
  BarChart3,
} from "lucide-react";
import {
  EnhancedImportService,
  EnhancedImportResult,
} from "@/services/enhancedImportService";
import { ProcessingProgress } from "@/services/realTimeProcessingService";
import { toast } from "sonner";

interface EnhancedBatchImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete?: (result: EnhancedImportResult) => void;
}

interface FileProgress {
  fileName: string;
  progress: ProcessingProgress | null;
  completed: boolean;
  status:
    | "pending"
    | "processing"
    | "completed"
    | "failed"
    | "duplicate"
    | "success";
}

export function EnhancedBatchImportDialog({
  open,
  onOpenChange,
  onComplete,
}: EnhancedBatchImportDialogProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [importing, setImporting] = useState(false);
  const [fileProgresses, setFileProgresses] = useState<FileProgress[]>([]);
  const [batchProgress, setBatchProgress] = useState({
    completed: 0,
    total: 0,
  });
  const [importResult, setImportResult] = useState<EnhancedImportResult | null>(
    null,
  );
  const [currentStage, setCurrentStage] = useState<string>("");

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);

    // Validate files
    const validFiles = selectedFiles.filter((file) => {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`File "${file.name}" quá lớn (>10MB)`);
        return false;
      }
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        toast.error(`File "${file.name}" không phải PDF`);
        return false;
      }
      return true;
    });

    if (validFiles.length > 10) {
      toast.error("Chỉ được chọn tối đa 10 file");
      return;
    }

    setFiles(validFiles);
    setFileProgresses(
      validFiles.map((file) => ({
        fileName: file.name,
        progress: null,
        completed: false,
        status: "pending",
      })),
    );
  };

  const handleImport = async () => {
    if (files.length === 0) {
      toast.error("Vui lòng chọn file để import");
      return;
    }

    setImporting(true);
    setImportResult(null);

    try {
      const result = await EnhancedImportService.importFilesBatchWithAI(
        files,
        (fileProgress, batchProgress) => {
          // Update current file progress
          setFileProgresses((prev) =>
            prev.map((fp) =>
              fp.fileName === fileProgress.fileName
                ? {
                    ...fp,
                    progress: fileProgress,
                    status: "processing",
                    completed:
                      fileProgress.stage === "completed" ||
                      fileProgress.stage === "failed",
                  }
                : fp,
            ),
          );

          // Update batch progress
          setBatchProgress(batchProgress);
          setCurrentStage(fileProgress.stage);
        },
      );

      setImportResult(result);

      // Update final statuses
      setFileProgresses((prev) =>
        prev.map((fp) => {
          const fileResult = result.processed_files.find(
            (pf) => pf.fileName === fp.fileName,
          );
          return {
            ...fp,
            completed: true,
            status: fileResult?.status || "failed",
          };
        }),
      );

      if (result.success > 0) {
        toast.success(`🎉 Import thành công ${result.success} file!`);
      }

      if (result.duplicates > 0) {
        toast.warning(`⚠️ Phát hiện ${result.duplicates} file trùng lặp`);
      }

      onComplete?.(result);
    } catch (error) {
      console.error("Enhanced import failed:", error);
      toast.error(`Import thất bại: ${error}`);
    } finally {
      setImporting(false);
    }
  };

  const resetDialog = () => {
    setFiles([]);
    setFileProgresses([]);
    setBatchProgress({ completed: 0, total: 0 });
    setImportResult(null);
    setCurrentStage("");
    setImporting(false);
  };

  const getStageIcon = (stage: string) => {
    switch (stage) {
      case "uploading":
        return <Upload className="w-4 h-4" />;
      case "compressing":
        return <Archive className="w-4 h-4" />;
      case "extracting":
        return <FileText className="w-4 h-4" />;
      case "parsing":
        return <Brain className="w-4 h-4" />;
      case "checking_duplicates":
        return <Shield className="w-4 h-4" />;
      case "categorizing":
        return <Zap className="w-4 h-4" />;
      case "saving":
        return <CheckCircle className="w-4 h-4" />;
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStageLabel = (stage: string) => {
    const labels = {
      uploading: "Đang upload...",
      compressing: "Đang nén file...",
      extracting: "Trích xuất văn bản...",
      parsing: "Phân tích CV...",
      checking_duplicates: "Kiểm tra trùng lặp...",
      categorizing: "Phân loại tự động...",
      saving: "Lưu dữ liệu...",
      completed: "Hoàn thành",
      failed: "Thất bại",
    };
    return labels[stage as keyof typeof labels] || stage;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    return minutes > 0 ? `${minutes}m ${seconds % 60}s` : `${seconds}s`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-blue-500" />
            Enhanced AI Import - Batch Processing
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="upload" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="upload">📁 Chọn File</TabsTrigger>
            <TabsTrigger value="progress">⚡ Progress</TabsTrigger>
            <TabsTrigger value="results">📊 Kết Quả</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Upload PDF Files</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <input
                    type="file"
                    multiple
                    accept=".pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-lg font-medium">Chọn file PDF</p>
                    <p className="text-sm text-gray-500">
                      Tối đa 10 file, mỗi file &lt; 10MB
                    </p>
                  </label>
                </div>

                {files.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium">
                      Files đã chọn ({files.length}/10):
                    </h4>
                    <ScrollArea className="h-32">
                      {files.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-gray-50 rounded"
                        >
                          <span className="text-sm">{file.name}</span>
                          <span className="text-xs text-gray-500">
                            {formatFileSize(file.size)}
                          </span>
                        </div>
                      ))}
                    </ScrollArea>
                  </div>
                )}

                <Alert>
                  <Brain className="w-4 h-4" />
                  <AlertDescription>
                    <strong>AI Features:</strong> Auto-compression, Smart
                    duplicate detection, Position categorization, Real-time
                    progress tracking
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="progress" className="space-y-4">
            {importing && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Batch Progress ({batchProgress.completed}/
                    {batchProgress.total})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Progress
                    value={
                      batchProgress.total > 0
                        ? (batchProgress.completed / batchProgress.total) * 100
                        : 0
                    }
                    className="mb-2"
                  />
                  <p className="text-sm text-gray-600">
                    Stage hiện tại: {getStageLabel(currentStage)}
                  </p>
                </CardContent>
              </Card>
            )}

            <ScrollArea className="h-96">
              <div className="space-y-3">
                {fileProgresses.map((fp, index) => (
                  <Card key={index} className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">{fp.fileName}</span>
                      <Badge
                        variant={
                          fp.status === "completed"
                            ? "default"
                            : fp.status === "failed"
                              ? "destructive"
                              : fp.status === "duplicate"
                                ? "secondary"
                                : fp.status === "processing"
                                  ? "outline"
                                  : "secondary"
                        }
                      >
                        {fp.status === "completed" && "✅ Thành công"}
                        {fp.status === "failed" && "❌ Thất bại"}
                        {fp.status === "duplicate" && "⚠️ Trùng lặp"}
                        {fp.status === "processing" && "⚡ Đang xử lý"}
                        {fp.status === "pending" && "⏳ Chờ xử lý"}
                      </Badge>
                    </div>

                    {fp.progress && (
                      <>
                        <Progress
                          value={fp.progress.progress}
                          className="mb-2"
                        />
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          {getStageIcon(fp.progress.stage)}
                          <span>{fp.progress.message}</span>
                        </div>

                        {fp.progress.metadata && (
                          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                            {fp.progress.metadata.category && (
                              <div>🎯 {fp.progress.metadata.category}</div>
                            )}
                            {fp.progress.metadata.level && (
                              <div>📊 {fp.progress.metadata.level}</div>
                            )}
                            {fp.progress.metadata.duplicateScore && (
                              <div>
                                🔍 Similarity:{" "}
                                {Math.round(
                                  fp.progress.metadata.duplicateScore * 100,
                                )}
                                %
                              </div>
                            )}
                            {fp.progress.metadata.compressedSize && (
                              <div>
                                📦 Compressed:{" "}
                                {formatFileSize(
                                  fp.progress.metadata.compressedSize,
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="results" className="space-y-4">
            {importResult && (
              <>
                <div className="grid grid-cols-4 gap-4">
                  <Card className="text-center">
                    <CardContent className="pt-6">
                      <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
                      <div className="text-2xl font-bold text-green-600">
                        {importResult.success}
                      </div>
                      <div className="text-sm text-gray-500">Thành công</div>
                    </CardContent>
                  </Card>

                  <Card className="text-center">
                    <CardContent className="pt-6">
                      <XCircle className="w-8 h-8 mx-auto mb-2 text-red-500" />
                      <div className="text-2xl font-bold text-red-600">
                        {importResult.failed}
                      </div>
                      <div className="text-sm text-gray-500">Thất bại</div>
                    </CardContent>
                  </Card>

                  <Card className="text-center">
                    <CardContent className="pt-6">
                      <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
                      <div className="text-2xl font-bold text-yellow-600">
                        {importResult.duplicates}
                      </div>
                      <div className="text-sm text-gray-500">Trùng lặp</div>
                    </CardContent>
                  </Card>

                  <Card className="text-center">
                    <CardContent className="pt-6">
                      <Clock className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                      <div className="text-2xl font-bold text-blue-600">
                        {formatDuration(importResult.total_processing_time)}
                      </div>
                      <div className="text-sm text-gray-500">Thời gian</div>
                    </CardContent>
                  </Card>
                </div>

                {/* Storage Optimization Results */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Archive className="w-5 h-5" />
                      Storage Optimization
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-lg font-bold">
                          {importResult.storage_optimization.files_compressed}
                        </div>
                        <div className="text-sm text-gray-500">
                          Files compressed
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">
                          {formatFileSize(
                            importResult.storage_optimization.space_saved,
                          )}
                        </div>
                        <div className="text-sm text-gray-500">Space saved</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">
                          {importResult.storage_optimization.cleanup_performed
                            ? "✅"
                            : "❌"}
                        </div>
                        <div className="text-sm text-gray-500">
                          Auto cleanup
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Detailed Results */}
                <Card>
                  <CardHeader>
                    <CardTitle>Chi tiết kết quả</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      {importResult.processed_files.map((file, index) => (
                        <div key={index} className="mb-4 p-3 border rounded">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">{file.fileName}</span>
                            <Badge
                              variant={
                                file.status === "success"
                                  ? "default"
                                  : file.status === "failed"
                                    ? "destructive"
                                    : "secondary"
                              }
                            >
                              {file.status}
                            </Badge>
                          </div>

                          {file.categorization && (
                            <div className="text-sm text-gray-600 mb-1">
                              🎯 Position:{" "}
                              {file.categorization.primary.position} (
                              {file.categorization.primary.level})
                            </div>
                          )}

                          {file.duplicateResult && (
                            <div className="text-sm text-gray-600 mb-1">
                              🔍 Duplicate check:{" "}
                              {file.duplicateResult.recommendation} (confidence:{" "}
                              {Math.round(
                                file.duplicateResult.confidence * 100,
                              )}
                              %)
                            </div>
                          )}

                          <div className="text-xs text-gray-500">
                            ⏱️ {formatDuration(file.processing_time)} | 📦{" "}
                            {formatFileSize(file.file_size.original)}
                            {file.file_size.compressed &&
                              ` → ${formatFileSize(file.file_size.compressed)}`}
                          </div>
                        </div>
                      ))}
                    </ScrollArea>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>
        </Tabs>

        <div className="flex justify-between pt-4">
          <Button variant="outline" onClick={resetDialog} disabled={importing}>
            Reset
          </Button>
          <div className="space-x-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {importResult ? "Đóng" : "Hủy"}
            </Button>
            {!importResult && (
              <Button
                onClick={handleImport}
                disabled={files.length === 0 || importing}
                className="bg-gradient-to-r from-blue-500 to-purple-600"
              >
                {importing ? "Đang xử lý..." : "🚀 Bắt đầu AI Import"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
