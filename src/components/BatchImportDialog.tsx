import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Upload,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Users,
  Loader2,
  Plus,
  X,
  PlayCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  BatchImportService,
  BatchImportProgress,
  BatchImportResult,
} from "@/services/batchImportService";
import { getFileExtension } from "@/utils/fileTypeGuards";

interface BatchImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete?: () => void;
  onComplete?: (result: BatchImportResult) => void;
}

export function BatchImportDialog({
  open,
  onOpenChange,
  onImportComplete,
  onComplete,
}: BatchImportDialogProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] =
    useState<BatchImportProgress | null>(null);
  const [importResult, setImportResult] = useState<BatchImportResult | null>(
    null,
  );
  const { toast } = useToast();

  const onDrop = useCallback(
    (droppedFiles: File[]) => {
      // ⭐ ENHANCED: Support for more file types
      const allowedExtensions = [
        // Structured data
        "csv",
        "xls",
        "xlsx",
        "json",
        // Documents
        "pdf",
        "docx",
        "doc",
        // Images for OCR
        "jpg",
        "jpeg",
        "png",
        "tiff",
        "tif",
        "bmp",
        "webp",
      ];

      const validFiles = droppedFiles.filter((file) => {
        const extension = getFileExtension(file);
        return allowedExtensions.includes(extension);
      });

      const rejectedCount = droppedFiles.length - validFiles.length;
      if (rejectedCount > 0) {
        toast({
          title: "File không hợp lệ",
          description: `${rejectedCount} file đã bị loại do không đúng định dạng. Hỗ trợ: CSV, Excel, JSON, PDF, Word, hình ảnh (JPG, PNG, etc.)`,
          variant: "destructive",
        });
      }

      if (validFiles.length === 0) return;

      const newFiles = [...selectedFiles, ...validFiles];

      if (newFiles.length > 10) {
        toast({
          title: "Lỗi",
          description: "Chỉ được chọn tối đa 10 file",
          variant: "destructive",
        });
        return;
      }

      setSelectedFiles(newFiles);
      setImportResult(null);
    },
    [selectedFiles, toast],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: true,
  });

  const removeFile = (index: number) => {
    setSelectedFiles((files) => files.filter((_, i) => i !== index));
  };

  const handleBatchImport = async () => {
    if (selectedFiles.length === 0) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      const result = await BatchImportService.importFilesBatch(
        selectedFiles,
        (progress) => setImportProgress(progress),
      );

      setImportResult(result);
      BatchImportService.showResultToast(result);

      if (result.successFiles > 0) {
        onImportComplete?.();
        onComplete?.(result);
      }
    } catch (error) {
      console.error("Batch import error:", error);
      toast({
        title: "Lỗi import",
        description: `Lỗi import: ${error}`,
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
      setImportProgress(null);
    }
  };

  const resetDialog = () => {
    setSelectedFiles([]);
    setImportProgress(null);
    setImportResult(null);
    setIsImporting(false);
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.toLowerCase().split(".").pop();
    switch (ext) {
      case "pdf":
        return "📄";
      case "csv":
        return "📊";
      case "xlsx":
      case "xls":
        return "📈";
      case "json":
        return "📋";
      default:
        return "📁";
    }
  };

  const formatFileSize = (bytes: number) => {
    const sizes = ["Bytes", "KB", "MB", "GB"];
    if (bytes === 0) return "0 Bytes";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) resetDialog();
        onOpenChange(open);
      }}
    >
      <DialogContent className="sm:max-w-[700px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <span>Import Batch - Tối đa 10 file</span>
          </DialogTitle>
          <DialogDescription>
            Upload nhiều file CSV, Excel, JSON hoặc PDF để import ứng viên hàng
            loạt.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* File Upload Area */}
          {!isImporting && !importResult && (
            <>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/25 hover:border-primary/50"
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-lg font-medium mb-2">
                  {isDragActive
                    ? "Thả files ở đây..."
                    : "Kéo thả files hoặc click để chọn"}
                </p>
                <p className="text-sm text-muted-foreground mb-3">
                  Hỗ trợ: CSV, Excel, JSON, PDF, Word, Images • Tối đa 10 files
                  • Mỗi file ≤ 10MB
                </p>
                <Button variant="outline" type="button">
                  <Plus className="mr-2 h-4 w-4" />
                  Chọn files ({selectedFiles.length}/10)
                </Button>
              </div>

              {/* Selected Files List */}
              {selectedFiles.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium">
                      Files đã chọn ({selectedFiles.length}/10)
                    </h4>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedFiles([])}
                      className="text-xs"
                    >
                      Xóa tất cả
                    </Button>
                  </div>

                  <ScrollArea className="h-32 border rounded-md p-2">
                    <div className="space-y-2">
                      {selectedFiles.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-muted/50 rounded"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="text-lg">
                              {getFileIcon(file.name)}
                            </span>
                            <div>
                              <p className="text-sm font-medium truncate max-w-[200px]">
                                {file.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatFileSize(file.size)}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                            className="h-6 w-6 p-0"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </>
          )}

          {/* Import Progress */}
          {isImporting && importProgress && (
            <div className="space-y-4">
              <Alert>
                <Loader2 className="h-4 w-4 animate-spin" />
                <AlertDescription>
                  Đang xử lý file {importProgress.currentFile}/
                  {importProgress.totalFiles}: {importProgress.fileName}
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Tiến trình tổng thể</span>
                  <span>{importProgress.progress}%</span>
                </div>
                <Progress value={importProgress.progress} className="w-full" />
              </div>
            </div>
          )}

          {/* Import Results */}
          {importResult && (
            <div className="space-y-4">
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Hoàn thành batch import!</strong>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      ✅ Files thành công: {importResult.successFiles}/
                      {importResult.totalFiles}
                    </div>
                    <div>👥 Ứng viên tạo: {importResult.successCandidates}</div>
                    <div>❌ Files thất bại: {importResult.failedFiles}</div>
                    <div>🔄 Trùng lặp: {importResult.duplicates}</div>
                  </div>
                </AlertDescription>
              </Alert>

              {/* Detailed Results */}
              <ScrollArea className="h-40 border rounded-md p-3">
                <div className="space-y-2">
                  {importResult.details.map((detail, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-muted/30 rounded"
                    >
                      <div className="flex items-center space-x-2">
                        <span className="text-sm">
                          {getFileIcon(detail.fileName)}
                        </span>
                        <span className="text-sm font-medium truncate max-w-[200px]">
                          {detail.fileName}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {detail.status === "success" ? (
                          <>
                            <Badge variant="default" className="text-xs">
                              {detail.result.success} thành công
                            </Badge>
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          </>
                        ) : (
                          <>
                            <Badge variant="destructive" className="text-xs">
                              Thất bại
                            </Badge>
                            <XCircle className="h-4 w-4 text-red-500" />
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              {/* Error Details */}
              {importResult.errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Chi tiết lỗi:</strong>
                    <ScrollArea className="h-20 mt-2">
                      <ul className="text-xs space-y-1">
                        {importResult.errors
                          .slice(0, 10)
                          .map((error, index) => (
                            <li key={index}>• {error}</li>
                          ))}
                        {importResult.errors.length > 10 && (
                          <li>
                            • ... và {importResult.errors.length - 10} lỗi khác
                          </li>
                        )}
                      </ul>
                    </ScrollArea>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {importResult ? "Đóng" : "Hủy"}
          </Button>

          {!isImporting && !importResult && selectedFiles.length > 0 && (
            <Button
              onClick={handleBatchImport}
              disabled={selectedFiles.length === 0}
            >
              <PlayCircle className="mr-2 h-4 w-4" />
              Import {selectedFiles.length} file
              {selectedFiles.length > 1 ? "s" : ""}
            </Button>
          )}

          {importResult && (
            <Button onClick={resetDialog} variant="outline">
              Import batch mới
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
