/**
 * 🚨 Import Error Recovery Demo
 *
 * Demo component to showcase comprehensive error handling capabilities
 * Shows different error scenarios and recovery mechanisms
 */

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  Upload,
  FileText,
  AlertCircle,
  Loader2,
} from "lucide-react";

import {
  EnhancedImportManager,
  EnhancedImportResult,
  ImportProgress,
  ImportOptions,
} from "@/services/enhancedImportManager";
import {
  ImportErrorRecoveryService,
  ImportError,
} from "@/services/importErrorRecoveryService";
import { useToast } from "@/hooks/use-toast";

interface ErrorDemoScenario {
  id: string;
  name: string;
  description: string;
  errorType:
    | "auth"
    | "network"
    | "validation"
    | "ai"
    | "database"
    | "processing";
  recoverable: boolean;
  expectedOutcome: string;
}

const ERROR_SCENARIOS: ErrorDemoScenario[] = [
  {
    id: "auth_expired",
    name: "JWT Token Expired",
    description: "Simulate expired authentication token during import",
    errorType: "auth",
    recoverable: true,
    expectedOutcome: "Auto-refresh token and retry",
  },
  {
    id: "network_timeout",
    name: "Network Timeout",
    description: "Simulate network connectivity issues",
    errorType: "network",
    recoverable: true,
    expectedOutcome: "Retry with exponential backoff",
  },
  {
    id: "invalid_data",
    name: "Data Validation Error",
    description: "File contains invalid or malformed data",
    errorType: "validation",
    recoverable: false,
    expectedOutcome: "Show user-friendly error message",
  },
  {
    id: "ai_quota_exceeded",
    name: "AI API Quota Exceeded",
    description: "AI service rate limit reached",
    errorType: "ai",
    recoverable: true,
    expectedOutcome: "Fallback to regex extraction",
  },
  {
    id: "duplicate_record",
    name: "Database Constraint Violation",
    description: "Attempt to insert duplicate email",
    errorType: "database",
    recoverable: true,
    expectedOutcome: "Skip duplicate and continue",
  },
  {
    id: "corrupted_file",
    name: "File Processing Error",
    description: "Corrupted or unreadable file",
    errorType: "processing",
    recoverable: false,
    expectedOutcome: "Show file-specific error",
  },
];

