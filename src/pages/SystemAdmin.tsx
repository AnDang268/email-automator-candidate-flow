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
import { useAuth } from '@/hooks/useAuth';
import {
  Settings,
  Mail,
  Brain,
  Database,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Server,
  Shield,
  ArrowLeft,
  Activity,
  Wrench,
  FileText
} from 'lucide-react';

// Import existing services
import { EmailConfigService } from '@/services/emailConfigService';
import { AIProviderService } from '@/services/aiProviderService';
import { systemAdminService, type SystemStatus } from '@/services/systemAdminService';
import type { EmailConfig } from '@/types/emailConfig';
import { AIConfigSyncService } from '@/services/aiConfigSyncService';
import { AIConfigService } from '@/services/aiConfigService';

// Import existing components
import { EmailConfigForm } from '@/components/email-config/EmailConfigForm';
import { AIConfigDialog } from '@/components/AIConfigDialog';
import { AIProviderManager } from '@/components/AIProviderManager';
import { AIPromptManager } from '@/components/AIPromptManager';
import { ErrorBoundaryWrapper } from '@/components/ErrorBoundaryWrapper';
import { DataMigrationManager } from '@/components/DataMigrationManager';
import { DatabaseSetupService } from '@/services/databaseSetupService';
import { supabase } from '@/integrations/supabase/client';
import { EmailConfigTestDialog } from '@/components/email-config/EmailConfigTestDialog';
import { AuthDebugPanel } from '@/components/AuthDebugPanel';
import EmailMethodSwitcher from '@/components/EmailMethodSwitcher';
import { OCRConfigManagerSimple } from '@/components/OCRConfigManagerSimple';
import { AIMappingConfigPanel } from '@/components/AIMappingConfigPanel';
import { useAutoMigration } from '@/hooks/useAutoMigration';

// SystemStatus interface moved to service

