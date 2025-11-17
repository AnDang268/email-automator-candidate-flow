/**
 * 🎯 Smart Email Composer
 * 
 * Component thông minh để soạn và gửi email với:
 * - Sử dụng template có sẵn
 * - AI content generation từ share links
 * - Config bật/tắt gửi qua n8n flow hoặc frontend Supabase
 * - Preview và scheduling
 */

import { useState, useEffect, useCallback } from 'react';
import DOMPurify from 'dompurify';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
  Bot, 
  Link, 
  Settings,
  AlertCircle,
  Mail
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { aiEmailContentGenerator, EmailGenerationContext, GeneratedEmailContent } from '@/services/aiEmailContentGenerator';
import { EmailTemplateService } from '@/services/emailTemplateService';
import { EmailConfigService } from '@/services/emailConfigService';
import { UnifiedEmailService } from '@/services/unifiedEmailService';
import type { EmailConfig } from '@/types/emailConfig';

export interface EmailComposerConfig {
  enableAIGeneration: boolean;
  maxRecipients: number;
  useAIByDefault: boolean;
  showGenerationResults: boolean;
}

export interface SmartEmailComposerProps {
  initialTemplate?: string;
  initialRecipients?: string[];
  onEmailSent?: (result: Record<string, unknown>) => void;
  config?: Partial<EmailComposerConfig>;
  canSendEmail?: boolean;
  canEditTemplate?: boolean;
}


