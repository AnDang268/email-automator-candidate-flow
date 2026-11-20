import { useState, useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { getDefaultImportSource } from "@/services/candidateSourceUtils";
import LanguageDetectionService, {
  CVLanguage,
} from "@/services/languageDetectionService";
import { ValidationUtils } from "@/utils/validationUtils";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import AIConfigAlert from "@/components/AIConfigAlert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Cloud,
  Link as LinkIcon,
  AlertCircle,
  Download,
  Users,
  UserCheck,
  Brain,
  Info,
  Globe,
  Languages,
  Target,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  ImportExportService,
  ImportResult,
} from "@/services/importExportService";
import SystemConfigLink from "./SystemConfigLink";
import { AIConfigService } from "@/services/aiConfigService";
import { AICandidateData, AIProfileData } from "@/services/aiService";
import { CandidateService } from "@/services/candidateService";
import { supabase } from "@/integrations/supabase/client";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";
import { PDFImportFixService } from "@/services/pdfImportFix"; // Add PDF import fix
import { CVDataExtractorUtils } from "@/utils/cvDataExtractorUtils"; // Helper functions for data extraction
import { EnhancedPDFTextExtractor } from "@/services/enhancedPDFTextExtractor"; // Enhanced PDF text extraction
import { OCRService } from "@/services/ocrService"; // OCR fallback for image-based PDFs
import PDFProcessingConfig from "@/utils/pdfProcessingConfig"; // Thresholds for text/OCR
import { dynamicFieldMapper } from "@/services/dynamicFieldMapper"; // Dynamic field mapper for AI mapping config
import { AITriggerDecisionService } from "@/services/aiTriggerDecisionService"; // ✅ Config-Driven AI Trigger Decision
// import { LanguageSpecificCVExtractor } from "@/services/languageSpecificCVExtractor"; // Unused import

// Import new components for enhanced import workflow
import CVImportPreviewDialog from "./CVImportPreviewDialog";
// import { CandidateProfileOverviewDialog } from "./CandidateProfileOverviewDialog"; // Temporarily disabled
import RealTimeUploadValidator, {
  UploadValidationResult,
} from "./RealTimeUploadValidator";
import CVTemplateGuidance from "./CVTemplateGuidance";
import { cvImportEmailNotificationService } from "@/services/cvImportEmailNotificationService";
import { VietnameseCVData } from "@/services/vietnameseCVExtractor";
import { cvStorageService } from "@/services/cvStorageService";
import { positionsService } from "@/services/positionsService";
import { positionMappingService } from "@/services/positionMappingService";

/**
 * SECURITY WARNING FOR DEVELOPERS:
 * This component handles sensitive API keys.
 * NEVER log actual config data to console - always mask API keys in logs
 * API keys must be masked in all console output to prevent exposure via F12.
 */
interface ImportCandidatesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
}