export default function ImportErrorRecoveryDemo() {
  const { toast } = useToast();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<EnhancedImportResult | null>(
    null,
  );
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [activeScenario, setActiveScenario] = useState<string | null>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setSelectedFiles(Array.from(event.target.files));
      setImportResult(null);
      setErrors([]);
    }
  };

  const simulateError = async (scenario: ErrorDemoScenario) => {
    setActiveScenario(scenario.id);
    setErrors([]);

    // Create mock error
    const mockError = new Error(
      `Simulated ${scenario.name}: ${scenario.description}`,
    );
    (mockError as any).code =
      scenario.errorType === "auth"
        ? "401"
        : scenario.errorType === "network"
          ? "NETWORK_ERROR"
          : scenario.errorType === "ai"
            ? "429"
            : "GENERIC_ERROR";

    // Analyze error
    const importError = ImportErrorRecoveryService.analyzeError(
      mockError,
      `demo_${scenario.id}`,
    );
    setErrors([importError]);

    // Attempt recovery
    try {
      const recovery =
        await ImportErrorRecoveryService.attemptRecovery(importError);

      toast({
        title: "Error Recovery Demo",
        description: `${scenario.name}: ${recovery.recovered ? "Recovery successful" : "Recovery failed"}`,
        variant: recovery.recovered ? "default" : "destructive",
      });

      // Update error with recovery info
      const updatedError = {
        ...importError,
        recoveryAttempted: true,
        recoverySuccessful: recovery.recovered,
        recoveryAction: recovery.fallbackAction || recovery.userAction,
      };

      setErrors([updatedError as ImportError]);
    } catch (error) {
      console.error("Recovery demo failed:", error);
    }
  };

  const startEnhancedImport = async () => {
    if (selectedFiles.length === 0) {
      toast({
        title: "No files selected",
        description: "Please select one or more files to import",
        variant: "destructive",
      });
      return;
    }

    setIsImporting(true);
    setImportResult(null);
    setErrors([]);
    setProgress(null);

    const options: Partial<ImportOptions> = {
      useAI: true,
      allowPartialSuccess: true,
      continueOnError: true,
      maxRetries: 3,
      batchSize: 5,
      onProgress: (progress) => {
        setProgress(progress);
      },
      onError: (error) => {
        setErrors((prev) => [...prev, error]);
      },
    };

    try {
      const result = await EnhancedImportManager.importFiles(
        selectedFiles,
        options,
      );
      setImportResult(result);

      toast({
        title: "Enhanced import completed",
        description: `Status: ${result.summary.overallStatus}`,
        variant: result.success ? "default" : "destructive",
      });
    } catch (error) {
      const importError = ImportErrorRecoveryService.analyzeError(
        error,
        "enhanced_import_demo",
      );
      setErrors((prev) => [...prev, importError]);

      toast({
        title: "Import failed",
        description: importError.userMessage,
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
      setProgress(null);
    }
  };

  const getErrorBadgeVariant = (errorType: string) => {
    switch (errorType) {
      case "auth":
        return "destructive";
      case "network":
        return "secondary";
      case "validation":
        return "destructive";
      case "ai":
        return "default";
      case "database":
        return "secondary";
      case "processing":
        return "destructive";
      default:
        return "outline";
    }
  };

  const getErrorIcon = (errorType: string, recoverable: boolean) => {
    if (recoverable) {
      return <RefreshCw className="w-4 h-4 text-blue-500" />;
    }
    return <XCircle className="w-4 h-4 text-red-500" />;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">
          🚨 Import Error Recovery Demo
        </h1>
        <p className="text-muted-foreground">
          Comprehensive error handling and recovery system for import operations
        </p>
      </div>

      <Tabs defaultValue="live-import" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="live-import">Live Import Demo</TabsTrigger>
          <TabsTrigger value="error-scenarios">Error Scenarios</TabsTrigger>
        </TabsList>

        <TabsContent value="live-import" className="space-y-6">
          {/* File Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Enhanced Import with Error Recovery
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <FileText className="w-8 h-8 mb-4 text-gray-500" />
                    <p className="mb-2 text-sm text-gray-500">
                      <span className="font-semibold">Click to upload</span> or
                      drag and drop
                    </p>
                    <p className="text-xs text-gray-500">
                      CSV, Excel, PDF, Word, Images
                    </p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    multiple
                    accept=".csv,.xlsx,.xls,.pdf,.docx,.doc,.jpg,.jpeg,.png"
                    onChange={handleFileSelect}
                  />
                </label>
              </div>

              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="font-medium">
                    Selected Files ({selectedFiles.length}):
                  </p>
                  {selectedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-gray-50 rounded"
                    >
                      <span className="text-sm">{file.name}</span>
                      <Badge variant="outline">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

              <Button
                onClick={startEnhancedImport}
                disabled={isImporting || selectedFiles.length === 0}
                className="w-full"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Importing with Recovery...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Start Enhanced Import
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Progress */}
          {progress && (
            <Card>
              <CardHeader>
                <CardTitle>Import Progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Overall Progress</span>
                    <span>{progress.overallProgress}%</span>
                  </div>
                  <Progress value={progress.overallProgress} />
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <strong>Current File:</strong> {progress.currentFile}
                  </div>
                  <div>
                    <strong>Stage:</strong> {progress.stage}
                  </div>
                  <div>
                    <strong>File:</strong> {progress.fileIndex + 1}/
                    {progress.totalFiles}
                  </div>
                  <div>
                    <strong>Message:</strong> {progress.message}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Import Results */}
          {importResult && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {importResult.success ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500" />
                  )}
                  Import Results
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {importResult.successfulFiles}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Successful Files
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">
                      {importResult.failedFiles}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Failed Files
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {importResult.successfulRecords}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Records Imported
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-600">
                      {importResult.processingTime}ms
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Processing Time
                    </div>
                  </div>
                </div>

                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Status:</strong>{" "}
                    {importResult.summary.overallStatus}
                    <br />
                    <strong>Recommendation:</strong>{" "}
                    {importResult.summary.recommendation}
                  </AlertDescription>
                </Alert>

                {importResult.warnings.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-medium text-yellow-600">Warnings:</p>
                    {importResult.warnings.map((warning, index) => (
                      <div
                        key={index}
                        className="text-sm text-yellow-700 bg-yellow-50 p-2 rounded"
                      >
                        {warning}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="error-scenarios" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Error Recovery Scenarios</CardTitle>
              <p className="text-muted-foreground">
                Test different error types and see how the recovery system
                handles them
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4">
                {ERROR_SCENARIOS.map((scenario) => (
                  <div
                    key={scenario.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors hover:bg-gray-50 ${
                      activeScenario === scenario.id
                        ? "border-blue-500 bg-blue-50"
                        : ""
                    }`}
                    onClick={() => simulateError(scenario)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getErrorIcon(
                            scenario.errorType,
                            scenario.recoverable,
                          )}
                          <h3 className="font-medium">{scenario.name}</h3>
                          <Badge
                            variant={getErrorBadgeVariant(scenario.errorType)}
                          >
                            {scenario.errorType}
                          </Badge>
                          {scenario.recoverable && (
                            <Badge variant="outline" className="text-green-600">
                              Recoverable
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {scenario.description}
                        </p>
                        <p className="text-sm text-blue-600">
                          <strong>Expected:</strong> {scenario.expectedOutcome}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Error Analysis Results */}
          {errors.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Error Analysis & Recovery</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {errors.map((error, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Badge variant={getErrorBadgeVariant(error.type)}>
                          {error.type}
                        </Badge>
                        <span className="font-medium">{error.message}</span>
                      </div>
                      {error.recoverable ? (
                        <Badge variant="outline" className="text-green-600">
                          Recoverable
                        </Badge>
                      ) : (
                        <Badge variant="destructive">Not Recoverable</Badge>
                      )}
                    </div>

                    <div className="space-y-2 text-sm">
                      <div>
                        <strong>User Message:</strong> {error.userMessage}
                      </div>
                      {error.context && (
                        <div>
                          <strong>Context:</strong> {error.context}
                        </div>
                      )}
                      {(error as any).recoveryAttempted && (
                        <div className="mt-3 p-3 bg-gray-50 rounded">
                          <div className="flex items-center gap-2 mb-2">
                            {(error as any).recoverySuccessful ? (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500" />
                            )}
                            <strong>
                              Recovery{" "}
                              {(error as any).recoverySuccessful
                                ? "Successful"
                                : "Failed"}
                            </strong>
                          </div>
                          {(error as any).recoveryAction && (
                            <div>
                              <strong>Action:</strong>{" "}
                              {(error as any).recoveryAction}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
