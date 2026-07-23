/**
 * Enhanced PDF Import Modal with Fix Capabilities
 *
 * This component replaces the standard PDF import with enhanced
 * extraction and automatic fixing of common PDF import issues
 */

import React, { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Upload,
  FileText,
} from "lucide-react";
import {
  PDFImportBugFixer,
  PDFImportFixResult,
} from "@/services/pdfImportBugFixer";
import { supabase } from "@/lib/supabase";

interface EnhancedPDFImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCandidateCreated?: (candidateId: string) => void;
  jobId?: string;
}

interface ImportResult {
  file: File;
  success: boolean;
  candidateId?: string;
  fixResult?: PDFImportFixResult;
  error?: string;
}

export default function EnhancedPDFImportModal({
  isOpen,
  onClose,
  onCandidateCreated,
  jobId,
}: EnhancedPDFImportModalProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<ImportResult[]>([]);
  const [progress, setProgress] = useState(0);

  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(event.target.files || []);
      setFiles(selectedFiles);
      setResults([]);
    },
    [],
  );

  const createCandidateFromFixedData = async (
    fixResult: PDFImportFixResult,
    file: File,
  ) => {
    if (!fixResult.success || !fixResult.correctedInfo) {
      throw new Error("Invalid fix result");
    }

    const { corrected } = fixResult.correctedInfo;

    // Create candidate with corrected information
    const { data: candidate, error: candidateError } = await supabase
      .from("candidates")
      .insert({
        full_name: corrected.name,
        email: corrected.email || "",
        phone: corrected.phone || "",
        source: "CV Import (Enhanced)",
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (candidateError) throw candidateError;

    // Create candidate profile
    const { error: profileError } = await supabase
      .from("candidate_profiles")
      .insert({
        candidate_id: candidate.id,
        cv_summary: `CV imported from: ${file.name}`,
        nationality: "Vietnamese",
        job_type: "full_time",
        experience_years: 0,
        created_at: new Date().toISOString(),
      });

    if (profileError) console.warn("Profile creation failed:", profileError);

    // Link to job if provided
    if (jobId) {
      const { error: applicationError } = await supabase
        .from("job_applications")
        .insert({
          job_id: jobId,
          candidate_id: candidate.id,
          status: "pending",
          application_date: new Date().toISOString(),
        });

      if (applicationError)
        console.warn("Application linking failed:", applicationError);
    }

    return candidate.id;
  };

  const handleImport = async () => {
    if (files.length === 0) return;

    setIsProcessing(true);
    setResults([]);
    setProgress(0);

    const importResults: ImportResult[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      console.log(`📄 Processing ${i + 1}/${files.length}: ${file.name}`);

      try {
        // Step 1: Fix PDF extraction issues
        const fixResult = await PDFImportBugFixer.fixPDFImport(file);

        if (!fixResult.success) {
          importResults.push({
            file,
            success: false,
            fixResult,
            error: fixResult.errors?.join(", ") || "PDF processing failed",
          });
        } else {
          // Step 2: Create candidate with fixed data
          const candidateId = await createCandidateFromFixedData(
            fixResult,
            file,
          );

          importResults.push({
            file,
            success: true,
            candidateId,
            fixResult,
          });

          // Notify parent component
          if (onCandidateCreated) {
            onCandidateCreated(candidateId);
          }
        }
      } catch (error) {
        console.error(`❌ Import failed for ${file.name}:`, error);
        importResults.push({
          file,
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }

      setProgress(((i + 1) / files.length) * 100);
      setResults([...importResults]);
    }

    setIsProcessing(false);
  };

  const handleClose = () => {
    setFiles([]);
    setResults([]);
    setProgress(0);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Enhanced PDF Import
          </DialogTitle>
          <DialogDescription>
            Import CV files with automatic fixing of common PDF extraction
            issues
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* File Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Select PDF files:</label>
            <input
              type="file"
              accept=".pdf"
              multiple
              onChange={handleFileSelect}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            {files.length > 0 && (
              <p className="text-sm text-gray-600">
                {files.length} file(s) selected
              </p>
            )}
          </div>

          {/* Import Button */}
          <Button
            onClick={handleImport}
            disabled={isProcessing || files.length === 0}
            className="w-full flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            {isProcessing ? "Processing..." : `Import ${files.length} CV(s)`}
          </Button>

          {/* Progress */}
          {isProcessing && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-sm text-center text-gray-600">
                {Math.round(progress)}% complete
              </p>
            </div>
          )}

          {/* Results */}
          {results.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-medium">Import Results</h3>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {results.map((result, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      {result.success ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      <span className="font-medium text-sm">
                        {result.file.name}
                      </span>
                    </div>

                    {result.success && result.fixResult?.correctedInfo ? (
                      <div className="text-sm space-y-1">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <h5 className="font-medium text-gray-600 mb-1">
                              Original (Fixed)
                            </h5>
                            <div className="bg-red-50 p-2 rounded text-xs space-y-1">
                              <div>
                                <strong>Name:</strong>{" "}
                                {result.fixResult.correctedInfo.original.name}
                              </div>
                              <div>
                                <strong>Email:</strong>{" "}
                                {result.fixResult.correctedInfo.original
                                  .email || "None"}
                              </div>
                              <div>
                                <strong>Phone:</strong>{" "}
                                {result.fixResult.correctedInfo.original
                                  .phone || "None"}
                              </div>
                            </div>
                          </div>
                          <div>
                            <h5 className="font-medium text-green-600 mb-1">
                              Corrected
                            </h5>
                            <div className="bg-green-50 p-2 rounded text-xs space-y-1">
                              <div>
                                <strong>Name:</strong>{" "}
                                {result.fixResult.correctedInfo.corrected.name}
                              </div>
                              <div>
                                <strong>Email:</strong>{" "}
                                {result.fixResult.correctedInfo.corrected
                                  .email || "None"}
                              </div>
                              <div>
                                <strong>Phone:</strong>{" "}
                                {result.fixResult.correctedInfo.corrected
                                  .phone || "None"}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 text-green-600 text-xs">
                          ✅ Candidate created successfully (ID:{" "}
                          {result.candidateId})
                        </div>
                      </div>
                    ) : (
                      <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription className="text-sm">
                          {result.error || "Import failed"}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Help */}
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              This enhanced import automatically fixes common PDF issues like
              corrupted names (e.g., "Filter Flatedecode" instead of actual
              names) and missing contact information.
            </AlertDescription>
          </Alert>
        </div>
      </DialogContent>
    </Dialog>
  );
}
