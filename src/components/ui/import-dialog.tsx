/**
 * 📥 Import Dialog Component
 *
 * Reusable dialog for importing data from files
 * Supports CSV, Excel, and JSON formats
 */

import React, { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  FileText,
  FileSpreadsheet,
  FileJson,
  AlertCircle,
  CheckCircle,
  X,
} from "lucide-react";
import {
  importFromCSV,
  importFromExcel,
  importFromJSON,
  ImportOptions,
  ImportResult,
} from "@/utils/tableImport";

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (data: any[]) => Promise<void>;
  importOptions?: ImportOptions;
  title?: string;
  description?: string;
  acceptedFormats?: string[];
}

export const ImportDialog: React.FC<ImportDialogProps> = ({
  open,
  onOpenChange,
  onImport,
  importOptions = {},
  title = "Import dữ liệu",
  description = "Chọn file để import dữ liệu",
  acceptedFormats = [".csv", ".xlsx", ".xls", ".json"],
}) => {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setImportResult(null);
      setUploadProgress(0);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setImportResult(null);
      setUploadProgress(0);
    }
  };

  const handlePreview = async () => {
    if (!file) return;

    setImporting(true);
    setUploadProgress(30);

    try {
      let result: ImportResult;

      const extension = file.name.toLowerCase().split(".").pop();

      if (extension === "csv") {
        result = await importFromCSV(file, importOptions);
      } else if (extension === "xlsx" || extension === "xls") {
        result = await importFromExcel(file, importOptions);
      } else if (extension === "json") {
        result = await importFromJSON(file, importOptions);
      } else {
        throw new Error("Unsupported file format");
      }

      setUploadProgress(100);
      setImportResult(result);
    } catch (error) {
      setImportResult({
        success: false,
        data: [],
        errors: [
          {
            row: 0,
            column: "",
            message: error instanceof Error ? error.message : "Unknown error",
          },
        ],
        warnings: [],
      });
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!importResult || !importResult.success) return;

    setImporting(true);
    try {
      await onImport(importResult.data);
      onOpenChange(false);
      // Reset state
      setFile(null);
      setImportResult(null);
      setUploadProgress(0);
    } catch (error) {
      console.error("Import error:", error);
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setFile(null);
    setImportResult(null);
    setUploadProgress(0);
  };

  const getFileIcon = (filename: string) => {
    const ext = filename.toLowerCase().split(".").pop();
    if (ext === "csv") return <FileText className="h-8 w-8 text-blue-500" />;
    if (ext === "xlsx" || ext === "xls")
      return <FileSpreadsheet className="h-8 w-8 text-green-500" />;
    if (ext === "json") return <FileJson className="h-8 w-8 text-yellow-500" />;
    return <FileText className="h-8 w-8 text-gray-500" />;
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* File Upload Area */}
          {!file && (
            <div
              className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-lg font-medium mb-2">
                Kéo thả file hoặc click để chọn
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                Hỗ trợ: {acceptedFormats.join(", ")}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept={acceptedFormats.join(",")}
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>
          )}

          {/* Selected File */}
          {file && !importResult && (
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getFileIcon(file.name)}
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {importing && (
                <div className="mt-4">
                  <Progress value={uploadProgress} className="w-full" />
                  <p className="text-sm text-center mt-2 text-muted-foreground">
                    Đang xử lý file...
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Import Result */}
          {importResult && (
            <div className="space-y-4">
              {/* Status Alert */}
              {importResult.success ? (
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Import thành công {importResult.data.length} dòng dữ liệu
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Có {importResult.errors.length} lỗi trong file import
                  </AlertDescription>
                </Alert>
              )}

              {/* Errors */}
              {importResult.errors.length > 0 && (
                <div className="border rounded-lg p-4">
                  <h4 className="font-medium text-red-600 mb-3">
                    Lỗi ({importResult.errors.length})
                  </h4>
                  <div className="max-h-40 overflow-y-auto space-y-2">
                    {importResult.errors.map((error, index) => (
                      <div key={index} className="text-sm">
                        <Badge variant="destructive" className="mr-2">
                          Dòng {error.row}
                        </Badge>
                        {error.column && (
                          <span className="font-medium">{error.column}: </span>
                        )}
                        <span className="text-muted-foreground">
                          {error.message}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Preview Data */}
              {importResult.data.length > 0 && (
                <div className="border rounded-lg">
                  <div className="p-3 border-b bg-gray-50">
                    <h4 className="font-medium">
                      Preview dữ liệu (5 dòng đầu tiên)
                    </h4>
                  </div>
                  <div className="overflow-x-auto max-h-64">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Object.keys(importResult.data[0]).map((key) => (
                            <TableHead key={key}>{key}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importResult.data.slice(0, 5).map((row, index) => (
                          <TableRow key={index}>
                            {Object.values(row).map((value, cellIndex) => (
                              <TableCell key={cellIndex}>
                                {String(value)}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            {t("common.cancel")}
          </Button>
          {file && !importResult && (
            <Button onClick={handlePreview} disabled={importing}>
              {t("importDialog.preview")}
            </Button>
          )}
          {importResult && importResult.success && (
            <Button onClick={handleConfirmImport} disabled={importing}>
              {t("importDialog.confirmImport")}
            </Button>
          )}
          {file && importResult && !importResult.success && (
            <Button onClick={() => setFile(null)}>{t("importDialog.selectOtherFile")}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
