/**
 * 🛠️ System Administration Page
 * 
 * Tập trung hóa tất cả các cấu hình hệ thống:
 * - Email Configuration (SMTP, N8N)
 * - AI Configuration (Gemini API) 
 * - System Settings
 * - Database Management
 */

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
// Separator removed - unused
import { useToast } from '@/hooks/use-toast';
import { usePermissions } from '@/hooks/usePermissions';

import {
  Settings,
  Mail,
  Brain,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Activity,
  Wrench,
  FileText,
  Database,
} from 'lucide-react';

import { PageHeader } from '@/components/ui/responsive-layout';

// Import existing services
import { EmailConfigService } from '@/services/emailConfigService';
import { AIProviderService } from '@/services/aiProviderService';
import { systemAdminService, type SystemStatus } from '@/services/systemAdminService';
import type { EmailConfig } from '@/types/emailConfig';



// Import existing components
import { EmailConfigForm } from '@/components/email-config/EmailConfigForm';
import { ScheduledEmailWorkerSettings } from '@/components/ScheduledEmailWorkerSettings';

import AIProviderStatusInline from '@/components/ai-config/AIProviderStatusInline';

import { AIPromptManager } from '@/components/AIPromptManager';
import { ErrorBoundaryWrapper } from '@/components/ErrorBoundaryWrapper';

// import { EmailConfigTestDialog } from '@/components/email-config/EmailConfigTestDialog'; // REMOVED DEBUG COMPONENT
import EmailMethodSwitcher from '@/components/EmailMethodSwitcher';
import OCRProviderStatusInline from '@/components/ocr-config/OCRProviderStatusInline';
import { GoogleCalendarConfigPanel } from '@/components/system-admin/GoogleCalendarConfigPanel';
import ShareLinkProcessor from '@/components/ShareLinkProcessor';
import ShareLinkHistory from '@/components/ShareLinkHistory';
import ShareLinkErrorBoundary from '@/components/ShareLinkErrorBoundary';
import { MisaConfigPanel } from '@/components/system-admin/MisaConfigPanel';
import { Link2 } from 'lucide-react';

// SystemStatus interface moved to service

