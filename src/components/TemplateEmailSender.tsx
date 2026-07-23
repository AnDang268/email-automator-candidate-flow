/**
 * 📧 Template Email Sender Component
 *
 * Component để gửi email sử dụng template từ database
 * Tích hợp với authentication email system
 */

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmailFormatConverter } from "@/utils/emailFormatConverter";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { EnhancedEmailTemplateService } from "@/services/enhancedEmailTemplateService";
import { authEmailService } from "@/services/authEmailService";

interface EmailTemplate {
  id: string;
  name: string;
  code: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  variables: any[];
  category: string;
  isActive: boolean;
}

export default function TemplateEmailSender() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] =
    useState<EmailTemplate | null>(null);
  const [recipientEmail, setRecipientEmail] = useState("senvangsoft@gmail.com");
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [previewContent, setPreviewContent] = useState<any>(null);
  const [templateService] = useState(new EnhancedEmailTemplateService());

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const result = await templateService.getAllTemplates();
      if (result.success && result.data) {
        setTemplates(result.data);
        console.log("✅ Loaded templates:", result.data.length);
      } else {
        toast.error("Không thể tải templates");
      }
    } catch (error) {
      console.error("Error loading templates:", error);
      toast.error("Lỗi khi tải templates");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTemplateSelect = (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    if (template) {
      setSelectedTemplate(template);

      // Initialize variables với default values
      const initialVariables: Record<string, string> = {};
      if (template.variables && Array.isArray(template.variables)) {
        template.variables.forEach((variable: any) => {
          initialVariables[variable.key] = variable.defaultValue || "";
        });
      }

      // Add common variables
      initialVariables.candidateName = "Nguyễn Văn A";
      initialVariables.candidateEmail = recipientEmail;
      initialVariables.position = "Nhân viên IT";
      initialVariables.companyName = "CÔNG TY TNHH KIÊN THÀNH TÍN";
      initialVariables.currentDate = new Date().toLocaleDateString("vi-VN");
      initialVariables.currentTime = new Date().toLocaleString("vi-VN");

      setVariables(initialVariables);
      generatePreview(template, initialVariables);
    }
  };

  const handleVariableChange = (key: string, value: string) => {
    const newVariables = { ...variables, [key]: value };
    setVariables(newVariables);

    if (selectedTemplate) {
      generatePreview(selectedTemplate, newVariables);
    }
  };

  const generatePreview = (
    template: EmailTemplate,
    vars: Record<string, string>,
  ) => {
    let subject = template.subject;

    // Use EmailFormatConverter to process template content consistently
    const processedTemplate = EmailFormatConverter.processTemplate(
      template.content || template.textContent || "",
    );

    // Replace variables using EmailFormatConverter
    const htmlContent = EmailFormatConverter.renderTemplate(
      template.content || template.textContent || "",
      vars,
      "html",
    );

    const textContent = EmailFormatConverter.renderTemplate(
      template.content || template.textContent || "",
      vars,
      "text",
    );

    // Replace variables in subject
    Object.entries(vars).forEach(([key, value]) => {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, "g");
      subject = subject.replace(regex, value);
    });

    setPreviewContent({
      subject,
      htmlContent,
      textContent,
    });
  };

  const sendEmail = async () => {
    if (!selectedTemplate || !recipientEmail) {
      toast.error("Vui lòng chọn template và nhập email nhận");
      return;
    }

    setIsSending(true);

    try {
      console.log("📧 Sending email with template:", selectedTemplate.code);

      const emailResult = await templateService.sendTemplateEmail({
        templateId: selectedTemplate.id,
        recipients: [recipientEmail],
        variables: variables,
        priority: "high",
      });

      if (emailResult.success) {
        toast.success(`Email đã gửi thành công!`);
        console.log("✅ Email sent:", emailResult.data);
      } else {
        toast.error(`Lỗi gửi email: ${emailResult.error}`);
        console.error("❌ Email failed:", emailResult.error);
      }
    } catch (error) {
      console.error("💥 Exception sending email:", error);
      toast.error("Có lỗi xảy ra khi gửi email");
    } finally {
      setIsSending(false);
    }
  };

  const sendAuthEmail = async (
    type: "activation" | "password_reset" | "forgot_password",
  ) => {
    setIsSending(true);

    try {
      const authService = new authEmailService.constructor();
      let result;

      switch (type) {
        case "activation":
          result = await authService.sendAccountActivationEmail({
            user: {
              id: "test-user-123",
              email: recipientEmail,
              name: variables.candidateName || "Test User",
            },
            type: "activation",
            metadata: {
              ipAddress: "192.168.1.100",
              deviceInfo: "Test Browser",
            },
          });
          break;

        case "password_reset":
          result = await authService.sendPasswordResetEmail({
            user: {
              id: "test-user-123",
              email: recipientEmail,
              name: variables.candidateName || "Test User",
            },
            type: "password_reset",
            metadata: {
              ipAddress: "192.168.1.100",
              deviceInfo: "Test Browser",
            },
          });
          break;

        case "forgot_password":
          result = await authService.sendForgotPasswordEmail({
            user: {
              id: "test-user-123",
              email: recipientEmail,
              name: variables.candidateName || "Test User",
            },
            type: "forgot_password",
            metadata: {
              ipAddress: "192.168.1.100",
              deviceInfo: "Test Browser",
            },
          });
          break;
      }

      if (result && result.success) {
        toast.success(`Email ${type} đã gửi thành công!`);
        console.log("✅ Auth email sent:", result.data);
      } else {
        toast.error(`Lỗi gửi email ${type}: ${result?.error}`);
        console.error("❌ Auth email failed:", result?.error);
      }
    } catch (error) {
      console.error("💥 Exception sending auth email:", error);
      toast.error("Có lỗi xảy ra khi gửi email authentication");
    } finally {
      setIsSending(false);
    }
  };

  const groupedTemplates = templates.reduce(
    (acc, template) => {
      if (!acc[template.category]) {
        acc[template.category] = [];
      }
      acc[template.category].push(template);
      return acc;
    },
    {} as Record<string, EmailTemplate[]>,
  );

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">
          📧 Template Email Sender
        </h1>
        <p className="text-gray-600 mt-2">
          Gửi email sử dụng template từ database
        </p>
      </div>

      <Tabs defaultValue="recruitment" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="recruitment">📋 Recruitment</TabsTrigger>
          <TabsTrigger value="system">🔐 System Auth</TabsTrigger>
          <TabsTrigger value="custom">🎨 Custom</TabsTrigger>
        </TabsList>

        <TabsContent value="recruitment" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recruitment Email Templates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="template-select">Chọn template:</Label>
                <Select onValueChange={handleTemplateSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn template email..." />
                  </SelectTrigger>
                  <SelectContent>
                    {groupedTemplates.recruitment?.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                        <Badge variant="outline" className="ml-2">
                          {template.code}
                        </Badge>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="recipient">📧 Email nhận:</Label>
                <Input
                  id="recipient"
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="senvangsoft@gmail.com"
                />
              </div>

              {selectedTemplate && selectedTemplate.variables && (
                <div className="space-y-3">
                  <Label>📝 Template Variables:</Label>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedTemplate.variables.map((variable: any) => (
                      <div key={variable.key}>
                        <Label htmlFor={variable.key}>{variable.label}:</Label>
                        <Input
                          id={variable.key}
                          value={variables[variable.key] || ""}
                          onChange={(e) =>
                            handleVariableChange(variable.key, e.target.value)
                          }
                          placeholder={variable.label}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  onClick={sendEmail}
                  disabled={isSending || !selectedTemplate}
                  className="flex-1"
                >
                  {isSending ? "📤 Đang gửi..." : "📧 Gửi Email"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>System Authentication Emails</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="auth-recipient">📧 Email nhận:</Label>
                <Input
                  id="auth-recipient"
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="senvangsoft@gmail.com"
                />
              </div>

              <div className="space-y-3">
                <Label>📝 User Variables:</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="candidateName">Tên người dùng:</Label>
                    <Input
                      id="candidateName"
                      value={variables.candidateName || ""}
                      onChange={(e) =>
                        handleVariableChange("candidateName", e.target.value)
                      }
                      placeholder="Nguyễn Văn A"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Button
                  onClick={() => sendAuthEmail("activation")}
                  disabled={isSending}
                  variant="outline"
                >
                  {isSending ? "📤" : "🚀"} Kích hoạt tài khoản
                </Button>
                <Button
                  onClick={() => sendAuthEmail("password_reset")}
                  disabled={isSending}
                  variant="outline"
                >
                  {isSending ? "📤" : "🔒"} Đặt lại mật khẩu
                </Button>
                <Button
                  onClick={() => sendAuthEmail("forgot_password")}
                  disabled={isSending}
                  variant="outline"
                >
                  {isSending ? "📤" : "🔍"} Quên mật khẩu
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="custom">
          <Alert>
            <AlertDescription>
              Custom templates sẽ được thêm trong phiên bản tiếp theo.
            </AlertDescription>
          </Alert>
        </TabsContent>
      </Tabs>

      {previewContent && (
        <Card>
          <CardHeader>
            <CardTitle>👀 Preview Email</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="html">
              <TabsList>
                <TabsTrigger value="html">HTML Preview</TabsTrigger>
                <TabsTrigger value="text">Text Preview</TabsTrigger>
                <TabsTrigger value="subject">Subject</TabsTrigger>
              </TabsList>

              <TabsContent value="html" className="mt-4">
                <div
                  className="border p-4 rounded bg-white max-h-96 overflow-y-auto"
                  dangerouslySetInnerHTML={{
                    __html: previewContent.htmlContent,
                  }}
                />
              </TabsContent>

              <TabsContent value="text" className="mt-4">
                <Textarea
                  value={previewContent.textContent}
                  readOnly
                  className="min-h-32"
                />
              </TabsContent>

              <TabsContent value="subject" className="mt-4">
                <Input value={previewContent.subject} readOnly />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      <Alert>
        <AlertDescription>
          ⚠️ Gmail SMTP hiện tại có lỗi authentication. Email sẽ được gửi qua
          Mock Mode để test UI.
          <br />
          📋 Xem hướng dẫn trong file <code>GMAIL_SETUP_GUIDE.md</code> để cập
          nhật credentials.
        </AlertDescription>
      </Alert>
    </div>
  );
}
