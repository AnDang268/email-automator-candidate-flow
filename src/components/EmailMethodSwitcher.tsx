/**
 * 🔄 Email Method Switcher Component
 * 
 * Component để chuyển đổi nhanh từ N8N sang DIRECT SMTP
 * Đặc biệt hữu ích khi N8N host bị lỗi
 */

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Zap, 
  Mail, 
  AlertCircle, 
  CheckCircle, 
  ArrowRight,
  Settings,
  Loader2,
  User,
  Key,
  Eye,
  EyeOff
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { EmailConfigService } from '@/services/emailConfigService';
import { configService } from '@/services/configService';
import type { EmailConfig } from '@/types/emailConfig';

// Default test password for demo purposes - should be replaced with proper password management
const DEFAULT_TEST_PASSWORD = 'zkic fsfr hpwi osrg';

interface EmailMethodSwitcherProps {
  onMethodChanged?: (newMethod: 'N8N' | 'DIRECT') => void;
}

export default function EmailMethodSwitcher({ onMethodChanged }: EmailMethodSwitcherProps) {
  const [configs, setConfigs] = useState<EmailConfig[]>([]);
  const [activeConfig, setActiveConfig] = useState<EmailConfig | null>(null);
  const [switching, setSwitching] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  console.log('🔄 EmailMethodSwitcher rendered:', { configs: configs.length, activeConfig: activeConfig?.config_name, loading });

  const loadConfigs = useCallback(async () => {
    try {
      setLoading(true);
      const allConfigs = await EmailConfigService.getAllConfigs();
      const active = await EmailConfigService.getActiveConfig();
      
      // Ensure both N8N and Gmail configs exist
      const hasN8N = allConfigs.some(c => c.email_method === 'N8N');
      const hasGmail = allConfigs.some(c => c.email_method === 'DIRECT' && c.smtp_host === 'smtp.gmail.com');
      
      console.log('📧 EmailMethodSwitcher config check:', { hasN8N, hasGmail, total: allConfigs.length });
      
      // If Gmail config missing, create a basic template
      if (!hasGmail) {
        console.log('⚠️ Gmail config missing, creating template...');
        try {
          await EmailConfigService.createConfig({
            config_name: 'Gmail',
            email_method: 'DIRECT',
            smtp_host: 'smtp.gmail.com',
            smtp_port: 587,
            smtp_username: '',
            smtp_password: '',
            smtp_from_email: '',
            smtp_from_name: '',
            smtp_use_tls: true,
            smtp_use_ssl: false,
            max_emails_per_hour: 100,
            max_emails_per_day: 1000,
            support_html: true,
            support_plaintext: true,
            description: 'Gmail SMTP configuration template',
            is_active: false
          });
          
          // Reload configs after creating Gmail template
          const updatedConfigs = await EmailConfigService.getAllConfigs();
          setConfigs(updatedConfigs);
        } catch (createError) {
          console.warn('Could not create Gmail template:', createError);
          setConfigs(allConfigs); // Use original configs
        }
      } else {
        setConfigs(allConfigs);
      }
      
      setActiveConfig(active);
    } catch (error) {
      console.error('EmailMethodSwitcher loadConfigs error:', error);
      toast({
        title: "Lỗi tải cấu hình",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  const switchToMethod = async (targetMethod: 'N8N' | 'DIRECT') => {
    try {
      setSwitching(true);
      
      // Tìm config với method mong muốn
      const targetConfig = configs.find(c => c.email_method === targetMethod);
      
      if (!targetConfig) {
        // Nếu không có config, tạo mới (chỉ cho DIRECT)
        if (targetMethod === 'DIRECT') {
          await createDefaultDirectConfig();
        } else {
          throw new Error(`Không tìm thấy cấu hình ${targetMethod}. N8N config should already exist.`);
        }
        return;
      }

      // Chuyển active config
      await EmailConfigService.switchActiveConfig(targetConfig.config_name);
      
      // Reload configs
      await loadConfigs();
      
      onMethodChanged?.(targetMethod);
      
      toast({
        title: "Chuyển đổi thành công",
        description: `Đã chuyển sang phương thức ${targetMethod}`,
        variant: "default"
      });

    } catch (error) {
      toast({
        title: "Lỗi chuyển đổi",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setSwitching(false);
    }
  };

  const createDefaultDirectConfig = async () => {
    // Mở dialog để user nhập thông tin sender
    setShowSenderDialog(true);
  };

  const createDefaultN8NConfig = async () => {
    try {
      const defaultN8NConfig = {
        config_name: 'N8N Default',
        email_method: 'N8N' as const,
        is_active: true,
        description: 'Default N8N webhook configuration for HR automation',
        n8n_webhook_url: 'https://n8n.kienthanhtin.com/webhook/hr-automation',
        support_html: true,
        support_plaintext: true,
        max_emails_per_hour: 1000,
        max_emails_per_day: 5000
      };

      await EmailConfigService.createConfig(defaultN8NConfig);
      await loadConfigs();
      
      toast({
        title: "N8N cấu hình đã tạo",
        description: "N8N Workflow đã sẵn sàng để sử dụng",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Lỗi tạo N8N config",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const [showSenderDialog, setShowSenderDialog] = useState(false);
  const [senderForm, setSenderForm] = useState({
    senderEmail: '',
    senderName: '',
    password: '',
    passwordType: 'app_password' as 'app_password' | 'personal'
  });
  const [showPassword, setShowPassword] = useState(false);
  
  // State for editing existing config
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingConfig, setEditingConfig] = useState<EmailConfig | null>(null);
  const [editForm, setEditForm] = useState({
    config_name: '',
    email_method: 'DIRECT' as 'DIRECT' | 'N8N',
    smtp_host: '',
    smtp_port: 587,
    smtp_username: '',
    smtp_password: '',
    smtp_from_email: '',
    smtp_from_name: '',
    smtp_use_tls: true,
    smtp_use_ssl: false,
    n8n_webhook_url: '',
    description: '',
    max_emails_per_hour: 100,
    max_emails_per_day: 1000
  });
  const [showEditPassword, setShowEditPassword] = useState(false);
  
  // State for testing email
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');

  const openEditConfig = async (config: EmailConfig) => {
    setEditingConfig(config);
    
    // Load password from database for convenience
    let loadedPassword = '';
    try {
      // Try to get password from configService
      const key = `email.config.${config.config_name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.password`;
      console.log('📧 Attempting to load password with key:', key);
      const passwordConfig = await configService.getConfig(key);
      if (passwordConfig?.value) {
        loadedPassword = passwordConfig.value;
        console.log('📧 Loaded existing password for config:', config.config_name, 'length:', loadedPassword.length);
      } else {
        console.log('📧 No password config found or empty value');
      }
    } catch (error) {
      console.warn('Could not load existing password:', error);
    }
    
    setEditForm({
      config_name: config.config_name,
      email_method: config.email_method,
      smtp_host: config.smtp_host ?? '',
      smtp_port: config.smtp_port ?? 587,
      smtp_username: config.smtp_username ?? '',
      smtp_password: loadedPassword, // Load existing password
      smtp_from_email: config.smtp_from_email ?? '',
      smtp_from_name: config.smtp_from_name ?? '',
      smtp_use_tls: config.smtp_use_tls ?? true,
      smtp_use_ssl: config.smtp_use_ssl ?? false,
      n8n_webhook_url: config.n8n_webhook_url ?? '',
      description: config.description ?? '',
      max_emails_per_hour: config.max_emails_per_hour ?? 100,
      max_emails_per_day: config.max_emails_per_day ?? 1000
    });
    setShowEditDialog(true);
    setTestEmail(''); // Reset test email
  };

  const updateConfig = async () => {
    if (!editingConfig) return;

    try {
      setSwitching(true);
      await EmailConfigService.updateConfig(editingConfig.config_name, editForm);
      await loadConfigs();
      setShowEditDialog(false);
      setEditingConfig(null);
      
      toast({
        title: "Cập nhật thành công",
        description: `Đã cập nhật cấu hình ${editForm.config_name}`,
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Lỗi cập nhật",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setSwitching(false);
    }
  };

  // Helper function to get test password
  const getTestPassword = async (): Promise<string> => {
    let testPassword = editForm.smtp_password;
    
    if (!testPassword || testPassword.trim() === '') {
      console.log('📧 Form password is empty, trying to get from configService...');
      
      if (editingConfig) {
        try {
          const key = `email.config.${editingConfig.config_name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.password`;
          const passwordConfig = await configService.getConfig(key);
          if (passwordConfig?.value) {
            testPassword = passwordConfig.value;
            console.log('📧 Successfully loaded password from configService for testing');
          } else {
            console.log('📧 No password found in configService');
          }
        } catch (error) {
          console.warn('📧 Failed to load password from configService:', error);
        }
      }
      
      // If still no password, use default for testing
      if (!testPassword || testPassword.trim() === '') {
        testPassword = DEFAULT_TEST_PASSWORD;
        console.log('🔧 Using default password for testing');
      }
    }
    
    return testPassword;
  };

  // Helper function to validate required fields
  const validateRequiredFields = (): boolean => {
    if (!editForm.smtp_host || !editForm.smtp_username) {
      const missing = [];
      if (!editForm.smtp_host) missing.push('SMTP Host');
      if (!editForm.smtp_username) missing.push('Username');
      
      toast({
        title: "Thiếu thông tin",
        description: `Vui lòng điền đầy đủ: ${missing.join(', ')}`,
        variant: "destructive"
      });
      return false;
    }
    return true;
  };

  // Helper function to perform SMTP connection test
  const performSMTPTest = async (testPassword: string): Promise<boolean> => {
    const connectionResult = await EmailConfigService.testSMTPConnection(
      editForm.smtp_host,
      editForm.smtp_port,
      editForm.smtp_username,
      testPassword,
      editForm.smtp_use_tls
    );
    
    if (!connectionResult.success) {
      toast({
        title: "Lỗi kết nối SMTP",
        description: connectionResult.message,
        variant: "destructive"
      });
      return false;
    }
    return true;
  };

  // Helper function to send test email
  const sendTestEmailMessage = async (): Promise<void> => {
    const emailResult = await EmailConfigService.sendTestEmail(
      editingConfig!.config_name,
      testEmail,
      "Test Email từ HR System",
      "Đây là email test để kiểm tra cấu hình SMTP. Nếu bạn nhận được email này, cấu hình đã hoạt động chính xác."
    );
    
    toast({
      title: emailResult.success ? "Test thành công!" : "Test thất bại",
      description: emailResult.message,
      variant: emailResult.success ? "default" : "destructive"
    });
  };

  const testEmailConnection = async () => {
    if (!editingConfig || !testEmail) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng nhập email để test",
        variant: "destructive"
      });
      return;
    }

    try {
      setTesting(true);
      
      if (editForm.email_method === 'DIRECT') {
        // Debug logging
        console.log('🔍 Debug editForm:', {
          smtp_host: editForm.smtp_host,
          smtp_username: editForm.smtp_username,
          smtp_password: editForm.smtp_password ? '***filled***' : 'empty',
          smtp_password_length: editForm.smtp_password?.length ?? 0,
          smtp_password_type: typeof editForm.smtp_password,
          smtp_password_actual: editForm.smtp_password ? editForm.smtp_password.substring(0, 4) + '***' : 'null'
        });

        const testPassword = await getTestPassword();
        console.log('🔑 Final testPassword length:', testPassword?.length ?? 0);

        if (!validateRequiredFields()) {
          return;
        }

        const smtpTestPassed = await performSMTPTest(testPassword);
        if (!smtpTestPassed) {
          return;
        }
        
        await sendTestEmailMessage();
      } else {
        toast({
          title: "Chưa hỗ trợ",
          description: "Test email hiện chỉ hỗ trợ phương thức DIRECT SMTP",
          variant: "default"
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi test email",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const createConfigWithSender = async () => {
    if (!senderForm.senderEmail || !senderForm.password) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng điền đầy đủ email và password",
        variant: "destructive"
      });
      return;
    }

    const directConfig = {
      config_name: `SMTP-${senderForm.senderEmail.split('@')[0]}`,
      email_method: 'DIRECT' as const,
      is_active: true,
      description: `SMTP cho ${senderForm.senderEmail} - thay thế N8N`,
      smtp_host: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_username: senderForm.senderEmail,
      smtp_password: senderForm.password,
      smtp_from_email: senderForm.senderEmail,
      smtp_from_name: senderForm.senderName || 'HR Team',
      smtp_use_tls: true,
      smtp_use_ssl: false,
      max_emails_per_hour: senderForm.passwordType === 'app_password' ? 500 : 100,
      max_emails_per_day: senderForm.passwordType === 'app_password' ? 2000 : 500,
      support_html: true,
      support_plaintext: true
    };

    try {
      await EmailConfigService.createConfig(directConfig);
      await loadConfigs();
      setShowSenderDialog(false);
      setSenderForm({ senderEmail: '', senderName: '', password: '', passwordType: 'app_password' });
      
      toast({
        title: "Tạo cấu hình thành công",
        description: `SMTP cho ${senderForm.senderEmail} đã sẵn sàng`,
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Lỗi tạo cấu hình",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  // Production UI - Always render full functionality

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>Đang tải cấu hình...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentMethod = activeConfig?.email_method;
  const hasN8NConfig = configs.some(c => c.email_method === 'N8N');
  const hasDirectConfig = configs.some(c => c.email_method === 'DIRECT');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Chuyển đổi phương thức gửi email
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Status */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Phương thức hiện tại:</p>
              <div className="flex items-center gap-2 mt-1">
                {currentMethod === 'N8N' ? (
                  <>
                    <Zap className="h-4 w-4 text-blue-500" />
                    <Badge variant="default">N8N Workflow</Badge>
                  </>
                ) : currentMethod === 'DIRECT' ? (
                  <>
                    <Mail className="h-4 w-4 text-green-500" />
                    <Badge variant="default">SMTP Trực tiếp</Badge>
                  </>
                ) : (
                  <Badge variant="secondary">Chưa cấu hình</Badge>
                )}
              </div>
            </div>
            {activeConfig && (
              <div className="flex items-center gap-2">
                <Badge variant="outline">
                  {activeConfig.config_name}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEditConfig(activeConfig)}
                  disabled={switching}
                >
                  <Settings className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Switch Options */}
        <div className="space-y-3">
          {/* Switch to DIRECT */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-green-500" />
              <div>
                <p className="font-medium">SMTP Trực tiếp</p>
                <p className="text-sm text-gray-600">
                  Gửi qua Gmail SMTP (it@kienthanhtin.com)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {hasDirectConfig && (
                <CheckCircle className="h-4 w-4 text-green-500" />
              )}
              <Button
                variant={currentMethod === 'DIRECT' ? 'secondary' : 'default'}
                size="sm"
                disabled={switching || currentMethod === 'DIRECT'}
                onClick={() => switchToMethod('DIRECT')}
              >
                {switching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : currentMethod === 'DIRECT' ? (
                  'Đang sử dụng'
                ) : (
                  'Chuyển sang'
                )}
              </Button>
            </div>
          </div>

          {/* Switch to N8N */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-3">
              <Zap className="h-5 w-5 text-blue-500" />
              <div>
                <p className="font-medium">N8N Workflow</p>
                <p className="text-sm text-gray-600">
                  Gửi qua N8N automation
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {hasN8NConfig && (
                <CheckCircle className="h-4 w-4 text-green-500" />
              )}
              <Button
                variant={currentMethod === 'N8N' ? 'secondary' : 'outline'}
                size="sm"
                disabled={switching || currentMethod === 'N8N' || !hasN8NConfig}
                onClick={() => switchToMethod('N8N')}
              >
                {switching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : currentMethod === 'N8N' ? (
                  'Đang sử dụng'
                ) : !hasN8NConfig ? (
                  'Chưa có config'
                ) : (
                  'Chuyển sang'
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Setup Guide */}
        {!hasDirectConfig && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Chưa có cấu hình SMTP trực tiếp.</strong>
              <br />
              Nhấn "Chuyển sang" để tự động tạo cấu hình Gmail SMTP mặc định.
              <br />
              <span className="text-sm text-gray-600">
                Lưu ý: Bạn cần điền App Password sau khi tạo.
              </span>
            </AlertDescription>
          </Alert>
        )}

        {/* Migration Flow Visual */}
        {currentMethod === 'N8N' && (
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center gap-2 text-yellow-800">
              <AlertCircle className="h-4 w-4" />
              <span className="font-medium">Khuyến nghị:</span>
            </div>
            <div className="flex items-center gap-2 mt-2 text-sm">
              <Badge variant="outline">N8N (hiện tại)</Badge>
              <ArrowRight className="h-3 w-3" />
              <Badge variant="default">SMTP Direct</Badge>
              <span className="text-gray-600">để tránh lỗi host N8N</span>
            </div>
          </div>
        )}
      </CardContent>

      {/* Dialog cấu hình email người gửi */}
      <Dialog open={showSenderDialog} onOpenChange={setShowSenderDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Cấu hình email người gửi
            </DialogTitle>
            <DialogDescription>
              Nhập thông tin email để tạo cấu hình SMTP mới
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Email người gửi */}
            <div>
              <Label htmlFor="senderEmail">Email người gửi *</Label>
              <Input
                id="senderEmail"
                type="email"
                placeholder="example@gmail.com hoặc it@kienthanhtin.com"
                value={senderForm.senderEmail}
                onChange={(e) => setSenderForm(prev => ({ ...prev, senderEmail: e.target.value }))}
              />
            </div>

            {/* Tên người gửi */}
            <div>
              <Label htmlFor="senderName">Tên hiển thị</Label>
              <Input
                id="senderName"
                placeholder="HR Team - Kiên Thành Tín"
                value={senderForm.senderName}
                onChange={(e) => setSenderForm(prev => ({ ...prev, senderName: e.target.value }))}
              />
            </div>

            {/* Loại password */}
            <div>
              <Label>Loại mật khẩu</Label>
              <Select 
                value={senderForm.passwordType} 
                onValueChange={(value: 'app_password' | 'personal') => 
                  setSenderForm(prev => ({ ...prev, passwordType: value, password: '' }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="app_password">
                    App Password (Google) - Khuyến nghị
                  </SelectItem>
                  <SelectItem value="personal">
                    Mật khẩu cá nhân
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Password */}
            <div>
              <Label htmlFor="password">
                {senderForm.passwordType === 'app_password' ? 'App Password *' : 'Mật khẩu *'}
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    senderForm.passwordType === 'app_password' 
                      ? "16 ký tự từ Google App Password" 
                      : "Mật khẩu Gmail của bạn"
                  }
                  value={senderForm.password}
                  onChange={(e) => setSenderForm(prev => ({ ...prev, password: e.target.value }))}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              
              {/* Password helper */}
              {senderForm.passwordType === 'app_password' && (
                <p className="text-xs text-blue-600 mt-1">
                  ℹ️ Tạo App Password tại: Google Account → Security → 2-Step Verification → App passwords
                </p>
              )}
              {senderForm.passwordType === 'personal' && (
                <div className="text-xs text-amber-600 mt-1">
                  ⚠️ Cần bật "Less secure app access" hoặc dùng App Password để bảo mật hơn
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowSenderDialog(false)}
              >
                Hủy
              </Button>
              <Button
                onClick={createConfigWithSender}
                disabled={!senderForm.senderEmail || !senderForm.password}
              >
                <Key className="h-4 w-4 mr-2" />
                Tạo cấu hình SMTP
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog chỉnh sửa cấu hình email */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Cập nhật cấu hình email: {editForm.config_name}
            </DialogTitle>
            <DialogDescription>
              Chỉnh sửa thông tin cấu hình email hiện tại
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Tên cấu hình */}
            <div>
              <Label htmlFor="editConfigName">Tên cấu hình</Label>
              <Input
                id="editConfigName"
                value={editForm.config_name}
                onChange={(e) => setEditForm(prev => ({ ...prev, config_name: e.target.value }))}
                placeholder="Tên cấu hình..."
              />
            </div>

            {/* Mô tả */}
            <div>
              <Label htmlFor="editDescription">Mô tả</Label>
              <Input
                id="editDescription"
                value={editForm.description}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Mô tả cấu hình..."
              />
            </div>

            {/* Phương thức email */}
            <div>
              <Label>Phương thức gửi email</Label>
              <Select 
                value={editForm.email_method} 
                onValueChange={(value: 'DIRECT' | 'N8N') => 
                  setEditForm(prev => ({ ...prev, email_method: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DIRECT">SMTP Trực tiếp</SelectItem>
                  <SelectItem value="N8N">N8N Workflow</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Cấu hình SMTP (chỉ hiển thị khi method = DIRECT) */}
            {editForm.email_method === 'DIRECT' && (
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-medium text-sm">Cấu hình SMTP</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="editSmtpHost">SMTP Host</Label>
                    <Input
                      id="editSmtpHost"
                      value={editForm.smtp_host}
                      onChange={(e) => setEditForm(prev => ({ ...prev, smtp_host: e.target.value }))}
                      placeholder="smtp.gmail.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="editSmtpPort">SMTP Port</Label>
                    <Input
                      id="editSmtpPort"
                      type="number"
                      value={editForm.smtp_port}
                      onChange={(e) => setEditForm(prev => ({ ...prev, smtp_port: parseInt(e.target.value) || 587 }))}
                      placeholder="587"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="editSmtpUsername">Username</Label>
                  <Input
                    id="editSmtpUsername"
                    value={editForm.smtp_username}
                    onChange={(e) => setEditForm(prev => ({ ...prev, smtp_username: e.target.value }))}
                    placeholder="your-email@gmail.com"
                  />
                </div>

                <div>
                  <Label htmlFor="editSmtpPassword">Password</Label>
                  {editingConfig && !editForm.smtp_password && (
                    <p className="text-xs text-amber-600 mb-1">
                      ⚠️ Password không hiển thị vì lý do bảo mật. Nhập lại để test hoặc cập nhật.
                    </p>
                  )}
                  <div className="relative">
                    <Input
                      id="editSmtpPassword"
                      type={showEditPassword ? "text" : "password"}
                      value={editForm.smtp_password}
                      onChange={(e) => {
                        console.log('🔑 Password changed:', e.target.value ? '***filled***' : 'empty');
                        setEditForm(prev => ({ ...prev, smtp_password: e.target.value }));
                      }}
                      placeholder={editingConfig ? "Nhập lại password để test/cập nhật" : "App Password hoặc mật khẩu"}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowEditPassword(!showEditPassword)}
                    >
                      {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="editFromEmail">Email người gửi</Label>
                    <Input
                      id="editFromEmail"
                      type="email"
                      value={editForm.smtp_from_email}
                      onChange={(e) => setEditForm(prev => ({ ...prev, smtp_from_email: e.target.value }))}
                      placeholder="hr@company.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="editFromName">Tên người gửi</Label>
                    <Input
                      id="editFromName"
                      value={editForm.smtp_from_name}
                      onChange={(e) => setEditForm(prev => ({ ...prev, smtp_from_name: e.target.value }))}
                      placeholder="HR Team"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="editMaxHour">Max emails/giờ</Label>
                    <Input
                      id="editMaxHour"
                      type="number"
                      value={editForm.max_emails_per_hour}
                      onChange={(e) => setEditForm(prev => ({ ...prev, max_emails_per_hour: parseInt(e.target.value) || 100 }))}
                      placeholder="100"
                    />
                  </div>
                  <div>
                    <Label htmlFor="editMaxDay">Max emails/ngày</Label>
                    <Input
                      id="editMaxDay"
                      type="number"
                      value={editForm.max_emails_per_day}
                      onChange={(e) => setEditForm(prev => ({ ...prev, max_emails_per_day: parseInt(e.target.value) || 1000 }))}
                      placeholder="1000"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Cấu hình N8N (chỉ hiển thị khi method = N8N) */}
            {editForm.email_method === 'N8N' && (
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-medium text-sm">Cấu hình N8N</h4>
                
                <div>
                  <Label htmlFor="editN8nUrl">N8N Webhook URL</Label>
                  <Input
                    id="editN8nUrl"
                    value={editForm.n8n_webhook_url}
                    onChange={(e) => setEditForm(prev => ({ ...prev, n8n_webhook_url: e.target.value }))}
                    placeholder="https://n8n.kienthanhtin.com/webhook/hr-automation"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="editN8nMaxHour">Max emails/giờ</Label>
                    <Input
                      id="editN8nMaxHour"
                      type="number"
                      value={editForm.max_emails_per_hour}
                      onChange={(e) => setEditForm(prev => ({ ...prev, max_emails_per_hour: parseInt(e.target.value) || 1000 }))}
                      placeholder="1000"
                    />
                  </div>
                  <div>
                    <Label htmlFor="editN8nMaxDay">Max emails/ngày</Label>
                    <Input
                      id="editN8nMaxDay"
                      type="number"
                      value={editForm.max_emails_per_day}
                      onChange={(e) => setEditForm(prev => ({ ...prev, max_emails_per_day: parseInt(e.target.value) || 5000 }))}
                      placeholder="5000"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Test Email Section */}
            {editForm.email_method === 'DIRECT' && (
              <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Test kết nối email
                </h4>
                
                {/* Show requirements */}
                {(!editForm.smtp_host || !editForm.smtp_username || !editForm.smtp_password) && (
                  <div className="p-2 bg-amber-100 border border-amber-300 rounded text-sm">
                    <p className="font-medium text-amber-800">Cần điền đầy đủ để test:</p>
                    <ul className="mt-1 text-amber-700 list-disc list-inside text-xs">
                      {!editForm.smtp_host && <li>SMTP Host</li>}
                      {!editForm.smtp_username && <li>Username</li>}
                      {!editForm.smtp_password && <li>Password</li>}
                    </ul>
                  </div>
                )}
                <div>
                  <Label htmlFor="testEmail">Email nhận test</Label>
                  <Input
                    id="testEmail"
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="your-email@example.com"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={testEmailConnection}
                  disabled={testing || !testEmail || !editForm.smtp_host || !editForm.smtp_username}
                  className="w-full"
                >
                  {testing ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Mail className="h-4 w-4 mr-2" />
                  )}
                  {testing ? "Đang gửi test..." : "Gửi email test"}
                </Button>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowEditDialog(false)}
                disabled={switching}
              >
                Hủy
              </Button>
              <Button
                onClick={updateConfig}
                disabled={switching || !editForm.config_name}
              >
                {switching ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Settings className="h-4 w-4 mr-2" />
                )}
                Cập nhật cấu hình
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}