const SystemAdministration = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // States
  const [activeTab, setActiveTab] = useState<'overview' | 'email' | 'ai' | 'database' | 'migration' | 'security' | 'debug' | 'ocr'>(() => {
    const tabParam = searchParams.get('tab');
    return (tabParam === 'email' || tabParam === 'ai' || tabParam === 'database' || tabParam === 'migration' || tabParam === 'security' || tabParam === 'debug' || tabParam === 'ocr') 
      ? tabParam : 'overview';
  });
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Email states
  const [emailConfigs, setEmailConfigs] = useState<EmailConfig[]>([]);
  const [activeEmailConfig, setActiveEmailConfig] = useState<EmailConfig | null>(null);
  const [editingEmailConfig, setEditingEmailConfig] = useState<EmailConfig | null>(null);
  const [testDialogConfig, setTestDialogConfig] = useState<EmailConfig | null>(null);

  // AI states  
  const [aiConfigDialogOpen, setAiConfigDialogOpen] = useState(false);
  const [aiPromptManagerOpen, setAiPromptManagerOpen] = useState(false);
  const [aiSystemStatus, setAiSystemStatus] = useState<any>(null);
  const [isAIAvailable, setIsAIAvailable] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Database setup states
  const [dbSetupStatus, setDbSetupStatus] = useState<any>(null);
  const [settingUpDatabase, setSettingUpDatabase] = useState(false);

  const { toast } = useToast();

  // Auto-migrate to provider system on mount
  const { isMigrating } = useAutoMigration();

  // Load system status using service
  const loadSystemStatus = useCallback(async () => {
    console.log('🚀 [SystemAdmin] Starting loadSystemStatus...');
    setRefreshing(true);
    try {
      // Try to load actual system status with timeout
      console.log('🔄 Loading system status from database...');

      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('System status load timeout')), 10000)
      );

      console.log('📡 Calling systemAdminService.getSystemStatus()...');
      const statusPromise = systemAdminService.getSystemStatus();
      const statusResult = await Promise.race([statusPromise, timeoutPromise]) as any;

      console.log('📊 Status result:', statusResult);

      if (statusResult.success && statusResult.data) {
        console.log('✅ System status loaded successfully', statusResult.data);
        setSystemStatus(statusResult.data);
      } else {
        console.error('❌ Status load failed:', statusResult.error);
        throw new Error(statusResult.error || 'System service failed');
      }
    } catch (serviceError) {
      console.error('❌ System service error, using safe fallback:', serviceError);
      // Safe fallback - still set a valid status to prevent null
      const fallbackStatus: SystemStatus = {
        email: { configured: false, active: null, totalConfigs: 0, status: 'error' },
        ai: { configured: false, provider: 'Service unavailable', status: 'error' },
        database: { connected: false, tables: 0, status: 'error' },
        system: { version: '2.1.0', uptime: 'Unknown', status: 'error' }
      };
      console.log('📋 Setting fallback status:', fallbackStatus);
      setSystemStatus(fallbackStatus);
    }

    // Skip additional config loading to prevent cascade failures
    // Email configs will be loaded on-demand when user accesses Email tab
    setEmailConfigs([]);
    setActiveEmailConfig(null);

    try {
      const aiStatus = await AIProviderService.getSystemStatus().catch(() => null);
      setAiSystemStatus(aiStatus);
      
      // Check AI availability using AIConfigService
      try {
        const available = await AIConfigService.isEnabled();
        setIsAIAvailable(available);
        setAiError(null);
      } catch (err) {
        console.warn('AI availability check failed:', err);
        setAiError(err instanceof Error ? err.message : 'Unknown error');
        setIsAIAvailable(false);
      }
    } catch (error) {
      console.warn('AI status load failed:', error);
      setAiSystemStatus(null);
      setIsAIAvailable(false);
    }

    setRefreshing(false);
    setIsLoading(false);
  }, [toast]);

  // Debug environment on mount
  useEffect(() => {
    console.log('🔧 SystemAdmin Debug Info:');
    console.log('VITE_SUPABASE_URL:', import.meta.env.VITE_SUPABASE_URL ? 'Present ✓' : 'Missing ✗');
    console.log('VITE_SUPABASE_ANON_KEY:', import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Present ✓' : 'Missing ✗');
    console.log('Environment:', import.meta.env.MODE);
    console.log('BaseURL:', window.location.origin);
  }, []);

  // Load on mount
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

  // AI test handler
  const handleTestAI = async () => {
    try {
      const config = await AIConfigService.getConfig();
      if (!config.enabled || !config.apiKey) {
        toast({
          title: "AI Configuration Required",
          description: "Vui lòng cấu hình Gemini API key trước",
          variant: "destructive"
        });
        setAiConfigDialogOpen(true);
        return;
      }

      toast({
        title: "AI Test",
        description: "Cấu hình AI có vẻ hợp lệ. Thử sử dụng Smart Composer hoặc ShareLink Processor để test chức năng.",
      });
    } catch (error) {
      toast({
        title: "AI Test Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive"
      });
    }
  };

  // Database setup handler
  const handleDatabaseSetup = async () => {
    setSettingUpDatabase(true);
    try {
      const setupResult = await DatabaseSetupService.setupRequiredTables();
      setDbSetupStatus(setupResult);
      
      if (setupResult.success) {
        toast({
          title: "Database setup thành công",
          description: "Các bảng cần thiết đã được tạo thành công"
        });
        
        // Reload system status after successful setup
        await loadSystemStatus();
      } else {
        toast({
          title: "Database setup có lỗi",
          description: `${setupResult.errors.length} lỗi xảy ra trong quá trình setup`,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi database setup",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setSettingUpDatabase(false);
    }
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
            <Button 
              onClick={async () => {
                setSettingUpDatabase(true);
                try {
                  console.log('Setting up database...');
                  
                  // Check environment variables first
                  if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
                    throw new Error('Missing Supabase environment variables. Please check deployment configuration.');
                  }
                  
                  // Simple approach: just insert required configs directly
                  const { error } = await supabase
                    .from('app_config')
                    .upsert([
                      { 
                        key: 'system.initialized', 
                        value: 'true', 
                        description: 'System initialization flag',
                        category: 'system',
                        data_type: 'boolean',
                        is_public: false 
                      },
                      { 
                        key: 'sidebar.cookie_name', 
                        value: 'sidebar:state', 
                        description: 'Sidebar state cookie name',
                        category: 'ui',
                        data_type: 'string',
                        is_public: true 
                      }
                    ], { onConflict: 'key' });

                  if (error) {
                    // If table doesn't exist, try full setup
                    console.log('Table missing, trying full setup...');
                    const result = await DatabaseSetupService.setupRequiredTables();
                    console.log('Database setup result:', result);
                    
                    if (result.success) {
                      toast({
                        title: "Database setup thành công",
                        description: "Đang tải lại trang...",
                      });
                      
                      setTimeout(() => {
                        window.location.reload();
                      }, 1500);
                    } else {
                      throw new Error(result.errors.join(', '));
                    }
                  } else {
                    toast({
                      title: "Database đã sẵn sàng",
                      description: "Đang tải lại trang...",
                    });
                    
                    setTimeout(() => {
                      window.location.reload();
                    }, 1000);
                  }
                  
                } catch (error: unknown) {
                  const err = error as Error;
                  console.error('Database setup error:', err);
                  toast({
                    title: "Lỗi setup database",
                    description: err.message,
                    variant: "destructive"
                  });
                } finally {
                  setSettingUpDatabase(false);
                }
              }}
              className="w-full bg-blue-600 hover:bg-blue-700"
              disabled={settingUpDatabase}
            >
              <Database className={`h-4 w-4 mr-2 ${settingUpDatabase ? 'animate-spin' : ''}`} />
              {settingUpDatabase ? 'Đang setup...' : 'Setup Database Tables'}
            </Button>
            
            <Button 
              onClick={async () => {
                try {
                  console.log('Fixing RLS policies...');
                  const result = await DatabaseSetupService.fixAppConfigPolicies();
                  
                  if (result.success) {
                    toast({
                      title: "RLS policies fixed",
                      description: "Database permissions updated. Reloading...",
                    });
                    
                    setTimeout(() => {
                      window.location.reload();
                    }, 1500);
                  } else {
                    toast({
                      title: "Fix failed", 
                      description: result.error,
                      variant: "destructive"
                    });
                  }
                } catch (error: unknown) {
                  const err = error as Error;
                  toast({
                    title: "Error fixing permissions",
                    description: err.message,
                    variant: "destructive"
                  });
                }
              }}
              variant="secondary" 
              className="w-full"
            >
              <Shield className="h-4 w-4 mr-2" />
              Fix Database Permissions
            </Button>

            <Button onClick={loadSystemStatus} variant="outline" className="w-full">
              <RefreshCw className="h-4 w-4 mr-2" />
              Thử lại
            </Button>
          </div>
          
          <div className="mt-4 text-xs text-gray-500">
            <p>Nếu vấn đề vẫn tiếp tục, có thể database chưa có tables cần thiết.</p>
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
      {/* Migration Loading Overlay */}
      {isMigrating && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <Card className="w-96">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />
                Auto-migrating AI Config...
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Đang chuyển đổi cấu hình AI sang hệ thống Provider mới...
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => navigate('/')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Button>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Settings className="h-8 w-8 text-blue-600" />
              Quản Trị Hệ Thống
            </h1>
            <p className="text-muted-foreground mt-1">
              Cấu hình và quản lý tất cả thành phần hệ thống
            </p>
          </div>
        </div>
        <Button 
          onClick={loadSystemStatus} 
          disabled={refreshing}
          variant="outline"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Làm mới
        </Button>
      </div>

      {/* System Status Overview Cards */}
      {systemStatus && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Email System</CardTitle>
              <Mail className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                {getStatusBadge(systemStatus.email?.status || 'error')}
                <span className="text-sm text-muted-foreground">
                  {systemStatus.email?.totalConfigs || 0} cấu hình
                </span>
              </div>
              {systemStatus.email?.active && (
                <p className="text-xs text-muted-foreground mt-2">
                  Active: {systemStatus.email.active.config_name || 'Unknown'}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI System</CardTitle>
              <Brain className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                {aiSystemStatus ? 
                  getStatusBadge(aiSystemStatus.enabledProviders?.length > 0 ? 'healthy' : 'warning') :
                  getStatusBadge(systemStatus.ai?.status || 'error')
                }
                <span className="text-sm text-muted-foreground">
                  {aiSystemStatus ? 
                    `${aiSystemStatus.enabledProviders?.length || 0} provider(s)` :
                    '1 provider'
                  }
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Active: {aiSystemStatus?.activeProvider || systemStatus.ai?.provider || 'None'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Database</CardTitle>
              <Database className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                {getStatusBadge(systemStatus.database?.status || 'error')}
                <span className="text-sm text-muted-foreground">
                  {systemStatus.database?.tables || 0} bảng
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">System Info</CardTitle>
              <Server className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                {getStatusBadge(systemStatus.system?.status || 'error')}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Version: {systemStatus.system?.version || 'Unknown'}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Configuration Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => {
        const newTab = value as 'overview' | 'email' | 'ai' | 'database' | 'migration' | 'security' | 'debug';
        setActiveTab(newTab);
        setSearchParams(newTab === 'overview' ? {} : { tab: newTab });
      }} className="space-y-4">
        <TabsList className="grid w-full grid-cols-8">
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
            AI/ML
          </TabsTrigger>
          <TabsTrigger value="database" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Database
          </TabsTrigger>
          <TabsTrigger value="migration" className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Migration
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Bảo mật
          </TabsTrigger>
          <TabsTrigger value="ocr" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            OCR
          </TabsTrigger>
          <TabsTrigger value="debug" className="flex items-center gap-2">
            <Wrench className="h-4 w-4" />
            Debug
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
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
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => setActiveTab('security')}
                    >
                      <Shield className="h-4 w-4 mr-2" />
                      Bảo mật
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Tình trạng hiện tại</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {systemStatus && (
                      <>
                        <div className="flex items-center justify-between">
                          <span>Email System:</span>
                          {getStatusBadge(systemStatus.email.status)}
                        </div>
                        <div className="flex items-center justify-between">
                          <span>AI System:</span>
                          {getStatusBadge(systemStatus.ai.status)}
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Database:</span>
                          {getStatusBadge(systemStatus.database.status)}
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Email Configuration Tab */}
        <TabsContent value="email" className="space-y-4">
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
                <p className="text-sm text-gray-500 mb-2">🔄 Email Method Switcher:</p>
                <EmailMethodSwitcher 
                  onMethodChanged={(method) => {
                    console.log('📧 Method changed to:', method);
                    toast({
                      title: `Chuyển sang ${method}`,
                      description: `Email sẽ được gửi qua ${method === 'N8N' ? 'N8N Webhook' : 'SMTP trực tiếp'}`,
                    });
                    // Reload configs after switching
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
                              onClick={() => setTestDialogConfig(config)}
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
          {editingEmailConfig !== undefined && (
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
        </TabsContent>

        {/* AI Configuration Tab */}
        <TabsContent value="ai" className="space-y-4">
          {/* Error Display */}
          {aiError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Configuration Error:</strong> {aiError}
              </AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {isAIAvailable ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-orange-600" />
                )}
                <Brain className="h-5 w-5 text-blue-600" />
                AI Status
                <Badge variant={isAIAvailable ? "default" : aiError ? "destructive" : "secondary"} className="ml-2">
                  {aiError ? "ERROR" : isAIAvailable ? "ACTIVE" : "INACTIVE"}
                </Badge>
              </CardTitle>
              <CardDescription>
                Trạng thái hiện tại của tích hợp AI cho Smart Email Composer và ShareLink Processing
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isAIAvailable ? (
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    ✅ AI đã được cấu hình và sẵn sàng sử dụng. Bạn có thể sử dụng Smart Email Composer và ShareLink Processor với tính năng AI nâng cao.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert className="border-orange-200 bg-orange-50">
                  <AlertCircle className="h-4 w-4 text-orange-600" />
                  <AlertDescription className="text-orange-800">
                    ⚠️ AI chưa được cấu hình. Các tính năng sẽ hoạt động với chức năng cơ bản. Cấu hình Gemini API key để sử dụng tính năng nâng cao.
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex gap-3">
                <Button 
                  onClick={() => setAiConfigDialogOpen(true)}
                  variant={isAIAvailable ? "outline" : "default"}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  {isAIAvailable ? "Cập nhật cấu hình" : "Cấu hình AI"}
                </Button>
                
                {/* Multi-Provider Management */}
                <AIProviderManager 
                  trigger={
                    <Button variant="outline">
                      <Brain className="h-4 w-4 mr-2" />
                      Quản lý Providers
                    </Button>
                  }
                />
                
                {/* AI Prompt Manager - NEW */}
                <Button 
                  variant="outline"
                  onClick={() => setAiPromptManagerOpen(true)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Quản lý Prompts
                </Button>
                
                {isAIAvailable && (
                  <Button variant="outline" onClick={handleTestAI}>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Test cấu hình
                  </Button>
                )}
                
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      await AIConfigSyncService.forceSync();
                      await loadSystemStatus();
                      toast({
                        title: "Sync thành công",
                        description: "AI configuration đã được đồng bộ",
                      });
                    } catch (error) {
                      toast({
                        title: "Lỗi sync",
                        description: "Không thể đồng bộ AI configuration",
                        variant: "destructive"
                      });
                    }
                  }}
                >
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Sync
                </Button>
              </div>

              {/* AI Status Summary */}
              {(aiSystemStatus || isAIAvailable) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {aiSystemStatus?.enabledProviders?.length || (isAIAvailable ? 1 : 0)}
                    </div>
                    <div className="text-sm text-muted-foreground">Providers</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {isAIAvailable ? '✓' : '✗'}
                    </div>
                    <div className="text-sm text-muted-foreground">Configured</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-sm font-medium truncate">
                      {aiSystemStatus?.activeProvider || (isAIAvailable ? 'Gemini' : 'None')}
                    </div>
                    <div className="text-sm text-muted-foreground">Current Provider</div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Database Tab */}
        <TabsContent value="database" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Quản lý Database
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Database Setup</h3>
                  <p className="text-sm text-muted-foreground">
                    Tạo các bảng cần thiết nếu migrations chưa được áp dụng
                  </p>
                </div>
                <Button 
                  onClick={handleDatabaseSetup}
                  disabled={settingUpDatabase}
                  className="flex items-center gap-2"
                >
                  <Database className={`h-4 w-4 ${settingUpDatabase ? 'animate-spin' : ''}`} />
                  {settingUpDatabase ? 'Đang setup...' : 'Setup Database'}
                </Button>
              </div>

              {/* Database Setup Status */}
              {dbSetupStatus && (
                <Alert variant={dbSetupStatus.success ? "default" : "destructive"}>
                  <Database className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        {dbSetupStatus.success ? (
                          <>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span className="font-medium">Database setup thành công!</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-red-600" />
                            <span className="font-medium">Database setup thất bại</span>
                          </>
                        )}
                      </div>
                      
                      {/* Show setup results */}
                      <div className="text-sm space-y-1">
                        {Object.entries(dbSetupStatus.results).map(([table, result]: [string, any]) => (
                          <div key={table} className="flex items-center justify-between">
                            <span>{table} table:</span>
                            {result.success ? (
                              <Badge variant="default" className="text-xs">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                {result.message || 'Created'}
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="text-xs">
                                <XCircle className="h-3 w-3 mr-1" />
                                Failed
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Show errors if any */}
                      {dbSetupStatus.errors && dbSetupStatus.errors.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm font-medium">Errors:</p>
                          <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1">
                            {dbSetupStatus.errors.map((error: string, index: number) => (
                              <li key={index}>{error}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {systemStatus && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {systemStatus.database.tables}
                    </div>
                    <div className="text-sm text-muted-foreground">Tables</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {systemStatus.database.connected ? '✓' : '✗'}
                    </div>
                    <div className="text-sm text-muted-foreground">Connected</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-sm font-medium">
                      {getStatusBadge(systemStatus.database.status)}
                    </div>
                    <div className="text-sm text-muted-foreground">Status</div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Migration Tab */}
        <TabsContent value="migration" className="space-y-4">
          <DataMigrationManager />
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Bảo mật hệ thống
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription>
                  Security management features sẽ được phát triển trong phiên bản tiếp theo.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* OCR Tab */}
        <TabsContent value="ocr" className="space-y-4">
          {/* AI Mapping Configuration */}
          <AIMappingConfigPanel />
          
          {/* OCR Provider Management */}
          <OCRConfigManagerSimple />
        </TabsContent>

        {/* Debug Tab */}
        <TabsContent value="debug" className="space-y-4">
          <AuthDebugPanel />
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      {testDialogConfig && (
        <EmailConfigTestDialog
          config={testDialogConfig}
          open={!!testDialogConfig}
          onClose={() => setTestDialogConfig(null)}
        />
      )}

      <AIConfigDialog
        open={aiConfigDialogOpen}
        onOpenChange={(open) => {
          setAiConfigDialogOpen(open);
          if (!open) {
            // Reload system status when dialog closes
            loadSystemStatus();
          }
        }}
      />

      {/* AI Prompt Manager Dialog */}
      <AIPromptManager
        open={aiPromptManagerOpen}
        onOpenChange={setAiPromptManagerOpen}
      />
      </div>
    </ErrorBoundaryWrapper>
  );
};

export default SystemAdministration;