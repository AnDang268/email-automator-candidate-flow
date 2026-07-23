/**
 * 🚨 Real-time Upload Validator
 *
 * Provides immediate feedback during file upload with warnings and suggestions
 * Validates file before processing begins
 */

import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Upload,
  FileText,
  AlertTriangle,
  CheckCircle,
  X,
  Info,
  Zap,
  Eye,
  FileImage,
  FileWarning,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface UploadValidationResult {
  isValid: boolean;
  warnings: string[];
  suggestions: string[];
  issues: string[];
  fileAnalysis: {
    type: "text-based" | "image-based" | "unknown";
    size: number;
    sizeFormatted: string;
    hasVietnameseChars: boolean;
    estimatedProcessingTime: number;
    qualityScore: number;
  };
}

export interface RealTimeUploadValidatorProps {
  onFileValidated: (file: File, validation: UploadValidationResult) => void;
  onFileRejected: (file: File, errors: string[]) => void;
  maxFileSize?: number;
  acceptedTypes?: string[];
  disabled?: boolean;
  className?: string;
}

export function RealTimeUploadValidator({
  onFileValidated,
  onFileRejected,
  maxFileSize = 10 * 1024 * 1024, // 10MB
  acceptedTypes = ["application/pdf"],
  disabled = false,
  className,
}: RealTimeUploadValidatorProps) {
  const [isValidating, setIsValidating] = useState(false);
  const [validationProgress, setValidationProgress] = useState(0);
  const [currentValidation, setCurrentValidation] =
    useState<UploadValidationResult | null>(null);
  const [currentFile, setCurrentFile] = useState<File | null>(null);

  const validateFile = useCallback(
    async (file: File): Promise<UploadValidationResult> => {
      const warnings: string[] = [];
      const suggestions: string[] = [];
      const issues: string[] = [];
      let qualityScore = 100;

      setValidationProgress(10);

      // Basic file validation
      if (file.size > maxFileSize) {
        issues.push(
          `File quá lớn (${formatFileSize(file.size)}). Tối đa ${formatFileSize(maxFileSize)}`,
        );
        qualityScore -= 30;
      }

      if (file.size < 1000) {
        issues.push("File quá nhỏ, có thể bị lỗi");
        qualityScore -= 20;
      }

      setValidationProgress(30);

      // File type validation
      if (!acceptedTypes.includes(file.type)) {
        issues.push(
          `Loại file không được hỗ trợ. Chỉ chấp nhận: ${acceptedTypes.join(", ")}`,
        );
        qualityScore -= 40;
      }

      // Filename analysis
      const hasVietnameseChars =
        /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
          file.name,
        );
      if (hasVietnameseChars) {
        warnings.push("Tên file có dấu tiếng Việt - có thể gây vấn đề");
        suggestions.push(
          "Khuyến nghị đổi tên file không dấu (VD: Nguyen_Van_An.pdf)",
        );
        qualityScore -= 5;
      }

      if (file.name.length > 100) {
        warnings.push("Tên file quá dài");
        suggestions.push("Rút ngắn tên file dưới 100 ký tự");
        qualityScore -= 5;
      }

      if (file.name.length < 5) {
        warnings.push("Tên file quá ngắn");
        suggestions.push("Đặt tên file theo format: Ten_Ung_Vien.pdf");
        qualityScore -= 5;
      }

      setValidationProgress(50);

      // Attempt to analyze PDF content
      let fileType: "text-based" | "image-based" | "unknown" = "unknown";
      let estimatedProcessingTime = 5; // default 5 seconds

      try {
        if (file.type === "application/pdf") {
          const analysis = await analyzePDFContent(file);
          fileType = analysis.type;
          estimatedProcessingTime = analysis.estimatedTime;

          if (fileType === "image-based") {
            warnings.push("PDF chứa hình ảnh - cần OCR processing");
            suggestions.push(
              "Để có kết quả tốt nhất, hãy sử dụng PDF text-based",
            );
            qualityScore -= 15;
            estimatedProcessingTime *= 3; // OCR takes longer
          }

          if (analysis.textLength < 100) {
            warnings.push("Phát hiện ít text trong PDF");
            suggestions.push("Kiểm tra PDF có đầy đủ nội dung");
            qualityScore -= 10;
          }

          if (analysis.hasCorruption) {
            warnings.push("PDF có thể bị hỏng hoặc có metadata lạ");
            suggestions.push(
              "Thử export lại PDF từ Word với cài đặt text-based",
            );
            qualityScore -= 20;
          }
        }
      } catch (error) {
        warnings.push("Không thể phân tích nội dung file");
        qualityScore -= 10;
      }

      setValidationProgress(80);

      // Quality recommendations
      if (qualityScore >= 90) {
        suggestions.push(
          "✅ File chất lượng tốt - sẽ xử lý nhanh và chính xác",
        );
      } else if (qualityScore >= 70) {
        suggestions.push(
          "⚠️ File chất lượng khá - có thể cần kiểm tra thủ công",
        );
      } else if (qualityScore >= 50) {
        suggestions.push(
          "❌ File chất lượng thấp - khuyến nghị cải thiện trước khi upload",
        );
      } else {
        issues.push("File chất lượng rất thấp - có thể không xử lý được");
      }

      setValidationProgress(100);

      return {
        isValid: issues.length === 0,
        warnings,
        suggestions,
        issues,
        fileAnalysis: {
          type: fileType,
          size: file.size,
          sizeFormatted: formatFileSize(file.size),
          hasVietnameseChars,
          estimatedProcessingTime,
          qualityScore: Math.max(0, qualityScore),
        },
      };
    },
    [maxFileSize, acceptedTypes],
  );

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      setCurrentFile(file);
      setIsValidating(true);
      setValidationProgress(0);

      try {
        const validation = await validateFile(file);
        setCurrentValidation(validation);

        if (validation.isValid) {
          onFileValidated(file, validation);
        } else {
          onFileRejected(file, validation.issues);
        }
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : "Lỗi không xác định";
        onFileRejected(file, [`Lỗi phân tích file: ${errorMsg}`]);
      } finally {
        setIsValidating(false);
      }
    },
    [validateFile, onFileValidated, onFileRejected],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    maxFiles: 1,
    disabled: disabled || isValidating,
  });

  const clearValidation = () => {
    setCurrentValidation(null);
    setCurrentFile(null);
    setValidationProgress(0);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Upload Zone */}
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer",
          isDragActive && "border-blue-500 bg-blue-50",
          !isDragActive && "border-gray-300 hover:border-gray-400",
          disabled && "opacity-50 cursor-not-allowed",
          isValidating && "border-blue-500 bg-blue-50",
        )}
      >
        <input {...getInputProps()} />

        <div className="flex flex-col items-center space-y-3">
          {isValidating ? (
            <>
              <Zap className="h-12 w-12 text-blue-500 animate-pulse" />
              <div className="space-y-2">
                <p className="text-lg font-medium text-blue-700">
                  Đang phân tích file...
                </p>
                <Progress value={validationProgress} className="w-64" />
                <p className="text-sm text-gray-600">
                  {validationProgress < 30 &&
                    "Kiểm tra kích thước và định dạng..."}
                  {validationProgress >= 30 &&
                    validationProgress < 50 &&
                    "Phân tích tên file..."}
                  {validationProgress >= 50 &&
                    validationProgress < 80 &&
                    "Đọc nội dung PDF..."}
                  {validationProgress >= 80 && "Tính toán điểm chất lượng..."}
                </p>
              </div>
            </>
          ) : (
            <>
              <Upload className="h-12 w-12 text-gray-400" />
              <div>
                <p className="text-lg font-medium text-gray-700">
                  {isDragActive
                    ? "Thả file vào đây"
                    : "Kéo thả file CV hoặc click để chọn"}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Hỗ trợ PDF, tối đa {formatFileSize(maxFileSize)}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Validation Results */}
      {currentValidation && currentFile && (
        <Card className="border">
          <CardContent className="pt-4">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="font-medium">{currentFile.name}</p>
                  <p className="text-sm text-gray-500">
                    {currentValidation.fileAnalysis.sizeFormatted} •
                    {currentValidation.fileAnalysis.type === "text-based" && (
                      <span className="text-green-600 ml-1">
                        Text-based PDF
                      </span>
                    )}
                    {currentValidation.fileAnalysis.type === "image-based" && (
                      <span className="text-yellow-600 ml-1">
                        Image-based PDF
                      </span>
                    )}
                    {currentValidation.fileAnalysis.type === "unknown" && (
                      <span className="text-gray-600 ml-1">Unknown type</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  className={cn(
                    currentValidation.fileAnalysis.qualityScore >= 80
                      ? "bg-green-100 text-green-800"
                      : currentValidation.fileAnalysis.qualityScore >= 60
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800",
                  )}
                >
                  {currentValidation.fileAnalysis.qualityScore}/100
                </Badge>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearValidation}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {/* Processing Time Estimate */}
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Zap className="h-4 w-4" />
                <span>
                  Thời gian xử lý dự kiến: ~
                  {currentValidation.fileAnalysis.estimatedProcessingTime} giây
                </span>
              </div>

              {/* Issues */}
              {currentValidation.issues.length > 0 && (
                <Alert className="border-red-300">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Lỗi cần sửa:</strong>
                    <ul className="list-disc list-inside mt-1">
                      {currentValidation.issues.map((issue, index) => (
                        <li key={index}>{issue}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Warnings */}
              {currentValidation.warnings.length > 0 && (
                <Alert className="border-yellow-300">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Cảnh báo:</strong>
                    <ul className="list-disc list-inside mt-1">
                      {currentValidation.warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Suggestions */}
              {currentValidation.suggestions.length > 0 && (
                <Alert className="border-blue-300">
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Đề xuất:</strong>
                    <ul className="list-disc list-inside mt-1">
                      {currentValidation.suggestions.map(
                        (suggestion, index) => (
                          <li key={index}>{suggestion}</li>
                        ),
                      )}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Success Message */}
              {currentValidation.isValid &&
                currentValidation.fileAnalysis.qualityScore >= 80 && (
                  <Alert className="border-green-300">
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>
                      ✅ File chất lượng tốt! Sẵn sàng để xử lý.
                    </AlertDescription>
                  </Alert>
                )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Helper functions
function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

async function analyzePDFContent(file: File): Promise<{
  type: "text-based" | "image-based" | "unknown";
  estimatedTime: number;
  textLength: number;
  hasCorruption: boolean;
}> {
  try {
    // Quick analysis without full processing
    const arrayBuffer = await file.arrayBuffer();
    const pdfText = new TextDecoder().decode(arrayBuffer);

    // Check for text content indicators
    const hasTextStreams =
      pdfText.includes("/Type /Text") ||
      pdfText.includes("BT ") ||
      pdfText.includes("ET ");
    const hasImages =
      pdfText.includes("/Type /XObject") || pdfText.includes("/Subtype /Image");

    // Estimate text length (rough)
    const textMatches = pdfText.match(/\[([^\]]+)\]/g) || [];
    const estimatedTextLength = textMatches.join("").length;

    // Check for corruption indicators
    const hasCorruption =
      pdfText.includes("BaseFont") &&
      pdfText.includes("ArialMT") &&
      estimatedTextLength < 50;

    // Determine type
    let type: "text-based" | "image-based" | "unknown" = "unknown";
    if (hasTextStreams && estimatedTextLength > 100) {
      type = "text-based";
    } else if (hasImages || estimatedTextLength < 50) {
      type = "image-based";
    }

    // Estimate processing time based on file size and type
    const sizeInMB = file.size / (1024 * 1024);
    let estimatedTime = Math.ceil(sizeInMB * 2); // 2 seconds per MB base

    if (type === "image-based") {
      estimatedTime *= 4; // OCR takes longer
    }

    return {
      type,
      estimatedTime: Math.min(estimatedTime, 60), // Cap at 60 seconds
      textLength: estimatedTextLength,
      hasCorruption,
    };
  } catch (error) {
    return {
      type: "unknown",
      estimatedTime: 10,
      textLength: 0,
      hasCorruption: false,
    };
  }
}

export default RealTimeUploadValidator;
