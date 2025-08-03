import { useState, useCallback, useEffect, useRef } from "react";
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
import { Separator } from "@/components/ui/separator";
import {
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Download,
  Users,
  UserCheck,
  Brain,
  Settings,
  Info,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  ImportExportService,
  ImportResult,
} from "@/services/importExportService";
import { AIConfigDialog } from "./AIConfigDialog";
import { AIConfigService } from "@/services/aiConfigService";
import {
  GeminiAIService,
  GeminiCandidateData,
  GeminiProfileData,
} from "@/services/geminiAIService";
import { CandidateService } from "@/services/candidateService";
import { supabase } from "@/integrations/supabase/client";
import { UnicodeSanitizer } from "@/utils/unicodeSanitizer";

/**
 * SECURITY WARNING FOR DEVELOPERS:
 * This component handles sensitive API keys.
 * NEVER log actual config data to console - always use AIConfigService.getMaskedConfig()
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
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  // FIXED: More conservative AI mode initialization
  const [aiMode, setAiMode] = useState(false); // Start with false, update in useEffect
  const [isAIAvailable, setIsAIAvailable] = useState(false);
  const [aiConfigOpen, setAiConfigOpen] = useState(false);
  const { toast } = useToast();

  // Use ref to track if aiMode change is programmatic (to avoid save loop)
  const isManualChangeRef = useRef(false);
  const isInitializedRef = useRef(false);
  const isSavingRef = useRef(false); // Prevent concurrent saves

  // Check AI availability when dialog opens or AI config changes
  useEffect(() => {
    if (open) {
      const checkAI = () => {
        const available = AIConfigService.isAIAvailable();
        const config = AIConfigService.getConfig();
        const maskedConfig = AIConfigService.getMaskedConfig(); // For secure logging
        setIsAIAvailable(available);

        console.log("🔍 AI Config Check:", {
          available,
          configEnabled: config.enabled,
          currentAiMode: aiMode,
          initialized: isInitializedRef.current,
          maskedConfig, // Hide API key in logs
        });

        // Only update AI mode if this is initialization
        if (!isInitializedRef.current) {
          // Initial load: only enable if both config.enabled AND available
          const shouldUseAI = config.enabled && available;
          console.log("🔄 Initial AI Mode setup:", {
            shouldUseAI,
            available,
            configEnabled: config.enabled,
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
  }, [open, aiMode]); // Include aiMode dependency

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
  const handleAIModeToggle = (checked: boolean) => {
    console.log("👆 User clicked AI toggle:", {
      from: aiMode,
      to: checked,
      timestamp: new Date().toISOString(),
    });

    // Check if trying to enable AI when it's not available
    if (checked && !isAIAvailable) {
      console.log("❌ AI not available, opening config");
      toast({
        title: "AI chưa được cấu hình",
        description: "Vui lòng cấu hình AI trước khi sử dụng.",
        variant: "destructive",
      });
      setAiConfigOpen(true);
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

    // Save config with extensive error handling
    setTimeout(() => {
      try {
        const currentConfig = AIConfigService.getConfig();
        const maskedCurrentConfig = AIConfigService.getMaskedConfig(); // For secure logging
        console.log("💾 Current config before save:", maskedCurrentConfig);

        if (currentConfig.enabled !== checked) {
          const updatedConfig = { ...currentConfig, enabled: checked };
          AIConfigService.saveConfig(updatedConfig);

          // Verify save with masked data
          const maskedVerifyConfig = AIConfigService.getMaskedConfig();
          console.log("✅ Config saved and verified:", maskedVerifyConfig);

          toast({
            title: checked ? "Đã bật AI Mode" : "Đã tắt AI Mode",
            description: checked
              ? "Các file PDF sẽ được xử lý bằng AI"
              : "Các file sẽ được xử lý bằng phương pháp thông thường",
          });
        } else {
          console.log("ℹ️ Config already up to date, no save needed");
        }
      } catch (error) {
        console.error("❌ Failed to save AI config:", error);
        // Revert state on error
        setAiMode(!checked);
        toast({
          title: "Lỗi lưu cấu hình",
          description: "Không thể lưu cấu hình AI",
          variant: "destructive",
        });
      } finally {
        // Reset saving flag
        setTimeout(() => {
          isSavingRef.current = false;
          console.log("🔓 Save operation completed");
        }, 200);
      }
    }, 50); // Small delay to ensure state is updated
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setSelectedFile(file);
      setImportResult(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/json": [".json"],
      "application/pdf": [".pdf"],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: false,
  });

  const handleImport = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      let result: ImportResult;

      if (aiMode && isAIAvailable && selectedFile.type === "application/pdf") {
        // AI PDF processing
        try {
          console.log("🤖 Using AI mode for PDF import");
          toast({
            title: "Đang xử lý với AI",
            description: "Đang trích xuất dữ liệu từ PDF bằng AI...",
          });

          // Use AI service for PDF processing
          const aiResult = await GeminiAIService.processPDFWithAI(selectedFile);

          // Convert AI result to standard import format
          const candidateData = {
            full_name: aiResult.candidates.full_name,
            email: aiResult.candidates.email,
            phone: aiResult.candidates.phone,
            linkedin_url: aiResult.candidates.linkedin_url,
            address: aiResult.candidates.address,
            gender: aiResult.candidates.gender,
            cv_url: null,
            source: "ai_import",
          };

          // Prepare profile data from AI extraction
          const profileData = {
            experience_years: aiResult.candidate_profiles?.experience_years || 0,
            education: aiResult.candidate_profiles?.education || null,
            certs: aiResult.candidate_profiles?.certs || null,
            language_skills: aiResult.candidate_profiles?.language_skills || null,
            salary_expectation_low: aiResult.candidate_profiles?.salary_expectation_low || null,
            salary_expectation_high: aiResult.candidate_profiles?.salary_expectation_high || null,
            career_level: aiResult.candidate_profiles?.career_level || null,
            job_type: aiResult.candidate_profiles?.job_type || "full_time",
            preferred_location: aiResult.candidate_profiles?.preferred_location || null,
            preferred_industries: aiResult.candidate_profiles?.preferred_industries || null,
            career_objectives: aiResult.candidate_profiles?.career_objectives || null,
            birthday: aiResult.candidate_profiles?.birthday || null,
            marital_status: aiResult.candidate_profiles?.marital_status || null,
            nationality: aiResult.candidate_profiles?.nationality || "Vietnamese",
          };

          // Import AI-extracted candidate data with complete workflow
          result = await importAICandidate(candidateData, profileData, aiResult.extractedText);

          toast({
            title: "AI xử lý thành công",
            description: `Đã trích xuất dữ liệu với độ tin cậy ${Math.round(aiResult.ai_confidence * 100)}%`,
          });
        } catch (aiError) {
          console.warn("AI import failed, falling back to standard:", aiError);
          toast({
            title: "AI thất bại, chuyển sang chế độ thường",
            description: "Đang xử lý với phương pháp thông thường...",
            variant: "destructive",
          });

          // Fallback to standard import
          result = await ImportExportService.importCandidates(selectedFile);
        }
      } else {
        // Standard import
        console.log("📄 Using standard mode for import");
        result = await ImportExportService.importCandidates(selectedFile);
      }

      clearInterval(progressInterval);
      setUploadProgress(100);
      setImportResult(result);

      if (result.success > 0) {
        toast({
          title: "Import thành công",
          description: `Đã import ${result.success} ứng viên thành công${aiMode ? " (với AI)" : ""}.`,
        });
        onImportComplete();
      }

      if (result.failed > 0 || result.duplicates > 0) {
        toast({
          title: "Import hoàn tất với lỗi",
          description: `${result.failed} lỗi, ${result.duplicates} trùng lặp.`,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Import error:", error);
      toast({
        title: "Lỗi import",
        description: "Không thể import file. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Helper method to import AI-extracted candidate data with complete workflow
  const importAICandidate = async (
    candidateData: GeminiCandidateData,
    profileData?: GeminiProfileData,
    extractedText?: string,
  ): Promise<ImportResult> => {
    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
      duplicates: 0,
    };

    try {
      // Enhanced duplicate checking for both email AND phone
      let duplicateQuery = `email.eq.${candidateData.email}`;
      if (candidateData.phone && candidateData.phone.trim()) {
        duplicateQuery += `,phone.eq.${candidateData.phone.trim()}`;
      }

      const { data: existingCandidates, error: checkError } = await supabase
        .from("candidates")
        .select("id, full_name, email, phone")
        .or(duplicateQuery);

      if (checkError) {
        throw checkError;
      }

      // Check for duplicates (prioritize email over phone)
      if (existingCandidates && existingCandidates.length > 0) {
        const emailMatch = existingCandidates.find(
          (c) => c.email === candidateData.email,
        );
        const phoneMatch = candidateData.phone ? existingCandidates.find(
          (c) => c.phone === candidateData.phone,
        ) : null;

        if (emailMatch) {
          // Email duplicate - update existing candidate's profile if missing
          const existingId = emailMatch.id;
          
          // Check if profile exists
          const { data: existingProfile } = await supabase
            .from("candidate_profiles")
            .select("candidate_id")
            .eq("candidate_id", existingId)
            .maybeSingle();

          // Create profile if it doesn't exist
          if (!existingProfile && profileData) {
            await createCandidateProfile(existingId, profileData, extractedText);
            console.log("✅ Created missing profile for existing candidate:", existingId);
          }        // Create document record if extractedText is available
        if (extractedText) {
          const sanitizedText = UnicodeSanitizer.sanitizeExtractedText(extractedText);
          await createDocumentRecord(existingId, "AI Import CV", null, sanitizedText);
          console.log("✅ Created document record for existing candidate:", existingId);
        }

          result.duplicates++;
          result.errors.push(
            `Duplicate email: ${candidateData.email} already exists (updated profile/documents)`,
          );
          return result;
        }

        if (phoneMatch) {
          result.duplicates++;
          result.errors.push(
            `Duplicate phone: ${candidateData.phone} already exists`,
          );
          return result;
        }
      }

      // Create new candidate using CandidateService
      const newCandidate = await CandidateService.createCandidate({
        full_name: candidateData.full_name,
        email: candidateData.email,
        phone: candidateData.phone || null,
        linkedin_url: candidateData.linkedin_url || null,
        cv_url: candidateData.cv_url || null,
        source: candidateData.source || "ai_import",
        gender: candidateData.gender || null,
        address: candidateData.address || null,
      });

      // Create candidate profile (always create for AI imports)
      await createCandidateProfile(newCandidate.id, profileData, extractedText);

      // Create document record if we have extracted text
      if (extractedText) {
        const sanitizedText = UnicodeSanitizer.sanitizeExtractedText(extractedText);
        await createDocumentRecord(newCandidate.id, "AI Import CV", null, sanitizedText);
      }

      result.success++;
      console.log("✅ AI candidate imported successfully with complete workflow:", newCandidate.id);
    } catch (error) {
      console.error("AI candidate import failed:", error);
      result.failed++;
      result.errors.push(`Failed to import AI candidate: ${error.message}`);
    }

    return result;
  };

  // Helper to create candidate profile from AI data
  const createCandidateProfile = async (
    candidateId: string,
    profileData?: GeminiProfileData,
    extractedText?: string,
  ) => {
    try {
      const profileInsertData = {
        candidate_id: candidateId,
        experience_years: profileData?.experience_years || 0,
        skills: null, // Will be populated from extracted text analysis
        education: profileData?.education || null,
        certs: profileData?.certs || null,
        language_skills: profileData?.language_skills || null,
        salary_expectation_low: profileData?.salary_expectation_low || null,
        salary_expectation_high: profileData?.salary_expectation_high || null,
        career_level: profileData?.career_level || null,
        job_type: profileData?.job_type || "full_time",
        preferred_location: profileData?.preferred_location || null,
        preferred_industries: profileData?.preferred_industries || null,
        career_objectives: profileData?.career_objectives || null,
        birthday: profileData?.birthday || null,
        marital_status: profileData?.marital_status || null,
        nationality: profileData?.nationality || "Vietnamese",
        cv_summary: extractedText ? UnicodeSanitizer.sanitizeForJSON(extractedText).substring(0, 2000) : null,
        current_position: null, // Not available in GeminiProfileData
        current_company: null, // Not available in GeminiProfileData
        availability_date: null, // Not available in GeminiProfileData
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
        content: UnicodeSanitizer.sanitizeExtractedText(extractedText),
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
            text_preview: UnicodeSanitizer.getSafePreview(extractedText, 200),
          },
          processed_at: new Date().toISOString(),
          content_type: "extracted_text",
          storage_optimization: "ai_extracted_only",
        },
        processing_status: "completed",
        processing_type: "ai_cv_extraction",
        imported_at: new Date().toISOString(),
        processed_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("documents").insert(documentData);

      if (error) {
        console.error("Error creating document record:", error);
        throw error;
      }

      console.log(`✅ Created document record for candidate ${candidateId}, file: ${fileName}`);
    } catch (error) {
      console.error("Error in createDocumentRecord:", error);
      throw error;
    }
  };

  const downloadTemplate = () => {
    const template = `full_name,email,phone,address,linkedin_url,cv_url,source,gender
Nguyễn Văn A,nguyen.van.a@email.com,0901234567,"123 Đường ABC, Quận XYZ, TP.HCM",https://linkedin.com/in/nguyen-van-a,,website,Nam
Trần Thị B,tran.thi.b@email.com,0987654321,"456 Đường DEF, Quận GHI, Hà Nội",https://linkedin.com/in/tran-thi-b,,linkedin,Nữ`;

    const blob = new Blob([template], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "candidate_template.csv";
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
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) resetDialog();
        onOpenChange(open);
      }}
    >
      <DialogContent className="sm:max-w-[600px]">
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
        </DialogHeader>

        <div className="space-y-4">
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
                  <AIConfigDialog
                    open={aiConfigOpen}
                    onOpenChange={setAiConfigOpen}
                    trigger={
                      <Button variant="outline" size="sm">
                        <Settings className="w-4 h-4 mr-1" />
                        Config
                      </Button>
                    }
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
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

              {aiMode && selectedFile?.type === "application/pdf" && (
                <Alert>
                  <Brain className="w-4 h-4" />
                  <AlertDescription className="text-sm">
                    🤖 AI sẽ trích xuất dữ liệu có cấu trúc từ PDF này. Độ chính
                    xác cao hơn nhưng có thể mất phí API.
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
                    📄 Sử dụng phương pháp regex để trích xuất dữ liệu. Miễn phí
                    nhưng độ chính xác thấp hơn.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          <Separator />
          {/* File Upload Area */}
          {!selectedFile && !importResult && (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary/50"
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium mb-2">
                {isDragActive
                  ? "Thả file ở đây..."
                  : "Kéo thả file hoặc click để chọn"}
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                Hỗ trợ: CSV, Excel (.xlsx/.xls), JSON, PDF (tối đa 10MB)
              </p>
              <p className="text-xs text-orange-600 mb-2">
                💡 Muốn import nhiều file cùng lúc? Sử dụng "Import Batch" (tối
                đa 10 files)
              </p>
              <Button variant="outline" type="button">
                <FileText className="mr-2 h-4 w-4" />
                Chọn file
              </Button>
            </div>
          )}

          {/* Selected File */}
          {selectedFile && !isUploading && !importResult && (
            <Alert>
              <FileText className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span>File đã chọn: {selectedFile.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedFile(null)}
                  >
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Upload Progress */}
          {isUploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Đang import...</span>
                <span>{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="w-full" />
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
                  <div className="text-sm text-muted-foreground">Trùng lặp</div>
                </div>
              </div>

              {importResult.errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {importResult.errors.slice(0, 5).map((error, index) => (
                        <div key={index} className="text-sm">
                          {error}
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
                      nguồn, giới tính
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
                      Bao gồm: Sinh nhật, mục tiêu, ngành ưa thích, kinh nghiệm,
                      mức lương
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
                    cho các ứng viên đã tồn tại trong hệ thống. Nếu email không
                    tồn tại, dòng đó sẽ bị bỏ qua.
                  </AlertDescription>
                </Alert>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {importResult ? "Đóng" : "Hủy"}
          </Button>
          {selectedFile && !isUploading && !importResult && (
            <Button onClick={handleImport}>
              <Upload className="mr-2 h-4 w-4" />
              Bắt đầu Import
            </Button>
          )}
          {importResult && (
            <Button onClick={resetDialog}>Import file khác</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