const SystemAdministration = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // States
  const [activeTab, setActiveTab] = useState<'overview' | 'email' | 'ai' | 'ocr' | 'calendar' | 'sharelink' | 'misa'>(() => {
    const tabParam = searchParams.get('tab');
    return (tabParam === 'email' || tabParam === 'ai' || tabParam === 'ocr' || tabParam === 'calendar' || tabParam === 'sharelink' || tabParam === 'misa')
      ? tabParam : 'overview';
  });
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Email states
  const [emailConfigs, setEmailConfigs] = useState<EmailConfig[]>([]);
  const [activeEmailConfig, setActiveEmailConfig] = useState<EmailConfig | null>(null);
  const [editingEmailConfig, setEditingEmailConfig] = useState<EmailConfig | null>(null);


  // AI states  
  const [aiPromptManagerOpen, setAiPromptManagerOpen] = useState(false);
  const [aiSystemStatus, setAiSystemStatus] = useState<any>(null);

  const { toast } = useToast();
  const { can } = usePermissions();

  const loadSystemStatus = useCallback(async () => {
    setRefreshing(true);
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('System status load timeout')), 10000)
      );

      const statusPromise = systemAdminService.getSystemStatus();
      const statusResult = await Promise.race([statusPromise, timeoutPromise]) as any;

      if (statusResult.success && statusResult.data) {
        setSystemStatus(statusResult.data);
      } else {
        throw new Error(statusResult.error || 'System service failed');
      }
    } catch (serviceError) {
      const fallbackStatus: SystemStatus = {
        email: { configured: false, active: null, totalConfigs: 0, status: 'error' },
        ai: { configured: false, provider: 'Service unavailable', status: 'error' },
        database: { connected: false, tables: 0, status: 'error' },
        system: { version: '2.1.0', uptime: 'Unknown', status: 'error' }
      };
      setSystemStatus(fallbackStatus);
    }

    setEmailConfigs([]);
    setActiveEmailConfig(null);

    try {
      const aiStatus = await AIProviderService.getSystemStatus().catch(() => null);
      setAiSystemStatus(aiStatus);
    } catch (error) {
      setAiSystemStatus(null);
    }

    setRefreshing(false);
    setIsLoading(false);
  }, [toast]);

  useEffect(() => {
    loadSystemStatus();
  }, [loadSystemStatus]);

  // Email config handlers
  const handleSwitchEmailConfig = async (configId: string) => {
    try {
      await EmailConfigService.switchActiveConfig(configId);
      await loadSystemStatus();
      toast({
        title: "Cấu hình email đã chuyển",
        description: "Cấu hình email active đã được cập nhật"
      });
    } catch (error) {
      toast({
        title: "Lỗi chuyển cấu hình email",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const handleDeleteEmailConfig = async (configId: string) => {
    try {
      await EmailConfigService.deleteConfig(configId);
      await loadSystemStatus();
      toast({
        title: "Đã xóa cấu hình email",
        description: "Cấu hình email đã được xóa thành công"
      });
    } catch (error) {
      toast({
        title: "Lỗi xóa cấu hình email",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const handleEmailConfigSaved = () => {
    setEditingEmailConfig(null);
    loadSystemStatus();
    toast({
      title: "Cấu hình email đã lưu",
      description: "Cấu hình email đã được lưu thành công"
    });
  };



  // Status badge helpers
  const getStatusBadge = (status: 'healthy' | 'warning' | 'error') => {
    const config = {
      healthy: { variant: 'default' as const, icon: CheckCircle, text: 'Khỏe mạnh', color: 'text-green-600' },
      warning: { variant: 'secondary' as const, icon: AlertCircle, text: 'Cảnh báo', color: 'text-yellow-600' },
      error: { variant: 'destructive' as const, icon: XCircle, text: 'Lỗi', color: 'text-red-600' }
    };
    
    const { variant, icon: Icon, text, color } = config[status];
    return (
      <Badge variant={variant} className="flex items-center gap-1">
        <Icon className={`h-3 w-3 ${color}`} />
        {text}
      </Badge>
    );
  };

  const getMethodBadge = (method: string) => {
    return method === 'N8N' 
      ? <Badge variant="outline" className="bg-blue-50 text-blue-700">N8N Webhook</Badge>
      : <Badge variant="outline" className="bg-purple-50 text-purple-700">SMTP Direct</Badge>;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p>Đang tải cấu hình hệ thống...</p>
        </div>
      </div>
    );
  }

  // Safety check for systemStatus
  if (!systemStatus) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md">
          <AlertCircle className="h-8 w-8 mx-auto mb-4 text-red-600" />
          <h2 className="text-xl font-semibold mb-2">Đã xảy ra lỗi</h2>
          <p className="text-sm text-gray-600 mb-4">Không thể tải trạng thái hệ thống</p>
          
          <div className="space-y-3">
            <Button onClick={loadSystemStatus} variant="outline" className="w-full">
              <RefreshCw className="h-4 w-4 mr-2" />
              Thử lại
            </Button>
          </div>
          
          <div className="mt-4 text-xs text-gray-500">
            <p>Nếu vấn đề vẫn tiếp tục, vui lòng kiểm tra:</p>
            <p>Click "Setup Database Tables" để tự động tạo tables.</p>
            
            <div className="mt-2 p-2 bg-gray-50 rounded text-left">
              <p className="font-mono text-xs">Debug Info:</p>
              <p className="font-mono text-xs">URL: {import.meta.env.VITE_SUPABASE_URL ? '✓' : '✗'}</p>
              <p className="font-mono text-xs">Key: {import.meta.env.VITE_SUPABASE_ANON_KEY ? '✓' : '✗'}</p>
              <p className="font-mono text-xs">Env: {import.meta.env.MODE}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundaryWrapper>
      <div className="page-container flex flex-col h-screen overflow-hidden">
        <div className="page-header-wrapper sticky top-0 z-[50] w-full bg-white/80 backdrop-blur-md border-b">
          <PageHeader
            title="Quản Trị Hệ Thống"
            description="Cấu hình và quản lý tất cả thành phần hệ thống"
            breadcrumbs={[
              { label: "Trang chủ", href: "/" },
              { label: "Hệ thống", href: "/admin/system" }
            ]}
            actions={
              <Button
                onClick={loadSystemStatus}
                disabled={refreshing}
                variant="outline"
                size="sm"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Làm mới
              </Button>
            }
          />
        </div>

        <div className="page-body flex-1 overflow-y-auto p-6">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Main Configuration Tabs */}
            <Tabs value={activeTab} onValueChange={(value) => {
              const newTab = value as 'overview' | 'email' | 'ai' | 'ocr' | 'calendar' | 'sharelink' | 'misa';
              setActiveTab(newTab);
              setSearchParams(newTab === 'overview' ? {} : { tab: newTab });
            }} className="space-y-4">
              <TabsList className="grid w-full grid-cols-6 sticky top-0 z-[40] bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b pb-1">
                <TabsTrigger value="overview" className="flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Tổng quan
                </TabsTrigger>
                <TabsTrigger value="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email
                </TabsTrigger>
                <TabsTrigger value="ai" className="flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  AI
                </TabsTrigger>
                <TabsTrigger value="ocr" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  OCR
                </TabsTrigger>
                <TabsTrigger value="calendar" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Calendar
                </TabsTrigger>
                <TabsTrigger value="sharelink" className="flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  ShareLink
                </TabsTrigger>
                <TabsTrigger value="misa" className="flex items-center gap-2 text-[#1A6B3C]">
                  <Database className="h-4 w-4" />
                  MISA
                </TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-4 pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Tổng quan hệ thống</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Alert>
                      <Activity className="h-4 w-4" />
                      <AlertDescription>
                        Tất cả các cấu hình hệ thống được tập trung tại đây. Sử dụng các tab để quản lý từng thành phần.
                      </AlertDescription>
                    </Alert>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Cấu hình nhanh</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <Button
                            className="w-full justify-start"
                            variant="outline"
                            onClick={() => setActiveTab('email')}
                          >
                            <Mail className="h-4 w-4 mr-2" />
                            Cấu hình Email
                          </Button>
                          <Button
                            className="w-full justify-start"
                            variant="outline"
                            onClick={() => setActiveTab('ai')}
                          >
                            <Brain className="h-4 w-4 mr-2" />
                            Cấu hình AI
                          </Button>
                          <Button
                            className="w-full justify-start"
                            variant="outline"
                            onClick={() => setActiveTab('ocr')}
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            Cấu hình OCR
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Email Configuration Tab */}
              <TabsContent value="email" className="space-y-4 pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Mail className="h-5 w-5" />
                      Cấu hình Email
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center mb-4">
                      <p className="text-muted-foreground">
                        Quản lý cấu hình SMTP và N8N webhook cho gửi email
                      </p>
                      <Button onClick={() => setEditingEmailConfig(null)}>
                        <Wrench className="h-4 w-4 mr-2" />
                        Thêm cấu hình mới
                      </Button>
                    </div>

                    {/* Active Email Config Summary */}
                    {activeEmailConfig && (
                      <Alert className="mb-4">
                        <CheckCircle className="h-4 w-4" />
                        <AlertDescription>
                          <div className="flex items-center justify-between">
                            <div>
                              <strong>Active:</strong> {activeEmailConfig.config_name}
                              ({getMethodBadge(activeEmailConfig.email_method)})
                            </div>
                            {getStatusBadge('healthy')}
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Email Method Switcher */}
                    <div className="mb-6">
                      <EmailMethodSwitcher
                        onMethodChanged={(method) => {
                          toast({
                            title: `Chuyển sang ${method}`,
                            description: `Email sẽ được gửi qua ${method === 'N8N' ? 'N8N Webhook' : 'SMTP trực tiếp'}`,
                          });
                          loadSystemStatus();
                        }}
                      />
                    </div>

                    {/* Email Configurations List */}
                    <div className="space-y-2">
                      {emailConfigs.map((config) => (
                        <Card key={config.id} className={config.is_active ? 'ring-2 ring-green-500' : ''}>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <h4 className="font-semibold">{config.config_name}</h4>
                                <p className="text-sm text-muted-foreground">
                                  {config.email_method === 'N8N'
                                    ? `N8N Webhook: ${config.n8n_webhook_url}`
                                    : `SMTP: ${config.smtp_host}:${config.smtp_port}`
                                  }
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {getMethodBadge(config.email_method)}
                                {config.is_active && getStatusBadge('healthy')}

                                <div className="flex gap-1">
                                  {!config.is_active && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleSwitchEmailConfig(config.id)}
                                    >
                                      Kích hoạt
                                    </Button>
                                  )}

                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setEditingEmailConfig(config)}
                                  >
                                    Sửa
                                  </Button>

                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      toast({
                                        title: "Email Test",
                                        description: "Please use the dedicated email testing features"
                                      });
                                    }}
                                  >
                                    Test
                                  </Button>

                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => handleDeleteEmailConfig(config.id)}
                                    disabled={config.is_active}
                                  >
                                    Xóa
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    {emailConfigs.length === 0 && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          Chưa có cấu hình email nào. Thêm cấu hình đầu tiên để bắt đầu gửi email.
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>

                {/* Email Config Form Modal */}
                {editingEmailConfig !== undefined && editingEmailConfig !== null && (
                  <Card>
                    <CardHeader>
                      <CardTitle>
                        {editingEmailConfig ? "Chỉnh sửa cấu hình email" : "Thêm cấu hình email mới"}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <EmailConfigForm
                        config={editingEmailConfig || null}
                        onSuccess={handleEmailConfigSaved}
                        onCancel={() => setEditingEmailConfig(null)}
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Scheduled Email Worker Settings */}
                {can.viewEmailAutomationWorker() && (
                  <ScheduledEmailWorkerSettings />
                )}
              </TabsContent>

              {/* AI Configuration Tab */}
              <TabsContent value="ai" className="space-y-4 pt-4">
                {/* Main AI Provider Management */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5 text-blue-600" />
                      AI Provider Configuration
                    </CardTitle>
                    <CardDescription>
                      Unified management for all AI providers. Supports Gemini 1.5/2.0, OpenAI, Claude with proper model distinction.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Current AI Status with Quick Actions */}
                    {aiSystemStatus && (
                      <div className="p-4 bg-muted rounded-lg">
                        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-medium">Current Configuration</h4>
                              <Badge variant={aiSystemStatus.activeProvider ? "default" : "secondary"}>
                                {aiSystemStatus.activeProvider ? "Active" : "No Active Provider"}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Active Provider: <span className="font-medium text-foreground">{aiSystemStatus.activeProvider || 'None'}</span>
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Enabled Providers: <span className="font-medium text-foreground">{aiSystemStatus.enabledProviders?.length || 0}</span>
                            </p>
                          </div>

                          {/* Quick Configure Button */}
                          <Button variant="outline" size="sm" className="min-h-[44px] md:min-h-[40px] whitespace-nowrap">
                            <Settings className="h-4 w-4 mr-2" />
                            Configure
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* AI Providers - Use the same nice UI as screenshot */}
                    <div className="space-y-4">
                      {/* This will show the same content as screenshot */}
                      <AIProviderStatusInline onConfigChange={loadSystemStatus} />
                    </div>
                  </CardContent>
                </Card>

                {/* Additional AI Settings */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5 text-purple-600" />
                      Advanced AI Settings
                    </CardTitle>
                    <CardDescription>
                      Additional AI configuration options and prompt management
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setAiPromptManagerOpen(true)}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Manage AI Prompts
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            await loadSystemStatus();
                            toast({
                              title: "Sync Successful",
                              description: "AI configuration has been synchronized",
                            });
                          } catch (error) {
                            toast({
                              title: "Sync Error",
                              description: "Unable to synchronize AI configuration",
                              variant: "destructive"
                            });
                          }
                        }}
                      >
                        <RefreshCw className="h-4 w-4 mr-1" />
                        Force Sync
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* OCR Tab */}
              <TabsContent value="ocr" className="space-y-4 pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-green-600" />
                      OCR Provider Configuration
                    </CardTitle>
                    <CardDescription>
                      Configure OCR providers for document text extraction and processing
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <OCRProviderStatusInline onConfigChange={loadSystemStatus} />
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Google Calendar Configuration Tab */}
              <TabsContent value="calendar" className="space-y-4 pt-4">
                <GoogleCalendarConfigPanel />
              </TabsContent>

              {/* ShareLink Document Processor Tab */}
              <TabsContent value="sharelink" className="space-y-6 pt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Link2 className="h-5 w-5 text-purple-600" />
                      ShareLink Document Processor
                    </CardTitle>
                    <CardDescription>
                      Process AI conversations and documents into structured formats (PDF, DOCX, Excel)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ShareLinkErrorBoundary>
                      <ShareLinkProcessor
                        onDocumentGenerated={(result) => {
                          console.log('Document generated:', result);
                          toast({
                            title: "Tài liệu đã tạo",
                            description: "Tài liệu đã được xử lý thành công"
                          });
                        }}
                        maxFileSize={50 * 1024 * 1024}
                      />
                    </ShareLinkErrorBoundary>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Database className="h-5 w-5 text-gray-600" />
                      Processing History
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ShareLinkErrorBoundary>
                      <ShareLinkHistory maxItems={10} />
                    </ShareLinkErrorBoundary>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* MISA API Configuration Tab */}
              <TabsContent value="misa" className="space-y-4 pt-4">
                <MisaConfigPanel />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Dialogs */}
        <AIPromptManager
          open={aiPromptManagerOpen}
          onOpenChange={setAiPromptManagerOpen}
        />
      </div>
    </ErrorBoundaryWrapper>
  );
};

export default SystemAdministration;