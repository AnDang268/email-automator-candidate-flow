/**
 * 🤖 AI Document Processor Component
 *
 * Advanced document processing with AI classification and auto-population
 */

import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Upload,
  FileText,
  Bot,
  Zap,
  CheckCircle,
  AlertTriangle,
  Users,
  Package,
  Brain,
  Wand2,
  Copy,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  aiDocumentService,
  DocumentClassificationResult,
  CandidateExtractionResult,
  AssetExtractionResult,
} from "@/services/aiDocumentService";

interface ProcessingResult {
  classification?: DocumentClassificationResult;
  candidateData?: CandidateExtractionResult;
  assetData?: AssetExtractionResult;
  suggestions?: {
    candidates: { id: string; name: string; similarity: number }[];
    assets: { id: string; name: string; similarity: number }[];
  };
}

interface AIDocumentProcessorProps {
  onCandidateDataExtracted?: (data: CandidateExtractionResult) => void;
  onAssetDataExtracted?: (data: AssetExtractionResult) => void;
  onDocumentClassified?: (classification: DocumentClassificationResult) => void;
}

export const AIDocumentProcessor: React.FC<AIDocumentProcessorProps> = ({
  onCandidateDataExtracted,
  onAssetDataExtracted,
  onDocumentClassified,
}) => {
  const { toast } = useToast();
  const { t } = useTranslation();

  // State
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState("");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentText, setDocumentText] = useState("");
  const [showResultDialog, setShowResultDialog] = useState(false);

  // Handle file selection
  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        setSelectedFile(file);

        // Read file content for text files
        if (file.type === "text/plain" || file.name.endsWith(".txt")) {
          const reader = new FileReader();
          reader.onload = (e) => {
            setDocumentText((e.target?.result as string) || "");
          };
          reader.readAsText(file);
        }

        toast({
          title: "File đã chọn",
          description: `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`,
        });
      }
    },
    [toast],
  );

  // Process document with AI
  const processDocument = useCallback(async () => {
    if (!documentText.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập hoặc tải lên nội dung tài liệu",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsProcessing(true);
      setProgress(0);
      setResult(null);

      // Step 1: Document Classification
      setProcessingStep("Phân loại tài liệu...");
      setProgress(20);

      const classification = await aiDocumentService.classifyDocument(
        documentText,
        selectedFile?.name,
      );

      onDocumentClassified?.(classification);

      // Step 2: Extract specific data based on classification
      setProcessingStep("Trích xuất thông tin...");
      setProgress(50);

      let candidateData: CandidateExtractionResult | undefined;
      let assetData: AssetExtractionResult | undefined;

      if (
        classification.category === "resume" ||
        classification.category === "cover_letter"
      ) {
        candidateData =
          await aiDocumentService.extractCandidateData(documentText);
        onCandidateDataExtracted?.(candidateData);
      }

      if (
        classification.category === "manual" ||
        classification.category === "certificate"
      ) {
        assetData = await aiDocumentService.extractAssetData(documentText);
        onAssetDataExtracted?.(assetData);
      }

      // Step 3: Generate suggestions
      setProcessingStep("Tạo gợi ý liên kết...");
      setProgress(80);

      const suggestions = await aiDocumentService.suggestDocumentLinks(
        classification,
        documentText,
      );

      setProgress(100);
      setProcessingStep("Hoàn thành!");

      const finalResult: ProcessingResult = {
        classification,
        candidateData,
        assetData,
        suggestions,
      };

      setResult(finalResult);
      setShowResultDialog(true);

      toast({
        title: "Xử lý thành công",
        description: `Đã phân loại: ${classification.category} (${(classification.confidence * 100).toFixed(1)}% tin cậy)`,
      });
    } catch (error) {
      console.error("Document processing error:", error);
      toast({
        title: "Lỗi xử lý",
        description:
          error instanceof Error ? error.message : "Không thể xử lý tài liệu",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
      setProcessingStep("");
      setProgress(0);
    }
  }, [
    documentText,
    selectedFile,
    onCandidateDataExtracted,
    onAssetDataExtracted,
    onDocumentClassified,
    toast,
  ]);

  // Copy extracted data to clipboard
  const copyToClipboard = useCallback(
    (data: unknown) => {
      navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      toast({
        title: "Đã sao chép",
        description: "Dữ liệu đã được sao chép vào clipboard",
      });
    },
    [toast],
  );

  // Get category info
  const getCategoryInfo = (category: string) => {
    const categories = {
      resume: {
        label: "Hồ sơ ứng viên",
        icon: "📄",
        color: "bg-blue-100 text-blue-800",
      },
      cover_letter: {
        label: "Thư xin việc",
        icon: "✉️",
        color: "bg-green-100 text-green-800",
      },
      certificate: {
        label: "Chứng chỉ",
        icon: "🏆",
        color: "bg-yellow-100 text-yellow-800",
      },
      contract: {
        label: "Hợp đồng",
        icon: "📜",
        color: "bg-purple-100 text-purple-800",
      },
      invoice: {
        label: "Hóa đơn",
        icon: "🧾",
        color: "bg-red-100 text-red-800",
      },
      manual: {
        label: "Hướng dẫn",
        icon: "📚",
        color: "bg-indigo-100 text-indigo-800",
      },
      other: { label: "Khác", icon: "📁", color: "bg-gray-100 text-gray-800" },
    };
    return categories[category as keyof typeof categories] || categories.other;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-blue-600" />
            🤖 AI Document Processor
          </CardTitle>
          <CardDescription>
            Sử dụng AI để phân loại tài liệu và trích xuất thông tin tự động
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">📄 Tải Tài Liệu</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Upload */}
          <div>
            <Label htmlFor="file-upload">Chọn file tài liệu</Label>
            <Input
              id="file-upload"
              type="file"
              onChange={handleFileSelect}
              accept=".txt,.pdf,.doc,.docx"
              className="mt-1"
            />
            {selectedFile && (
              <div className="mt-2 text-sm text-muted-foreground">
                📎 {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)}{" "}
                KB)
              </div>
            )}
          </div>

          {/* Or Text Input */}
          <div>
            <Label htmlFor="document-text">Hoặc nhập nội dung trực tiếp</Label>
            <Textarea
              id="document-text"
              value={documentText}
              onChange={(e) => setDocumentText(e.target.value)}
              rows={8}
              placeholder="Dán hoặc nhập nội dung tài liệu ở đây..."
              className="mt-1"
            />
          </div>

          {/* Process Button */}
          <div className="flex justify-center">
            <Button
              onClick={processDocument}
              disabled={isProcessing || !documentText.trim()}
              size="lg"
              className="px-8"
            >
              {isProcessing ? (
                <>
                  <Brain className="h-4 w-4 mr-2 animate-pulse" />
                  {t("aiProcessor.processing")}
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4 mr-2" />
                  {t("aiProcessor.processWithAI")}
                </>
              )}
            </Button>
          </div>

          {/* Processing Progress */}
          {isProcessing && (
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">
                {processingStep}
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Results Preview */}
      {result && !showResultDialog && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Kết Quả Xử Lý
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Classification */}
              <div>
                <h4 className="font-medium mb-2">Phân loại tài liệu:</h4>
                <Badge
                  className={
                    getCategoryInfo(result.classification?.category || "other")
                      .color
                  }
                >
                  {
                    getCategoryInfo(result.classification?.category || "other")
                      .icon
                  }{" "}
                  {
                    getCategoryInfo(result.classification?.category || "other")
                      .label
                  }
                  {result.classification && (
                    <span className="ml-2">
                      ({(result.classification.confidence * 100).toFixed(1)}%)
                    </span>
                  )}
                </Badge>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <Button onClick={() => setShowResultDialog(true)}>
                  <FileText className="h-4 w-4 mr-2" />
                  {t("aiProcessor.viewDetails")}
                </Button>
                {result.candidateData && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      onCandidateDataExtracted?.(result.candidateData!)
                    }
                  >
                    <Users className="h-4 w-4 mr-2" />
                    {t("aiProcessor.applyToCandidate")}
                  </Button>
                )}
                {result.assetData && (
                  <Button
                    variant="outline"
                    onClick={() => onAssetDataExtracted?.(result.assetData!)}
                  >
                    <Package className="h-4 w-4 mr-2" />
                    {t("aiProcessor.applyToAsset")}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed Results Dialog */}
      <Dialog open={showResultDialog} onOpenChange={setShowResultDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>🤖 Kết Quả Phân Tích AI</DialogTitle>
            <DialogDescription>
              Chi tiết thông tin được trích xuất từ tài liệu
            </DialogDescription>
          </DialogHeader>

          {result && (
            <Tabs defaultValue="classification" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="classification">Phân loại</TabsTrigger>
                <TabsTrigger value="extraction">Trích xuất</TabsTrigger>
                <TabsTrigger value="suggestions">Gợi ý</TabsTrigger>
                <TabsTrigger value="raw">Dữ liệu thô</TabsTrigger>
              </TabsList>

              {/* Classification Tab */}
              <TabsContent value="classification" className="space-y-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div>
                        <Label>Loại tài liệu:</Label>
                        <div className="mt-1">
                          <Badge
                            className={
                              getCategoryInfo(
                                result.classification?.category || "other",
                              ).color
                            }
                          >
                            {
                              getCategoryInfo(
                                result.classification?.category || "other",
                              ).icon
                            }{" "}
                            {
                              getCategoryInfo(
                                result.classification?.category || "other",
                              ).label
                            }
                          </Badge>
                        </div>
                      </div>

                      <div>
                        <Label>Độ tin cậy:</Label>
                        <div className="mt-1">
                          <Progress
                            value={
                              (result.classification?.confidence || 0) * 100
                            }
                            className="w-full"
                          />
                          <span className="text-sm text-muted-foreground">
                            {(
                              (result.classification?.confidence || 0) * 100
                            ).toFixed(1)}
                            %
                          </span>
                        </div>
                      </div>

                      <div>
                        <Label>Tags được đề xuất:</Label>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {result.classification?.suggestedTags.map((tag) => (
                            <Badge key={tag} variant="outline">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Extraction Tab */}
              <TabsContent value="extraction" className="space-y-4">
                {result.candidateData && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        👤 Thông Tin Ứng Viên
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <strong>Họ tên:</strong>{" "}
                        {result.candidateData.fullName || "-"}
                      </div>
                      <div>
                        <strong>Email:</strong>{" "}
                        {result.candidateData.email || "-"}
                      </div>
                      <div>
                        <strong>Điện thoại:</strong>{" "}
                        {result.candidateData.phone || "-"}
                      </div>
                      <div>
                        <strong>Vị trí:</strong>{" "}
                        {result.candidateData.position || "-"}
                      </div>
                      <div>
                        <strong>Kinh nghiệm:</strong>{" "}
                        {result.candidateData.experience || 0} năm
                      </div>
                      <div>
                        <strong>Học vấn:</strong>{" "}
                        {result.candidateData.education || "-"}
                      </div>
                      <div>
                        <strong>Địa điểm:</strong>{" "}
                        {result.candidateData.location || "-"}
                      </div>
                      <div>
                        <strong>Kỹ năng:</strong>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {result.candidateData.skills?.map((skill) => (
                            <Badge key={skill} variant="outline">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(result.candidateData)}
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        {t("aiProcessor.copy")}
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {result.assetData && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        📦 Thông Tin Tài Sản
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <strong>Tên tài sản:</strong>{" "}
                        {result.assetData.assetName || "-"}
                      </div>
                      <div>
                        <strong>Nhà sản xuất:</strong>{" "}
                        {result.assetData.manufacturer || "-"}
                      </div>
                      <div>
                        <strong>Model:</strong> {result.assetData.model || "-"}
                      </div>
                      <div>
                        <strong>Serial:</strong>{" "}
                        {result.assetData.serialNumber || "-"}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(result.assetData)}
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        {t("aiProcessor.copy")}
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {!result.candidateData && !result.assetData && (
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Không tìm thấy thông tin cụ thể để trích xuất từ loại tài
                      liệu này.
                    </AlertDescription>
                  </Alert>
                )}
              </TabsContent>

              {/* Suggestions Tab */}
              <TabsContent value="suggestions" className="space-y-4">
                {result.suggestions?.candidates &&
                  result.suggestions.candidates.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">
                          👥 Ứng Viên Có Thể Liên Quan
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {result.suggestions.candidates.map((candidate) => (
                            <div
                              key={candidate.id}
                              className="flex justify-between items-center"
                            >
                              <span>{candidate.name}</span>
                              <Badge variant="outline">
                                {(candidate.similarity * 100).toFixed(1)}% khớp
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                {result.suggestions?.assets &&
                  result.suggestions.assets.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">
                          📦 Tài Sản Có Thể Liên Quan
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {result.suggestions.assets.map((asset) => (
                            <div
                              key={asset.id}
                              className="flex justify-between items-center"
                            >
                              <span>{asset.name}</span>
                              <Badge variant="outline">
                                {(asset.similarity * 100).toFixed(1)}% khớp
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                {!result.suggestions?.candidates?.length &&
                  !result.suggestions?.assets?.length && (
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        Không tìm thấy liên kết phù hợp trong hệ thống.
                      </AlertDescription>
                    </Alert>
                  )}
              </TabsContent>

              {/* Raw Data Tab */}
              <TabsContent value="raw" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">📊 Dữ Liệu Thô</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-xs bg-muted p-4 rounded overflow-auto max-h-96">
                      {JSON.stringify(result, null, 2)}
                    </pre>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(result)}
                      className="mt-2"
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      {t("aiProcessor.copyJson")}
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter>
            <Button onClick={() => setShowResultDialog(false)}>{t("common.close")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
