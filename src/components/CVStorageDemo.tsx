/**
 * 📄 CV Storage Demo Component
 *
 * Demo cả 2 trường hợp:
 * 1. External URL (Google Drive, Dropbox)
 * 2. Supabase Storage upload
 */

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { CVViewerDialog } from "./CVViewerDialog";
import {
  cvStorageService,
  type CVStorageMode,
} from "@/services/cvStorageService";
import {
  Upload,
  Link as LinkIcon,
  Eye,
  Cloud,
  ExternalLink,
  FileText,
  Loader2,
} from "lucide-react";

export default function CVStorageDemo() {
  const { toast } = useToast();
  const [storageMode, setStorageMode] = useState<CVStorageMode>("EXTERNAL_URL");
  const [loading, setLoading] = useState(false);

  // External URL mode
  const [externalUrl, setExternalUrl] = useState("");
  const [testCandidateId, setTestCandidateId] = useState("");

  // Supabase Storage mode
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // CV Viewer
  const [viewerOpen, setViewerOpen] = useState(false);
  const [currentCandidateId, setCurrentCandidateId] = useState("");

  const handleModeSwitch = async (mode: CVStorageMode) => {
    setLoading(true);
    try {
      const result = await cvStorageService.setStorageMode(mode);
      if (result.success) {
        setStorageMode(mode);
        toast({
          title: "Chế độ đã thay đổi",
          description: `Chuyển sang ${mode === "EXTERNAL_URL" ? "External URL" : "Supabase Storage"}`,
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      toast({
        title: "Lỗi thay đổi chế độ",
        description: error?.message || "Có lỗi xảy ra",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveExternalUrl = async () => {
    if (!externalUrl || !testCandidateId) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng nhập URL và Candidate ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const result = await cvStorageService.saveCVUrl(
        testCandidateId,
        externalUrl,
      );
      if (result.success) {
        toast({
          title: "Lưu thành công",
          description: "CV URL đã được lưu vào database",
        });
        setExternalUrl("");
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      toast({
        title: "Lỗi lưu URL",
        description: error?.message || "Có lỗi xảy ra",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadToSupabase = async () => {
    if (!selectedFile || !testCandidateId) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng chọn file và nhập Candidate ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const result = await cvStorageService.uploadCV(
        testCandidateId,
        selectedFile,
      );
      if (result.success) {
        toast({
          title: "Upload thành công",
          description: "CV đã được upload lên Supabase Storage",
        });
        setSelectedFile(null);
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      toast({
        title: "Lỗi upload",
        description: error?.message || "Có lỗi xảy ra",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewCV = (candidateId: string) => {
    setCurrentCandidateId(candidateId);
    setViewerOpen(true);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            CV Storage Demo
          </CardTitle>
          <CardDescription>
            Test cả 2 chế độ lưu trữ CV: External URL và Supabase Storage
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Mode Switcher */}
          <div className="flex gap-4 mb-6">
            <Button
              variant={storageMode === "EXTERNAL_URL" ? "default" : "outline"}
              onClick={() => handleModeSwitch("EXTERNAL_URL")}
              disabled={loading}
              className="flex items-center gap-2"
            >
              <LinkIcon className="h-4 w-4" />
              External URL Mode
            </Button>
            <Button
              variant={
                storageMode === "SUPABASE_STORAGE" ? "default" : "outline"
              }
              onClick={() => handleModeSwitch("SUPABASE_STORAGE")}
              disabled={loading}
              className="flex items-center gap-2"
            >
              <Cloud className="h-4 w-4" />
              Supabase Storage Mode
            </Button>
          </div>

          {/* Common Fields */}
          <div className="space-y-4 mb-6">
            <div>
              <Label htmlFor="candidate-id">Test Candidate ID</Label>
              <Input
                id="candidate-id"
                placeholder="Nhập ID của candidate để test"
                value={testCandidateId}
                onChange={(e) => setTestCandidateId(e.target.value)}
              />
            </div>
          </div>

          {/* External URL Mode */}
          {storageMode === "EXTERNAL_URL" && (
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-blue-800 flex items-center gap-2">
                  <LinkIcon className="h-4 w-4" />
                  External URL Mode
                </CardTitle>
                <CardDescription className="text-blue-600">
                  Lưu link CV từ Google Drive, Dropbox, hoặc URL bất kỳ
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="external-url">CV URL</Label>
                  <Input
                    id="external-url"
                    placeholder="https://drive.google.com/file/d/... hoặc https://dropbox.com/..."
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleSaveExternalUrl}
                    disabled={loading}
                    className="flex items-center gap-2"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LinkIcon className="h-4 w-4" />
                    )}
                    Lưu URL
                  </Button>
                  {testCandidateId && (
                    <Button
                      variant="outline"
                      onClick={() => handleViewCV(testCandidateId)}
                      className="flex items-center gap-2"
                    >
                      <Eye className="h-4 w-4" />
                      Xem CV
                    </Button>
                  )}
                </div>

                {/* Sample URLs for testing */}
                <div className="mt-4 p-4 bg-blue-100 rounded-lg">
                  <p className="text-sm font-medium text-blue-800 mb-2">
                    🧪 Sample URLs for testing:
                  </p>
                  <div className="space-y-1 text-xs text-blue-700">
                    <div>
                      <strong>PDF:</strong>{" "}
                      <code className="bg-white px-1 rounded">
                        https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf
                      </code>
                    </div>
                    <div>
                      <strong>Google Drive:</strong> Share CV with "Anyone with
                      link can view"
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Supabase Storage Mode */}
          {storageMode === "SUPABASE_STORAGE" && (
            <Card className="bg-green-50 border-green-200">
              <CardHeader>
                <CardTitle className="text-green-800 flex items-center gap-2">
                  <Cloud className="h-4 w-4" />
                  Supabase Storage Mode
                </CardTitle>
                <CardDescription className="text-green-600">
                  Upload và lưu trữ CV trực tiếp trên Supabase Storage
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="file-upload">Chọn file CV</Label>
                  <Input
                    id="file-upload"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) =>
                      setSelectedFile(e.target.files?.[0] || null)
                    }
                  />
                  {selectedFile && (
                    <p className="text-sm text-green-600 mt-1">
                      ✅ Đã chọn: {selectedFile.name} (
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleUploadToSupabase}
                    disabled={loading}
                    className="flex items-center gap-2"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Upload CV
                  </Button>
                  {testCandidateId && (
                    <Button
                      variant="outline"
                      onClick={() => handleViewCV(testCandidateId)}
                      className="flex items-center gap-2"
                    >
                      <Eye className="h-4 w-4" />
                      Xem CV
                    </Button>
                  )}
                </div>

                <div className="mt-4 p-4 bg-green-100 rounded-lg">
                  <p className="text-sm font-medium text-green-800 mb-2">
                    ✅ Supabase Storage Benefits:
                  </p>
                  <ul className="space-y-1 text-xs text-green-700">
                    <li>• Bảo mật cao với RLS policies</li>
                    <li>• CDN tự động, tốc độ nhanh</li>
                    <li>• Kiểm soát hoàn toàn file</li>
                    <li>• Backup & versioning</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* CV Viewer Dialog */}
      {viewerOpen && currentCandidateId && (
        <CVViewerDialog
          candidateId={currentCandidateId}
          candidateName="Test Candidate"
          open={viewerOpen}
          onOpenChange={setViewerOpen}
        />
      )}
    </div>
  );
}
