/**
 * 🎯 Smart Email Composer
 * 
 * Component thông minh để soạn và gửi email với:
 * - Sử dụng template có sẵn
 * - AI content generation từ share links
 * - Config bật/tắt gửi qua n8n flow hoặc frontend Supabase
 * - Preview và scheduling
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  Send, 
  Loader2, 
  Eye, 
  Calendar, 
  Bot, 
  Link, 
  Settings,
  CheckCircle,
  AlertCircle,
  Mail,
  Zap,
  Clock
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { aiEmailContentGenerator, EmailGenerationContext } from '@/services/aiEmailContentGenerator';
import { enhancedEmailTemplateService } from '@/services/enhancedEmailTemplateService';
import { getEmailTemplateContent, getEmailTemplateHTML, getEmailSubjectTemplate } from '@/utils/emailTemplateContent';

export interface EmailComposerConfig {
  useN8nFlow: boolean;
  n8nWebhookUrl?: string;
  useSupabaseEmail: boolean;
  allowScheduling: boolean;
  enableAIGeneration: boolean;
  maxRecipients: number;
}

export interface SmartEmailComposerProps {
  initialTemplate?: string;
  initialRecipients?: string[];
  onEmailSent?: (result: Record<string, unknown>) => void;
  config?: Partial<EmailComposerConfig>;
}

interface TemplateVariable {
  key: string;
  label: string;
  required: boolean;
  type: 'text' | 'date' | 'email' | 'url' | 'number';
  defaultValue?: string;
}

const DEFAULT_CONFIG: EmailComposerConfig = {
  useN8nFlow: false,
  useSupabaseEmail: true,
  allowScheduling: true,
  enableAIGeneration: true,
  maxRecipients: 50
};

const TEMPLATE_OPTIONS = [
  { value: 'TEMPLATE_INTERVIEW_INVITATION', label: 'Thư mời phỏng vấn', category: 'recruitment' },
  { value: 'TEMPLATE_JOB_OFFER', label: 'Thư mời nhận việc', category: 'recruitment' },
  { value: 'TEMPLATE_POLITE_REJECTION', label: 'Thư từ chối lịch sự', category: 'recruitment' },
  { value: 'TEMPLATE_USER_ACTIVATION', label: 'Kích hoạt tài khoản', category: 'system' },
  { value: 'TEMPLATE_PASSWORD_RESET', label: 'Đặt lại mật khẩu', category: 'system' },
];

export default function SmartEmailComposer({ 
  initialTemplate, 
  initialRecipients = [], 
  onEmailSent,
  config: propsConfig = {}
}: SmartEmailComposerProps) {
  // Configuration
  const config = { ...DEFAULT_CONFIG, ...propsConfig };
  
  // State
  const [selectedTemplate, setSelectedTemplate] = useState<string>(initialTemplate || '');
  const [templateVariables, setTemplateVariables] = useState<Record<string, string>>({});
  const [recipients, setRecipients] = useState<string[]>(initialRecipients);
  const [recipientInput, setRecipientInput] = useState('');
  
  // AI Generation
  const [aiShareLinks, setAiShareLinks] = useState<string[]>([]);
  const [aiLinkInput, setAiLinkInput] = useState('');
  const [aiCustomPrompt, setAiCustomPrompt] = useState('');
  const [aiTone, setAiTone] = useState<'formal' | 'friendly' | 'professional' | 'casual'>('professional');
  const [aiLanguage, setAiLanguage] = useState<'vi' | 'en'>('vi');
  
  // Email Content
  const [emailSubject, setEmailSubject] = useState('');
  const [emailContent, setEmailContent] = useState('');
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  
  // UI States
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  
  // Validation
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const { toast } = useToast();

  // Load template on selection
  useEffect(() => {
    if (selectedTemplate) {
      loadTemplate(selectedTemplate);
    }
  }, [selectedTemplate, loadTemplate]);

  // Initialize with default company values
  useEffect(() => {
    setTemplateVariables(prev => ({
      ...prev,
      companyName: 'CÔNG TY TNHH KIÊN THÀNH TÍN',
      companyEmail: 'nhansu@kienthanhtin.com',
      companyWebsite: 'www.kienthanhtin.com',
      contactPhone: '0919 534 349',
      contactPerson: 'Chị Ngọc'
    }));
  }, []);

  /**
   * Load template content and variables
   */
  const loadTemplate = useCallback((templateCode: string) => {
    try {
      // Get template content from existing utils
      const textContent = getEmailTemplateContent(templateCode);
      const htmlContent = getEmailTemplateHTML(templateCode);
      const subject = getEmailSubjectTemplate(templateCode);
      
      if (textContent) {
        setEmailSubject(subject);
        setEmailContent(isHtmlMode ? htmlContent : textContent);
        
        // Extract variables from template
        const variableMatches = textContent.match(/\{\{(\w+)\}\}/g) || [];
        const variables = variableMatches.map(match => match.replace(/[{}]/g, ''));
        const uniqueVariables = [...new Set(variables)];
        
        // Set up variable inputs
        const newVariables: Record<string, string> = {};
        uniqueVariables.forEach(variable => {
          newVariables[variable] = templateVariables[variable] || '';
        });
        
        setTemplateVariables(prev => ({ ...prev, ...newVariables }));
      }
    } catch (error) {
      toast({
        title: "Lỗi tải template",
        description: "Không thể tải template đã chọn",
        variant: "destructive",
      });
    }
  }, [isHtmlMode]);

  /**
   * Add recipient
   */
  const addRecipient = () => {
    const email = recipientInput.trim();
    if (email && !recipients.includes(email)) {
      if (recipients.length >= config.maxRecipients) {
        toast({
          title: "Đã đạt giới hạn",
          description: `Chỉ được gửi tối đa ${config.maxRecipients} người nhận`,
          variant: "destructive",
        });
        return;
      }
      
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast({
          title: "Email không hợp lệ",
          description: "Vui lòng nhập địa chỉ email hợp lệ",
          variant: "destructive",
        });
        return;
      }
      
      setRecipients([...recipients, email]);
      setRecipientInput('');
    }
  };

  /**
   * Remove recipient
   */
  const removeRecipient = (email: string) => {
    setRecipients(recipients.filter(r => r !== email));
  };

  /**
   * Add AI share link
   */
  const addAiShareLink = () => {
    const link = aiLinkInput.trim();
    if (link && !aiShareLinks.includes(link)) {
      if (link.includes('chatgpt.com') || link.includes('docs.google.com') || link.includes('notion.so')) {
        setAiShareLinks([...aiShareLinks, link]);
        setAiLinkInput('');
      } else {
        toast({
          title: "Link không được hỗ trợ",
          description: "Hiện tại chỉ hỗ trợ ChatGPT, Google Docs, và Notion",
          variant: "destructive",
        });
      }
    }
  };

  /**
   * Remove AI share link
   */
  const removeAiShareLink = (link: string) => {
    setAiShareLinks(aiShareLinks.filter(l => l !== link));
  };

  /**
   * Generate AI content
   */
  const generateAIContent = async () => {
    if (!config.enableAIGeneration) {
      toast({
        title: "AI Generation không khả dụng",
        description: "Tính năng này đã bị tắt trong cấu hình",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(0);

    try {
      const generationContext: EmailGenerationContext = {
        shareLinks: aiShareLinks,
        customContext: aiCustomPrompt,
        candidateInfo: {
          name: templateVariables.candidateName || '',
          position: templateVariables.position || '',
          email: recipients[0] || '',
        },
        companyInfo: {
          name: templateVariables.companyName || 'CÔNG TY TNHH KIÊN THÀNH TÍN',
          position: templateVariables.position || '',
          contactInfo: {
            email: templateVariables.companyEmail,
            phone: templateVariables.contactPhone,
            website: templateVariables.companyWebsite,
          }
        },
        emailType: selectedTemplate.includes('INTERVIEW') ? 'interview' : 
                   selectedTemplate.includes('OFFER') ? 'offer' : 
                   selectedTemplate.includes('REJECTION') ? 'rejection' : 'custom',
        tone: aiTone,
        language: aiLanguage,
        length: 'medium'
      };

      // Simulate progress
      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => Math.min(prev + 10, 90));
      }, 300);

      const result = await aiEmailContentGenerator.generateEmailContent(generationContext);
      
      clearInterval(progressInterval);
      setGenerationProgress(100);

      if (result.success && result.data) {
        const generated = result.data;
        
        setEmailSubject(generated.subject);
        setEmailContent(isHtmlMode ? generated.htmlBody : generated.textBody);
        
        // Update variables with AI suggestions
        setTemplateVariables(prev => ({
          ...prev,
          ...generated.suggestedVariables
        }));

        toast({
          title: "Tạo nội dung thành công!",
          description: `Đã tạo email với độ tin cậy ${(generated.metadata.aiConfidence * 100).toFixed(1)}%`,
        });
      } else {
        throw new Error(result.error || 'Unknown error');
      }
    } catch (error) {
      toast({
        title: "Lỗi tạo nội dung AI",
        description: error instanceof Error ? error.message : 'Có lỗi xảy ra',
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
    }
  };

  /**
   * Process template with variables
   */
  const processTemplateContent = (content: string): string => {
    let processed = content;
    
    Object.entries(templateVariables).forEach(([key, value]) => {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      processed = processed.replace(regex, value || '');
    });
    
    return processed;
  };

  /**
   * Validate form
   */
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!emailSubject.trim()) {
      newErrors.subject = 'Chủ đề email là bắt buộc';
    }
    
    if (!emailContent.trim()) {
      newErrors.content = 'Nội dung email là bắt buộc';
    }
    
    if (recipients.length === 0) {
      newErrors.recipients = 'Phải có ít nhất một người nhận';
    }
    
    if (isScheduled) {
      if (!scheduledDate) newErrors.scheduledDate = 'Ngày gửi là bắt buộc';
      if (!scheduledTime) newErrors.scheduledTime = 'Giờ gửi là bắt buộc';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Send email
   */
  const sendEmail = async () => {
    if (!validateForm()) {
      toast({
        title: "Thông tin chưa đầy đủ",
        description: "Vui lòng kiểm tra lại các trường bắt buộc",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);

    try {
      const processedSubject = processTemplateContent(emailSubject);
      const processedContent = processTemplateContent(emailContent);
      
      let result;

      if (config.useN8nFlow && config.n8nWebhookUrl) {
        // Send via n8n webhook
        result = await sendViaN8n(processedSubject, processedContent);
      } else if (config.useSupabaseEmail) {
        // Send via Supabase/direct email
        result = await sendViaSupabase(processedSubject, processedContent);
      } else {
        throw new Error('Không có phương thức gửi email nào được cấu hình');
      }

      toast({
        title: "Gửi email thành công!",
        description: `Đã gửi đến ${recipients.length} người nhận`,
      });

      onEmailSent?.(result);
      
      // Reset form
      setRecipients([]);
      setEmailSubject('');
      setEmailContent('');
      setTemplateVariables({});
      
    } catch (error) {
      toast({
        title: "Lỗi gửi email",
        description: error instanceof Error ? error.message : 'Có lỗi xảy ra',
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  /**
   * Send via n8n webhook
   */
  const sendViaN8n = async (subject: string, content: string) => {
    if (!config.n8nWebhookUrl) {
      throw new Error('N8n webhook URL chưa được cấu hình');
    }

    const payload = {
      template: selectedTemplate,
      subject: subject,
      content: content,
      recipients: recipients,
      variables: templateVariables,
      scheduled: isScheduled ? `${scheduledDate} ${scheduledTime}` : null,
      source: 'smart_composer'
    };

    const response = await fetch(config.n8nWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`N8n webhook failed: ${response.statusText}`);
    }

    return await response.json();
  };

  /**
   * Send via Supabase
   */
  const sendViaSupabase = async (subject: string, content: string) => {
    // Implementation would use EmailConfigService to send emails
    // For now, this is a placeholder
    const emailRequest = {
      templateId: selectedTemplate,
      variables: templateVariables,
      recipients: recipients,
      scheduledAt: isScheduled ? `${scheduledDate}T${scheduledTime}:00.000Z` : undefined,
      priority: 'normal' as const
    };

    return await enhancedEmailTemplateService.sendTemplateEmail(emailRequest);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Smart Email Composer
            <Badge variant={config.useN8nFlow ? "default" : "secondary"}>
              {config.useN8nFlow ? 'N8n Flow' : 'Direct Send'}
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Composer */}
        <div className="lg:col-span-2 space-y-6">
          {/* Template Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">1. Chọn Template</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Email Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn mẫu email..." />
                  </SelectTrigger>
                  <SelectContent>
                    {TEMPLATE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {option.category}
                          </Badge>
                          {option.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Template Variables */}
              {selectedTemplate && Object.keys(templateVariables).length > 0 && (
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Thông tin cần điền:</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {Object.keys(templateVariables).map((key) => (
                      <div key={key}>
                        <Label className="text-xs text-muted-foreground capitalize">
                          {key.replace(/([A-Z])/g, ' $1')}
                        </Label>
                        <Input
                          value={templateVariables[key] || ''}
                          onChange={(e) => setTemplateVariables(prev => ({
                            ...prev,
                            [key]: e.target.value
                          }))}
                          placeholder={`Nhập ${key}...`}
                          className="h-8"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Content Generation */}
          {config.enableAIGeneration && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Bot className="h-5 w-5" />
                  2. AI Content Generation (Tùy chọn)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Share Links */}
                <div>
                  <Label>AI Share Links</Label>
                  <div className="flex gap-2">
                    <Input
                      value={aiLinkInput}
                      onChange={(e) => setAiLinkInput(e.target.value)}
                      placeholder="Paste ChatGPT, Google Docs, Notion link..."
                      onKeyDown={(e) => e.key === 'Enter' && addAiShareLink()}
                    />
                    <Button onClick={addAiShareLink} size="sm">
                      <Link className="h-4 w-4" />
                    </Button>
                  </div>
                  {aiShareLinks.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {aiShareLinks.map((link, index) => (
                        <Badge key={index} variant="secondary" className="flex items-center gap-1">
                          {new URL(link).hostname}
                          <button onClick={() => removeAiShareLink(link)}>×</button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Custom Prompt */}
                <div>
                  <Label>Custom Instructions</Label>
                  <Textarea
                    value={aiCustomPrompt}
                    onChange={(e) => setAiCustomPrompt(e.target.value)}
                    placeholder="Yêu cầu đặc biệt cho AI..."
                    rows={3}
                  />
                </div>

                {/* AI Settings */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Tone</Label>
                    <Select value={aiTone} onValueChange={(v: string) => setAiTone(v as EmailGenerationContext['tone'])}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="formal">Trang trọng</SelectItem>
                        <SelectItem value="professional">Chuyên nghiệp</SelectItem>
                        <SelectItem value="friendly">Thân thiện</SelectItem>
                        <SelectItem value="casual">Thoải mái</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Ngôn ngữ</Label>
                    <Select value={aiLanguage} onValueChange={(v: string) => setAiLanguage(v as EmailGenerationContext['language'])}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="vi">Tiếng Việt</SelectItem>
                        <SelectItem value="en">English</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Generate Button */}
                <Button 
                  onClick={generateAIContent} 
                  disabled={isGenerating}
                  className="w-full"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang tạo nội dung...
                    </>
                  ) : (
                    <>
                      <Bot className="mr-2 h-4 w-4" />
                      Tạo nội dung với AI
                    </>
                  )}
                </Button>

                {isGenerating && (
                  <Progress value={generationProgress} className="w-full" />
                )}
              </CardContent>
            </Card>
          )}

          {/* Email Content */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">3. Nội dung Email</CardTitle>
              <div className="flex items-center gap-2">
                <Switch
                  checked={isHtmlMode}
                  onCheckedChange={setIsHtmlMode}
                />
                <Label>HTML Mode</Label>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Chủ đề</Label>
                <Input
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Chủ đề email..."
                  className={errors.subject ? 'border-red-500' : ''}
                />
                {errors.subject && (
                  <p className="text-sm text-red-500 mt-1">{errors.subject}</p>
                )}
              </div>

              <div>
                <Label>Nội dung</Label>
                <Textarea
                  value={emailContent}
                  onChange={(e) => setEmailContent(e.target.value)}
                  placeholder="Nội dung email..."
                  rows={isHtmlMode ? 15 : 10}
                  className={`font-mono ${errors.content ? 'border-red-500' : ''}`}
                />
                {errors.content && (
                  <p className="text-sm text-red-500 mt-1">{errors.content}</p>
                )}
              </div>

              {/* Preview Button */}
              <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Eye className="mr-2 h-4 w-4" />
                    Preview
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
                  <DialogHeader>
                    <DialogTitle>Email Preview</DialogTitle>
                    <DialogDescription>
                      Subject: {processTemplateContent(emailSubject)}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="border rounded p-4 bg-white">
                    {isHtmlMode ? (
                      <div dangerouslySetInnerHTML={{ 
                        __html: processTemplateContent(emailContent) 
                      }} />
                    ) : (
                      <pre className="whitespace-pre-wrap font-sans">
                        {processTemplateContent(emailContent)}
                      </pre>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Recipients */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Người nhận</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={recipientInput}
                  onChange={(e) => setRecipientInput(e.target.value)}
                  placeholder="email@example.com"
                  onKeyDown={(e) => e.key === 'Enter' && addRecipient()}
                />
                <Button onClick={addRecipient} size="sm">
                  +
                </Button>
              </div>

              {recipients.length > 0 && (
                <div className="space-y-2">
                  {recipients.map((email, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                      <span className="text-sm">{email}</span>
                      <button
                        onClick={() => removeRecipient(email)}
                        className="text-red-500 hover:text-red-700"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <p className="text-xs text-muted-foreground">
                    {recipients.length}/{config.maxRecipients} người nhận
                  </p>
                </div>
              )}

              {errors.recipients && (
                <p className="text-sm text-red-500">{errors.recipients}</p>
              )}
            </CardContent>
          </Card>

          {/* Scheduling */}
          {config.allowScheduling && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Lên lịch
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={isScheduled}
                    onCheckedChange={setIsScheduled}
                  />
                  <Label>Gửi theo lịch</Label>
                </div>

                {isScheduled && (
                  <div className="space-y-3">
                    <div>
                      <Label>Ngày</Label>
                      <Input
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className={errors.scheduledDate ? 'border-red-500' : ''}
                      />
                    </div>
                    <div>
                      <Label>Giờ</Label>
                      <Input
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className={errors.scheduledTime ? 'border-red-500' : ''}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Send Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Cấu hình gửi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>N8n Flow</Label>
                  <div className="flex items-center gap-2">
                    {config.useN8nFlow ? (
                      <>
                        <Zap className="h-4 w-4 text-blue-500" />
                        <Badge variant="default">Enabled</Badge>
                      </>
                    ) : (
                      <Badge variant="secondary">Disabled</Badge>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <Label>Direct Email</Label>
                  <div className="flex items-center gap-2">
                    {config.useSupabaseEmail ? (
                      <>
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <Badge variant="default">Enabled</Badge>
                      </>
                    ) : (
                      <Badge variant="secondary">Disabled</Badge>
                    )}
                  </div>
                </div>

                {config.enableAIGeneration && (
                  <div className="flex items-center justify-between">
                    <Label>AI Generation</Label>
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-purple-500" />
                      <Badge variant="default">Enabled</Badge>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Send Button */}
          <Button 
            onClick={sendEmail} 
            disabled={isSending || (!config.useN8nFlow && !config.useSupabaseEmail)}
            className="w-full"
            size="lg"
          >
            {isSending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang gửi...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                {isScheduled ? 'Lên lịch gửi' : 'Gửi ngay'}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}