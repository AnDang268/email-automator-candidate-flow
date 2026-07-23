/**
 * 📝 AI Content Review Dialog
 *
 * Bước review bắt buộc khi AI generate content:
 * - So sánh nội dung gốc vs AI
 * - Highlight changes và improvements
 * - Approve/Reject workflow
 * - Manual edit capability
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  CheckCircle,
  XCircle,
  Edit3,
  Eye,
  AlertTriangle,
  Bot,
  User,
  FileText,
  Mail,
  Zap,
  RotateCcw,
  Save,
} from "lucide-react";
import { GeneratedEmailContent } from "@/services/aiEmailContentGenerator";
import DOMPurify from "dompurify";

export interface ReviewContent {
  original: {
    subject: string;
    content: string;
    isHtml: boolean;
  };
  aiGenerated: GeneratedEmailContent;
  templateVariables: Record<string, string>;
}

export interface ReviewResult {
  approved: boolean;
  finalContent: {
    subject: string;
    content: string;
    isHtml: boolean;
  };
  reviewNotes?: string;
  modifications?: string[];
  reviewedAt: string;
  reviewedBy: string;
}

export interface AIContentReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reviewContent: ReviewContent | null;
  onReviewComplete: (result: ReviewResult) => void;
  reviewerInfo?: {
    name: string;
    role: string;
  };
}

type ReviewStep = "comparison" | "editing" | "final_review";

export default function AIContentReviewDialog({
  open,
  onOpenChange,
  reviewContent,
  onReviewComplete,
  reviewerInfo = { name: "User", role: "HR" },
}: AIContentReviewDialogProps) {
  const [currentStep, setCurrentStep] = useState<ReviewStep>("comparison");
  const [reviewedSubject, setReviewedSubject] = useState("");
  const [reviewedContent, setReviewedContent] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [modifications, setModifications] = useState<string[]>([]);
  const [showDiff, setShowDiff] = useState(true);
  const [confidenceThreshold] = useState(0.8);

  // Initialize content when dialog opens
  useEffect(() => {
    if (open && reviewContent) {
      setReviewedSubject(reviewContent.aiGenerated.subject);
      setReviewedContent(reviewContent.aiGenerated.textBody);
      setCurrentStep("comparison");
      setIsEditMode(false);
      setModifications([]);
      setReviewNotes("");
    }
  }, [open, reviewContent]);

  if (!reviewContent) return null;

  const { original, aiGenerated, templateVariables } = reviewContent;
  const aiConfidence = aiGenerated.metadata.aiConfidence;
  const needsReview = aiConfidence < confidenceThreshold;

  /**
   * Process template variables in content
   */
  const processVariables = (content: string): string => {
    let processed = content;
    Object.entries(templateVariables).forEach(([key, value]) => {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, "g");
      processed = processed.replace(regex, value || `[${key}]`);
    });
    return processed;
  };

  /**
   * Generate content diff highlights
   */
  const generateDiff = () => {
    const originalLines = original.content.split("\n");
    const aiLines = aiGenerated.textBody.split("\n");

    // Simple diff - highlight major changes
    const changes = {
      added: aiLines.filter(
        (line) => !originalLines.some((ol) => ol.trim() === line.trim()),
      ),
      removed: originalLines.filter(
        (line) => !aiLines.some((al) => al.trim() === line.trim()),
      ),
      modified: [],
    };

    return changes;
  };

  const diff = generateDiff();

  /**
   * Handle approval
   */
  const handleApprove = () => {
    const result: ReviewResult = {
      approved: true,
      finalContent: {
        subject: reviewedSubject,
        content: reviewedContent,
        isHtml: original.isHtml,
      },
      reviewNotes,
      modifications: modifications.length > 0 ? modifications : undefined,
      reviewedAt: new Date().toISOString(),
      reviewedBy: `${reviewerInfo.name} (${reviewerInfo.role})`,
    };

    onReviewComplete(result);
    onOpenChange(false);
  };

  /**
   * Handle rejection
   */
  const handleReject = () => {
    const result: ReviewResult = {
      approved: false,
      finalContent: {
        subject: original.subject,
        content: original.content,
        isHtml: original.isHtml,
      },
      reviewNotes,
      reviewedAt: new Date().toISOString(),
      reviewedBy: `${reviewerInfo.name} (${reviewerInfo.role})`,
    };

    onReviewComplete(result);
    onOpenChange(false);
  };

  /**
   * Handle manual editing
   */
  const handleEdit = () => {
    setIsEditMode(true);
    setCurrentStep("editing");
  };

  /**
   * Save manual edits
   */
  const handleSaveEdits = () => {
    setModifications((prev) => [
      ...prev,
      `Manual edit at ${new Date().toLocaleTimeString()}`,
    ]);
    setIsEditMode(false);
    setCurrentStep("final_review");
  };

  /**
   * Reset to AI content
   */
  const handleResetToAI = () => {
    setReviewedSubject(aiGenerated.subject);
    setReviewedContent(aiGenerated.textBody);
    setModifications([]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden w-[95vw]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-purple-600" />
            Review AI Generated Content
            <Badge variant={needsReview ? "destructive" : "secondary"}>
              {needsReview ? "Needs Review" : "High Confidence"}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            AI đã tạo nội dung email với độ tin cậy{" "}
            {(aiConfidence * 100).toFixed(1)}%. Vui lòng review và phê duyệt
            trước khi gửi.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs
            value={currentStep}
            onValueChange={(value) => setCurrentStep(value as ReviewStep)}
          >
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger
                value="comparison"
                className="flex items-center gap-2"
              >
                <Eye className="h-4 w-4" />
                So sánh
              </TabsTrigger>
              <TabsTrigger value="editing" className="flex items-center gap-2">
                <Edit3 className="h-4 w-4" />
                Chỉnh sửa
              </TabsTrigger>
              <TabsTrigger
                value="final_review"
                className="flex items-center gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                Final Review
              </TabsTrigger>
            </TabsList>

            <TabsContent value="comparison" className="mt-4 space-y-4">
              {/* AI Confidence Alert */}
              {needsReview && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Cần review cẩn thận!</strong> AI confidence thấp (
                    {(aiConfidence * 100).toFixed(1)}%). Vui lòng kiểm tra kỹ
                    nội dung trước khi phê duyệt.
                  </AlertDescription>
                </Alert>
              )}

              {/* Comparison View */}
              <div className="grid grid-cols-2 gap-4 h-[500px]">
                {/* Original Content */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4" />
                      Nội dung gốc
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-4">
                        <div>
                          <Label className="text-xs font-medium">
                            Subject:
                          </Label>
                          <div className="p-2 bg-gray-50 rounded text-sm">
                            {processVariables(original.subject)}
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs font-medium">
                            Content:
                          </Label>
                          <div className="p-3 bg-gray-50 rounded text-sm whitespace-pre-wrap">
                            {processVariables(original.content)}
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                {/* AI Generated Content */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Bot className="h-4 w-4 text-purple-600" />
                      AI Generated
                      <Badge variant="outline" className="text-xs">
                        {(aiConfidence * 100).toFixed(1)}% confidence
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-4">
                        <div>
                          <Label className="text-xs font-medium">
                            Subject:
                          </Label>
                          <div className="p-2 bg-purple-50 rounded text-sm">
                            {aiGenerated.subject}
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs font-medium">
                            Content:
                          </Label>
                          <div className="p-3 bg-purple-50 rounded text-sm whitespace-pre-wrap">
                            {aiGenerated.textBody}
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>

              {/* Changes Summary */}
              {showDiff && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm">
                        <Zap className="h-4 w-4" />
                        AI Improvements
                      </span>
                      <Switch
                        checked={showDiff}
                        onCheckedChange={setShowDiff}
                      />
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {diff.added.length > 0 && (
                        <div>
                          <Badge variant="secondary" className="mb-2">
                            Added ({diff.added.length})
                          </Badge>
                          <div className="text-sm space-y-1">
                            {diff.added.slice(0, 3).map((line, i) => (
                              <div
                                key={i}
                                className="p-2 bg-green-50 border-l-2 border-green-500 text-green-800"
                              >
                                + {line.trim()}
                              </div>
                            ))}
                            {diff.added.length > 3 && (
                              <div className="text-xs text-muted-foreground">
                                ... và {diff.added.length - 3} thay đổi khác
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {aiGenerated.suggestions.improvements.length > 0 && (
                        <div>
                          <Badge variant="outline" className="mb-2">
                            AI Suggestions
                          </Badge>
                          <ul className="text-sm space-y-1">
                            {aiGenerated.suggestions.improvements.map(
                              (improvement, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <AlertTriangle className="h-3 w-3 mt-0.5 text-amber-500" />
                                  {improvement}
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="editing" className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Chỉnh sửa nội dung</h3>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleResetToAI}>
                    <RotateCcw className="h-4 w-4 mr-1" />
                    Reset về AI
                  </Button>
                  <Button size="sm" onClick={handleSaveEdits}>
                    <Save className="h-4 w-4 mr-1" />
                    Lưu thay đổi
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-subject">Subject:</Label>
                  <Input
                    id="edit-subject"
                    value={reviewedSubject}
                    onChange={(e) => setReviewedSubject(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="edit-content">Content:</Label>
                  <Textarea
                    id="edit-content"
                    value={reviewedContent}
                    onChange={(e) => setReviewedContent(e.target.value)}
                    rows={20}
                    className="mt-1 font-mono text-sm"
                  />
                </div>

                <div>
                  <Label htmlFor="review-notes">Review Notes (optional):</Label>
                  <Textarea
                    id="review-notes"
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    rows={3}
                    placeholder="Ghi chú về các thay đổi bạn đã thực hiện..."
                    className="mt-1"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="final_review" className="mt-4 space-y-4">
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Final Review:</strong> Vui lòng kiểm tra lần cuối
                  trước khi phê duyệt.
                </AlertDescription>
              </Alert>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Final Content
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label className="font-medium">Subject:</Label>
                      <div className="p-3 bg-blue-50 rounded mt-1">
                        {processVariables(reviewedSubject)}
                      </div>
                    </div>

                    <div>
                      <Label className="font-medium">Content Preview:</Label>
                      <ScrollArea className="h-60 mt-1">
                        <div className="p-3 bg-blue-50 rounded whitespace-pre-wrap text-sm">
                          {processVariables(reviewedContent)}
                        </div>
                      </ScrollArea>
                    </div>

                    {modifications.length > 0 && (
                      <div>
                        <Label className="font-medium">
                          Modifications Made:
                        </Label>
                        <ul className="mt-1 text-sm space-y-1">
                          {modifications.map((mod, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <Edit3 className="h-3 w-3" />
                              {mod}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {reviewNotes && (
                      <div>
                        <Label className="font-medium">Review Notes:</Label>
                        <div className="p-2 bg-gray-50 rounded mt-1 text-sm">
                          {reviewNotes}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <User className="h-4 w-4" />
            Reviewer: {reviewerInfo.name} ({reviewerInfo.role})
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={handleReject}>
              <XCircle className="h-4 w-4 mr-1" />
              Từ chối (dùng gốc)
            </Button>

            {currentStep === "comparison" && (
              <Button variant="secondary" onClick={handleEdit}>
                <Edit3 className="h-4 w-4 mr-1" />
                Chỉnh sửa
              </Button>
            )}

            <Button
              onClick={handleApprove}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              Phê duyệt & Gửi
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