export function ImportCandidatesDialog({
  open,
  onOpenChange,
  onImportComplete,
}: ImportCandidatesDialogProps) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // ✅ Profile overview dialog state (show after successful import)
  const [showProfileOverview, setShowProfileOverview] = useState(false);
  const [lastImportedCandidateId, setLastImportedCandidateId] = useState<
    string | null
  >(null);
  // Note: lastImportedCandidateName removed - not used in current implementation

  // ✅ Batch processing state for multiple files
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [fileResults, setFileResults] = useState<
    (ImportResult & {
      fileName: string;
      status: "processing" | "success" | "failed";
    })[]
  >([]);

  // FIXED: More conservative AI mode initialization
  const [aiMode, setAiMode] = useState(false); // Start with false, update in useEffect
  const [isAIAvailable, setIsAIAvailable] = useState(false);

  // ✅ NEW: Unified config status state
  const [configStatus, setConfigStatus] = useState<{
    ai_ready: boolean;
    ai_reason: string;
    provider_name: string | null;
    prompts_count: number;
    auto_trigger: boolean;
    min_ocr_confidence: number | null;
    max_text_length: number | null;
  }>({
    ai_ready: false,
    ai_reason: "Checking configuration...",
    provider_name: null,
    prompts_count: 0,
    auto_trigger: false,
    min_ocr_confidence: null,
    max_text_length: null,
  });
  // OCR-specific state
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStage, setOcrStage] = useState<string>("");
  const [isImageBasedPDF, setIsImageBasedPDF] = useState(false);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);

  // Language detection state
  const [preferredLanguage, setPreferredLanguage] = useState<CVLanguage>(
    CVLanguage.AUTO,
  );
  const [detectedLanguage, setDetectedLanguage] = useState<CVLanguage | null>(
    null,
  );
  const [languageConfidence, setLanguageConfidence] = useState<number>(0);

  // New enhanced import workflow state
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [extractedData, setExtractedData] = useState<VietnameseCVData | null>(
    null,
  );
  const [extractionConfidence, setExtractionConfidence] = useState(0);
  const [extractionWarnings, setExtractionWarnings] = useState<string[]>([]);
  const [uploadValidation, setUploadValidation] =
    useState<UploadValidationResult | null>(null);
  const [useRealTimeValidation, setUseRealTimeValidation] = useState(true);

  // CV Storage options - Default to 'none' for faster import
  const [cvStorageOption, setCvStorageOption] = useState<
    "none" | "auto_upload" | "external_url"
  >("none");
  const [externalCvUrl, setExternalCvUrl] = useState("");
  // Position selection for bulk import
  const [selectedPosition, setSelectedPosition] = useState<string>("");
  const [positions, setPositions] = useState<any[]>([]);
  // Option to show profile overview after import - Default to false for faster workflow
  const [showProfileAfterImport, setShowProfileAfterImport] = useState(false);

  const { toast } = useToast();

  // Use ref to track if aiMode change is programmatic (to avoid save loop)
  const isManualChangeRef = useRef(false);
  const isInitializedRef = useRef(false);
  const isSavingRef = useRef(false); // Prevent concurrent saves

  // Check AI availability when dialog opens - FIXED: Remove aiMode dependency to prevent infinite loop
  useEffect(() => {
    if (open) {
      const checkAI = async () => {
        console.log("🔍 Checking AI availability (one-time check)...");

        let available = false;
        let activeProvider = null;

        try {
          activeProvider = await AIConfigService.getActiveProvider();
          available = Boolean(activeProvider?.enabled && activeProvider.apiKey);
          console.log("✅ AI provider loaded successfully:", {
            id: activeProvider?.id,
            enabled: activeProvider?.enabled,
            hasApiKey: !!activeProvider?.apiKey,
          });
        } catch (error) {
          console.warn(
            "⚠️ AI provider not available:",
            error instanceof Error ? error.message : error,
          );
          available = false;
        }

        setIsAIAvailable(available);

        console.log("🔍 AI Config Check:", {
          available,
          currentAiMode: aiMode,
          initialized: isInitializedRef.current,
        });

        // ✅ NEW: Initialize dynamic field mapper
        console.log("🔄 Initializing DynamicFieldMapper...");
        const mapperInitialized = await dynamicFieldMapper.initialize();
        if (mapperInitialized) {
          console.log("✅ DynamicFieldMapper initialized successfully");
        } else {
          console.warn(
            "⚠️ DynamicFieldMapper initialization failed - will use fallback mapping",
          );
        }

        // ✅ NEW: Load unified config status for UI display
        console.log("🔄 Loading unified config status...");
        try {
          const status = await AITriggerDecisionService.getImportConfigStatus();
          const statusMessage =
            await AITriggerDecisionService.getStatusMessage();

          // Fetch full mapping config for detailed settings
          const { default: aiMappingConfigService } = await import(
            "@/services/aiMappingConfigService"
          );
          const mappingConfigResult =
            await aiMappingConfigService.getActiveConfig();
          const mappingConfig = mappingConfigResult.data;

          setConfigStatus({
            ai_ready: status.ai.enabled && status.ai.prompts_ready,
            ai_reason: statusMessage,
            provider_name: status.ai.provider,
            prompts_count: status.ai.prompts_count,
            auto_trigger: status.mapping.auto_trigger,
            min_ocr_confidence: mappingConfig?.min_ocr_confidence || null,
            max_text_length: mappingConfig?.max_text_length || null,
          });

          console.log("✅ Config status loaded:", {
            ai_ready: status.ai.enabled && status.ai.prompts_ready,
            provider: status.ai.provider,
            prompts: status.ai.prompts_count,
            auto_trigger: status.mapping.auto_trigger,
            min_ocr_confidence: mappingConfig?.min_ocr_confidence,
            max_text_length: mappingConfig?.max_text_length,
          });
        } catch (configError) {
          console.error("❌ Failed to load config status:", configError);
          setConfigStatus({
            ai_ready: false,
            ai_reason: "Config check failed",
            provider_name: null,
            prompts_count: 0,
            auto_trigger: false,
            min_ocr_confidence: null,
            max_text_length: null,
          });
        }

        // Only update AI mode if this is initialization
        if (!isInitializedRef.current) {
          // Initial load: use AI if available
          const shouldUseAI = available;
          console.log("🔄 Initial AI Mode setup:", {
            shouldUseAI,
            available,
          });

          // Only set if different to avoid unnecessary re-renders
          if (shouldUseAI !== aiMode) {
            isManualChangeRef.current = false; // Mark as programmatic
            setAiMode(shouldUseAI);
            console.log("⚡ Setting AI mode:", shouldUseAI);
          }
          isInitializedRef.current = true;
        }
        // Removed automatic disabling when AI becomes unavailable to prevent loops
      };

      checkAI();

      // Don't listen to storage events to prevent external triggers
      return () => {
        isInitializedRef.current = false; // Reset on dialog close
        console.log("🚪 Dialog closed, reset state");
      };
    }
  }, [open]); // FIXED: Only depend on 'open', not 'aiMode' to prevent infinite loop

  // Load positions when dialog opens
  useEffect(() => {
    if (!open) return;
    const loadPositions = async () => {
      try {
        const result = await positionsService.getActivePositions();
        if (result.success) {
          setPositions(result.data || []);
        }
      } catch (error) {
        console.error("Failed to load positions for import dialog:", error);
      }
    };
    loadPositions();
  }, [open]);

  // COMPLETELY DISABLED: Auto-save to prevent any loops
  useEffect(() => {
    // Only log changes, never save automatically
    console.log("📊 AI Mode State Changed:", {
      aiMode,
      isManual: isManualChangeRef.current,
      isInitialized: isInitializedRef.current,
      isSaving: isSavingRef.current,
      timestamp: new Date().toISOString(),
    });

    // Always reset manual flag to prevent side effects
    if (isManualChangeRef.current) {
      setTimeout(() => {
        isManualChangeRef.current = false;
        console.log("🔄 Reset manual flag");
      }, 100);
    }
  }, [aiMode]);

  // Handle manual AI mode toggle from UI
  const handleAIModeToggle = async (checked: boolean) => {
    console.log("👆 User clicked AI toggle:", {
      from: aiMode,
      to: checked,
      timestamp: new Date().toISOString(),
    });

    // Check if trying to enable AI when it's not available
    if (checked && !isAIAvailable) {
      console.log("❌ AI not available, redirecting to config");
      toast({
        title: "AI chưa được cấu hình",
        description:
          "Vui lòng cấu hình AI Provider trong System Admin → AI/ML Configuration.",
        variant: "destructive",
      });
      return;
    }

    // Prevent concurrent operations
    if (isSavingRef.current) {
      console.warn("⚠️ Save operation in progress, ignoring toggle");
      return;
    }

    // Update state immediately for UI responsiveness
    setAiMode(checked);
    isManualChangeRef.current = true; // Mark as manual change
    isSavingRef.current = true;

    // Save config with extensive error handling using modern provider system
    try {
      // Get active provider
      const activeProvider = await AIConfigService.getActiveProvider();

      if (checked) {
        // User wants to enable AI mode
        if (!activeProvider) {
          // Try auto-migration first
          const { LegacyConfigConsolidation } = await import(
            "@/utils/legacyConfigConsolidation"
          );
          const migrationResult =
            await LegacyConfigConsolidation.autoConsolidateIfNeeded();

          if (!migrationResult) {
            // No provider available even after migration
            setAiMode(false); // Revert state
            toast({
              title: "Không có AI Provider",
              description:
                "Vui lòng cấu hình AI Provider trong System Admin trước khi bật AI Mode.",
              variant: "destructive",
            });
            return;
          }
        }

        // Save AI mode preference to user config (you can store this in localStorage or user preferences)
        localStorage.setItem("aiMode.enabled", "true");
        console.log("✅ AI Mode enabled and saved to preferences");

        toast({
          title: "Đã bật AI Mode",
          description: "Các file PDF sẽ được xử lý bằng AI",
        });
      } else {
        // User wants to disable AI mode
        localStorage.setItem("aiMode.enabled", "false");
        console.log("✅ AI Mode disabled and saved to preferences");

        toast({
          title: "Đã tắt AI Mode",
          description: "Các file sẽ được xử lý bằng phương pháp thông thường",
        });
      }
    } catch (error) {
      console.error("❌ Failed to handle AI mode toggle:", error);
      // Revert state on error
      setAiMode(!checked);
      toast({
        title: "Lỗi cấu hình AI Mode",
        description: "Không thể thay đổi AI Mode",
        variant: "destructive",
      });
    } finally {
      // Reset saving flag
      setTimeout(() => {
        isSavingRef.current = false;
        console.log("🔓 AI Mode toggle operation completed");
      }, 200);
    }
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      // ✅ BATCH PROCESSING: Store all files and prepare for sequential processing
      if (acceptedFiles.length === 0) return;

      // ⚠️ FILTER OUT TEMPORARY/LOCK FILES
      const invalidFilePatterns = [
        /^~\$/, // Microsoft Office temp files (~$Document.docx)
        /^\.~lock\./, // LibreOffice lock files (.~lock.file.odt#)
        /^\._/, // macOS resource fork files (._file.pdf)
        /^~.*\.tmp$/i, // General temp files (~file.tmp)
        /Thumbs\.db$/i, // Windows thumbnail cache
        /\.DS_Store$/i, // macOS metadata
      ];

      const validFiles = acceptedFiles.filter((file) => {
        const isInvalid = invalidFilePatterns.some((pattern) =>
          pattern.test(file.name),
        );
        if (isInvalid) {
          console.warn(`⚠️ Skipping temporary/system file: ${file.name}`);
          toast({
            title: "⚠️ File không hợp lệ",
            description: `"${file.name}" là file tạm/hệ thống. Vui lòng chọn file CV gốc.`,
            variant: "destructive",
            duration: 6000,
          });
        }
        return !isInvalid;
      });

      if (validFiles.length === 0) {
        console.warn("❌ No valid files after filtering");
        return;
      }

      // Use filtered files for processing
      const filesToProcess = validFiles;

      // Store all files and initialize file results tracking
      setSelectedFiles(filesToProcess);
      setSelectedFile(filesToProcess[0]); // Keep first file for compatibility
      setCurrentFileIndex(0);

      // Initialize file results with processing status
      const initialFileResults = filesToProcess.map((file) => ({
        fileName: file.name,
        status: "processing" as const,
        success: 0,
        failed: 0,
        duplicates: 0,
        errors: [],
      }));
      setFileResults(initialFileResults);

      setImportResult(null);
      setOcrProgress(0);
      setOcrStage("");
      setOcrConfidence(null);
      setIsImageBasedPDF(false);
      setDetectedLanguage(null);
      setLanguageConfidence(0);

      // Show notification for multiple files
      if (filesToProcess.length > 1) {
        toast({
          title: "✅ Nhiều file được chọn",
          description: `Đã chọn ${filesToProcess.length} files. Click "Import" để xử lý tuần tự tất cả files.`,
          variant: "default",
          duration: 5000,
        });
      }

      // Check first file if it's an image-based PDF
      const firstFile = filesToProcess[0];
      if (firstFile.type === "application/pdf") {
        try {
          const { OCRService } = await import("@/services/ocrService");
          const isImageBased = OCRService.isImageBasedPDF(
            await firstFile.text(),
          );
          setIsImageBasedPDF(isImageBased);

          if (isImageBased) {
            toast({
              title: "PDF chứa hình ảnh được phát hiện",
              description:
                "File này sẽ cần OCR để trích xuất văn bản. Hãy bật AI Mode để có kết quả tốt nhất.",
              variant: "default",
            });
          }

          // Try basic language detection from file content preview
          try {
            const fileText = await firstFile.text();
            const sampleText = fileText.substring(0, 5000); // First 5KB for preview
            const languageDetection =
              LanguageDetectionService.detectLanguage(sampleText);
            setDetectedLanguage(languageDetection.detectedLanguage);
            setLanguageConfidence(languageDetection.confidence);

            console.log(
              `🌐 Language detected: ${languageDetection.detectedLanguage} (confidence: ${languageDetection.confidence.toFixed(2)})`,
            );
          } catch (error) {
            console.warn("Could not detect language:", error);
          }
        } catch (error) {
          console.warn("Could not check if PDF is image-based:", error);
        }
      }
    },
    [toast],
  );

  // Handler for real-time upload validation
  const handleFileValidated = useCallback(
    (file: File, validation: UploadValidationResult) => {
      console.log("📊 File validation result:", {
        fileName: file.name,
        validation,
      });
      setUploadValidation(validation);

      // Show validation feedback
      if (validation.warnings.length > 0) {
        toast({
          title: "⚠️ Cảnh báo về file",
          description: `${validation.warnings.slice(0, 2).join("; ")}${validation.warnings.length > 2 ? "..." : ""}`,
          variant: "default",
          duration: 5000,
        });
      }

      if (validation.fileAnalysis.qualityScore < 50) {
        toast({
          title: "❌ Chất lượng file thấp",
          description:
            "File có thể không xử lý được tốt. Hãy xem gợi ý cải thiện.",
          variant: "destructive",
          duration: 8000,
        });
      }
    },
    [toast],
  );

  // Handler for file rejection
  const handleFileRejected = useCallback(
    (file: File, errors: string[]) => {
      console.log("❌ File rejected:", { fileName: file.name, errors });
      toast({
        title: "❌ File không hợp lệ",
        description: errors.join("; "),
        variant: "destructive",
        duration: 8000,
      });
    },
    [toast],
  );

  // Handler for preview dialog confirmation
  const handlePreviewConfirm = useCallback(
    async (correctedData: VietnameseCVData) => {
      console.log("✅ Preview confirmed with corrected data:", correctedData);
      setShowPreviewDialog(false);

      try {
        // Attach selected position to data if provided
        const dataToImport = selectedPosition
          ? { ...correctedData, position: selectedPosition }
          : correctedData;
        console.log(
          "📋 Importing candidate with position:",
          selectedPosition || "none",
        );

        // Import the corrected data
        const result =
          await ImportExportService.importCandidateFromData(dataToImport);

        if (result.success > 0) {
          toast({
            title: "✅ Import thành công",
            description: `Đã nhập ${result.success} ứng viên với dữ liệu đã chỉnh sửa`,
          });

          // Send success notification email
          if (correctedData.email) {
            await cvImportEmailNotificationService.sendImportNotification({
              candidateName: correctedData.full_name,
              candidateEmail: correctedData.email,
              fileName: selectedFile?.name || "CV",
              extractedData: correctedData,
              qualityScore: extractionConfidence,
              importSuccess: true,
              warnings: extractionWarnings,
            });
          }

          onImportComplete();
          onOpenChange(false);
        } else {
          throw new Error("Import failed");
        }
      } catch (error) {
        console.error("❌ Import failed:", error);
        toast({
          title: "❌ Lỗi import",
          description:
            error instanceof Error ? error.message : "Lỗi không xác định",
          variant: "destructive",
        });
      }
    },
    [
      selectedFile,
      extractionConfidence,
      extractionWarnings,
      toast,
      onImportComplete,
      onOpenChange,
    ],
  );

  // Handler for template download
  const handleDownloadTemplate = useCallback(
    (templateType: string) => {
      console.log("📄 Download template:", templateType);
      toast({
        title: "📄 Tải template",
        description: `Đang chuẩn bị template ${templateType}...`,
      });
      // TODO: Implement template download logic
    },
    [toast],
  );

  // Handler for rejected files (file too large, wrong type, etc.)
  const onDropRejected = useCallback(
    (fileRejections: any[]) => {
      fileRejections.forEach(({ file, errors }) => {
        errors.forEach((error: any) => {
          if (error.code === "file-too-large") {
            const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);
            const maxSizeMB = 10;

            toast({
              title: "❌ File quá lớn",
              description: `"${file.name}" có dung lượng ${fileSizeMB}MB, vượt quá giới hạn ${maxSizeMB}MB. Vui lòng nén hoặc chọn file nhỏ hơn.`,
              variant: "destructive",
              duration: 8000,
            });

            console.error(
              `❌ File too large: ${file.name} (${fileSizeMB}MB > ${maxSizeMB}MB)`,
            );
          } else if (error.code === "file-invalid-type") {
            toast({
              title: "❌ Định dạng file không hỗ trợ",
              description: `"${file.name}" không phải định dạng hợp lệ. Chỉ chấp nhận: PDF, DOCX, CSV, Excel, hoặc ảnh (JPG, PNG).`,
              variant: "destructive",
              duration: 6000,
            });

            console.error(`❌ Invalid file type: ${file.name} (${file.type})`);
          } else {
            toast({
              title: "❌ Lỗi chọn file",
              description: `"${file.name}": ${error.message}`,
              variant: "destructive",
              duration: 5000,
            });

            console.error(`❌ File rejected: ${file.name}`, error);
          }
        });
      });
    },
    [toast],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: {
      // Structured data files
      "text/csv": [".csv"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/json": [".json"],

      // Document files
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        [".docx"],
      "application/msword": [".doc"],

      // Image files for OCR
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/tiff": [".tiff", ".tif"],
      "image/bmp": [".bmp"],
      "image/webp": [".webp"],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: true, // ENABLE multiple file selection for batch import
  });

  const handleImport = async () => {
    if (selectedFiles.length === 0) return;

    console.time("⚡ Total CV Import Time");
    setIsUploading(true);
    setUploadProgress(0);
    setOcrProgress(0);
    setOcrStage("");
    setOcrConfidence(null);

    // ⚡ TIMEOUT PROTECTION: Set max import time per file
    const IMPORT_TIMEOUT_MS = 45000; // 45 seconds per file (under Vercel 60s limit)

    try {
      // Pre-import validation and preparation
      const prepared = await PDFImportFixService.prepareForImport();
      if (!prepared) {
        throw new Error("Import preparation failed");
      }

      // Aggregate results across all files
      const totalResult: ImportResult = {
        success: 0,
        failed: 0,
        duplicates: 0,
        errors: [],
      };

      // ✅ PROCESS EACH FILE SEQUENTIALLY
      for (let fileIndex = 0; fileIndex < selectedFiles.length; fileIndex++) {
        const currentFile = selectedFiles[fileIndex];
        setCurrentFileIndex(fileIndex);
        setSelectedFile(currentFile); // Update for legacy code compatibility

        // Update file status to processing
        setFileResults((prev) =>
          prev.map((fileResult, index) =>
            index === fileIndex
              ? { ...fileResult, status: "processing" as const }
              : fileResult,
          ),
        );

        // Show progress toast for current file
        toast({
          title: `Đang xử lý file ${fileIndex + 1}/${selectedFiles.length}`,
          description: `📄 ${currentFile.name} (${(currentFile.size / 1024).toFixed(0)} KB)`,
        });

        setOcrStage(
          `⏳ File ${fileIndex + 1}/${selectedFiles.length}: ${currentFile.name}`,
        );

        // Enhanced progress simulation with OCR stages
        const progressInterval = setInterval(() => {
          setUploadProgress((prev) => {
            if (prev >= 90) {
              clearInterval(progressInterval);
              return prev;
            }
            return prev + 10;
          });
        }, 200);

        let result: ImportResult = {
          success: 0,
          failed: 0,
          duplicates: 0,
          errors: [],
        };

        try {
          // ⚡ PROCESS WITH TIMEOUT PROTECTION
          const processFile = async (): Promise<ImportResult> => {
            // ✅ NEW: CONFIG-DRIVEN AI DECISION (replacing hardcoded logic)
            // First extract text to make unified config decision
            let extractedText = "";
            if (currentFile.type === "application/pdf") {
              // Quick text extraction for config decision
              try {
                const textExtraction =
                  await EnhancedPDFTextExtractor.extractCleanText(currentFile);
                extractedText = textExtraction.text || "";
              } catch (error) {
                console.warn("Text extraction for config check failed:", error);
                extractedText = ""; // Will fallback to non-AI methods
              }
            }

            // ⭐ UNIFIED CONFIG CHECK - Replace hardcoded aiMode && isAIAvailable
            const configCheck = await AITriggerDecisionService.shouldUseAI({
              rawText: extractedText,
              userManualMode: aiMode, // User's toggle switch
              fileName: currentFile.name,
              fileSize: currentFile.size,
              ocrConfidence: undefined, // Will be determined during OCR
            });

            console.log(
              `🎯 Config decision: ${configCheck.shouldUseAI ? "✅ AI" : "❌ Fallback"} - ${configCheck.reason}`,
            );

            if (
              configCheck.shouldUseAI &&
              currentFile.type === "application/pdf"
            ) {
              // ✅ CONFIG-DRIVEN AI PDF processing with enhanced extraction
              // --- ENFORCE STRICT VALIDATION BEFORE AI/DB ---
              console.log(
                "🤖 Using CONFIG-DRIVEN AI mode with enhanced PDF extraction",
              );

              // Enhanced progress messages for image-based PDFs
              if (isImageBasedPDF) {
                setOcrStage(
                  "Phát hiện PDF chứa hình ảnh, chuẩn bị enhanced extraction + OCR...",
                );
                toast({
                  title: "Đang xử lý PDF hình ảnh với Enhanced AI + OCR",
                  description:
                    "Sử dụng enhanced extraction pipeline để có kết quả tốt nhất.",
                });
              } else {
                setOcrStage("Sử dụng enhanced PDF extraction pipeline...");
                toast({
                  title: "Đang xử lý với Enhanced AI",
                  description:
                    "Đang trích xuất dữ liệu từ PDF bằng enhanced extraction + AI...",
                });
              }

              // First use enhanced PDF validation and extraction
              const enhancedValidation =
                await PDFImportFixService.validateAndExtractPDFContent(
                  currentFile,
                  aiMode,
                );

              // Show warnings if any
              if (
                enhancedValidation.warnings &&
                enhancedValidation.warnings.length > 0
              ) {
                enhancedValidation.warnings.forEach((warning: string) => {
                  toast({
                    title: "Thông báo xử lý",
                    description: warning,
                    variant: "default",
                  });
                });
              }

              // If enhanced validation fails for critical reasons, block fallback and show error
              if (!enhancedValidation.isValid) {
                console.warn(
                  "Enhanced validation failed:",
                  enhancedValidation.errors,
                );
                setOcrStage(
                  "Enhanced extraction thất bại. Dữ liệu PDF không hợp lệ.",
                );
                toast({
                  title: "Lỗi nhập PDF",
                  description: `Không thể nhập ứng viên: ${enhancedValidation.errors.join(", ")}`,
                  variant: "destructive",
                });
                setIsUploading(false);
                setUploadProgress(0);
                return;
              }

              let candidateData;
              let profileData;

              // Prioritize enhanced extraction data if available and valid
              if (
                enhancedValidation.isValid &&
                enhancedValidation.extractedData
              ) {
                console.log(
                  "🎯 Using enhanced extraction data as primary source",
                );
                const enhancedData = enhancedValidation.extractedData;

                // ⭐ CRITICAL VALIDATION: Check if extracted name is PDF metadata/garbage or missing
                console.log(
                  `🔍 Validating extracted name: "${enhancedData.full_name}"`,
                );
                const isGarbageName = PDFImportFixService.isObviousPDFMetadata(
                  enhancedData.full_name,
                );
                const isMissingName =
                  !enhancedData.full_name ||
                  enhancedData.full_name.trim() === "";

                if (isGarbageName || isMissingName) {
                  console.error(
                    `❌ REJECTED - Name appears to be PDF metadata: "${enhancedData.full_name}"`,
                  );

                  // ✅ FIX: Try to get name from raw text as fallback
                  console.log(
                    `🔄 Attempting fallback name extraction from raw text...`,
                  );
                  const rawText = enhancedData.extractedText || "";

                  // Simple regex to find Vietnamese name (2-5 words, capitalized)
                  const namePatterns = [
                    /(?:Họ (?:và )?tên|Full Name|Name):\s*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđA-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]{4,50})/i,
                    /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+){1,4})/m,
                  ];

                  let fallbackName = null;
                  for (const pattern of namePatterns) {
                    const match = rawText.match(pattern);
                    if (match && match[1]) {
                      fallbackName = match[1].trim();
                      console.log(`✅ Found fallback name: "${fallbackName}"`);
                      break;
                    }
                  }

                  if (
                    fallbackName &&
                    !PDFImportFixService.isObviousPDFMetadata(fallbackName)
                  ) {
                    console.log(`✅ Using fallback name: "${fallbackName}"`);
                    enhancedData.full_name = fallbackName;
                  } else {
                    // ⭐ ADVANCED FALLBACK: Use enhanced extraction utilities
                    console.log(
                      `🔄 Attempting advanced extraction as final fallback...`,
                    );

                    // Try enhanced filename extraction
                    const { FilenameNameExtractor } = await import(
                      "@/utils/filenameNameExtractor"
                    );
                    const variations =
                      FilenameNameExtractor.extractAllNameVariations(file.name);

                    if (variations.length > 0) {
                      console.log(
                        `✅ Using enhanced filename extraction: "${variations[0].name}" (confidence: ${variations[0].confidence})`,
                      );
                      enhancedData.full_name = variations[0].name;
                    } else {
                      toast({
                        title: "Lỗi trích xuất CV",
                        description: `Không thể xác định tên ứng viên từ CV hoặc tên file: "${file.name}". File có thể bị lỗi hoặc không đúng định dạng.`,
                        variant: "destructive",
                      });
                      setIsUploading(false);
                      setUploadProgress(0);
                      return;
                    }
                  }
                }

                // ⭐ ADDITIONAL VALIDATION: Check if name is reasonable
                const nameWords = enhancedData.full_name.trim().split(/\s+/);
                const hasReasonableName =
                  nameWords.length >= 2 &&
                  nameWords.length <= 8 &&
                  enhancedData.full_name.length >= 5 &&
                  enhancedData.full_name.length <= 60;

                if (!hasReasonableName) {
                  console.error(
                    `❌ REJECTED - Name format unreasonable: "${enhancedData.full_name}" (${nameWords.length} words, ${enhancedData.full_name.length} chars)`,
                  );
                  toast({
                    title: "Lỗi trích xuất CV",
                    description: `Tên ứng viên không đúng định dạng: "${enhancedData.full_name}". Vui lòng kiểm tra file CV.`,
                    variant: "destructive",
                  });
                  setIsUploading(false);
                  setUploadProgress(0);
                  return;
                }

                // ✅ NEW: Use DynamicFieldMapper for database-driven mapping
                console.log("🔄 Using DynamicFieldMapper for field mapping...");
                const startTime = Date.now();

                try {
                  // ⭐ Use rich aiExtractionResults if available (from aiPromptBasedExtractor)
                  const extractionData =
                    (enhancedData as any).aiExtractionResults || enhancedData;

                  // 🐛 DEBUG: Log extraction data to see what AI extracted
                  console.log(
                    "🤖 AI Extraction Results:",
                    JSON.stringify(extractionData, null, 2),
                  );

                  const mappingContext = {
                    cvText: enhancedData.extractedText || "",
                    fileName: currentFile.name,
                    extractedData: extractionData,
                  };

                  const mappedData =
                    await dynamicFieldMapper.mapCVToDatabase(mappingContext);

                  console.log("✅ DynamicFieldMapper results:", {
                    mappedFields: mappedData.mappedFields.length,
                    missingFields: mappedData.missingFields.length,
                    confidence: mappedData.confidence,
                    warnings: mappedData.warnings.length,
                  });

                  // 🐛 DEBUG: Log full mapped data to see what fields are extracted
                  console.log(
                    "📊 Full mappedData.candidates:",
                    JSON.stringify(mappedData.candidates, null, 2),
                  );
                  console.log(
                    "📊 Full mappedData.candidate_profiles:",
                    JSON.stringify(mappedData.candidate_profiles, null, 2),
                  );
                  console.log(
                    "📊 Mapped fields list:",
                    mappedData.mappedFields,
                  );
                  console.log(
                    "📊 Missing fields list:",
                    mappedData.missingFields,
                  );

                  // Use mapped data with proper typing
                  candidateData = {
                    full_name: mappedData.candidates.full_name || "",
                    email: mappedData.candidates.email || "",
                    phone: mappedData.candidates.phone || "",
                    linkedin_url: mappedData.candidates.linkedin_url,
                    address: mappedData.candidates.address,
                    gender: mappedData.candidates.gender,
                    cv_url: undefined,
                    source: await getDefaultImportSource(),
                  };

                  profileData = {
                    ...mappedData.candidate_profiles,
                    job_type:
                      mappedData.candidate_profiles.job_type || "full_time",
                    nationality:
                      mappedData.candidate_profiles.nationality || "Vietnamese",
                  };

                  // 🐛 DEBUG: Log profileData to check if candidate_profiles is populated
                  console.log(
                    "📊 profileData keys count:",
                    Object.keys(profileData).length,
                  );
                  console.log(
                    "📊 profileData preview:",
                    JSON.stringify(profileData, null, 2).substring(0, 500),
                  );

                  // 🔥 CRITICAL FIX: Fallback regex extraction if email/phone missing
                  const rawText = enhancedData.extractedText || "";
                  if (!candidateData.email && rawText) {
                    console.warn(
                      "⚠️ Email missing from AI extraction, trying regex fallback...",
                    );
                    console.log(
                      "🔍 RAW TEXT SAMPLE for email detection:",
                      rawText.substring(0, 500),
                    );

                    // 🔧 ENHANCED EMAIL PATTERNS - Handle concatenation better
                    const emailPatterns = [
                      // Pattern 1: Look for common concatenation patterns
                      /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
                      // Pattern 2: More specific gmail/common domains
                      /([a-zA-Z0-9._-]+@(?:gmail|yahoo|hotmail|outlook)\.com)/gi,
                      // Pattern 3: Catch emails surrounded by Vietnamese text/location
                      /(?:TP\.HCM|H[AÀ]N[OỘ]I|ĐN|HN)?([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(?:KINH|KỸ|THUẬT|ADMIN)?/gi,
                    ];

                    let foundEmail = null;
                    for (const pattern of emailPatterns) {
                      const matches = rawText.match(pattern);
                      if (matches && matches.length > 0) {
                        console.log(
                          `📧 Pattern ${emailPatterns.indexOf(pattern) + 1} found:`,
                          matches,
                        );

                        for (const match of matches) {
                          // Clean the match to extract pure email
                          const cleanMatch = match.match(
                            /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/,
                          );
                          if (cleanMatch) {
                            const cleanEmail = cleanMatch[1];
                            // Validate email format and length
                            if (
                              cleanEmail.length >= 5 &&
                              cleanEmail.length <= 50 &&
                              !cleanEmail.includes("..") &&
                              !cleanEmail.includes(".-") &&
                              !cleanEmail.includes("-.") &&
                              cleanEmail.split("@").length === 2
                            ) {
                              foundEmail = cleanEmail;
                              console.log("✅ Found clean email:", foundEmail);
                              break;
                            }
                          }
                        }
                        if (foundEmail) break;
                      }
                    }

                    if (foundEmail) {
                      candidateData.email = foundEmail;
                      console.log(
                        "✅ Regex fallback found valid email:",
                        candidateData.email,
                      );
                      toast({
                        title: "Đã bổ sung email",
                        description: `Email được phát hiện: ${candidateData.email}`,
                        variant: "default",
                      });
                    }
                  }

                  if (
                    (!candidateData.phone ||
                      candidateData.phone.trim() === "") &&
                    rawText
                  ) {
                    console.warn(
                      "⚠️ Phone missing from AI extraction, trying regex fallback...",
                    );
                    // Vietnamese phone patterns: only accept valid formats
                    const phonePatterns = [
                      /(?:^|\s)(0[0-9]{9,10})(?:\s|$)/, // 0xxxxxxxxx
                      /(?:^|\s)(\+?84[0-9]{9,10})(?:\s|$)/, // +84xxxxxxxxx
                      /(?:^|\s)(0[0-9\s]{11,15})(?:\s|$)/, // 0xxx xxx xxx (with spaces)
                      /(0[0-9]{3}\s[0-9]{3}\s[0-9]{3})/, // 0372 216 415 format
                    ];

                    for (const pattern of phonePatterns) {
                      const phoneMatch = rawText.match(pattern);
                      if (phoneMatch && phoneMatch[1]) {
                        const cleanedPhone = phoneMatch[1].replace(
                          /[\s()-]/g,
                          "",
                        );
                        // Validate: must start with 0 or +84, proper length
                        const digitsOnly = cleanedPhone.replace(/\D/g, "");
                        const isValidVNPhone =
                          (cleanedPhone.startsWith("0") &&
                            digitsOnly.length >= 10 &&
                            digitsOnly.length <= 11) ||
                          (cleanedPhone.startsWith("+84") &&
                            digitsOnly.length >= 11 &&
                            digitsOnly.length <= 12) ||
                          (cleanedPhone.startsWith("84") &&
                            digitsOnly.length >= 11 &&
                            digitsOnly.length <= 12);

                        if (isValidVNPhone) {
                          candidateData.phone = cleanedPhone;
                          console.log(
                            "✅ Regex fallback found valid phone:",
                            candidateData.phone,
                          );
                          toast({
                            title: "Đã bổ sung số điện thoại",
                            description: `SĐT được phát hiện bằng regex: ${candidateData.phone}`,
                            variant: "default",
                          });
                          break;
                        } else {
                          console.warn(
                            `⚠️ Phone rejected (invalid format): ${cleanedPhone}`,
                          );
                        }
                      }
                    }

                    if (!candidateData.phone) {
                      console.error(
                        "❌ No valid phone found in rawText (first 500 chars):",
                        rawText.substring(0, 500),
                      );
                    }
                  }

                  // Track statistics
                  const processingTime = Date.now() - startTime;
                  await dynamicFieldMapper.updateStatistics(
                    true,
                    mappedData.confidence,
                    processingTime,
                  );

                  // Show warnings if any
                  if (mappedData.warnings.length > 0) {
                    console.warn("⚠️ Mapping warnings:", mappedData.warnings);
                    toast({
                      title: "Một số thông tin không đầy đủ",
                      description: `${mappedData.warnings.length} cảnh báo - xem console để biết chi tiết`,
                      variant: "default",
                    });
                  }
                } catch (mapperError) {
                  console.error(
                    "❌ DynamicFieldMapper failed, using fallback mapping:",
                    mapperError,
                  );

                  // Fallback to hardcoded mapping
                  candidateData = {
                    full_name: enhancedData.full_name,
                    email: enhancedData.email,
                    phone: enhancedData.phone,
                    linkedin_url: enhancedData.linkedin_url,
                    address: enhancedData.address,
                    gender: enhancedData.gender,
                    cv_url: undefined,
                    source: await getDefaultImportSource(),
                  };

                  // ✅ IMPROVED: Extract đầy đủ thông tin từ enhancedData + extractedText
                  const experienceYears =
                    CVDataExtractorUtils.extractExperienceYears(
                      enhancedData.experience ||
                        enhancedData.extractedText ||
                        "",
                    );
                  const { salaryLow, salaryHigh } =
                    CVDataExtractorUtils.extractSalaryRange(
                      enhancedData.extractedText || "",
                    );
                  // Note: skills extracted but not used in current profileData schema
                  // const skills = enhancedData.skills || CVDataExtractorUtils.extractSkills(enhancedData.extractedText || '');
                  const careerLevel =
                    CVDataExtractorUtils.calculateCareerLevel(experienceYears);
                  const careerObjectives =
                    CVDataExtractorUtils.extractCareerObjectives(
                      enhancedData.extractedText || "",
                    );
                  const educationLevel =
                    CVDataExtractorUtils.extractEducationLevel(
                      enhancedData.education || "",
                    );

                  profileData = {
                    experience_years: experienceYears,
                    education: enhancedData.education
                      ? [
                          {
                            title: enhancedData.education,
                            level: educationLevel,
                          },
                        ]
                      : undefined,
                    salary_expectation_low: salaryLow,
                    salary_expectation_high: salaryHigh,
                    career_level: careerLevel,
                    job_type: "full_time",
                    preferred_location: enhancedData.address,
                    preferred_industries: undefined,
                    career_objectives: careerObjectives,
                    birthday: undefined,
                    marital_status: undefined,
                    nationality: "Vietnamese",
                  };
                }

                // Import with enhanced data
                result = await importAICandidate(
                  candidateData,
                  profileData,
                  enhancedValidation.sanitizedText,
                );

                // ✅ Store last imported candidate ID for profile overview (if available)
                // @ts-expect-error - candidateId is optional extended property from importAICandidate
                if (result.candidateId) {
                  // @ts-expect-error - setLastImportedCandidateId accepts string
                  setLastImportedCandidateId(result.candidateId);
                }

                toast({
                  title: "Enhanced extraction thành công",
                  description: `Đã trích xuất: ${enhancedData.full_name} - ${enhancedData.email || "Không có email"}`,
                });
              }
            } else {
              // Standard import with OCR support for image-based PDFs
              if (isImageBasedPDF && currentFile.type === "application/pdf") {
                setOcrStage("Phát hiện PDF hình ảnh, khởi tạo OCR...");
                toast({
                  title: "Xử lý PDF hình ảnh",
                  description:
                    "Đang sử dụng OCR để trích xuất văn bản từ hình ảnh...",
                });
              }

              console.log(
                "📄 Using enhanced language-specific PDF extraction for import",
              );

              // Use enhanced PDF text extractor with OCR fallback when needed
              if (currentFile.type === "application/pdf") {
                setOcrStage(
                  "Đang trích xuất text từ PDF với Enhanced Extractor...",
                );

                try {
                  // Use Enhanced PDF Text Extractor with multiple methods
                  const textExtraction =
                    await EnhancedPDFTextExtractor.extractCleanText(
                      currentFile,
                    );
                  let rawText = textExtraction.text;

                  // If no readable text, fallback to OCR automatically
                  const textThreshold =
                    PDFProcessingConfig.getThreshold("textExtraction");
                  if (
                    !rawText ||
                    rawText.trim().length < textThreshold.minCharacters
                  ) {
                    console.warn(
                      `⚠️ Text extraction produced insufficient text (${rawText?.length || 0} < ${textThreshold.minCharacters}). Falling back to OCR...`,
                    );
                    setOcrStage("Text quá ít, đang chuyển sang OCR...");
                    setIsImageBasedPDF(true);

                    try {
                      const ocrService = OCRService.getInstance();
                      const ocrResult =
                        await ocrService.processImageBasedPDF(currentFile);
                      if (ocrResult?.text?.trim().length) {
                        rawText = ocrResult.text;
                        setOcrConfidence(ocrResult.confidence);
                        setOcrStage("OCR hoàn tất");
                        console.log("✅ OCR fallback succeeded:", {
                          length: rawText.length,
                          confidence: ocrResult.confidence,
                        });
                      } else {
                        console.error("❌ OCR fallback returned no text");
                      }
                    } catch (ocrError) {
                      console.error("❌ OCR fallback failed:", ocrError);
                    }
                  }

                  console.log("📄 Enhanced PDF Text Extracted:", {
                    method: textExtraction.method,
                    confidence: textExtraction.confidence,
                    length: rawText?.length || 0,
                    vietnameseChars:
                      textExtraction.metadata.vietnameseCharacters,
                    preview: (rawText || "").substring(0, 200) + "...",
                  });

                  // ============================================
                  // 🔀 CONDITIONAL EXTRACTION BASED ON AI MODE
                  // ============================================
                  let aiExtractedData = null;
                  let validationReport = null;
                  let basicFallbackData = null;

                  // ✨ CONFIG-DRIVEN AI DECISION - Use ai_mapping_config + trigger conditions
                  const { AITriggerDecisionService } = await import(
                    "@/services/aiTriggerDecisionService"
                  );

                  const triggerContext = {
                    rawText,
                    ocrConfidence: ocrConfidence || 0,
                    userManualMode: aiMode,
                    fileName: currentFile.name,
                    fileSize: currentFile.size,
                  };

                  const aiDecision =
                    await AITriggerDecisionService.shouldUseAI(triggerContext);
                  const triggerSummary =
                    await AITriggerDecisionService.getTriggerSummary(
                      triggerContext,
                    );

                  console.log("🤖 AI Trigger Decision Analysis:");
                  console.log(triggerSummary);

                  if (aiDecision.warnings?.length) {
                    console.warn(
                      "⚠️ AI Trigger Warnings:",
                      aiDecision.warnings,
                    );
                  }

                  if (aiDecision.shouldUseAI) {
                    // ✨ AI MODE ON - Use AI Prompt-Based Extraction (Config-Driven)
                    console.log(
                      "🤖 Using AI Extraction - All trigger conditions met",
                    );

                    try {
                      setOcrStage("Đang kiểm tra cấu hình AI...");

                      // Verify AI configuration before processing
                      const { AIConfigService } = await import(
                        "@/services/aiConfigService"
                      );
                      const isAIEnabled = await AIConfigService.isEnabled();

                      if (!isAIEnabled) {
                        console.warn(
                          "⚠️ AI not enabled, falling back to basic extraction",
                        );
                        setOcrStage(
                          "AI không khả dụng, sử dụng trích xuất cơ bản...",
                        );
                        throw new Error("AI service not available");
                      }

                      setOcrStage(
                        "Đang phân tích CV bằng AI Prompts từ database...",
                      );

                      // Check AI configuration first with detailed error handling
                      let activeProvider;
                      try {
                        activeProvider =
                          await AIConfigService.getActiveProvider();
                        console.log("🔧 AI Config Status:", {
                          enabled: activeProvider?.enabled,
                          hasApiKey:
                            !!activeProvider?.apiKey &&
                            activeProvider.apiKey !==
                              "development-api-key-replace-me",
                          model: activeProvider?.model,
                          endpoint: activeProvider?.endpoint,
                          provider: activeProvider?.provider,
                        });

                        if (!activeProvider) {
                          throw new Error(
                            "Không tìm thấy AI provider nào được kích hoạt",
                          );
                        }

                        if (!activeProvider.enabled) {
                          throw new Error(
                            `AI provider ${activeProvider.name} chưa được kích hoạt`,
                          );
                        }

                        if (
                          !activeProvider.apiKey ||
                          activeProvider.apiKey ===
                            "development-api-key-replace-me"
                        ) {
                          throw new Error(
                            `AI provider ${activeProvider.name} thiếu API key`,
                          );
                        }
                      } catch (configError) {
                        console.error(
                          "❌ AI configuration error:",
                          configError,
                        );
                        toast({
                          title: "❌ Lỗi cấu hình AI",
                          description: `${configError instanceof Error ? configError.message : "Lỗi không xác định"}. Đang chuyển sang phương pháp cơ bản...`,
                          variant: "destructive",
                        });

                        // Force fallback to basic extraction
                        throw configError;
                      }

                      // Import AIPromptBasedExtractor
                      const { getAIPromptExtractor } = await import(
                        "@/services/aiPromptBasedExtractor"
                      );
                      const extractor = getAIPromptExtractor();

                      // Initialize and load prompts from database
                      console.log("🔧 Initializing AI extractor...");
                      console.time("⚡ AI Extractor Initialization");
                      await extractor.initialize();
                      console.timeEnd("⚡ AI Extractor Initialization");
                      console.log("✅ AI extractor initialized successfully");

                      // 🎯 Extract DIRECTLY from raw text (single AI call with caching)
                      console.time("⚡ AI Data Extraction");
                      const results =
                        await extractor.extractCandidateDataCompat(rawText);
                      console.timeEnd("⚡ AI Data Extraction");
                      aiExtractedData = results;

                      console.log(
                        "🤖 AI Prompt-Based Extracted Data:",
                        aiExtractedData,
                      );
                      console.log(
                        "📄 Raw Text Preview (first 500 chars):",
                        rawText.substring(0, 500),
                      );
                      console.log("📊 Text Stats:", {
                        totalLength: rawText.length,
                        lines: rawText.split("\n").length,
                        vietnameseChars: (
                          rawText.match(
                            /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
                          ) || []
                        ).length,
                      });

                      // Get validation report (uses cached results, no re-extraction)
                      validationReport = extractor.getValidationReport();
                      console.log("✅ Validation Report:", validationReport);

                      // Show success toast
                      toast({
                        title: `✅ AI Extraction hoàn tất`,
                        description: `${aiExtractedData?.fullName || "Unknown"} - ${validationReport.validFields}/${validationReport.totalFields} trường hợp lệ`,
                      });

                      // Show validation warnings if any
                      if (validationReport.invalidFields > 0) {
                        toast({
                          title: "⚠️ Một số trường chưa validate",
                          description: `${validationReport.validFields}/${validationReport.totalFields} trường hợp lệ. Vui lòng kiểm tra lại.`,
                          variant: "default",
                        });
                      }
                    } catch (aiError) {
                      console.error(
                        "❌ AI prompt-based extraction failed:",
                        aiError,
                      );

                      // Show detailed error message to user
                      const errorMsg =
                        aiError instanceof Error
                          ? aiError.message
                          : String(aiError);
                      console.log("🔍 AI Error Details:", {
                        error: errorMsg,
                        rawTextLength: rawText.length,
                        rawTextPreview: rawText.substring(0, 200),
                      });

                      toast({
                        title: "⚠️ AI Extraction Failed",
                        description: `${errorMsg}. Đang thử phương pháp fallback...`,
                        variant: "destructive",
                      });

                      // FALLBACK: Use old AIDocumentService
                      try {
                        console.log("🔄 Trying fallback AIDocumentService...");
                        setOcrStage("AI chính thất bại, đang thử AI backup...");

                        const aiDocService = new (
                          await import("@/services/aiDocumentService")
                        ).AIDocumentService();
                        aiExtractedData =
                          await aiDocService.extractCandidateData(rawText);
                        console.log(
                          "🔄 Fallback AI Extracted Data:",
                          aiExtractedData,
                        );

                        toast({
                          title: "✅ Fallback AI Success",
                          description: "Đã sử dụng AI backup method thành công",
                        });
                      } catch (fallbackError) {
                        console.error(
                          "❌ All AI methods failed:",
                          fallbackError,
                        );

                        setOcrStage(
                          "AI hoàn toàn thất bại, đang dùng regex extraction...",
                        );

                        toast({
                          title: "⚠️ Tất cả AI methods thất bại",
                          description:
                            "Đang sử dụng regex extraction cơ bản...",
                          variant: "default",
                        });

                        // LAST RESORT: Smart regex extraction from raw text
                        try {
                          const emailPattern =
                            /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/g;
                          const emailMatches = rawText.match(emailPattern);
                          const emailMatch =
                            emailMatches && emailMatches.length > 0
                              ? [
                                  emailMatches
                                    .find((emailRaw) => {
                                      // CRITICAL FIX: Extract pure email from concatenated text
                                      const emailCleanMatch = emailRaw.match(
                                        /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/,
                                      );
                                      if (!emailCleanMatch) return false;

                                      const cleanEmail = emailCleanMatch[1];
                                      return (
                                        cleanEmail.length >= 5 &&
                                        cleanEmail.length <= 50 &&
                                        !cleanEmail.includes("..") &&
                                        !cleanEmail.includes(".-") &&
                                        !cleanEmail.includes("-.") &&
                                        cleanEmail.split("@").length === 2
                                      );
                                    })
                                    ?.match(
                                      /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/,
                                    )?.[1],
                                ]
                              : null;
                          const phoneMatch =
                            rawText.match(/[\d\s()+-]{10,}/);

                          // 🎯 SMART NAME DETECTION (enhanced logic)
                          const lines = rawText
                            .split("\n")
                            .filter((l) => l.trim().length > 0);
                          let nameMatch = lines.find((line) => {
                            const trimmed = line.trim();
                            const words = trimmed.split(/\s+/);
                            return (
                              words.length >= 2 &&
                              words.length <= 5 &&
                              trimmed.length >= 5 &&
                              trimmed.length < 50 &&
                              !trimmed.includes("@") &&
                              !trimmed.includes("http") &&
                              !trimmed.includes(".com") &&
                              !trimmed.includes("CURRICULUM") &&
                              !trimmed.includes("VITAE") &&
                              !/\d/.test(trimmed) &&
                              words.every(
                                (w) =>
                                  w.length > 1 && w[0] === w[0].toUpperCase(),
                              )
                            );
                          });

                          // Fallback to filename if no good name found
                          if (!nameMatch) {
                            const fileName = currentFile.name || "";
                            const cleanFileName = fileName
                              .replace(/\.pdf$/i, "")
                              .replace(/[-_]/g, " ")
                              .trim();
                            const fileWords = cleanFileName
                              .split(" ")
                              .filter((w) => w.length > 1);
                            if (fileWords.length >= 2) {
                              nameMatch = fileWords
                                .map(
                                  (w) =>
                                    w.charAt(0).toUpperCase() +
                                    w.slice(1).toLowerCase(),
                                )
                                .join(" ");
                            }
                          }

                          basicFallbackData = {
                            fullName:
                              nameMatch?.trim() || `Unknown_${Date.now()}`,
                            email: emailMatch?.[0] || null,
                            phone: phoneMatch?.[0]?.replace(/\s/g, "") || null,
                          };

                          console.log(
                            "🔧 Smart Fallback Data:",
                            basicFallbackData,
                          );

                          // Validate fallback data
                          if (
                            !basicFallbackData.fullName ||
                            basicFallbackData.fullName.startsWith("Unknown_")
                          ) {
                            throw new Error(
                              "Không thể trích xuất tên ứng viên từ CV",
                            );
                          }

                          // More permissive validation - allow candidates without email/phone for manual entry
                          if (
                            !basicFallbackData.email &&
                            !basicFallbackData.phone
                          ) {
                            console.warn(
                              "⚠️ CV không có email/phone - tạo candidate với email placeholder",
                            );
                            // Create unique placeholder email to satisfy database constraint
                            const timestamp = Date.now();
                            const nameSlug = basicFallbackData.fullName
                              .toLowerCase()
                              .normalize("NFD")
                              .replace(/[\u0300-\u036f]/g, "") // Remove accents
                              .replace(/[^a-z0-9]/g, "") // Remove special chars
                              .substring(0, 20);
                            basicFallbackData.email = `${nameSlug}.${timestamp}@noemail.local`;
                            console.log(
                              "📧 Generated placeholder email:",
                              basicFallbackData.email,
                            );
                          }

                          toast({
                            title: "⚠️ Chỉ trích xuất được thông tin cơ bản",
                            description: `${basicFallbackData.fullName} - Email: ${basicFallbackData.email || "Không có"}`,
                            variant: "default",
                          });
                        } catch (regexError) {
                          console.error(
                            "❌ Even regex fallback failed:",
                            regexError,
                          );
                          throw new Error(
                            `Không thể trích xuất thông tin từ CV: ${regexError instanceof Error ? regexError.message : "Lỗi không xác định"}`,
                          );
                        }
                      }
                    }
                  } else {
                    // 📝 CONFIG-DRIVEN FALLBACK - Use LanguageSpecificCVExtractor per trigger conditions
                    console.log(
                      `📝 Using Regex Extraction - ${aiDecision.reason}`,
                    );

                    if (aiDecision.config) {
                      console.log(
                        `⚙️ Config: ${aiDecision.config.name} (fallback_to_manual: ${aiDecision.config.fallback_to_manual})`,
                      );
                    }

                    setOcrStage(
                      "Đang phân tích CV bằng OCR cơ bản (theo cấu hình trigger)...",
                    );

                    try {
                      const LanguageSpecificCVExtractor = (
                        await import("@/services/languageSpecificCVExtractor")
                      ).LanguageSpecificCVExtractor;
                      const extractionResult =
                        await LanguageSpecificCVExtractor.extractCV(
                          rawText,
                          currentFile.name,
                        );

                      if (extractionResult.success && extractionResult.data) {
                        const cvData = extractionResult.data;

                        console.log("📝 Basic OCR Extracted Data:", {
                          full_name: cvData.full_name,
                          email: cvData.email,
                          phone: cvData.phone,
                          language: cvData.language,
                          confidence: cvData.confidence_score,
                        });

                        // Map to same format as AI for consistency
                        basicFallbackData = {
                          fullName: cvData.full_name,
                          email: cvData.email,
                          phone: cvData.phone,
                          location: cvData.address,
                          education: cvData.education,
                          // Basic OCR doesn't extract these fields
                          experience: 0,
                          salary: null,
                          summary: null,
                        };

                        toast({
                          title: "⚠️ Chỉ trích xuất được thông tin cơ bản",
                          description: `${cvData.full_name} - Độ tin cậy: ${Math.round(cvData.confidence_score * 100)}%. Bật AI mode để có kết quả tốt hơn.`,
                          variant: "default",
                        });
                      } else {
                        throw new Error(
                          "OCR extraction failed: " +
                            (extractionResult.errors?.join(", ") ||
                              "Unknown error"),
                        );
                      }
                    } catch (ocrError) {
                      console.error(
                        "❌ Basic OCR extraction failed:",
                        ocrError,
                      );

                      // LAST RESORT: Smart regex extraction (inspired by n8n)
                      const emailPattern =
                        /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/g;
                      const emailMatches = rawText.match(emailPattern);
                      const emailMatch =
                        emailMatches && emailMatches.length > 0
                          ? [
                              emailMatches
                                .find((emailRaw) => {
                                  // CRITICAL FIX: Extract pure email from concatenated text
                                  const emailCleanMatch = emailRaw.match(
                                    /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/,
                                  );
                                  if (!emailCleanMatch) return false;

                                  const cleanEmail = emailCleanMatch[1];
                                  return (
                                    cleanEmail.length >= 5 &&
                                    cleanEmail.length <= 50 &&
                                    !cleanEmail.includes("..") &&
                                    !cleanEmail.includes(".-") &&
                                    !cleanEmail.includes("-.") &&
                                    cleanEmail.split("@").length === 2
                                  );
                                })
                                ?.match(
                                  /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/,
                                )?.[1],
                            ]
                          : null;
                      const phoneMatch = rawText.match(/[\d\s\(\)\+\-]{10,}/);

                      // 🎯 SMART NAME DETECTION (from n8n best practice)
                      // Find line with 2-4 capitalized words (likely a person's name)
                      const lines = rawText
                        .split("\n")
                        .filter((l) => l.trim().length > 0);
                      let nameMatch = lines.find((line) => {
                        const trimmed = line.trim();
                        const words = trimmed.split(/\s+/);

                        // ENHANCED: Name criteria - more selective
                        // - 2 to 4 words (reduced from 5)
                        // - Each word starts with uppercase
                        // - Not too long (< 30 chars, reduced from 50)
                        // - Not contain special chars, email, CV keywords
                        // - Not all caps (likely title/header)
                        // - Not contain numbers
                        // - Not contain company/course keywords
                        const invalidKeywords = [
                          "@",
                          "http",
                          ".com",
                          "CURRICULUM",
                          "PERSONAL",
                          "INFORMATION",
                          "VITAE",
                          "OBJECTIVE",
                          "PROFILE",
                          "RESUME",
                          "CV",
                          "Academy",
                          "Microsoft",
                          "Office",
                          "Strategy",
                          "Hubspot",
                          "University",
                          "Institute",
                          "Company",
                          "Corporation",
                          "Inc",
                          "Education",
                          "Experience",
                          "Skills",
                          "Certificate",
                        ];

                        return (
                          words.length >= 2 &&
                          words.length <= 4 &&
                          trimmed.length >= 6 &&
                          trimmed.length <= 30 &&
                          !invalidKeywords.some((kw) =>
                            trimmed.toLowerCase().includes(kw.toLowerCase()),
                          ) &&
                          !/\d/.test(trimmed) && // No numbers
                          trimmed !== trimmed.toUpperCase() && // Not all caps
                          words.every(
                            (w) =>
                              w.length > 1 &&
                              w[0] === w[0].toUpperCase() &&
                              w.slice(1) === w.slice(1).toLowerCase(),
                          )
                        );
                      });

                      // Enhanced fallback: try to extract from filename
                      if (!nameMatch) {
                        const fileName =
                          selectedFiles[currentFileIndex]?.name || "";
                        const cleanFileName = fileName
                          .replace(/\.pdf$/i, "")
                          .replace(/[-_]/g, " ")
                          .trim();
                        const fileWords = cleanFileName
                          .split(" ")
                          .filter((w) => w.length > 1)
                          .slice(0, 4);
                        if (fileWords.length >= 2) {
                          nameMatch = fileWords
                            .map(
                              (w) =>
                                w.charAt(0).toUpperCase() +
                                w.slice(1).toLowerCase(),
                            )
                            .join(" ");
                        }
                      }

                      basicFallbackData = {
                        fullName: nameMatch?.trim() || "Unknown",
                        email: emailMatch?.[0] || null,
                        phone: phoneMatch?.[0]?.replace(/\s/g, "") || null,
                      };

                      console.log(
                        "🔧 Smart Regex Fallback Data:",
                        basicFallbackData,
                      );

                      toast({
                        title: "⚠️ Trích xuất thông tin thất bại",
                        description:
                          "Chỉ có thể lấy được thông tin rất cơ bản. Vui lòng kiểm tra định dạng CV.",
                        variant: "destructive",
                      });
                    }
                  }

                  // Convert to format expected by import system
                  // 🔥 PRIORITY: AI > Basic OCR > Regex Fallback
                  const finalData = aiExtractedData || basicFallbackData || {};

                  // ⭐ CRITICAL VALIDATION: Check if extracted name is valid before importing
                  const extractedName = finalData.fullName || "Unknown";
                  const isGarbageName =
                    PDFImportFixService.isObviousPDFMetadata(extractedName);

                  if (isGarbageName) {
                    console.error(
                      `❌ REJECTED - Name appears to be PDF metadata: "${extractedName}"`,
                    );
                    toast({
                      title: "Lỗi trích xuất CV",
                      description: `Tên ứng viên không hợp lệ: "${extractedName}". File PDF có thể bị lỗi.`,
                      variant: "destructive",
                    });
                    throw new Error(
                      `Invalid candidate name detected: ${extractedName}`,
                    );
                  }

                  // ⭐ VALIDATE NAME FORMAT
                  const nameWords = extractedName.trim().split(/\s+/);
                  const hasReasonableName =
                    nameWords.length >= 2 &&
                    nameWords.length <= 8 &&
                    extractedName.length >= 5 &&
                    extractedName.length <= 60 &&
                    extractedName !== "Unknown";

                  if (!hasReasonableName) {
                    console.error(
                      `❌ REJECTED - Name format unreasonable: "${extractedName}"`,
                    );
                    toast({
                      title: "Lỗi trích xuất CV",
                      description: `Tên ứng viên không đúng định dạng: "${extractedName}". Vui lòng kiểm tra file CV.`,
                      variant: "destructive",
                    });
                    throw new Error(`Invalid name format: ${extractedName}`);
                  }

                  const candidateData = {
                    full_name: extractedName,
                    email: finalData.email || "",
                    phone: finalData.phone || "",
                    linkedin_url: undefined,
                    address: finalData.location || undefined,
                    gender: undefined, // Use undefined for optional fields
                    cv_url: undefined,
                    source: await getDefaultImportSource(),
                  };

                  console.log(
                    "💾 Final Candidate Data to Import (VALIDATED):",
                    candidateData,
                  );

                  // 🔥 CRITICAL: Apply regex fallback for OCR mode (same as AI mode)
                  if (
                    (!candidateData.email ||
                      candidateData.email.trim() === "") &&
                    rawText
                  ) {
                    console.warn(
                      "⚠️ [OCR Mode] Email missing, trying enhanced regex fallback...",
                    );
                    console.log(
                      "🔍 [OCR Mode] RAW TEXT SAMPLE for email detection:",
                      rawText.substring(0, 500),
                    );

                    // 🔧 ENHANCED EMAIL PATTERNS - Same as AI mode fallback
                    const emailPatterns = [
                      // Pattern 1: Look for common concatenation patterns
                      /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
                      // Pattern 2: More specific gmail/common domains
                      /([a-zA-Z0-9._-]+@(?:gmail|yahoo|hotmail|outlook)\.com)/gi,
                      // Pattern 3: Catch emails surrounded by Vietnamese text/location
                      /(?:TP\.HCM|H[AÀ]N[OỘ]I|ĐN|HN)?([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(?:KINH|KỸ|THUẬT|ADMIN)?/gi,
                    ];

                    let foundEmail = null;
                    for (const pattern of emailPatterns) {
                      const matches = rawText.match(pattern);
                      if (matches && matches.length > 0) {
                        console.log(
                          `📧 [OCR Mode] Pattern ${emailPatterns.indexOf(pattern) + 1} found:`,
                          matches,
                        );

                        for (const match of matches) {
                          // Clean the match to extract pure email
                          const cleanMatch = match.match(
                            /([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/,
                          );
                          if (cleanMatch) {
                            const cleanEmail = cleanMatch[1];
                            // Validate email format and length
                            if (
                              cleanEmail.length >= 5 &&
                              cleanEmail.length <= 50 &&
                              !cleanEmail.includes("..") &&
                              !cleanEmail.includes(".-") &&
                              !cleanEmail.includes("-.") &&
                              cleanEmail.split("@").length === 2
                            ) {
                              foundEmail = cleanEmail;
                              console.log(
                                "✅ [OCR Mode] Found clean email:",
                                foundEmail,
                              );
                              break;
                            }
                          }
                        }
                        if (foundEmail) break;
                      }
                    }

                    if (foundEmail) {
                      candidateData.email = foundEmail;
                      console.log(
                        "✅ [OCR Mode] Enhanced regex found valid email:",
                        candidateData.email,
                      );
                      toast({
                        title: "Đã bổ sung email",
                        description: `Email: ${candidateData.email}`,
                        variant: "default",
                      });
                    }
                  }

                  if (
                    (!candidateData.phone ||
                      candidateData.phone.trim() === "") &&
                    rawText
                  ) {
                    console.warn(
                      "⚠️ [OCR Mode] Phone missing, trying regex fallback...",
                    );
                    const phonePatterns = [
                      /(?:^|\s)(0[\s\d]{9,15})(?:\s|$)/, // 0xxxxxxxxx with spaces (0372 216 415)
                      /(?:^|\s)(\+?84[\s\d]{9,15})(?:\s|$)/, // +84xxxxxxxxx with spaces
                      /(?:^|\s)(0[0-9]{9,10})(?:\s|$)/, // 0xxxxxxxxx compact
                      /(?:^|\s)(\+?84[0-9]{9,10})(?:\s|$)/, // +84xxxxxxxxx compact
                    ];

                    for (const pattern of phonePatterns) {
                      const phoneMatch = rawText.match(pattern);
                      if (phoneMatch && phoneMatch[1]) {
                        const cleanedPhone = phoneMatch[1].replace(
                          /[\s()-]/g,
                          "",
                        );
                        // Validate: must start with 0 or +84, length 10-12 digits
                        const digitsOnly = cleanedPhone.replace(/\D/g, "");
                        const isValidVNPhone =
                          (cleanedPhone.startsWith("0") &&
                            digitsOnly.length >= 10 &&
                            digitsOnly.length <= 11) ||
                          (cleanedPhone.startsWith("+84") &&
                            digitsOnly.length >= 11 &&
                            digitsOnly.length <= 12) ||
                          (cleanedPhone.startsWith("84") &&
                            digitsOnly.length >= 11 &&
                            digitsOnly.length <= 12);

                        if (isValidVNPhone) {
                          candidateData.phone = cleanedPhone;
                          console.log(
                            "✅ [OCR Mode] Regex found valid phone:",
                            candidateData.phone,
                          );
                          toast({
                            title: "Đã bổ sung số điện thoại",
                            description: `SĐT: ${candidateData.phone}`,
                            variant: "default",
                          });
                          break;
                        } else {
                          console.warn(
                            `⚠️ [OCR Mode] Phone rejected (invalid format): ${cleanedPhone}`,
                          );
                        }
                      }
                    }
                  }

                  console.log(
                    "📊 [OCR Mode] Final candidateData after regex fallback:",
                    {
                      email: candidateData.email,
                      phone: candidateData.phone,
                      full_name: candidateData.full_name,
                    },
                  );

                  // Profile data prepared for future use (currently only used in preview)
                  // const profileData = {
                  //   experience_years: finalData.experience || 0,
                  //   education: finalData.education ? [{ degree: finalData.education }] : undefined,
                  //   certs: undefined,
                  //   language_skills: undefined,
                  //   salary_expectation_low: finalData.salary ? Math.floor(finalData.salary * 0.8) : undefined,
                  //   salary_expectation_high: finalData.salary || undefined,
                  //   career_level: (finalData.experience ?? 0) >= 5 ? 'senior' : ((finalData.experience ?? 0) >= 2 ? 'middle' : 'junior'),
                  //   job_type: "full_time",
                  //   preferred_location: finalData.location || undefined,
                  //   preferred_industries: undefined,
                  //   career_objectives: finalData.summary || undefined,
                  //   birthday: undefined,
                  //   marital_status: undefined,
                  //   nationality: undefined,
                  // };

                  // Store extracted data for preview dialog
                  const vietnameseData: VietnameseCVData = {
                    full_name: candidateData.full_name,
                    email: candidateData.email,
                    phone: candidateData.phone,
                    address: candidateData.address,
                    skills: "",
                    experience: finalData.summary || "",
                    education: finalData.education || "",
                    extractedText: rawText.substring(0, 1000), // First 1000 chars for preview
                  };

                  // Set extraction data and show preview dialog instead of direct import
                  setExtractedData(vietnameseData);
                  setExtractionConfidence(75); // Default confidence
                  setExtractionWarnings([]); // Default empty warnings
                  setShowPreviewDialog(true);

                  // Stop processing here - user will confirm via preview dialog
                  setIsUploading(false);
                  return;
                } catch (extractionError) {
                  // Enhanced error handling for PDF extraction failures
                  console.error("❌ Enhanced PDF text extraction failed:", {
                    fileName: currentFile.name,
                    fileSize: currentFile.size,
                    aiMode,
                    isAIAvailable,
                    error: extractionError,
                    errorMessage:
                      extractionError instanceof Error
                        ? extractionError.message
                        : "Unknown extraction error",
                    stack:
                      extractionError instanceof Error
                        ? extractionError.stack
                        : undefined,
                  });

                  const errorMsg =
                    extractionError instanceof Error
                      ? extractionError.message
                      : "Unknown extraction error";

                  // Show detailed error toast
                  toast({
                    title: "❌ Lỗi trích xuất PDF",
                    description: `${currentFile.name}: ${errorMsg}`,
                    variant: "destructive",
                    duration: 8000,
                  });

                  throw new Error(
                    `Could not extract text from PDF: ${errorMsg}`,
                  );
                }
              } else {
                // Non-PDF files use existing logic
                console.log("📄 Using standard import for non-PDF files");

                // For non-PDF files, use standard import

                result = await ImportExportService.importCandidates(
                  currentFile,
                  {
                    onOCRProgress: (
                      progress: number,
                      stage: string,
                      confidence?: number,
                    ) => {
                      setOcrProgress(progress);
                      setOcrStage(stage);
                      if (confidence !== undefined) {
                        setOcrConfidence(confidence);
                      }
                    },
                  },
                );
              }
            }

            clearInterval(progressInterval);
            setUploadProgress(100);

            return result;
          }; // End processFile function definition

          // ⚡ EXECUTE WITH TIMEOUT PROTECTION
          const timeoutPromise = new Promise<ImportResult>((_, reject) => {
            setTimeout(
              () =>
                reject(
                  new Error(
                    `File processing timeout after ${IMPORT_TIMEOUT_MS / 1000}s`,
                  ),
                ),
              IMPORT_TIMEOUT_MS,
            );
          });

          result = await Promise.race([processFile(), timeoutPromise]);
        } catch (fileError) {
          // Handle error for individual file with enhanced logging
          console.error(
            `❌ Error processing file ${fileIndex + 1}/${selectedFiles.length}:`,
            {
              fileName: currentFile.name,
              fileSize: currentFile.size,
              fileType: currentFile.type,
              error: fileError,
              errorMessage:
                fileError instanceof Error
                  ? fileError.message
                  : "Unknown error",
              stack: fileError instanceof Error ? fileError.stack : undefined,
            },
          );

          result = { success: 0, failed: 1, duplicates: 0, errors: [] };
          const errorMsg =
            fileError instanceof Error ? fileError.message : "Unknown error";
          result.errors.push(`${currentFile.name}: ${errorMsg}`);

          // Enhanced error message for timeout
          const isTimeout = errorMsg.includes("timeout");
          toast({
            title: `❌ ${isTimeout ? "Timeout" : "Lỗi"} xử lý file ${fileIndex + 1}`,
            description: `${currentFile.name}: ${isTimeout ? "File quá lớn/phức tạp. Thử chia nhỏ CV hoặc giảm AI mode." : errorMsg}`,
            variant: "destructive",
            duration: isTimeout ? 12000 : 8000,
          });

          clearInterval(progressInterval);
        }

        // Update file result with final status
        setFileResults((prev) =>
          prev.map((fileResult, index) =>
            index === fileIndex
              ? {
                  ...fileResult,
                  success: result?.success ?? 0,
                  failed: result?.failed ?? 0,
                  duplicates: result?.duplicates ?? 0,
                  errors: result?.errors ?? [],
                  status:
                    (result?.success ?? 0) > 0
                      ? ("success" as const)
                      : ("failed" as const),
                }
              : fileResult,
          ),
        );

        // Aggregate to total
        totalResult.success += result?.success ?? 0;
        totalResult.failed += result?.failed ?? 0;
        totalResult.duplicates += result?.duplicates ?? 0;
        totalResult.errors.push(...(result?.errors ?? []));

        // Show per-file completion toast
        if ((result?.success ?? 0) > 0) {
          toast({
            title: `✅ File ${fileIndex + 1}/${selectedFiles.length} hoàn tất`,
            description: `${currentFile.name}: ${result.success ?? 0} thành công`,
          });
        } else if ((result?.failed ?? 0) > 0) {
          toast({
            title: `❌ File ${fileIndex + 1}/${selectedFiles.length} thất bại`,
            description: `${currentFile.name}: Không thể import`,
            variant: "destructive",
          });
        }

        // Small delay between files
        if (fileIndex < selectedFiles.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      // ✅ END OF LOOP - Set final results
      setImportResult(totalResult);

      // Show final summary toast
      if (selectedFiles.length > 1) {
        toast({
          title: "🎉 Batch Import Hoàn Tất",
          description: `✅ ${totalResult.success} thành công | ❌ ${totalResult.failed} thất bại | ⚠️ ${totalResult.duplicates} trùng lặp`,
          duration: 8000,
        });
      }

      if (totalResult.success > 0) {
        console.log(
          "✅ Import completed successfully, calling onImportComplete and closing dialog",
        );
        console.log("📊 Total import results:", totalResult);

        // ⚡ Minimal wait for database transactions to complete (reduced from 500ms to 200ms)
        await new Promise((resolve) => setTimeout(resolve, 200));

        // Call the completion callback to refresh data
        console.log("🔄 Calling onImportComplete to refresh dashboard data...");
        onImportComplete();

        // ✅ Show profile overview dialog after successful import (if single file AND user enabled it)
        // ⚡ OPTIMIZED: Fast close (300ms) when not showing profile, normal delay (1500ms) when showing profile
        const closeDelay = showProfileAfterImport ? 1500 : 300; // Fast close when user wants speed!

        setTimeout(() => {
          console.log("🚪 Auto-closing import dialog after successful import");

          // If we imported a single candidate AND user wants to see profile overview
          if (
            lastImportedCandidateId &&
            selectedFiles.length === 1 &&
            showProfileAfterImport
          ) {
            console.log(
              "📊 Opening profile overview for:",
              lastImportedCandidateId,
            );
            setShowProfileOverview(true);
          } else if (!showProfileAfterImport) {
            console.log("⚡ Fast closing (user disabled profile overview)");
          }

          onOpenChange(false);

          // Reset form state
          setSelectedFiles([]);
          setFileResults([]);
          setImportResult(null);
          setCurrentFileIndex(0);
          setIsUploading(false);
          setUploadProgress(0);
          setOcrProgress(0);
          setOcrStage("");
        }, closeDelay);
      }
    } catch (error) {
      console.error("Import error:", error);

      // Enhanced error handling with recovery attempt
      const recovered = await PDFImportFixService.recoverFromImportError(
        error,
        "dialog import",
      );

      if (recovered) {
        toast({
          title: "Đang thử khôi phục",
          description: "Đã phát hiện và khắc phục lỗi. Vui lòng thử lại.",
          variant: "default",
        });
      } else {
        toast({
          title: "Lỗi import",
          description:
            error instanceof Error
              ? error.message
              : "Không thể import file. Vui lòng thử lại.",
          variant: "destructive",
        });
      }
    } finally {
      console.timeEnd("⚡ Total CV Import Time");
      setIsUploading(false);
    }
  };

  // Helper method to import AI-extracted candidate data with complete workflow
  const importAICandidate = async (
    candidateData: AICandidateData,
    profileData?: AIProfileData,
    extractedText?: string,
  ): Promise<
    ImportResult & { candidateId?: string; candidateName?: string }
  > => {
    const result: ImportResult & {
      candidateId?: string;
      candidateName?: string;
    } = {
      success: 0,
      failed: 0,
      errors: [],
      duplicates: 0,
    };

    console.log("🔄 Starting AI candidate import:", {
      name: candidateData.full_name,
      email: candidateData.email,
      hasProfileData: !!profileData,
      hasExtractedText: !!extractedText,
    });

    let candidateId: string | null = null;

    try {
      // Enhanced duplicate checking for both email AND phone
      if (!candidateData.email && !candidateData.phone) {
        // 🔧 CRITICAL FIX: Generate placeholder email if both missing
        console.warn(
          "⚠️ Missing both email and phone - generating placeholder email",
        );
        const timestamp = Date.now();
        const nameSlug =
          candidateData.full_name
            ?.toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "") // Remove accents
            .replace(/[^a-z0-9]/g, "") // Remove special chars
            .substring(0, 20) || "unknown";
        candidateData.email = `${nameSlug}.${timestamp}@noemail.local`;
        console.log("✅ Generated placeholder email:", candidateData.email);
      }

      // Build dynamic duplicate query
      const duplicateConditions = [];
      if (candidateData.email?.trim()) {
        duplicateConditions.push(`email.eq.${candidateData.email.trim()}`);
      }
      if (candidateData.phone?.trim()) {
        duplicateConditions.push(`phone.eq.${candidateData.phone.trim()}`);
      }

      if (duplicateConditions.length === 0) {
        throw new Error(
          "Không có email hoặc phone hợp lệ để kiểm tra trùng lặp",
        );
      }

      const duplicateQuery = duplicateConditions.join(",");
      console.log("🔍 Checking duplicates with query:", duplicateQuery);

      const { data: existingCandidates, error: checkError } = await supabase
        .from("candidates")
        .select("id, full_name, email, phone")
        .or(duplicateQuery);

      if (checkError) {
        console.error("❌ Duplicate check failed:", checkError);
        throw new Error(`Lỗi kiểm tra trùng lặp: ${checkError.message}`);
      }

      // Check for duplicates (prioritize email over phone)
      if (existingCandidates && existingCandidates.length > 0) {
        const emailMatch = candidateData.email
          ? existingCandidates.find((c: any) => c.email === candidateData.email)
          : null;
        const phoneMatch = candidateData.phone
          ? existingCandidates.find((c: any) => c.phone === candidateData.phone)
          : null;

        if (emailMatch) {
          // Email duplicate - show warning and skip
          console.warn("⚠️ Duplicate email detected:", {
            new_candidate: candidateData.full_name,
            existing_candidate: emailMatch.full_name,
            email: candidateData.email,
          });

          result.duplicates++;
          result.errors.push(
            `Email trùng lặp: "${candidateData.email}" đã tồn tại cho "${emailMatch.full_name}". Ứng viên mới "${candidateData.full_name}" đã bị bỏ qua.`,
          );

          toast({
            title: "⚠️ Ứng viên trùng lặp",
            description: `Email ${candidateData.email} đã tồn tại`,
            variant: "destructive",
          });

          return result;
        }

        if (phoneMatch) {
          console.warn("⚠️ Duplicate phone detected:", {
            new_candidate: candidateData.full_name,
            existing_candidate: phoneMatch.full_name,
            phone: candidateData.phone,
          });

          result.duplicates++;
          result.errors.push(
            `Số điện thoại trùng lặp: "${candidateData.phone}" đã tồn tại cho "${phoneMatch.full_name}". Ứng viên mới "${candidateData.full_name}" đã bị bỏ qua.`,
          );

          toast({
            title: "⚠️ Ứng viên trùng lặp",
            description: `Số điện thoại ${candidateData.phone} đã tồn tại`,
            variant: "destructive",
          });

          return result;
        }
      }

      // 🎯 Position Mapping Logic
      let finalPosition = selectedPosition; // Ưu tiên selectedPosition từ dropdown
      let suggestedPosition = candidateData.position; // AI extracted position (lưu vào suggested_position)

      if (!selectedPosition && candidateData.position) {
        // Khi không chọn position từ dropdown, AI sẽ mapping với database
        console.log(
          "🔍 No position selected from dropdown, attempting AI position mapping...",
        );
        console.log("📋 AI extracted position:", candidateData.position);

        try {
          const mappingResult =
            await positionMappingService.mapExtractedPosition(
              candidateData.position,
            );

          if (mappingResult.success && mappingResult.data.matched_position) {
            finalPosition = mappingResult.data.matched_position.position_name;

            console.log("✅ Position mapping successful:", {
              original: candidateData.position,
              mapped: finalPosition,
              confidence: mappingResult.data.confidence_score,
              method: mappingResult.data.matching_method,
            });

            // Show success toast for position mapping
            toast({
              title: "🎯 AI mapping vị trí thành công",
              description: `"${candidateData.position}" → "${finalPosition}" (${Math.round(mappingResult.data.confidence_score * 100)}% confidence)`,
            });
          } else if (mappingResult.success) {
            console.log("⚠️ No matching position found:", {
              original: candidateData.position,
              confidence: mappingResult.data.confidence_score,
            });

            // No match found - don't set finalPosition (keep undefined)
            // But keep suggestedPosition for reference

            toast({
              title: "⚠️ Không tìm thấy vị trí phù hợp",
              description: `Lưu vào suggested_position: "${candidateData.position}"`,
              variant: "default",
            });
          } else {
            console.error(
              "❌ Position mapping service error:",
              mappingResult.error,
            );
          }
        } catch (mappingError) {
          console.error("❌ Position mapping failed:", mappingError);

          toast({
            title: "⚠️ Lỗi mapping vị trí",
            description: "Lưu vào suggested_position",
            variant: "default",
          });
        }
      }

      // Create new candidate using CandidateService
      console.log("📝 Creating candidate with data:", {
        full_name: candidateData.full_name,
        email: candidateData.email,
        phone: candidateData.phone || undefined,
        linkedin_url: candidateData.linkedin_url || undefined,
        cv_url: candidateData.cv_url || undefined,
        source: candidateData.source || (await getDefaultImportSource()),
        gender: candidateData.gender || undefined,
        address: candidateData.address || undefined,
        position: finalPosition || undefined, // Vị trí ứng tuyển (dropdown hoặc AI mapped)
        suggested_position: suggestedPosition || undefined, // AI extracted position
        positionSource: selectedPosition
          ? "dropdown"
          : finalPosition
            ? "ai_mapped"
            : "ai_suggested",
      });

      // Validate and ensure source is always a valid string
      const validSource =
        candidateData.source &&
        typeof candidateData.source === "string" &&
        candidateData.source.trim() !== ""
          ? candidateData.source.trim()
          : await getDefaultImportSource();

      const newCandidate = await CandidateService.createCandidate({
        full_name: candidateData.full_name,
        email: candidateData.email || "",
        phone: candidateData.phone || undefined,
        linkedin_url: candidateData.linkedin_url || undefined,
        cv_url: candidateData.cv_url || undefined,
        source: validSource,
        gender: candidateData.gender || undefined,
        address: candidateData.address || undefined,
        position: finalPosition || undefined, // Vị trí ứng tuyển (chính xác từ database)
        suggested_position: suggestedPosition || undefined, // AI extracted position (tham khảo)
      });

      candidateId = newCandidate.id;
      console.log("✅ Candidate created successfully:", newCandidate);

      // 🚀 CV Storage handling based on user choice (with timeout)
      if (
        cvStorageOption === "auto_upload" &&
        selectedFile &&
        (selectedFile.type === "application/pdf" ||
          selectedFile.name.toLowerCase().endsWith(".pdf") ||
          selectedFile.type.includes("word") ||
          selectedFile.name.toLowerCase().endsWith(".docx"))
      ) {
        try {
          console.log(
            "📄 Auto-uploading CV file to Supabase Storage for candidate:",
            candidateId,
          );
          console.time("⚡ CV Upload Time");

          const candidateName =
            extractedData?.fullName ||
            extractedData?.full_name ||
            candidateData.full_name ||
            `Candidate_${candidateId}`;

          // Add timeout to prevent hanging
          const uploadPromise = cvStorageService.uploadCV(
            candidateId,
            selectedFile,
            undefined,
            candidateName,
          );
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error("CV upload timeout after 15 seconds")),
              15000,
            ),
          );

          const cvUploadResult = await Promise.race([
            uploadPromise,
            timeoutPromise,
          ]);

          console.timeEnd("⚡ CV Upload Time");

          if (cvUploadResult?.success && cvUploadResult.data?.url) {
            console.log(
              "✅ CV uploaded successfully:",
              cvUploadResult.data.url,
            );
            toast({
              title: "✅ CV đã được lưu",
              description: `File CV gốc đã được upload lên Supabase Storage (${(selectedFile.size / 1024).toFixed(1)} KB)`,
              variant: "default",
            });
          } else {
            const errorMsg =
              cvUploadResult.error?.message ||
              cvUploadResult.error ||
              "Lỗi không xác định";
            console.warn("⚠️ CV upload failed:", errorMsg);
            toast({
              title: "⚠️ Không thể lưu CV",
              description: `Ứng viên đã được import nhưng CV gốc chưa được lưu trữ. Lỗi: ${errorMsg}`,
              variant: "destructive",
            });
          }
        } catch (cvError) {
          console.timeEnd("⚡ CV Upload Time");
          const errorMsg =
            cvError instanceof Error ? cvError.message : String(cvError);
          console.warn("⚠️ CV upload failed (non-blocking):", cvError);

          // Don't show destructive toast for CV upload failures - they're non-critical
          toast({
            title: "ℹ️ CV chưa được lưu trữ",
            description: `Ứng viên đã được import thành công. CV có thể upload sau. (${errorMsg})`,
            variant: "default",
          });
        }
      } else if (cvStorageOption === "external_url" && externalCvUrl.trim()) {
        try {
          console.log("🔗 Saving external CV URL for candidate:", candidateId);
          const urlSaveResult = await cvStorageService.saveCVUrl(
            candidateId,
            externalCvUrl.trim(),
          );

          if (urlSaveResult.success) {
            console.log("✅ External CV URL saved successfully");
            toast({
              title: "✅ CV URL đã được lưu",
              description: "Link CV đã được lưu thành công",
              variant: "default",
            });
          } else {
            console.warn("⚠️ CV URL save failed:", urlSaveResult.error);
            toast({
              title: "⚠️ Không thể lưu CV URL",
              description: "Ứng viên đã được import nhưng CV URL chưa được lưu",
              variant: "default",
            });
          }
        } catch (urlError) {
          console.error("❌ CV URL save error:", urlError);
          toast({
            title: "⚠️ Lỗi lưu CV URL",
            description: "Ứng viên đã được import nhưng có lỗi khi lưu CV URL",
            variant: "default",
          });
        }
      }

      // Try to create candidate profile - don't fail entire import if this fails
      try {
        await createCandidateProfile(candidateId, profileData, extractedText);
        console.log("✅ Candidate profile created successfully");
      } catch (profileError) {
        console.error(
          "⚠️ Profile creation failed but candidate was created:",
          profileError,
        );
        // Don't throw - candidate was already created successfully
        toast({
          title: "⚠️ Thông tin bổ sung không được lưu",
          description:
            "Ứng viên đã được tạo nhưng một số thông tin bổ sung có thể bị thiếu",
          variant: "default",
        });
      }

      // Try to create document record - don't fail entire import if this fails
      if (extractedText) {
        try {
          const documentText = extractedText.substring(0, 50000); // Limit size
          await createDocumentRecord(
            candidateId,
            "AI Import CV",
            null,
            documentText,
          );
          console.log("✅ Document record created successfully");
        } catch (docError) {
          console.error(
            "⚠️ Document creation failed but candidate was created:",
            docError,
          );
          // Don't throw - candidate was already created
        }
      }

      result.success++;
      result.candidateId = candidateId;
      result.candidateName = candidateData.full_name;
      console.log(
        "✅ AI candidate imported successfully with ID:",
        candidateId,
      );

      toast({
        title: "✅ Import thành công",
        description: `Đã tạo ứng viên: ${candidateData.full_name}`,
      });
    } catch (error) {
      console.error("❌ AI candidate import failed:", error);
      result.failed++;

      const errorMessage =
        error instanceof Error ? error.message : "Lỗi không xác định";
      result.errors.push(
        `Lỗi import ứng viên "${candidateData.full_name}": ${errorMessage}`,
      );

      toast({
        title: "❌ Import thất bại",
        description: `Không thể tạo ứng viên ${candidateData.full_name}: ${errorMessage}`,
        variant: "destructive",
      });
    }

    return result;
  };

  // Helper to create candidate profile from AI data
  const createCandidateProfile = async (
    candidateId: string,
    profileData?: AIProfileData,
    extractedText?: string,
  ) => {
    try {
      const profileInsertData = {
        candidate_id: candidateId,
        birthday: profileData?.birthday || null,
        marital_status: profileData?.marital_status || null,
        nationality: profileData?.nationality || "Vietnamese",
        salary_expectation_low: profileData?.salary_expectation_low || null,
        salary_expectation_high: profileData?.salary_expectation_high || null,
        experience_years: profileData?.experience_years || 0,
        career_level: profileData?.career_level || null,
        job_type: profileData?.job_type || "full_time",
        preferred_location: profileData?.preferred_location || null,
        preferred_industries: profileData?.preferred_industries || null,
        career_objectives: profileData?.career_objectives || null,
        language_skills: profileData?.language_skills || null,
        certs: profileData?.certs || null,
        education: profileData?.education || null,
        skills: null, // Will be populated from extracted text analysis
        cv_summary: extractedText
          ? UnicodeSanitizer.sanitizeForJSON(extractedText).substring(0, 2000)
          : null,
        current_position: null, // Not available in AIProfileData
        current_company: null, // Not available in AIProfileData
        availability_date: null, // Not available in AIProfileData
        work_history: null,
        technical_skills: null,
        soft_skills: null,
        achievements: null,
        professional_references: null,
        // Note: created_at and updated_at are auto-managed by database
      };

      const { error } = await supabase
        .from("candidate_profiles")
        .insert(profileInsertData);

      if (error) {
        console.error("Error creating candidate profile:", error);
        throw error;
      }

      console.log(`✅ Created candidate profile for ${candidateId}`);
    } catch (error) {
      console.error("Error in createCandidateProfile:", error);
      throw error;
    }
  };

  // Helper to create document record from AI data
  const createDocumentRecord = async (
    candidateId: string,
    fileName: string,
    filePath: string | null,
    extractedText: string,
  ) => {
    try {
      const wordCount = extractedText
        .split(/\s+/)
        .filter((w) => w.length > 0).length;
      const characterCount = extractedText.length;
      const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(
        extractedText,
      );
      const hasPhone =
        /(?:\+84|0)(?:3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])[0-9]{7}/.test(
          extractedText,
        );

      const documentData = {
        candidate_id: candidateId,
        file_name: fileName,
        file_id: filePath, // Can be null for AI imports
        content: extractedText.substring(0, 50000), // CRITICAL FIX: Don't sanitize again!
        metadata: {
          file_type: "ai_import",
          file_path: filePath,
          original_filename: fileName,
          processing_method: "ai_extraction",
          extraction_engine: "gemini_ai",
          imported_via: "ai_import",
          text_stats: {
            word_count: wordCount,
            character_count: characterCount,
            has_email: hasEmail,
            has_phone: hasPhone,
            text_preview: extractedText.substring(0, 200), // Use direct text, not aggressive sanitizer
          },
          processed_at: new Date().toISOString(),
          content_type: "extracted_text",
          storage_optimization: "ai_extracted_only",
        },
        imported_at: new Date().toISOString(),
        processed_at: new Date().toISOString(),
        processing_status: "completed",
        processing_type: "ai_cv_extraction",
        batch_id: null,
        // Note: id field is auto-increment bigint, don't include it
        // Note: embedding field will be handled separately if needed
      };

      const { error } = await supabase.from("documents").insert(documentData);

      if (error) {
        console.error("Error creating document record:", error);
        throw error;
      }

      console.log(
        `✅ Created document record for candidate ${candidateId}, file: ${fileName}`,
      );
    } catch (error) {
      console.error("Error in createDocumentRecord:", error);
      throw error;
    }
  };

  const downloadTemplate = () => {
    const template = `full_name,email,phone,address,linkedin_url,cv_url,source,gender,status,position
Nguyễn Văn A,nguyen.van.a@email.com,0901234567,"123 Đường ABC, Quận XYZ, TP.HCM",https://linkedin.com/in/nguyen-van-a,,WEBSITE,Nam,PENDING,"Vị trí ứng tuyển"
Trần Thị B,tran.thi.b@email.com,0987654321,"456 Đường DEF, Quận GHI, Hà Nội",https://linkedin.com/in/tran-thi-b,,LINKEDIN,Nữ,INTERVIEW,"Frontend Developer"
Lê Văn C,le.van.c@email.com,0912345678,"789 Đường GHI, Quận JKL, Đà Nẵng",https://linkedin.com/in/le-van-c,,REFERRAL,Nam,ACCEPT,"Backend Developer"
Phạm Thị D,pham.thi.d@email.com,0976543210,"321 Đường MNO, Quận PQR, TP.HCM",https://linkedin.com/in/pham-thi-d,,JOB_PORTAL,Nữ,REJECT,"Sales Manager"`;

    const blob = new Blob([template], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "candidate_template.csv";
    link.style.display = "none"; // Hide the link element
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadProfileTemplate = () => {
    const template = `email,birthday,career_objectives,preferred_industries,preferred_location,job_type,career_level,nationality,marital_status,experience_years,salary_expectation_low,salary_expectation_high
nguyen.van.a@email.com,1990-01-15,"Trở thành một developer giỏi","Công nghệ thông tin","TP.HCM",Fulltime,Middle,Việt Nam,Độc thân,3,15000000,25000000
tran.thi.b@email.com,1995-05-20,"Phát triển trong lĩnh vực marketing","Marketing, Quảng cáo","Hà Nội",Fulltime,Junior,Việt Nam,Đã kết hôn,2,12000000,20000000`;

    const blob = new Blob([template], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "candidate_profile_template.csv";
    link.style.display = "none"; // Hide the link element
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const resetDialog = () => {
    setSelectedFile(null);
    setImportResult(null);
    setUploadProgress(0);
    setIsUploading(false);
    // Reset OCR-specific state
    setOcrProgress(0);
    setOcrStage("");
    setOcrConfidence(null);
    setIsImageBasedPDF(false);
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(open: boolean) => {
          if (!open) resetDialog();
          onOpenChange(open);
        }}
      >
        <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              {aiMode ? (
                <Brain className="h-5 w-5 text-blue-500" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
              <span>{aiMode ? "AI Import Ứng viên" : "Import Ứng viên"}</span>
            </DialogTitle>
            <DialogDescription>
              {aiMode
                ? "Upload PDF để AI trích xuất dữ liệu có cấu trúc và import vào hệ thống."
                : "Upload file CSV, Excel, JSON hoặc PDF để import ứng viên vào hệ thống."}
            </DialogDescription>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 pt-2">
              <CVTemplateGuidance
                trigger={
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Hướng dẫn CV
                  </Button>
                }
                onDownloadTemplate={handleDownloadTemplate}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setUseRealTimeValidation(!useRealTimeValidation)}
                className={`flex items-center gap-2 ${useRealTimeValidation ? "bg-green-50 border-green-200" : ""}`}
              >
                <CheckCircle className="w-4 h-4" />
                {useRealTimeValidation ? "Validation ON" : "Validation OFF"}
              </Button>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 px-2">
            {/* Processing Mode Selector */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-2">
                    {aiMode ? (
                      <>
                        <Brain className="w-4 h-4 text-blue-500" />
                        AI Mode {isAIAvailable ? "" : "(Chưa cấu hình)"}
                      </>
                    ) : (
                      <>
                        <FileText className="w-4 h-4 text-gray-500" />
                        Standard Mode
                      </>
                    )}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant={isAIAvailable ? "default" : "secondary"}>
                      {isAIAvailable ? "AI Ready" : "AI Inactive"}
                    </Badge>
                    <SystemConfigLink
                      type="button"
                      variant="outline"
                      size="sm"
                      configType="ai"
                      text="Cấu hình AI"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* AI Configuration Status Alert */}
                <AIConfigAlert showOnlyIfIssues={true} className="mb-3" />

                <div className="flex items-center space-x-2">
                  <Switch
                    id="ai-mode"
                    checked={aiMode}
                    onCheckedChange={handleAIModeToggle}
                    disabled={isUploading}
                  />
                  <Label htmlFor="ai-mode" className="text-sm">
                    Sử dụng AI để trích xuất dữ liệu từ PDF
                  </Label>
                </div>

                {/* ⚠️ NEW: Warning when AI mode is OFF */}
                {!aiMode && (
                  <Alert
                    variant="default"
                    className="bg-yellow-50 border-yellow-200"
                  >
                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                    <AlertTitle className="text-yellow-800">
                      AI Mode đã tắt
                    </AlertTitle>
                    <AlertDescription className="text-yellow-700 text-sm">
                      Chỉ trích xuất được <strong>thông tin cơ bản</strong>{" "}
                      (Tên, Email, Phone).
                      <br />
                      <strong>Thiếu:</strong> Kinh nghiệm, Học vấn, Mức lương,
                      Mục tiêu nghề nghiệp...
                      <br />
                      💡{" "}
                      <em>Bật AI mode để import đầy đủ thông tin profile.</em>
                    </AlertDescription>
                  </Alert>
                )}

                {/* ✅ NEW: CONFIG-DRIVEN Success badge when AI system is ready */}
                {aiMode && configStatus.ai_ready && (
                  <Alert
                    variant="default"
                    className="bg-green-50 border-green-200"
                  >
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertTitle className="text-green-800">
                      AI System Ready
                    </AlertTitle>
                    <AlertDescription className="text-green-700 text-sm space-y-2">
                      <div>
                        <strong>{configStatus.ai_reason}</strong>
                      </div>
                      <div>
                        Trích xuất <strong>đầy đủ 20 trường</strong> từ CV: 6
                        trường candidates + 14 trường candidate_profiles.
                      </div>
                      <div className="text-xs space-y-1 pt-2 border-t border-green-300">
                        <div>
                          📊 <strong>Provider:</strong>{" "}
                          {configStatus.provider_name}
                        </div>
                        <div>
                          🎯 <strong>Prompts:</strong>{" "}
                          {configStatus.prompts_count}
                        </div>
                        <div>
                          🔄 <strong>Mode:</strong>{" "}
                          {configStatus.auto_trigger ? (
                            <span className="font-semibold text-green-800">
                              Tự động (Auto)
                            </span>
                          ) : (
                            <span className="font-semibold text-orange-700">
                              Thủ công (Manual)
                            </span>
                          )}
                        </div>
                        {configStatus.min_ocr_confidence !== null && (
                          <div>
                            📈 <strong>Min OCR Confidence:</strong>{" "}
                            {configStatus.min_ocr_confidence}%
                          </div>
                        )}
                        {configStatus.max_text_length !== null && (
                          <div>
                            📏 <strong>Max Text Length:</strong>{" "}
                            {configStatus.max_text_length.toLocaleString()} ký
                            tự
                          </div>
                        )}
                        <div className="pt-1 text-xs text-green-600">
                          💡 Để thay đổi chế độ, vào{" "}
                          <strong>System Admin → AI Mapping Config</strong>
                        </div>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {/* ✅ NEW: Config warning when AI is disabled */}
                {aiMode && !configStatus.ai_ready && (
                  <Alert
                    variant="destructive"
                    className="bg-yellow-50 border-yellow-200"
                  >
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <AlertTitle className="text-yellow-800">
                      AI System Warning
                    </AlertTitle>
                    <AlertDescription className="text-yellow-700 text-sm">
                      <strong>{configStatus.ai_reason}</strong>
                      <br />
                      Sẽ sử dụng regex extraction thay vì AI. Vào System Admin
                      để cấu hình AI provider.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Language Configuration */}
                <div className="space-y-3 p-3 bg-gray-50 border rounded-lg">
                  <div className="flex items-center gap-2">
                    <Languages className="w-4 h-4 text-green-600" />
                    <Label className="text-sm font-medium text-gray-700">
                      Cấu hình ngôn ngữ CV
                    </Label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs text-gray-600">
                        Ngôn ngữ ưu tiên
                      </Label>
                      <Select
                        value={preferredLanguage}
                        onValueChange={(value: CVLanguage) =>
                          setPreferredLanguage(value)
                        }
                        disabled={isUploading}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Chọn ngôn ngữ" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={CVLanguage.AUTO}>
                            <div className="flex items-center gap-2">
                              <Globe className="w-3 h-3" />
                              <span>Tự động nhận diện</span>
                            </div>
                          </SelectItem>
                          <SelectItem value={CVLanguage.VIETNAMESE}>
                            <div className="flex items-center gap-2">
                              <span>🇻🇳</span>
                              <span>Tiếng Việt</span>
                            </div>
                          </SelectItem>
                          <SelectItem value={CVLanguage.ENGLISH}>
                            <div className="flex items-center gap-2">
                              <span>🇺🇸</span>
                              <span>English</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Language Detection Results */}
                    {detectedLanguage && (
                      <div className="space-y-2">
                        <Label className="text-xs text-gray-600">
                          Ngôn ngữ phát hiện
                        </Label>
                        <div className="flex items-center gap-2 p-2 bg-white border rounded text-sm">
                          {detectedLanguage === CVLanguage.VIETNAMESE ? (
                            <>
                              <span>🇻🇳</span>
                              <span>Tiếng Việt</span>
                            </>
                          ) : (
                            <>
                              <span>🇺🇸</span>
                              <span>English</span>
                            </>
                          )}
                          <Badge variant="outline" className="text-xs">
                            {Math.round(languageConfidence * 100)}%
                          </Badge>
                        </div>
                      </div>
                    )}
                  </div>

                  {selectedFile && (
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                      <Info className="w-3 h-3" />
                      <span>
                        Cấu hình này áp dụng cho{" "}
                        <span className="font-medium">
                          {aiMode ? "AI" : "Standard"}
                        </span>{" "}
                        mode và{" "}
                        <span className="font-medium">Batch processing</span>
                      </span>
                    </div>
                  )}
                </div>

                {aiMode && selectedFile?.type === "application/pdf" && (
                  <Alert>
                    <Brain className="w-4 h-4" />
                    <AlertDescription className="text-sm">
                      🤖 AI sẽ trích xuất dữ liệu có cấu trúc từ PDF này. Độ
                      chính xác cao hơn nhưng có thể mất phí API.
                    </AlertDescription>
                  </Alert>
                )}

                {aiMode &&
                  selectedFile &&
                  selectedFile.type !== "application/pdf" && (
                    <Alert variant="destructive">
                      <AlertTriangle className="w-4 h-4" />
                      <AlertDescription className="text-sm">
                        AI mode chỉ hỗ trợ file PDF. File này sẽ được xử lý bằng
                        phương pháp thông thường.
                      </AlertDescription>
                    </Alert>
                  )}

                {!aiMode && (
                  <Alert>
                    <Info className="w-4 h-4" />
                    <AlertDescription className="text-sm">
                      📄 Sử dụng phương pháp regex để trích xuất dữ liệu. Miễn
                      phí nhưng độ chính xác thấp hơn.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Position Selection */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Vị trí ứng tuyển
                </CardTitle>
                <CardDescription className="text-xs">
                  Chọn vị trí ứng tuyển cho tất cả CV được import. Nếu không
                  chọn, AI sẽ tự động mapping vị trí từ CV với database.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Select
                  value={selectedPosition}
                  onValueChange={(val) =>
                    setSelectedPosition(val === "none" ? "" : val)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Chọn vị trí ứng tuyển (không bắt buộc)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      Không chọn vị trí cụ thể
                    </SelectItem>
                    {positions.map((position: any) => (
                      <SelectItem
                        key={position.id}
                        value={
                          position.position_name ||
                          position.name ||
                          position.position_code
                        }
                      >
                        {position.position_name ||
                          position.name ||
                          position.position_code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedPosition ? (
                  <div className="mt-2 p-2 bg-blue-50 rounded-lg border">
                    <p className="text-xs text-blue-700">
                      <strong>Đã chọn:</strong> {selectedPosition}
                      <br />
                      Tất cả CV được import sẽ được gắn vị trí này.
                    </p>
                  </div>
                ) : (
                  <div className="mt-2 p-2 bg-amber-50 rounded-lg border">
                    <p className="text-xs text-amber-700">
                      <strong>AI Auto-mapping:</strong> Hệ thống sẽ tự động
                      trích xuất và mapping vị trí từ CV với danh sách positions
                      trong database.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* CV Storage Options */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Lưu trữ CV
                </CardTitle>
                <CardDescription className="text-xs">
                  Chọn cách thức lưu trữ file CV gốc sau khi import
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {/* Auto Upload Option */}
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      id="auto_upload"
                      name="cvStorage"
                      value="auto_upload"
                      checked={cvStorageOption === "auto_upload"}
                      onChange={(e) =>
                        setCvStorageOption(e.target.value as "auto_upload")
                      }
                      className="mt-1"
                      aria-label="Tự động upload lên Supabase Storage"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="auto_upload"
                        className="text-sm font-medium cursor-pointer"
                      >
                        🚀 Tự động upload lên Supabase Storage
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        File CV sẽ được upload và lưu trữ an toàn. Không lo link
                        hết hạn.
                      </p>
                    </div>
                  </div>

                  {/* External URL Option */}
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      id="external_url"
                      name="cvStorage"
                      value="external_url"
                      checked={cvStorageOption === "external_url"}
                      onChange={(e) =>
                        setCvStorageOption(e.target.value as "external_url")
                      }
                      className="mt-1"
                      aria-label="Lưu link CV từ nguồn ngoài"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="external_url"
                        className="text-sm font-medium cursor-pointer"
                      >
                        🔗 Lưu link CV từ nguồn ngoài
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        Nhập URL đến CV từ Google Drive, Dropbox, hoặc website
                      </p>
                      {cvStorageOption === "external_url" && (
                        <div className="mt-2 space-y-2">
                          <Input
                            placeholder="https://drive.google.com/file/d/... hoặc https://dropbox.com/..."
                            value={externalCvUrl}
                            onChange={(
                              e: React.ChangeEvent<HTMLInputElement>,
                            ) => setExternalCvUrl(e.target.value)}
                            className="text-xs"
                          />
                          {externalCvUrl &&
                            !externalCvUrl.startsWith("http") && (
                              <p className="text-xs text-orange-600">
                                ⚠️ URL phải bắt đầu bằng http:// hoặc https://
                              </p>
                            )}
                          {externalCvUrl &&
                            externalCvUrl.startsWith("http") && (
                              <p className="text-xs text-green-600">
                                ✅ URL hợp lệ
                              </p>
                            )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* No Storage Option */}
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      id="none"
                      name="cvStorage"
                      value="none"
                      checked={cvStorageOption === "none"}
                      onChange={(e) =>
                        setCvStorageOption(e.target.value as "none")
                      }
                      className="mt-1"
                      aria-label="Không lưu CV gốc"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="none"
                        className="text-sm font-medium cursor-pointer"
                      >
                        ❌ Không lưu CV gốc
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        Chỉ trích xuất thông tin, không lưu file CV gốc
                      </p>
                    </div>
                  </div>
                </div>

                {/* Storage Mode Info */}
                {cvStorageOption === "auto_upload" && (
                  <Alert>
                    <Cloud className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      ✅ <strong>Supabase Storage:</strong> File được bảo mật
                      với RLS policies, tốc độ nhanh qua CDN. Free tier: 1GB
                      (~1000 CVs).
                    </AlertDescription>
                  </Alert>
                )}

                {cvStorageOption === "external_url" && (
                  <Alert>
                    <LinkIcon className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      ⚠️ <strong>External URL:</strong> Tiết kiệm storage nhưng
                      link có thể hết hạn nếu file bị xóa/thay đổi permission.
                    </AlertDescription>
                  </Alert>
                )}

                {cvStorageOption === "none" && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      ⚠️ <strong>Không lưu CV:</strong> Bạn sẽ không thể xem lại
                      file CV gốc sau khi import.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Profile Overview Option */}
                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      id="showProfileAfterImport"
                      checked={showProfileAfterImport}
                      onChange={(e) =>
                        setShowProfileAfterImport(e.target.checked)
                      }
                      className="mt-1"
                      aria-label="Hiển thị hồ sơ sau khi import"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="showProfileAfterImport"
                        className="text-sm font-medium cursor-pointer"
                      >
                        📊 Hiển thị hồ sơ ứng viên sau khi import
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        Tự động mở dialog xem hồ sơ chi tiết sau khi import
                        thành công (chỉ áp dụng cho import 1 file). Bỏ tích để
                        đóng form nhanh hơn.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Separator />
            {/* File Upload Area */}
            {!selectedFile && !importResult && (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/25 hover:border-primary/50"
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-base font-medium mb-1">
                  {isDragActive
                    ? "Thả file ở đây..."
                    : "Kéo thả file hoặc click để chọn"}
                </p>
                <p className="text-sm text-muted-foreground mb-2">
                  Hỗ trợ: CSV, Excel, JSON, PDF, Word, Images (JPG, PNG, etc.) •
                  Tối đa 10MB
                </p>
                <p className="text-xs text-blue-600 font-medium mb-2">
                  ✅ Có thể chọn nhiều files cùng lúc (giữ Ctrl/Cmd + Click)
                </p>
                <Button variant="outline" type="button">
                  <FileText className="mr-2 h-4 w-4" />
                  Chọn file
                </Button>
              </div>
            )}

            {/* Selected Files */}
            {selectedFiles.length > 0 && !isUploading && !importResult && (
              <div className="space-y-3">
                <Alert>
                  <FileText className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          {selectedFiles.length === 1
                            ? `File đã chọn: ${selectedFiles[0].name}`
                            : `Đã chọn ${selectedFiles.length} files (sẽ xử lý tuần tự)`}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedFiles([]);
                            setSelectedFile(null);
                            setCurrentFileIndex(0);
                          }}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Show list of files if multiple */}
                      {selectedFiles.length > 1 && (
                        <div className="mt-2 pl-2 space-y-1 text-sm border-l-2 border-blue-300">
                          {selectedFiles.map((file, index) => (
                            <div
                              key={index}
                              className="flex items-center gap-2 text-gray-700"
                            >
                              <span className="text-blue-600 font-medium">
                                {index + 1}.
                              </span>
                              <span className="truncate flex-1">
                                {file.name}
                              </span>
                              <span className="text-gray-400 text-xs">
                                ({(file.size / 1024).toFixed(0)} KB)
                              </span>
                            </div>
                          ))}
                          <div className="text-xs text-blue-600 font-medium mt-2">
                            ⏱️ Thời gian dự kiến: ~{selectedFiles.length * 3}{" "}
                            phút
                          </div>
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>

                {/* Image-based PDF Detection Notice */}
                {isImageBasedPDF && (
                  <Alert
                    variant="default"
                    className="border-orange-200 bg-orange-50"
                  >
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-orange-800">
                      <div className="space-y-2">
                        <div className="font-medium">
                          PDF chứa hình ảnh được phát hiện
                        </div>
                        <div className="text-sm">
                          File này sẽ cần xử lý OCR để trích xuất văn bản.
                          {aiMode
                            ? " AI + OCR sẽ cho kết quả tốt nhất."
                            : " Khuyến nghị bật AI Mode để có độ chính xác cao hơn."}
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span>⏱️ Thời gian xử lý: 2-5 phút/file</span>
                          <span>
                            📊 Độ chính xác: {aiMode ? "85-95%" : "70-85%"}
                          </span>
                        </div>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Real-time Upload Validator */}
                {useRealTimeValidation && (
                  <RealTimeUploadValidator
                    onFileValidated={handleFileValidated}
                    onFileRejected={handleFileRejected}
                  />
                )}

                {/* Upload Validation Results */}
                {uploadValidation && (
                  <Card
                    className={`border-l-4 ${
                      uploadValidation.fileAnalysis.qualityScore >= 70
                        ? "border-l-green-500 bg-green-50"
                        : uploadValidation.fileAnalysis.qualityScore >= 50
                          ? "border-l-yellow-500 bg-yellow-50"
                          : "border-l-red-500 bg-red-50"
                    }`}
                  >
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="font-medium">
                          Đánh giá chất lượng:{" "}
                          {uploadValidation.fileAnalysis.qualityScore}/100
                        </span>
                      </div>
                      {uploadValidation.warnings.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm font-medium text-orange-600">
                            Cảnh báo:
                          </p>
                          <ul className="text-sm text-orange-700 ml-4 list-disc">
                            {uploadValidation.warnings.map((warning, idx) => (
                              <li key={idx}>{warning}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Regular PDF Notice */}
                {selectedFile &&
                  selectedFile.type === "application/pdf" &&
                  !isImageBasedPDF && (
                    <Alert className="border-green-200 bg-green-50">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800 text-sm">
                        PDF chứa văn bản có thể trích xuất trực tiếp. Xử lý
                        nhanh và độ chính xác cao.
                      </AlertDescription>
                    </Alert>
                  )}
              </div>
            )}

            {/* Upload Progress */}
            {isUploading && (
              <div className="space-y-3">
                {/* Multiple Files Progress Overview */}
                {selectedFiles.length > 1 && (
                  <div className="space-y-2 p-3 bg-gray-50 border rounded-lg">
                    <div className="flex items-center justify-between text-sm font-medium">
                      <span>Tiến độ tổng ({selectedFiles.length} files)</span>
                      <span>
                        {currentFileIndex + 1}/{selectedFiles.length}
                      </span>
                    </div>
                    <Progress
                      value={(currentFileIndex / selectedFiles.length) * 100}
                      className="w-full h-2"
                    />
                    <div className="text-xs text-gray-600">
                      File hiện tại: {selectedFiles[currentFileIndex]?.name}
                    </div>
                  </div>
                )}

                {/* Current File Progress */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>
                      {selectedFiles.length > 1
                        ? `File ${currentFileIndex + 1}: Đang import...`
                        : "Đang import..."}
                    </span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="w-full" />
                </div>

                {/* OCR Progress (only show for image-based PDFs) */}
                {(isImageBasedPDF || ocrStage) && (
                  <div className="space-y-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 text-sm font-medium text-blue-800">
                      <Brain className="w-4 h-4 animate-pulse" />
                      <span>OCR Processing</span>
                    </div>

                    {ocrStage && (
                      <div className="text-xs text-blue-700">{ocrStage}</div>
                    )}

                    {ocrProgress > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span>OCR Progress</span>
                          <span>{ocrProgress}%</span>
                        </div>
                        <Progress value={ocrProgress} className="w-full h-1" />
                      </div>
                    )}
                  </div>
                )}

                {/* Real-time File Status (for multiple files) */}
                {selectedFiles.length > 1 && fileResults.length > 0 && (
                  <div className="space-y-2 p-3 bg-gray-50 border rounded-lg">
                    <div className="text-sm font-medium text-gray-800">
                      Trạng thái files:
                    </div>
                    <div className="grid gap-1 max-h-32 overflow-y-auto">
                      {fileResults.map((fileResult, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between text-xs py-1"
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            {fileResult.status === "processing" &&
                              index === currentFileIndex && (
                                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                              )}
                            {fileResult.status === "success" && (
                              <CheckCircle className="h-3 w-3 text-green-500" />
                            )}
                            {fileResult.status === "failed" && (
                              <XCircle className="h-3 w-3 text-red-500" />
                            )}
                            {fileResult.status === "processing" &&
                              index !== currentFileIndex && (
                                <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                              )}
                            <span
                              className={`truncate ${index === currentFileIndex ? "font-medium" : ""}`}
                              title={fileResult.fileName}
                            >
                              {fileResult.fileName}
                            </span>
                          </div>
                          <div className="text-gray-500">
                            {index < currentFileIndex && "✓"}
                            {index === currentFileIndex && "⏳"}
                            {index > currentFileIndex && "⏸"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Import Results */}
            {importResult && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-2">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    </div>
                    <div className="text-2xl font-bold text-green-600">
                      {importResult.success}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Thành công
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-2">
                      <XCircle className="h-5 w-5 text-red-500" />
                    </div>
                    <div className="text-2xl font-bold text-red-600">
                      {importResult.failed}
                    </div>
                    <div className="text-sm text-muted-foreground">Lỗi</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-2">
                      <AlertTriangle className="h-5 w-5 text-yellow-500" />
                    </div>
                    <div className="text-2xl font-bold text-yellow-600">
                      {importResult.duplicates}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Trùng lặp
                    </div>
                  </div>
                </div>

                {/* OCR Processing Summary */}
                {(isImageBasedPDF || ocrConfidence !== null) && (
                  <Alert className="border-blue-200 bg-blue-50">
                    <Brain className="h-4 w-4 text-blue-600" />
                    <AlertDescription>
                      <div className="space-y-2">
                        <div className="font-medium text-blue-800">
                          Kết quả xử lý OCR
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          {ocrConfidence !== null && (
                            <div className="flex items-center gap-2">
                              <span>Độ tin cậy OCR:</span>
                              <Badge
                                variant={
                                  ocrConfidence > 0.8
                                    ? "default"
                                    : ocrConfidence > 0.6
                                      ? "secondary"
                                      : "destructive"
                                }
                              >
                                {Math.round(ocrConfidence * 100)}%
                              </Badge>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <span>Phương pháp:</span>
                            <Badge variant="outline">
                              {aiMode ? "AI + OCR" : "OCR + Regex"}
                            </Badge>
                          </div>
                        </div>
                        {ocrConfidence !== null && ocrConfidence < 0.7 && (
                          <div className="text-xs text-blue-700 mt-2">
                            💡 Độ tin cậy thấp có thể do chất lượng hình ảnh
                            hoặc font chữ phức tạp. Khuyến nghị kiểm tra lại
                            thông tin đã trích xuất.
                          </div>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {importResult.errors.length > 0 && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <div className="max-h-32 overflow-y-auto space-y-1">
                        {importResult.errors
                          .slice(0, 5)
                          .map((error: any, index: number) => (
                            <div key={index} className="text-sm">
                              {typeof error === "string"
                                ? error
                                : error instanceof Error
                                  ? error.message
                                  : error &&
                                      typeof error === "object" &&
                                      error.message
                                    ? error.message
                                    : JSON.stringify(error, null, 2)}
                            </div>
                          ))}
                        {importResult.errors.length > 5 && (
                          <div className="text-sm font-medium">
                            ...và {importResult.errors.length - 5} lỗi khác
                          </div>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Detailed File Results */}
                {fileResults.length > 1 && (
                  <div className="mt-4 space-y-3">
                    <h4 className="font-medium text-sm">Chi tiết từng file:</h4>
                    <div className="grid gap-2 max-h-48 overflow-y-auto">
                      {fileResults.map((fileResult, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 border rounded-lg"
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            {fileResult.status === "processing" && (
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
                                <span className="text-xs text-blue-600">
                                  Đang xử lý...
                                </span>
                              </div>
                            )}
                            {fileResult.status === "success" && (
                              <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                            )}
                            {fileResult.status === "failed" && (
                              <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                            )}
                            <span
                              className="text-sm truncate"
                              title={fileResult.fileName}
                            >
                              {fileResult.fileName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            {fileResult.status !== "processing" && (
                              <>
                                {(fileResult.success ?? 0) > 0 && (
                                  <Badge
                                    variant="outline"
                                    className="text-green-600 border-green-200"
                                  >
                                    ✓ {fileResult.success ?? 0}
                                  </Badge>
                                )}
                                {(fileResult.failed ?? 0) > 0 && (
                                  <Badge
                                    variant="outline"
                                    className="text-red-600 border-red-200"
                                  >
                                    ✗ {fileResult.failed ?? 0}
                                  </Badge>
                                )}
                                {(fileResult.duplicates ?? 0) > 0 && (
                                  <Badge
                                    variant="outline"
                                    className="text-yellow-600 border-yellow-200"
                                  >
                                    ⚠ {fileResult.duplicates ?? 0}
                                  </Badge>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Template Download */}
            <div className="border-t pt-4">
              <p className="text-sm font-medium mb-3">Download Template Mẫu</p>
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger
                    value="basic"
                    className="flex items-center space-x-2"
                  >
                    <Users className="h-4 w-4" />
                    <span>Thông tin cơ bản</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="profile"
                    className="flex items-center space-x-2"
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>Thông tin phụ</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded">
                    <div>
                      <p className="text-sm font-medium">
                        Template ứng viên cơ bản
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Bao gồm: Họ tên, email, phone, địa chỉ, LinkedIn, CV,
                        nguồn, giới tính, trạng thái, vị trí
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadTemplate}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="profile" className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded">
                    <div>
                      <p className="text-sm font-medium">
                        Template thông tin chi tiết
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Bao gồm: Sinh nhật, mục tiêu, ngành ưa thích, kinh
                        nghiệm, mức lương
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadProfileTemplate}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      <strong>Lưu ý:</strong> File thông tin phụ sẽ được áp dụng
                      cho các ứng viên đã tồn tại trong hệ thống. Nếu email
                      không tồn tại, dòng đó sẽ bị bỏ qua.
                    </AlertDescription>
                  </Alert>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {importResult ? t("common.close") : t("common.cancel")}
            </Button>
            {selectedFile && !isUploading && !importResult && (
              <Button onClick={handleImport}>
                <Upload className="mr-2 h-4 w-4" />
                {t("importCandidates.startImport")}
              </Button>
            )}
            {importResult && (
              <Button onClick={resetDialog}>{t("importCandidates.importAnotherFile")}</Button>
            )}
          </DialogFooter>
        </DialogContent>

        {/* CV Import Preview Dialog */}
        {extractedData && (
          <CVImportPreviewDialog
            isOpen={showPreviewDialog}
            onClose={() => setShowPreviewDialog(false)}
            onConfirm={handlePreviewConfirm}
            extractedData={extractedData}
            originalFileName={selectedFile?.name || "CV"}
            confidenceScore={extractionConfidence}
            extractionMethod="AI Enhanced"
            warnings={extractionWarnings}
            suggestions={[]}
          />
        )}
      </Dialog>

      {/* Profile Overview Dialog - Temporarily disabled */}
      {false && lastImportedCandidateId && showProfileOverview && (
        <div>CandidateProfileOverviewDialog temporarily disabled</div>
      )}
    </>
  );
}
