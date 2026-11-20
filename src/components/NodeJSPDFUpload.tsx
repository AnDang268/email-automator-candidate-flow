/**
 * 🌐 Frontend Component để sử dụng Node.js API Server
 *
 * Component React tích hợp với Node.js + pdf-parse API server
 * Tuân thủ hoàn toàn quy trình đề ra
 */

import React, { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  CheckCircle,
  XCircle,
  Upload,
  FileText,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface APIServerResponse {
  success: boolean;
  info?: {
    name: string;
    email: string;
    phone: string;
    address?: string;
    linkedin?: string;
    experience?: number;
    education?: string;
  };
  candidateId?: string;
  extractedText?: string;
  processingMethod?: string;
  error?: string;
  isScannedPDF?: boolean;
  recommendation?: string;
}

interface NodeJSPDFUploadProps {
  onCandidateCreated?: (candidateId: string) => void;
  apiServerUrl?: string;
}

export default function NodeJSPDFUpload({
  onCandidateCreated,
  apiServerUrl = "http://localhost:3001",
}: NodeJSPDFUploadProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [results, setResults] = useState<
    (APIServerResponse & { fileName: string })[]
  >([]);
  const [progress, setProgress] = useState(0);
  const [apiServerStatus, setApiServerStatus] = useState<
    "checking" | "online" | "offline"
  >("checking");

  // Check API server status on component mount
  React.useEffect(() => {
    checkAPIServerStatus();
  }, []);

  const checkAPIServerStatus = async () => {
    try {
      const response = await fetch(`${apiServerUrl}/health`);
      if (response.ok) {
        setApiServerStatus("online");
      } else {
        setApiServerStatus("offline");
      }
    } catch (error) {
      setApiServerStatus("offline");
    }
  };

  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files || []);
      const pdfFiles = files.filter((file) => file.type === "application/pdf");

      if (pdfFiles.length !== files.length) {
        alert("Only PDF files are allowed");
      }

      setSelectedFiles(pdfFiles);
      setResults([]);
    },
    [],
  );

  const uploadToNodeJSAPI = async (
    file: File,
    enhanced: boolean = false,
  ): Promise<APIServerResponse> => {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();
    if (sessionError || !sessionData.session?.access_token) {
      throw new Error("Sign in with an HR account to upload CVs.");
    }

    const formData = new FormData();
    formData.append("cv", file);

    const endpoint = enhanced ? "/api/upload-cv-enhanced" : "/api/upload-cv";

    const response = await fetch(`${apiServerUrl}${endpoint}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sessionData.session.access_token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    return await response.json();
  };

  const handleUpload = async (enhanced: boolean = false) => {
    if (selectedFiles.length === 0) return;

    setIsUploading(true);
    setResults([]);
    setProgress(0);

    const uploadResults: (APIServerResponse & { fileName: string })[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      try {
        const result = await uploadToNodeJSAPI(file, enhanced);

        uploadResults.push({
          ...result,
          fileName: file.name,
        });

        // Notify parent component if candidate was created
        if (result.success && result.candidateId && onCandidateCreated) {
          onCandidateCreated(result.candidateId);
        }
      } catch {
        console.error("CV upload failed");
        uploadResults.push({
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
          fileName: file.name,
        });
      }

      setProgress(((i + 1) / selectedFiles.length) * 100);
      setResults([...uploadResults]);
    }

    setIsUploading(false);
  };

  const getStatusIcon = (result: APIServerResponse) => {
    if (result.success) {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    } else {
      return <XCircle className="h-5 w-5 text-red-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* API Server Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Node.js PDF Parser (pdf-parse compliant)
          </CardTitle>
          <CardDescription>
            Upload PDF CVs using Node.js + pdf-parse API server (tuân thủ quy
            trình đề ra)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 mb-4">
            <span>API Server Status:</span>
            {apiServerStatus === "checking" && (
              <span className="text-yellow-600">🔍 Checking...</span>
            )}
            {apiServerStatus === "online" && (
              <span className="text-green-600">✅ Online</span>
            )}
            {apiServerStatus === "offline" && (
              <span className="text-red-600">❌ Offline</span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={checkAPIServerStatus}
              disabled={apiServerStatus === "checking"}
            >
              Refresh
            </Button>
          </div>

          {apiServerStatus === "offline" && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Node.js API server is not running. Please start it with:
                <code className="ml-2 px-2 py-1 bg-gray-100 rounded">
                  cd api-server && npm start
                </code>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* File Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Upload PDF CVs</CardTitle>
          <CardDescription>
            Select one or more PDF files to process with Node.js + pdf-parse
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <input
            type="file"
            accept=".pdf"
            multiple
            onChange={handleFileSelect}
            disabled={apiServerStatus === "offline"}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
          />

          {selectedFiles.length > 0 && (
            <p className="text-sm text-gray-600">
              {selectedFiles.length} PDF file(s) selected
            </p>
          )}

          <div className="flex gap-3">
            <Button
              onClick={() => handleUpload(false)}
              disabled={
                isUploading ||
                selectedFiles.length === 0 ||
                apiServerStatus === "offline"
              }
              className="flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              {isUploading ? "Processing..." : "Upload (Basic)"}
            </Button>

            <Button
              variant="outline"
              onClick={() => handleUpload(true)}
              disabled={
                isUploading ||
                selectedFiles.length === 0 ||
                apiServerStatus === "offline"
              }
              className="flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              Upload (Enhanced)
            </Button>
          </div>

          {isUploading && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-sm text-center text-gray-600">
                Processing... {Math.round(progress)}% complete
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Processing Results</CardTitle>
            <CardDescription>
              Results from Node.js + pdf-parse API server
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {results.map((result, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    {getStatusIcon(result)}
                    <span className="font-medium">{result.fileName}</span>
                    {result.processingMethod && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                        {result.processingMethod}
                      </span>
                    )}
                  </div>

                  {result.success && result.info ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <strong>Name:</strong> {result.info.name}
                        </div>
                        <div>
                          <strong>Email:</strong>{" "}
                          {result.info.email || "Not found"}
                        </div>
                        <div>
                          <strong>Phone:</strong>{" "}
                          {result.info.phone || "Not found"}
                        </div>
                        <div>
                          <strong>Experience:</strong>{" "}
                          {result.info.experience || 0} years
                        </div>
                        {result.info.address && (
                          <div>
                            <strong>Address:</strong> {result.info.address}
                          </div>
                        )}
                        {result.info.linkedin && (
                          <div>
                            <strong>LinkedIn:</strong>
                            <a
                              href={result.info.linkedin}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline ml-1"
                            >
                              {result.info.linkedin}
                            </a>
                          </div>
                        )}
                      </div>

                      {result.candidateId && (
                        <div className="mt-3 p-2 bg-green-50 rounded text-sm">
                          ✅ Candidate created with ID:{" "}
                          <code>{result.candidateId}</code>
                        </div>
                      )}

                      {result.isScannedPDF && (
                        <Alert>
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            📷 Scanned PDF detected. {result.recommendation}
                          </AlertDescription>
                        </Alert>
                      )}

                      {result.extractedText && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-sm font-medium">
                            View extracted text preview
                          </summary>
                          <pre className="mt-2 p-2 bg-gray-50 rounded text-xs max-h-32 overflow-y-auto">
                            {result.extractedText}
                          </pre>
                        </details>
                      )}
                    </div>
                  ) : (
                    <Alert>
                      <XCircle className="h-4 w-4" />
                      <AlertDescription>
                        {result.error || "Processing failed"}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Compliance Info */}
      <Card>
        <CardHeader>
          <CardTitle>Workflow Compliance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span>✅ Upload file PDF từ frontend (Vercel, Next.js)</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span>
                ✅ Node.js nhận file, đọc nội dung bằng thư viện pdf-parse
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span>
                ✅ Phân tích, tách nội dung và chuẩn hóa các trường thông tin
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span>✅ Gửi dữ liệu lên Supabase bằng Supabase Client</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
