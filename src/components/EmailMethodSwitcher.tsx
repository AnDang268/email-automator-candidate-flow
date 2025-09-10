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
import type { EmailConfig } from '@/types/emailConfig';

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
      
      setConfigs(allConfigs);
      setActiveConfig(active);
    } catch (error) {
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
        // Nếu không có config, tạo mới
        if (targetMethod === 'DIRECT') {
          await createDefaultDirectConfig();
        } else if (targetMethod === 'N8N') {
          await createDefaultN8NConfig();
        } else {
          throw new Error(`Không tìm thấy cấu hình ${targetMethod}`);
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
              <Badge variant="outline">
                {activeConfig.config_name}
              </Badge>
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
    </Card>
  );
}