const DEFAULT_CONFIG: EmailComposerConfig = {
  enableAIGeneration: true,
  maxRecipients: 50,
  useAIByDefault: false,
  showGenerationResults: true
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
  config: propsConfig = {},
  canSendEmail = true,
  canEditTemplate = true
}: SmartEmailComposerProps) {
  console.log('🧪 SmartEmailComposer: Component initializing...', {
    initialTemplate,
    initialRecipients,
    propsConfig
  });

  // Configuration
  const config = { ...DEFAULT_CONFIG, ...propsConfig };
  console.log('🧪 SmartEmailComposer: Config merged:', config);
  
  // State
  const [selectedTemplate, setSelectedTemplate] = useState<string>(initialTemplate || '');
  const [templateVariables, setTemplateVariables] = useState<Record<string, string>>({});
  const [recipients, setRecipients] = useState<string[]>(initialRecipients);
  const [recipientInput, setRecipientInput] = useState('');
  const [activeEmailConfig, setActiveEmailConfig] = useState<EmailConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  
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
  const [isScheduled] = useState(false);
  const [scheduledDate] = useState('');
  const [scheduledTime] = useState('');
  
  // AI Generation Results
  const [lastGenerationResult, setLastGenerationResult] = useState<GeneratedEmailContent | null>(null);
  const [showGenerationResult, setShowGenerationResult] = useState(true); // Default to true to show results
  
  // Validation
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const { toast } = useToast();

  const loadActiveEmailConfig = useCallback(async () => {
    try {
      console.log('🧪 SmartEmailComposer: Loading active email config...');
      const activeConfig = await EmailConfigService.getActiveConfig();
      console.log('🧪 SmartEmailComposer: Active config loaded:', activeConfig);
      setActiveEmailConfig(activeConfig);
    } catch (error) {
      console.error('❌ SmartEmailComposer: Error loading active email config:', error);
      toast({
        title: "Không thể tải cấu hình email",
        description: "Vui lòng kiểm tra cấu hình email trong phần quản trị",
        variant: "destructive"
      });
    } finally {
      setLoadingConfig(false);
    }
  }, [toast]);

  // Load active email configuration
  useEffect(() => {
    loadActiveEmailConfig();
  }, [loadActiveEmailConfig]);

  /**
   * Load template content and variables
   */
  const loadTemplate = useCallback(async (templateCode: string) => {
    try {
      console.log('🧪 SmartEmailComposer: Loading template from database:', templateCode);

      // Get template from database first, fallback to hardcode
      const template = await EmailTemplateService.getTemplate(templateCode);

      if (!template) {
        console.warn(`Template not found: ${templateCode}`);
        toast({
          title: "Template không tìm thấy",
          description: `Không tìm thấy template ${templateCode}`,
          variant: "destructive"
        });
        return;
      }

      console.log(`✅ Template loaded from ${template.source}:`, {
        templateCode: template.templateCode,
        hasSubject: !!template.subject,
        hasContent: !!template.content,
        hasHtmlContent: !!htmlContent,
        subject
      });
      
      if (textContent) {
        setEmailSubject(subject);
        setEmailContent(isHtmlMode ? htmlContent : textContent);
        
        // Extract variables from template
        const variableMatches = textContent.match(/\{\{(\w+)\}\}/g) || [];
        const variables = variableMatches.map(match => match.replace(/[{}]/g, ''));
        const uniqueVariables = [...new Set(variables)];
        
        console.log('🧪 SmartEmailComposer: Template variables extracted:', uniqueVariables);
        
        // Set up variable inputs
        const newVariables: Record<string, string> = {};
        uniqueVariables.forEach(variable => {
          newVariables[variable] = templateVariables[variable] || '';
        });
        
        setTemplateVariables(prev => ({ ...prev, ...newVariables }));
      } else {
        console.log('⚠️ SmartEmailComposer: No text content found for template:', templateCode);
      }
    } catch (error) {
      console.error('❌ SmartEmailComposer: Error loading template:', error);
      toast({
        title: "Lỗi tải template",
        description: "Không thể tải template đã chọn: " + (error instanceof Error ? error.message : 'Unknown error'),
        variant: "destructive",
      });
    }
  }, [isHtmlMode, templateVariables, toast]);

  // Load template on selection
  useEffect(() => {
    if (selectedTemplate) {
      if (config.useAIByDefault && config.enableAIGeneration) {
        // If configured to use AI by default, generate AI content instead of loading static template
        // But still load template as fallback
        loadTemplate(selectedTemplate);
        // Auto-generate AI content if we have minimal context
        if (aiShareLinks.length > 0 || aiCustomPrompt.trim()) {
          generateAIContent();
        }
      } else {
        // Use static template by default
        loadTemplate(selectedTemplate);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTemplate, loadTemplate, config.useAIByDefault, config.enableAIGeneration, aiShareLinks.length, aiCustomPrompt]);

  // Initialize with default company values
  useEffect(() => {
    setTemplateVariables(prev => ({
      ...prev,
      companyName: '',
      companyEmail: 'nhansu@kienthanhtin.com',
      companyWebsite: 'www.kienthanhtin.com',
      contactPhone: '0919 534 349',
      contactPerson: 'Chị Ngọc'
    }));
  }, []);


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
  const generateAIContent = useCallback(async () => {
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
          name: templateVariables.companyName || '',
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

        // Store generation results for display
        console.log('Storing AI generation result:', generated);
        setLastGenerationResult(generated);
        if (config.showGenerationResults) {
          setShowGenerationResult(true);
        }
        console.log('AI generation result stored, showGenerationResult:', config.showGenerationResults);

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
  }, [config.enableAIGeneration, aiShareLinks, aiCustomPrompt, templateVariables, recipients, selectedTemplate, aiTone, aiLanguage, isHtmlMode, config.showGenerationResults, toast]);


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
      
      if (!activeEmailConfig) {
        throw new Error('Chưa có cấu hình email nào được kích hoạt');
      }

      let result;

      if (activeEmailConfig.email_method === 'N8N') {
        // Send via n8n webhook
        result = await sendViaN8n(processedSubject, processedContent);
      } else if (activeEmailConfig.email_method === 'DIRECT') {
        // Send via direct SMTP
        result = await sendViaDirect(processedSubject, processedContent);
      } else {
        throw new Error('Phương thức gửi email không được hỗ trợ');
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
    // For N8N method, we would need a webhook URL in the config
    if (!activeEmailConfig?.n8n_webhook_url) {
      throw new Error('N8N webhook URL chưa được cấu hình trong email config');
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

    // Use the configured N8N webhook URL
    const response = await fetch(activeEmailConfig.n8n_webhook_url, {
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
   * Send via direct SMTP using UnifiedEmailService (with logo fix)
   */
  const sendViaDirect = async (subject: string, content: string) => {
    if (!activeEmailConfig?.id) {
      throw new Error('Cấu hình email không hợp lệ');
    }

    const results = [];

    // Send to each recipient individually using UnifiedEmailService for logo support
    for (const recipient of recipients) {
      try {
        console.log('🎯 SmartEmailComposer: Using UnifiedEmailService for logo support');

        // Use UnifiedEmailService for consistent formatting with logo
        const result = await UnifiedEmailService.sendUnifiedEmail({
          to: recipient,
          subject: subject,
          templateCode: 'GENERIC_EMAIL', // Use generic template for smart composer
          variables: {
            candidateName: recipient.split('@')[0], // Extract name from email
            candidateTitle: 'Anh/Chị',
            emailContent: content,
            customSubject: subject
          },
          customContent: content
        });

        results.push({ recipient, ...result });
      } catch (error) {
        console.error('❌ SmartEmailComposer email failed:', error);
        results.push({
          recipient,
          success: false,
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return { results, totalSent: results.filter(r => r.success).length };
  };

  try {
    console.log('🧪 SmartEmailComposer: Rendering component...');
    
    return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Smart Email Composer
            <Badge variant={activeEmailConfig?.email_method === 'N8N' ? "default" : "secondary"}>
              {loadingConfig ? 'Loading...' : (activeEmailConfig?.email_method || 'No Config')}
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
                  2. AI Content Generation {config.useAIByDefault ? '(Mặc định)' : '(Tùy chọn)'}
                </CardTitle>
                {config.useAIByDefault && (
                  <div className="text-sm text-muted-foreground">
                    AI sẽ tự động tạo nội dung khi chọn template. Bạn có thể chỉnh sửa thêm bên dưới.
                  </div>
                )}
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
                      onKeyDown={(e) => e.key === 'Enter' && canEditTemplate && addAiShareLink()}
                      disabled={!canEditTemplate}
                    />
                    <Button onClick={addAiShareLink} size="sm" disabled={!canEditTemplate}>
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
                  disabled={isGenerating || !canEditTemplate}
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

                {/* Test button to simulate AI result */}
                {process.env.NODE_ENV === 'development' && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!canEditTemplate}
                    onClick={() => {
                      const mockResult = {
                        subject: "Thư mời phỏng vấn - Vị trí Frontend Developer",
                        htmlBody: "<p>Kính chào anh/chị,</p><p>Chúng tôi rất vui mừng thông báo rằng hồ sơ của anh/chị đã được lọc và chúng tôi xin mời anh/chị tham gia buổi phỏng vấn cho vị trí Frontend Developer.</p><p>Thời gian: 14:00 ngày 31/08/2025<br/>Địa điểm: Tầng 5, tòa nhà ABC, số 123 đường XYZ</p><p>Trân trọng,<br/>Phòng Nhân sự</p>",
                        textBody: "Kính chào anh/chị,\n\nChúng tôi rất vui mừng thông báo rằng hồ sơ của anh/chị đã được lọc và chúng tôi xin mời anh/chị tham gia buổi phỏng vấn cho vị trí Frontend Developer.\n\nThời gian: 14:00 ngày 31/08/2025\nĐịa điểm: Tầng 5, tòa nhà ABC, số 123 đường XYZ\n\nTrân trọng,\nPhòng Nhân sự",
                        suggestedVariables: { 
                          candidateName: "Nguyễn Văn A",
                          position: "Frontend Developer",
                          interviewTime: "14:00 ngày 31/08/2025"
                        },
                        metadata: {
                          generatedAt: new Date().toISOString(),
                          sourceLinks: ["https://test.com"],
                          aiConfidence: 0.85,
                          wordCount: 150,
                          estimatedReadTime: 2
                        },
                        suggestions: {
                          alternativeSubjects: ["Alt Subject 1", "Alt Subject 2"],
                          improvements: ["Add more details", "Consider personalization"],
                          followUpActions: ["Schedule interview", "Prepare materials"]
                        }
                      };
                      // Apply content to form fields
                      setEmailSubject(mockResult.subject);
                      setEmailContent(isHtmlMode ? mockResult.htmlBody : mockResult.textBody);
                      
                      // Store generation results for display
                      setLastGenerationResult(mockResult);
                      setShowGenerationResult(true);
                      
                      toast({
                        title: "✅ Mock AI Applied",
                        description: "Subject and content updated with realistic test data"
                      });
                    }}
                  >
                    🧪 Test & Apply AI Result
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* AI Generation Results */}
          {config.enableAIGeneration && lastGenerationResult && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Bot className="h-5 w-5 text-purple-500" />
                  Kết quả AI Generation
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setShowGenerationResult(!showGenerationResult)}
                  >
                    {showGenerationResult ? 'Ẩn' : 'Hiện'}
                  </Button>
                </CardTitle>
              </CardHeader>
              {showGenerationResult && (
                <CardContent className="space-y-4">
                  {/* Generation Metadata */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-3 bg-muted rounded-lg">
                    <div className="text-center">
                      <div className="text-sm text-muted-foreground">Độ tin cậy</div>
                      <div className="font-bold text-lg">
                        {(lastGenerationResult?.metadata?.aiConfidence * 100 || 0).toFixed(1)}%
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-muted-foreground">Số từ</div>
                      <div className="font-bold text-lg">
                        {lastGenerationResult?.metadata?.wordCount || 0}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-muted-foreground">Thời gian đọc</div>
                      <div className="font-bold text-lg">
                        {lastGenerationResult?.metadata?.estimatedReadTime || 0} phút
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-muted-foreground">Nguồn</div>
                      <div className="font-bold text-lg">
                        {lastGenerationResult?.metadata?.sourceLinks?.length || 'Template'}
                      </div>
                    </div>
                  </div>

                  {/* Alternative Subjects */}
                  {lastGenerationResult?.suggestions?.alternativeSubjects?.length > 0 && (
                    <div>
                      <Label className="text-sm font-medium">Gợi ý chủ đề khác:</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {lastGenerationResult.suggestions.alternativeSubjects.map((subject: string, index: number) => (
                          <Badge 
                            key={index} 
                            variant="outline" 
                            className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                            onClick={() => setEmailSubject(subject)}
                          >
                            {subject}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Improvements */}
                  {lastGenerationResult?.suggestions?.improvements?.length > 0 && (
                    <div>
                      <Label className="text-sm font-medium">Gợi ý cải thiện:</Label>
                      <ul className="mt-2 space-y-1">
                        {lastGenerationResult.suggestions.improvements.map((improvement: string, index: number) => (
                          <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                            <AlertCircle className="h-3 w-3 mt-0.5 text-yellow-500" />
                            {improvement}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Follow-up Actions */}
                  {lastGenerationResult?.suggestions?.followUpActions?.length > 0 && (
                    <div>
                      <Label className="text-sm font-medium">Hành động tiếp theo:</Label>
                      <ul className="mt-2 space-y-1">
                        {lastGenerationResult.suggestions.followUpActions.map((action: string, index: number) => (
                          <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                            <div className="h-2 w-2 rounded-full bg-blue-500 mt-2"></div>
                            {action}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              )}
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
                        __html: DOMPurify.sanitize(processTemplateContent(emailContent))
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
                  onKeyDown={(e) => e.key === 'Enter' && canSendEmail && addRecipient()}
                  disabled={!canSendEmail}
                />
                <Button onClick={addRecipient} size="sm" disabled={!canSendEmail}>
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

          {/* Email Configuration Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Cấu hình hiện tại
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {loadingConfig ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang tải cấu hình...</span>
                </div>
              ) : activeEmailConfig ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Tên:</span>
                    <span className="text-sm">{activeEmailConfig.config_name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Phương thức:</span>
                    <Badge variant={activeEmailConfig.email_method === 'N8N' ? 'default' : 'secondary'}>
                      {activeEmailConfig.email_method}
                    </Badge>
                  </div>
                  {activeEmailConfig.description && (
                    <div className="text-xs text-muted-foreground">
                      {activeEmailConfig.description}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-4">
                  <AlertCircle className="h-8 w-8 mx-auto text-yellow-500 mb-2" />
                  <p className="text-sm text-muted-foreground">Chưa có cấu hình email nào được kích hoạt</p>
                  <p className="text-xs text-muted-foreground mt-1">Vui lòng cấu hình trong phần Email Config</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Configuration */}
          {config.enableAIGeneration && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Cấu hình AI
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">AI mặc định</Label>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={config.useAIByDefault}
                      onCheckedChange={(checked) => {
                        // Update config - in real app this would update global config
                        Object.assign(config, { useAIByDefault: checked });
                        // Force re-render
                        setSelectedTemplate(prev => prev);
                      }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {config.useAIByDefault ? 'Bật' : 'Tắt'}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Hiện kết quả</Label>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={config.showGenerationResults}
                      onCheckedChange={(checked) => {
                        Object.assign(config, { showGenerationResults: checked });
                        setShowGenerationResult(checked);
                      }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {config.showGenerationResults ? 'Bật' : 'Tắt'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <Label className="text-sm">Trạng thái AI</Label>
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-purple-500" />
                    <Badge variant="default">Enabled</Badge>
                  </div>
                </div>

                {lastGenerationResult && (
                  <div className="text-xs text-muted-foreground">
                    Lần cuối tạo: {lastGenerationResult?.metadata?.generatedAt 
                      ? new Date(lastGenerationResult.metadata.generatedAt).toLocaleString()
                      : 'Vừa xong'}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Send Button */}
          <Button
            onClick={sendEmail}
            disabled={isSending || !activeEmailConfig || loadingConfig || !canSendEmail}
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
                Gửi ngay
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
  } catch (error) {
    console.error('🚨 SmartEmailComposer: Render error:', error);
    return (
      <div className="w-full max-w-6xl mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Component Error:</strong> {error instanceof Error ? error.message : 'Unknown rendering error'}
            <div className="mt-2">
              <button 
                onClick={() => window.location.reload()} 
                className="text-xs bg-red-600 text-white px-2 py-1 rounded"
              >
                Reload Page
              </button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }
}