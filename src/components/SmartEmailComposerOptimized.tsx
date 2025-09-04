/**
 * 🎯 Smart Email Composer - OPTIMIZED VERSION
 * 
 * IMPROVEMENTS:
 * - Unified template + AI workflow
 * - Better error handling with retry mechanism
 * - Streamlined dual sending configuration
 * - Enhanced template-AI integration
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
  Mail,
  RefreshCw,
  CheckCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { aiEmailContentGenerator, EmailGenerationContext, GeneratedEmailContent } from '@/services/aiEmailContentGenerator';
import { getEmailTemplateContent, getEmailTemplateHTML, getEmailSubjectTemplate } from '@/utils/emailTemplateContent';
import { EmailConfigService } from '@/services/emailConfigService';
import type { EmailConfig } from '@/types/emailConfig';
import AIContentReviewDialog, { ReviewContent, ReviewResult } from './AIContentReviewDialog';

export interface EmailComposerConfig {
  enableAIGeneration: boolean;
  enableTemplateEnhancement: boolean; // NEW: AI enhance existing templates
  maxRecipients: number;
  useAIByDefault: boolean;
  showGenerationResults: boolean;
  autoRetryOnError: boolean; // NEW: Auto retry failed operations
  maxRetryAttempts: number; // NEW: Max retry attempts
}

export interface SmartEmailComposerProps {
  initialTemplate?: string;
  initialRecipients?: string[];
  onEmailSent?: (result: Record<string, unknown>) => void;
  config?: Partial<EmailComposerConfig>;
}

const DEFAULT_CONFIG: EmailComposerConfig = {
  enableAIGeneration: true,
  enableTemplateEnhancement: true,
  maxRecipients: 50,
  useAIByDefault: false,
  showGenerationResults: true,
  autoRetryOnError: true,
  maxRetryAttempts: 3
};

const TEMPLATE_OPTIONS = [
  { value: 'TEMPLATE_INTERVIEW_INVITATION', label: 'Thư mời phỏng vấn', category: 'recruitment' },
  { value: 'TEMPLATE_JOB_OFFER', label: 'Thư mời nhận việc', category: 'recruitment' },
  { value: 'TEMPLATE_POLITE_REJECTION', label: 'Thư từ chối lịch sự', category: 'recruitment' },
  { value: 'TEMPLATE_USER_ACTIVATION', label: 'Kích hoạt tài khoản', category: 'system' },
  { value: 'TEMPLATE_PASSWORD_RESET', label: 'Đặt lại mật khẩu', category: 'system' },
];

// NEW: Email sending strategies
enum SendingStrategy {
  AUTO = 'auto', // Auto-select based on config
  N8N_ONLY = 'n8n_only',
  DIRECT_ONLY = 'direct_only',
  BOTH = 'both' // Send via both methods (for important emails)
}

export default function SmartEmailComposerOptimized({ 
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
  const [activeEmailConfig, setActiveEmailConfig] = useState<EmailConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  
  // AI Generation
  const [aiShareLinks, setAiShareLinks] = useState<string[]>([]);
  const [aiLinkInput, setAiLinkInput] = useState('');
  const [aiCustomPrompt, setAiCustomPrompt] = useState('');
  const [aiTone, setAiTone] = useState<'formal' | 'friendly' | 'professional' | 'casual'>('professional');
  const [aiLanguage, setAiLanguage] = useState<'vi' | 'en'>('vi');
  const [enhancementMode, setEnhancementMode] = useState<'replace' | 'enhance'>('replace');
  
  // Email Content
  const [emailSubject, setEmailSubject] = useState('');
  const [emailContent, setEmailContent] = useState('');
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  
  // UI States
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [sendingStrategy, setSendingStrategy] = useState<SendingStrategy>(SendingStrategy.AUTO);
  
  // NEW: Error handling and retry
  const [retryCount, setRetryCount] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);
  const [operationHistory, setOperationHistory] = useState<Array<{
    type: 'generate' | 'send';
    success: boolean;
    timestamp: Date;
    error?: string;
  }>>([]);
  
  // AI Generation Results
  const [lastGenerationResult, setLastGenerationResult] = useState<GeneratedEmailContent | null>(null);
  const [showGenerationResult, setShowGenerationResult] = useState(true);
  
  // NEW: AI Content Review State
  const [pendingReview, setPendingReview] = useState<ReviewContent | null>(null);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [originalContent, setOriginalContent] = useState<{subject: string, content: string, isHtml: boolean} | null>(null);
  
  // Validation
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const { toast } = useToast();

  /**
   * OPTIMIZED: Load email config with retry mechanism
   */
  const loadActiveEmailConfig = useCallback(async (retryAttempt = 0) => {
    try {
      setLoadingConfig(true);
      const activeConfig = await EmailConfigService.getActiveConfig();
      setActiveEmailConfig(activeConfig);
      setLastError(null);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setLastError(errorMessage);
      
      if (config.autoRetryOnError && retryAttempt < config.maxRetryAttempts) {
        setTimeout(() => loadActiveEmailConfig(retryAttempt + 1), 2000 * (retryAttempt + 1));
        return;
      }
      
      toast({
        title: "Không thể tải cấu hình email",
        description: errorMessage,
        variant: "destructive",
        action: (
          <Button size="sm" onClick={() => loadActiveEmailConfig()}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Thử lại
          </Button>
        )
      });
    } finally {
      setLoadingConfig(false);
    }
  }, [toast, config.autoRetryOnError, config.maxRetryAttempts]);

  useEffect(() => {
    loadActiveEmailConfig();
  }, [loadActiveEmailConfig]);

  /**
   * OPTIMIZED: Enhanced template loading with AI integration
   */
  const loadTemplate = useCallback(async (templateCode: string) => {
    try {
      const textContent = getEmailTemplateContent(templateCode);
      const htmlContent = getEmailTemplateHTML(templateCode);
      const subject = getEmailSubjectTemplate(templateCode);
      
      if (textContent) {
        setEmailSubject(subject);
        
        // NEW: Choose between replace or enhance mode
        if (config.enableTemplateEnhancement && enhancementMode === 'enhance') {
          // If we have AI links/context, enhance the template
          if (aiShareLinks.length > 0 || aiCustomPrompt.trim()) {
            await enhanceTemplateWithAI(templateCode, textContent, subject);
          } else {
            setEmailContent(isHtmlMode ? htmlContent : textContent);
          }
        } else {
          setEmailContent(isHtmlMode ? htmlContent : textContent);
        }
        
        // Extract and populate variables
        const variableMatches = textContent.match(/\{\{(\w+)\}\}/g) || [];
        const variables = variableMatches.map(match => match.replace(/[{}]/g, ''));
        const uniqueVariables = [...new Set(variables)];
        
        const newVariables: Record<string, string> = {};
        uniqueVariables.forEach(variable => {
          newVariables[variable] = templateVariables[variable] || getDefaultVariableValue(variable);
        });
        
        setTemplateVariables(prev => ({ ...prev, ...newVariables }));
      }
    } catch (error) {
      handleError('loadTemplate', error);
    }
  }, [isHtmlMode, templateVariables, config.enableTemplateEnhancement, enhancementMode, aiShareLinks, aiCustomPrompt, enhanceTemplateWithAI, handleError]);

  /**
   * NEW: Enhance template with AI while preserving structure
   */
  const enhanceTemplateWithAI = useCallback(async (templateCode: string, baseContent: string, subject: string) => {
    try {
      const generationContext: EmailGenerationContext = {
        shareLinks: aiShareLinks,
        customContext: `ENHANCE_EXISTING_TEMPLATE\nBase template: ${baseContent}\n\nEnhancement instructions: ${aiCustomPrompt}`,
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
        emailType: getEmailTypeFromTemplate(templateCode),
        tone: aiTone,
        language: aiLanguage,
        length: 'medium',
        customInstructions: `Enhance the existing template while preserving the company's formal structure and variable placeholders. Do not completely rewrite - only improve clarity, personalization, and effectiveness.`
      };

      const result = await aiEmailContentGenerator.generateEmailContent(generationContext);
      
      if (result.success && result.data) {
        const generated = result.data;
        setEmailSubject(generated.subject || subject);
        setEmailContent(isHtmlMode ? generated.htmlBody : generated.textBody);
        setLastGenerationResult(generated);
        
        toast({
          title: "Template được cải tiến thành công!",
          description: `AI đã cải thiện template với độ tin cậy ${(generated.metadata.aiConfidence * 100).toFixed(1)}%`,
        });
      }
    } catch (error) {
      // Fallback to original template if enhancement fails
      const textContent = getEmailTemplateContent(templateCode);
      const htmlContent = getEmailTemplateHTML(templateCode);
      setEmailContent(isHtmlMode ? htmlContent : textContent);
      
      toast({
        title: "Cải tiến template thất bại",
        description: "Sử dụng template gốc. " + (error instanceof Error ? error.message : ''),
        variant: "destructive",
      });
    }
  }, [aiShareLinks, aiCustomPrompt, templateVariables, recipients, aiTone, aiLanguage, isHtmlMode, toast]);

  /**
   * OPTIMIZED: AI generation with better error handling
   */
  const generateAIContent = useCallback(async (retryAttempt = 0) => {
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
    setRetryCount(retryAttempt);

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
        emailType: getEmailTypeFromTemplate(selectedTemplate),
        tone: aiTone,
        language: aiLanguage,
        length: 'medium'
      };

      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => Math.min(prev + 10, 90));
      }, 300);

      const result = await aiEmailContentGenerator.generateEmailContent(generationContext);
      
      clearInterval(progressInterval);
      setGenerationProgress(100);
      
      // Small delay to show 100% progress
      await new Promise(resolve => setTimeout(resolve, 500));

      if (result.success && result.data) {
        const generated = result.data;
        
        // Store original content before AI generation
        setOriginalContent({
          subject: emailSubject,
          content: emailContent,
          isHtml: isHtmlMode
        });

        // Set up review content
        const reviewContent: ReviewContent = {
          original: {
            subject: emailSubject,
            content: emailContent,
            isHtml: isHtmlMode
          },
          aiGenerated: generated,
          templateVariables
        };

        setPendingReview(reviewContent);
        setLastGenerationResult(generated);

        // Check if content needs mandatory review
        const needsReview = generated.metadata.aiConfidence < 0.8 || 
                          config.enableTemplateEnhancement || 
                          aiShareLinks.length > 0;

        if (needsReview) {
          // Open review dialog
          setIsReviewDialogOpen(true);
          
          toast({
            title: "✅ AI đã tạo nội dung thành công",
            description: `Độ tin cậy: ${(generated.metadata.aiConfidence * 100).toFixed(1)}%. Đang mở dialog review...`,
          });
        } else {
          // Auto-approve high confidence content and show result immediately
          handleReviewComplete({
            approved: true,
            finalContent: {
              subject: generated.subject,
              content: isHtmlMode ? generated.htmlBody : generated.textBody,
              isHtml: isHtmlMode
            },
            reviewNotes: 'Auto-approved (high confidence)',
            reviewedAt: new Date().toISOString(),
            reviewedBy: 'System (Auto)'
          });

          toast({
            title: "✅ AI tạo nội dung hoàn tất",
            description: `Độ tin cậy cao (${(generated.metadata.aiConfidence * 100).toFixed(1)}%). Nội dung đã được áp dụng tự động.`,
          });
        }

        // Track successful operation
        addToOperationHistory('generate', true);

        if (config.showGenerationResults) {
          setShowGenerationResult(true);
        }
        
        // Reset generation state
        setTimeout(() => {
          setIsGenerating(false);
          setGenerationProgress(0);
        }, 1000);
      } else {
        throw new Error(result.error || 'Unknown error');
      }
    } catch (error) {
      // Track failed operation
      addToOperationHistory('generate', false, error instanceof Error ? error.message : 'Unknown error');
      
      if (config.autoRetryOnError && retryAttempt < config.maxRetryAttempts) {
        setTimeout(() => generateAIContent(retryAttempt + 1), 3000 * (retryAttempt + 1));
        return;
      }
      
      handleError('generateAIContent', error, retryAttempt);
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
    }
  }, [
    config.enableAIGeneration, 
    config.autoRetryOnError, 
    config.maxRetryAttempts,
    aiShareLinks, 
    aiCustomPrompt, 
    templateVariables, 
    recipients, 
    selectedTemplate, 
    aiTone, 
    aiLanguage, 
    isHtmlMode, 
    config.showGenerationResults, 
    toast,
    config.enableTemplateEnhancement,
    emailContent,
    emailSubject,
    handleError,
    handleReviewComplete
  ]);

  /**
   * OPTIMIZED: Smart email sending with strategy selection
   */
  const sendEmail = useCallback(async (retryAttempt = 0) => {
    if (!validateForm()) {
      toast({
        title: "Thông tin chưa đầy đủ",
        description: "Vui lòng kiểm tra lại các trường bắt buộc",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    setRetryCount(retryAttempt);

    try {
      const processedSubject = processTemplateContent(emailSubject);
      const processedContent = processTemplateContent(emailContent);
      
      if (!activeEmailConfig) {
        throw new Error('Chưa có cấu hình email nào được kích hoạt');
      }

      let results: Array<{ error?: string; success?: boolean }> = [];

      // NEW: Implement sending strategy
      switch (sendingStrategy) {
        case SendingStrategy.AUTO:
          results = [await sendViaMethod(activeEmailConfig.email_method, processedSubject, processedContent)];
          break;
          
        case SendingStrategy.N8N_ONLY:
          results = [await sendViaN8n(processedSubject, processedContent)];
          break;
          
        case SendingStrategy.DIRECT_ONLY:
          results = [await sendViaDirect(processedSubject, processedContent)];
          break;
          
        case SendingStrategy.BOTH: {
          // Send via both methods for critical emails
          const n8nResult = await sendViaN8n(processedSubject, processedContent).catch(e => ({ error: e.message }));
          const directResult = await sendViaDirect(processedSubject, processedContent).catch(e => ({ error: e.message }));
          results = [n8nResult, directResult];
          break;
        }
      }

      // Check if at least one method succeeded
      const hasSuccess = results.some(r => !r.error);
      
      if (hasSuccess) {
        toast({
          title: "Gửi email thành công!",
          description: `Đã gửi đến ${recipients.length} người nhận`,
        });

        // Track successful operation
        addToOperationHistory('send', true);

        onEmailSent?.({ 
          results, 
          strategy: sendingStrategy,
          timestamp: new Date().toISOString()
        });
        
        // Reset form
        resetForm();
      } else {
        throw new Error(`Tất cả phương thức gửi đều thất bại: ${results.map(r => r.error).join(', ')}`);
      }
      
    } catch (error) {
      // Track failed operation
      addToOperationHistory('send', false, error instanceof Error ? error.message : 'Unknown error');
      
      if (config.autoRetryOnError && retryAttempt < config.maxRetryAttempts) {
        setTimeout(() => sendEmail(retryAttempt + 1), 5000 * (retryAttempt + 1));
        return;
      }
      
      handleError('sendEmail', error, retryAttempt);
    } finally {
      setIsSending(false);
    }
  }, [validateForm, processTemplateContent, emailSubject, emailContent, activeEmailConfig, sendingStrategy, recipients, onEmailSent, toast, config.autoRetryOnError, config.maxRetryAttempts, handleError, sendViaDirect, sendViaMethod, sendViaN8n]);

  /**
   * NEW: Generic method selector
   */
  const sendViaMethod = async (method: string, subject: string, content: string) => {
    switch (method) {
      case 'N8N':
        return await sendViaN8n(subject, content);
      case 'DIRECT':
        return await sendViaDirect(subject, content);
      default:
        throw new Error(`Unsupported email method: ${method}`);
    }
  };

  /**
   * Enhanced N8N sending with better error details
   */
  const sendViaN8n = async (subject: string, content: string) => {
    if (!activeEmailConfig?.n8n_webhook_url) {
      throw new Error('N8N webhook URL chưa được cấu hình');
    }

    const payload = {
      template: selectedTemplate,
      subject: subject,
      content: content,
      recipients: recipients,
      variables: templateVariables,
      source: 'smart_composer_optimized',
      metadata: {
        aiGenerated: !!lastGenerationResult,
        confidence: lastGenerationResult?.metadata.aiConfidence,
        timestamp: new Date().toISOString()
      }
    };

    const response = await fetch(activeEmailConfig.n8n_webhook_url, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'User-Agent': 'SmartEmailComposer/2.0'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'No response body');
      throw new Error(`N8N webhook failed (${response.status}): ${errorText}`);
    }

    return { 
      ...await response.json(), 
      method: 'N8N',
      webhook_url: activeEmailConfig.n8n_webhook_url 
    };
  };

  /**
   * Enhanced Direct sending with better error details
   */
  const sendViaDirect = async (subject: string, content: string) => {
    if (!activeEmailConfig?.id) {
      throw new Error('Cấu hình email không hợp lệ');
    }

    const results = [];
    const errors = [];
    
    for (const recipient of recipients) {
      try {
        const result = await EmailConfigService.sendTestEmail(
          activeEmailConfig.id,
          recipient,
          subject,
          content
        );
        results.push({ recipient, ...result, method: 'DIRECT' });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        errors.push({ recipient, error: errorMsg });
        results.push({
          recipient,
          success: false,
          message: errorMsg,
          method: 'DIRECT'
        });
      }
    }

    if (errors.length === recipients.length) {
      throw new Error(`Tất cả gửi thất bại: ${errors.map(e => `${e.recipient}: ${e.error}`).join('; ')}`);
    }

    return { 
      results, 
      totalSent: results.filter(r => r.success).length,
      totalFailed: errors.length,
      errors: errors.length > 0 ? errors : undefined
    };
  };

  /**
   * Utility functions
   */
  const processTemplateContent = (content: string): string => {
    let processed = content;
    Object.entries(templateVariables).forEach(([key, value]) => {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      processed = processed.replace(regex, value || '');
    });
    return processed;
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!emailSubject.trim()) newErrors.subject = 'Chủ đề email là bắt buộc';
    if (!emailContent.trim()) newErrors.content = 'Nội dung email là bắt buộc';
    if (recipients.length === 0) newErrors.recipients = 'Phải có ít nhất một người nhận';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const resetForm = () => {
    setRecipients([]);
    setEmailSubject('');
    setEmailContent('');
    setTemplateVariables({});
    setAiShareLinks([]);
    setAiCustomPrompt('');
    setRetryCount(0);
    setLastError(null);
  };

  const handleError = (operation: string, error: unknown, retryAttempt = 0) => {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    setLastError(`${operation}: ${errorMessage}`);
    
    const retryAction = config.autoRetryOnError && retryAttempt < config.maxRetryAttempts ? (
      <Button size="sm" variant="outline" onClick={() => {
        if (operation === 'generateAIContent') generateAIContent(retryAttempt + 1);
        else if (operation === 'sendEmail') sendEmail(retryAttempt + 1);
        else if (operation === 'loadTemplate') loadTemplate(selectedTemplate);
      }}>
        <RefreshCw className="h-4 w-4 mr-1" />
        Thử lại ({config.maxRetryAttempts - retryAttempt} lần còn lại)
      </Button>
    ) : undefined;

    toast({
      title: `Lỗi ${operation}`,
      description: errorMessage + (retryAttempt > 0 ? ` (Lần thử ${retryAttempt + 1})` : ''),
      variant: "destructive",
      action: retryAction
    });
  };

  const addToOperationHistory = (type: 'generate' | 'send', success: boolean, error?: string) => {
    setOperationHistory(prev => [...prev.slice(-9), {
      type,
      success,
      timestamp: new Date(),
      error
    }]);
  };

  const getEmailTypeFromTemplate = (templateCode: string): EmailGenerationContext['emailType'] => {
    if (templateCode.includes('INTERVIEW')) return 'interview';
    if (templateCode.includes('OFFER')) return 'offer';  
    if (templateCode.includes('REJECTION')) return 'rejection';
    return 'custom';
  };

  const getDefaultVariableValue = (variable: string): string => {
    const defaults: Record<string, string> = {
      companyName: 'CÔNG TY TNHH KIÊN THÀNH TÍN',
      companyEmail: 'nhansu@kienthanhtin.com',
      companyWebsite: 'www.kienthanhtin.com',
      contactPhone: '0919 534 349',
      contactPerson: 'Chị Ngọc'
    };
    return defaults[variable] || '';
  };

  /**
   * NEW: Handle review completion
   */
  const handleReviewComplete = useCallback((result: ReviewResult) => {
    if (result.approved) {
      // Apply reviewed content
      setEmailSubject(result.finalContent.subject);
      setEmailContent(result.finalContent.content);
      
      if (result.modifications?.length > 0) {
        toast({
          title: "Nội dung đã được phê duyệt",
          description: `Có ${result.modifications.length} thay đổi được áp dụng`,
        });
      } else {
        toast({
          title: "Nội dung AI đã được phê duyệt",
          description: "Sẵn sàng để gửi email",
        });
      }
    } else {
      // Revert to original content
      if (originalContent) {
        setEmailSubject(originalContent.subject);
        setEmailContent(originalContent.content);
      }
      
      toast({
        title: "Đã từ chối nội dung AI",
        description: "Sử dụng nội dung gốc",
        variant: "destructive"
      });
    }
    
    // Clean up review state
    setPendingReview(null);
    setIsReviewDialogOpen(false);
    
    // Add to operation history
    addToOperationHistory('generate', result.approved, result.approved ? undefined : 'User rejected AI content');
  }, [originalContent, toast]);

  // ... Rest of component UI remains similar but with enhanced controls
  
  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Error Display with Retry Options */}
      {lastError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span><strong>Lỗi:</strong> {lastError}</span>
            <div className="flex gap-2">
              {retryCount > 0 && (
                <Badge variant="outline">Đã thử {retryCount} lần</Badge>
              )}
              <Button size="sm" variant="ghost" onClick={() => setLastError(null)}>
                Bỏ qua
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Main Content */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Smart Email Composer v2.0
              <Badge variant="secondary">Optimized</Badge>
            </div>
            <div className="flex items-center gap-2">
              {/* Operation History */}
              <div className="flex gap-1">
                {operationHistory.slice(-5).map((op, i) => (
                  <div 
                    key={i}
                    className={`w-2 h-2 rounded-full ${op.success ? 'bg-green-500' : 'bg-red-500'}`}
                    title={`${op.type} ${op.success ? 'success' : 'failed'} at ${op.timestamp.toLocaleTimeString()}`}
                  />
                ))}
              </div>
              {/* Sending Strategy Selector */}
              <Select value={sendingStrategy} onValueChange={(value) => setSendingStrategy(value as SendingStrategy)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SendingStrategy.AUTO}>Auto</SelectItem>
                  <SelectItem value={SendingStrategy.N8N_ONLY}>N8N Only</SelectItem>
                  <SelectItem value={SendingStrategy.DIRECT_ONLY}>Direct Only</SelectItem>
                  <SelectItem value={SendingStrategy.BOTH}>Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Enhanced AI Controls */}
          {config.enableAIGeneration && (
            <div className="mb-6 p-4 border rounded-lg bg-gradient-to-r from-purple-50 to-blue-50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Bot className="h-5 w-5" />
                  AI Content Generation
                </h3>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Label className="text-sm">Mode:</Label>
                    <Select value={enhancementMode} onValueChange={(v) => setEnhancementMode(v as 'replace' | 'enhance')}>
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="replace">Replace</SelectItem>
                        <SelectItem value="enhance">Enhance</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button 
                    onClick={() => generateAIContent(0)} 
                    disabled={isGenerating}
                    variant={enhancementMode === 'enhance' ? 'secondary' : 'default'}
                  >
                    {isGenerating ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Bot className="mr-2 h-4 w-4" />
                    )}
                    {enhancementMode === 'enhance' ? 'Cải tiến Template' : 'Tạo mới với AI'}
                  </Button>
                </div>
              </div>
              
              {isGenerating && (
                <div className="space-y-2">
                  <Progress value={generationProgress} className="w-full" />
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-muted-foreground">
                      {generationProgress < 90 ? 'Đang tạo nội dung...' : 
                       generationProgress === 100 ? '✅ Hoàn thành!' : 'Đang xử lý kết quả...'}
                      {retryCount > 0 && ` (Lần thử ${retryCount + 1})`}
                    </p>
                    <span className="text-sm font-medium text-primary">
                      {generationProgress.toFixed(0)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Template and content editing sections remain similar */}
          {/* ... */}

          {/* Enhanced Send Button */}
          <div className="flex justify-end gap-4">
            <Button 
              onClick={() => sendEmail(0)} 
              disabled={isSending || !activeEmailConfig || loadingConfig}
              className="min-w-32"
              size="lg"
            >
              {isSending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang gửi... {retryCount > 0 && `(${retryCount + 1})`}
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Gửi {sendingStrategy === SendingStrategy.BOTH ? '(2 phương thức)' : ''}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Content Review Dialog */}
      <AIContentReviewDialog
        open={isReviewDialogOpen}
        onOpenChange={setIsReviewDialogOpen}
        reviewContent={pendingReview}
        onReviewComplete={handleReviewComplete}
        reviewerInfo={{
          name: 'HR Manager', // This could come from auth context
          role: 'Human Resources'
        }}
      />
    </div>
  );
}