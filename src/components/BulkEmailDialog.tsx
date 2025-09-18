/**
 * 📧 Bulk Email Dialog Component
 *
 * Component để gửi email hàng loạt cho nhiều ứng viên
 * sử dụng template từ database
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Send,
  Loader2,
  Eye,
  Mail,
  Users,
  CheckCircle2,
  XCircle,
  Clock
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CandidateWithApplication } from "@/types/database";
import { EmailTemplateService } from "@/services/emailTemplateService";
import { RealEmailService } from "@/services/realEmailService";
import { supabase } from "@/integrations/supabase/client";

interface BulkEmailDialogProps {
  candidates: CandidateWithApplication[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}

interface EmailTemplate {
  template_code: string;
  name?: string;
  template_name?: string;
  subject_template: string;
  body_template: string;
  is_active: boolean;
}

interface SendResult {
  candidate: CandidateWithApplication;
  success: boolean;
  message: string;
}

export function BulkEmailDialog({
  candidates,
  open,
  onOpenChange,
  onComplete,
}: BulkEmailDialogProps) {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [subject, setSubject] = useState("");
  const [emailContent, setEmailContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);
  const [sendResults, setSendResults] = useState<SendResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const { toast } = useToast();

  // Load email templates
  useEffect(() => {
    if (open) {
      loadTemplates();
    }
  }, [open]);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("email_templates")
        .select("template_code, name, template_name, subject_template, body_template, is_active")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      console.log("📧 Loaded templates:", data);
      setTemplates(data || []);
    } catch (error) {
      console.error("Error loading templates:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách template",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle template selection
  const handleTemplateSelect = (templateCode: string) => {
    const template = templates.find(t => t.template_code === templateCode);
    if (template) {
      setSelectedTemplate(templateCode);
      setSubject(template.subject_template);
      setEmailContent(template.body_template);
    }
  };

  // Process template variables for each candidate
  const processEmailContent = (content: string, candidate: CandidateWithApplication): string => {
    // Determine candidate title based on gender
    let candidateTitle = "Anh/Chị";
    if (candidate.gender) {
      if (candidate.gender.toLowerCase() === 'nam' || candidate.gender.toLowerCase() === 'male') {
        candidateTitle = "Anh";
      } else if (candidate.gender.toLowerCase() === 'nữ' || candidate.gender.toLowerCase() === 'nu' || candidate.gender.toLowerCase() === 'female') {
        candidateTitle = "Chị";
      }
    }

    const variables: Record<string, string> = {
      candidateName: candidate.full_name,
      candidateTitle: candidateTitle,
      position: candidate.application?.position || "Ứng viên",
      companyName: "CÔNG TY TNHH KIÊN THÀNH TÍN",
      contactPerson: "Hr Team",
      contactPhone: "0919 534 349",
      companyEmail: "nhansu@kienthanhtin.com",
      companyWebsite: "www.kienthanhtin.com"
    };

    let processedContent = content;
    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      // Use replace with global flag and escape special regex characters
      processedContent = processedContent.replace(new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
    });

    return processedContent;
  };

  // Send bulk emails
  const handleSendBulkEmails = async () => {
    if (!selectedTemplate || !subject.trim() || !emailContent.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn template và nhập đầy đủ thông tin",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    setSendProgress(0);
    setSendResults([]);
    setShowResults(false);

    const results: SendResult[] = [];
    const total = candidates.length;

    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];

      try {
        // Process email content with candidate variables
        const processedSubject = processEmailContent(subject, candidate);
        const processedContent = processEmailContent(emailContent, candidate);

        // Send email
        const emailResult = await RealEmailService.sendCandidateNotificationEmail(
          candidate.email,
          candidate.full_name,
          processedSubject,
          processedContent,
          selectedTemplate
        );

        results.push({
          candidate,
          success: emailResult.success,
          message: emailResult.message || (emailResult.success ? "Gửi thành công" : "Gửi thất bại")
        });

        // Log email attempt
        await supabase.from('email_logs').insert({
          recipient_email: candidate.email,
          subject: processedSubject,
          email_body: processedContent,
          status: emailResult.success ? 'SENT_REAL' : 'FAILED',
          sent_at: new Date().toISOString(),
          template_used: selectedTemplate,
          template_variables_complete: true,
          error_message: emailResult.success ? null : emailResult.message
        });

      } catch (error) {
        console.error(`Error sending email to ${candidate.email}:`, error);
        results.push({
          candidate,
          success: false,
          message: error instanceof Error ? error.message : "Lỗi không xác định"
        });
      }

      // Update progress
      setSendProgress(((i + 1) / total) * 100);
      setSendResults([...results]);

      // Delay between emails to avoid rate limiting
      if (i < candidates.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    setIsSending(false);
    setShowResults(true);

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    toast({
      title: "Hoàn thành gửi email hàng loạt",
      description: `✅ Thành công: ${successCount} | ❌ Thất bại: ${failCount}`,
    });

    onComplete();
  };

  const successCount = sendResults.filter(r => r.success).length;
  const failCount = sendResults.filter(r => !r.success).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <span>📧 Gửi Email Hàng Loạt</span>
          </DialogTitle>
          <DialogDescription>
            Gửi email sử dụng template cho {candidates.length} ứng viên đã chọn
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Candidate List Summary */}
          <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded-md">
            <Users className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium">
              {candidates.length} ứng viên được chọn
            </span>
            <Badge variant="outline">
              {candidates.map(c => c.full_name).join(", ").slice(0, 50)}
              {candidates.length > 3 ? "..." : ""}
            </Badge>
          </div>

          {/* Template Selection */}
          <div className="space-y-2">
            <Label htmlFor="template">Template Email *</Label>
            <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn template email" />
              </SelectTrigger>
              <SelectContent>
                {templates.map((template) => (
                  <SelectItem key={template.template_code} value={template.template_code}>
                    {template.name || template.template_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject">Tiêu đề email *</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Nhập tiêu đề email"
            />
          </div>

          {/* Email Content */}
          <div className="space-y-2">
            <Label htmlFor="content">Nội dung email *</Label>
            <Textarea
              id="content"
              value={emailContent}
              onChange={(e) => setEmailContent(e.target.value)}
              placeholder="Nội dung email sẽ được tự động thay thế variables cho từng ứng viên"
              className="min-h-[120px]"
            />
            <div className="text-xs text-muted-foreground">
              Variables có sẵn: {"{candidateName}"}, {"{position}"}, {"{companyName}"}, {"{contactPerson}"}
            </div>
          </div>

          {/* Progress */}
          {isSending && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Đang gửi email...</span>
                <span className="text-sm">{Math.round(sendProgress)}%</span>
              </div>
              <Progress value={sendProgress} />
            </div>
          )}

          {/* Results */}
          {showResults && (
            <div className="space-y-2">
              <Separator />
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Kết quả gửi email</h4>
                <div className="flex space-x-2">
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    ✅ {successCount}
                  </Badge>
                  <Badge variant="destructive">
                    ❌ {failCount}
                  </Badge>
                </div>
              </div>

              <ScrollArea className="h-32 w-full border rounded-md p-2">
                {sendResults.map((result, index) => (
                  <div key={index} className="flex items-center justify-between py-1 text-sm">
                    <span>{result.candidate.full_name}</span>
                    <div className="flex items-center space-x-1">
                      {result.success ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                      <span className={result.success ? "text-green-600" : "text-red-600"}>
                        {result.message}
                      </span>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {showResults ? "Đóng" : "Hủy"}
          </Button>

          {!showResults && (
            <Button
              onClick={handleSendBulkEmails}
              disabled={!selectedTemplate || !subject.trim() || !emailContent.trim() || isSending}
            >
              {isSending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang gửi...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  📧 Gửi {candidates.length} Email
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}