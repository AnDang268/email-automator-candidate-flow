/**
 * 🎯 Nodemailer Email Demo Component
 * 
 * Demo component để test nodemailer backend với:
 * - HTML & plaintext emails
 * - AI content generation  
 * - Email templates
 * - Real email sending
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Mail, Send, Loader2, Sparkles, Template, Code, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { UnifiedEmailService } from '@/services/unifiedEmailService';

interface TemplateData {
  [key: string]: string;
}

export default function NodemailerEmailDemo() {
  const [activeTab, setActiveTab] = useState('simple');
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  // Simple Email State
  const [simpleEmail, setSimpleEmail] = useState({
    to: '',
    subject: '',
    htmlContent: '',
    textContent: ''
  });

  // AI Email State
  const [aiEmail, setAiEmail] = useState({
    to: '',
    aiPrompt: '',
    type: 'general'
  });

  // Template Email State  
  const [templateEmail, setTemplateEmail] = useState({
    to: '',
    template: '',
    templateData: {} as TemplateData
  });

  const templates = [
    { 
      id: 'welcome', 
      name: 'Welcome Email',
      fields: ['name', 'company', 'email', 'role', 'contactEmail', 'website']
    },
    { 
      id: 'interview', 
      name: 'Interview Invitation',
      fields: ['candidateName', 'company', 'position', 'interviewDate', 'interviewTime', 'location', 'interviewer', 'confirmBy', 'contactPerson', 'contactPhone', 'contactEmail']
    },
    { 
      id: 'job_offer', 
      name: 'Job Offer',
      fields: ['candidateTitle', 'candidateName', 'position', 'company', 'salary', 'startDate', 'workLocation', 'deadline', 'contactPerson', 'contactPhone', 'contactEmail']
    }
  ];

  const handleSendSimpleEmail = async () => {
    if (!simpleEmail.to) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng nhập email người nhận",
        variant: "destructive"
      });
      return;
    }

    try {
      setSending(true);
      
      const result = await UnifiedEmailService.sendEmail({
        to: simpleEmail.to,
        subject: simpleEmail.subject || 'Test Email từ Nodemailer',
        htmlContent: simpleEmail.htmlContent,
        textContent: simpleEmail.textContent
      });

      if (result.success) {
        toast({
          title: "Email đã được gửi!",
          description: result.message,
          variant: "default"
        });
        setSimpleEmail({ to: '', subject: '', htmlContent: '', textContent: '' });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      toast({
        title: "Lỗi gửi email",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  const handleSendAIEmail = async () => {
    if (!aiEmail.to || !aiEmail.aiPrompt) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng nhập email người nhận và prompt AI",
        variant: "destructive"
      });
      return;
    }

    try {
      setSending(true);
      
      // Call RealSMTPService directly with AI generation
      const response = await fetch('http://localhost:3001/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: aiEmail.to,
          aiGenerate: true,
          aiPrompt: aiEmail.aiPrompt,
          template: aiEmail.type
        })
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: "AI Email đã được gửi!",
          description: result.message,
          variant: "default"
        });
        setAiEmail({ to: '', aiPrompt: '', type: 'general' });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      toast({
        title: "Lỗi gửi AI email",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  const handleSendTemplateEmail = async () => {
    if (!templateEmail.to || !templateEmail.template) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng nhập email người nhận và chọn template",
        variant: "destructive"
      });
      return;
    }

    try {
      setSending(true);
      
      const response = await fetch('http://localhost:3001/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: templateEmail.to,
          template: templateEmail.template,
          templateData: templateEmail.templateData
        })
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: "Template Email đã được gửi!",
          description: result.message,
          variant: "default"
        });
        setTemplateEmail({ to: '', template: '', templateData: {} });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      toast({
        title: "Lỗi gửi template email",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  const selectedTemplate = templates.find(t => t.id === templateEmail.template);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Nodemailer Email Demo
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Backend Server: localhost:3001</Badge>
            <Badge variant="default">Real Email Sending</Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Email Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="simple" className="flex items-center gap-2">
            <Code className="h-4 w-4" />
            Simple Email
          </TabsTrigger>
          <TabsTrigger value="ai" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            AI Generated
          </TabsTrigger>
          <TabsTrigger value="template" className="flex items-center gap-2">
            <Template className="h-4 w-4" />
            Templates
          </TabsTrigger>
        </TabsList>

        {/* Simple Email Tab */}
        <TabsContent value="simple">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Custom HTML & Text Email</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="simple-to">Email người nhận *</Label>
                <Input
                  id="simple-to"
                  type="email"
                  value={simpleEmail.to}
                  onChange={(e) => setSimpleEmail(prev => ({ ...prev, to: e.target.value }))}
                  placeholder="recipient@example.com"
                />
              </div>

              <div>
                <Label htmlFor="simple-subject">Chủ đề</Label>
                <Input
                  id="simple-subject"
                  value={simpleEmail.subject}
                  onChange={(e) => setSimpleEmail(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="Email subject..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="simple-html">HTML Content</Label>
                  <Textarea
                    id="simple-html"
                    value={simpleEmail.htmlContent}
                    onChange={(e) => setSimpleEmail(prev => ({ ...prev, htmlContent: e.target.value }))}
                    placeholder="<h1>Hello!</h1><p>HTML content here...</p>"
                    rows={8}
                  />
                </div>
                <div>
                  <Label htmlFor="simple-text">Plain Text Content</Label>
                  <Textarea
                    id="simple-text"
                    value={simpleEmail.textContent}
                    onChange={(e) => setSimpleEmail(prev => ({ ...prev, textContent: e.target.value }))}
                    placeholder="Plain text content here..."
                    rows={8}
                  />
                </div>
              </div>

              <Button onClick={handleSendSimpleEmail} disabled={sending} className="w-full">
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                {sending ? "Đang gửi..." : "Gửi Email HTML/Text"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Generated Email Tab */}
        <TabsContent value="ai">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">AI Generated Email Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="ai-to">Email người nhận *</Label>
                <Input
                  id="ai-to"
                  type="email"
                  value={aiEmail.to}
                  onChange={(e) => setAiEmail(prev => ({ ...prev, to: e.target.value }))}
                  placeholder="recipient@example.com"
                />
              </div>

              <div>
                <Label htmlFor="ai-type">Loại email</Label>
                <Select value={aiEmail.type} onValueChange={(value) => setAiEmail(prev => ({ ...prev, type: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="welcome">Welcome</SelectItem>
                    <SelectItem value="interview">Interview</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="ai-prompt">AI Prompt *</Label>
                <Textarea
                  id="ai-prompt"
                  value={aiEmail.aiPrompt}
                  onChange={(e) => setAiEmail(prev => ({ ...prev, aiPrompt: e.target.value }))}
                  placeholder="Viết email chào mừng nhân viên mới tên John Smith, vào vị trí Developer..."
                  rows={4}
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <Sparkles className="h-4 w-4 inline mr-2" />
                  <strong>AI sẽ tự động tạo:</strong> Subject, HTML content và plain text từ prompt của bạn
                </p>
              </div>

              <Button onClick={handleSendAIEmail} disabled={sending} className="w-full">
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-2" />
                )}
                {sending ? "AI đang tạo & gửi..." : "Tạo & Gửi Email bằng AI"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Template Email Tab */}
        <TabsContent value="template">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Professional Email Templates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="template-to">Email người nhận *</Label>
                <Input
                  id="template-to"
                  type="email"
                  value={templateEmail.to}
                  onChange={(e) => setTemplateEmail(prev => ({ ...prev, to: e.target.value }))}
                  placeholder="recipient@example.com"
                />
              </div>

              <div>
                <Label htmlFor="template-select">Chọn Template *</Label>
                <Select value={templateEmail.template} onValueChange={(value) => {
                  setTemplateEmail(prev => ({ ...prev, template: value, templateData: {} }))
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn email template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map(template => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Template Data Fields */}
              {selectedTemplate && (
                <div className="space-y-3">
                  <Label>Template Data:</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedTemplate.fields.map(field => (
                      <div key={field}>
                        <Label className="text-xs text-gray-600">{field}</Label>
                        <Input
                          value={templateEmail.templateData[field] || ''}
                          onChange={(e) => setTemplateEmail(prev => ({
                            ...prev,
                            templateData: {
                              ...prev.templateData,
                              [field]: e.target.value
                            }
                          }))}
                          placeholder={`Enter ${field}...`}
                          size="sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button onClick={handleSendTemplateEmail} disabled={sending || !templateEmail.template} className="w-full">
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Template className="h-4 w-4 mr-2" />
                )}
                {sending ? "Đang gửi..." : "Gửi Email Template"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Info */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <User className="h-4 w-4" />
            <span>Server: <strong>localhost:3001</strong></span>
            <span>•</span>
            <span>SMTP: <strong>Gmail</strong></span>
            <span>•</span>
            <span>Features: <strong>HTML/Text + AI + Templates</strong></span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}