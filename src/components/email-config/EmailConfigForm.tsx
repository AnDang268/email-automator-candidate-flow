import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Eye, EyeOff, AlertCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmailConfigService } from "@/services/emailConfigService";
import {
  EmailConfig,
  EmailConfigInsert,
  EMAIL_PROVIDERS,
} from "@/types/emailConfig";
import { EmailProviderGuide } from "./EmailProviderGuide";

interface EmailConfigFormProps {
  config?: EmailConfig | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export const EmailConfigForm: React.FC<EmailConfigFormProps> = ({
  config,
  onSuccess,
  onCancel,
}) => {
  const [formData, setFormData] = useState<EmailConfigInsert>({
    config_name: "",
    email_method: "DIRECT",
    smtp_host: "",
    smtp_port: 587,
    smtp_username: "",
    smtp_password: "",
    smtp_from_email: "",
    smtp_from_name: "",
    smtp_use_tls: true,
    smtp_use_ssl: false,
    max_emails_per_hour: 100,
    max_emails_per_day: 1000,
    support_html: true,
    support_plaintext: true,
    description: "",
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [testing, setTesting] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const { toast } = useToast();

  useEffect(() => {
    if (config) {
      setFormData({
        config_name: config.config_name,
        email_method: config.email_method,
        smtp_host: config.smtp_host || "",
        smtp_port: config.smtp_port || 587,
        smtp_username: config.smtp_username || "",
        smtp_password: config.smtp_password || "",
        smtp_from_email: config.smtp_from_email || "",
        smtp_from_name: config.smtp_from_name || "",
        smtp_use_tls: config.smtp_use_tls ?? true,
        smtp_use_ssl: config.smtp_use_ssl ?? false,
        max_emails_per_hour: config.max_emails_per_hour || 100,
        max_emails_per_day: config.max_emails_per_day || 1000,
        support_html: config.support_html ?? true,
        support_plaintext: config.support_plaintext ?? true,
        description: config.description || "",
      });
    }
  }, [config]);

  const handleProviderSelect = (providerName: string) => {
    setSelectedProvider(providerName);
    const provider = EMAIL_PROVIDERS.find((p) => p.name === providerName);
    if (provider && provider.name !== "Custom SMTP") {
      setFormData((prev) => ({
        ...prev,
        smtp_host: provider.smtp_host,
        smtp_port: provider.smtp_port,
        smtp_use_tls: provider.smtp_use_tls,
        smtp_use_ssl: provider.smtp_use_ssl,
      }));
    }
  };

  const handleTestConnection = async () => {
    if (formData.email_method !== "DIRECT") return;

    const validation = EmailConfigService.validateSMTPConfig(formData);
    if (!validation.isValid) {
      toast({
        title: "Lỗi validation",
        description: validation.errors.join(", "),
        variant: "destructive",
      });
      return;
    }

    setTesting(true);
    try {
      const result = await EmailConfigService.testSMTPConnection(
        formData.smtp_host!,
        formData.smtp_port!,
        formData.smtp_username!,
        formData.smtp_password!,
        formData.smtp_use_tls!,
      );

      if (result.success) {
        toast({
          title: "Kết nối thành công",
          description: result.message,
        });
      } else {
        toast({
          title: "Kết nối thất bại",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi test kết nối",
        description: "Không thể test kết nối SMTP",
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = EmailConfigService.validateSMTPConfig(formData);
    if (!validation.isValid) {
      toast({
        title: "Lỗi validation",
        description: validation.errors.join(", "),
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      if (formData.email_method === "DIRECT") {
        const accounts = await EmailConfigService.getSMTPAccounts();
        if (config) {
          // Editing existing account
          const updatedAccounts = accounts.map(acc => {
            if (acc.id === config.id) {
              return {
                ...acc,
                ...formData,
                updated_at: new Date().toISOString(),
              } as EmailConfig;
            }
            return acc;
          });
          await EmailConfigService.saveSMTPAccounts(updatedAccounts);
          toast({
            title: "Thành công",
            description: "Đã cập nhật cấu hình email",
          });
        } else {
          // Creating new account
          const newAccount = {
            id: formData.smtp_username?.replace(/[^a-zA-Z0-9]/g, "_") || `smtp_${Date.now()}`,
            config_name: formData.config_name,
            email_method: "DIRECT" as const,
            is_active: true,
            smtp_host: formData.smtp_host,
            smtp_port: formData.smtp_port,
            smtp_username: formData.smtp_username,
            smtp_password: formData.smtp_password,
            smtp_from_email: formData.smtp_from_email,
            smtp_from_name: formData.smtp_from_name,
            smtp_use_tls: formData.smtp_use_tls,
            smtp_use_ssl: formData.smtp_use_ssl,
            is_default: accounts.length === 0, // default if first
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          const updatedAccounts = [...accounts, newAccount];
          await EmailConfigService.saveSMTPAccounts(updatedAccounts);
          toast({
            title: "Thành công",
            description: "Đã tạo cấu hình email mới",
          });
        }
      } else {
        // N8N flow
        if (config) {
          await EmailConfigService.updateConfig({
            id: config.id,
            ...formData,
          });
          toast({
            title: "Thành công",
            description: "Đã cập nhật cấu hình email",
          });
        } else {
          await EmailConfigService.createConfig(formData);
          toast({
            title: "Thành công",
            description: "Đã tạo cấu hình email mới",
          });
        }
      }
      onSuccess();
    } catch (error) {
      console.error("Error saving config:", error);

      // More detailed error message
      let errorMessage = "Không thể lưu cấu hình email";
      if (error instanceof Error) {
        if (error.message.includes("permission")) {
          errorMessage = "Lỗi quyền truy cập database";
        } else if (error.message.includes("validation")) {
          errorMessage = "Dữ liệu không hợp lệ";
        } else if (error.message.includes("duplicate")) {
          errorMessage = "Tên cấu hình đã tồn tại";
        } else {
          errorMessage = `Lỗi: ${error.message}`;
        }
      }

      toast({
        title: "Lỗi lưu cấu hình",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Information */}
      <div className="space-y-4">
        <div>
          <Label htmlFor="config_name">Tên cấu hình *</Label>
          <Input
            id="config_name"
            value={formData.config_name}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, config_name: e.target.value }))
            }
            placeholder="VD: Gmail SMTP, Outlook SMTP..."
            required
          />
        </div>

        <div>
          <Label htmlFor="description">Mô tả</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, description: e.target.value }))
            }
            placeholder="Mô tả ngắn về cấu hình này..."
            rows={2}
          />
        </div>

        <div>
          <Label htmlFor="email_method">Phương thức gửi email *</Label>
          <Select
            value={formData.email_method}
            onValueChange={(value: "N8N" | "DIRECT") =>
              setFormData((prev) => ({ ...prev, email_method: value }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="N8N">N8N Webhook</SelectItem>
              <SelectItem value="DIRECT">Direct SMTP</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* SMTP Configuration (only for DIRECT method) */}
      {formData.email_method === "DIRECT" && (
        <div className="space-y-4 border-t pt-4">
          <h3 className="text-lg font-semibold">Cấu hình SMTP</h3>

          {/* Provider Selection */}
          <div>
            <Label htmlFor="provider">Nhà cung cấp email</Label>
            <Select onValueChange={handleProviderSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn nhà cung cấp hoặc tùy chỉnh" />
              </SelectTrigger>
              <SelectContent>
                {EMAIL_PROVIDERS.map((provider) => (
                  <SelectItem key={provider.name} value={provider.name}>
                    {provider.name} - {provider.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="smtp_host">SMTP Host *</Label>
              <Input
                id="smtp_host"
                value={formData.smtp_host}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    smtp_host: e.target.value,
                  }))
                }
                placeholder="smtp.gmail.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="smtp_port">SMTP Port *</Label>
              <Input
                id="smtp_port"
                type="number"
                value={formData.smtp_port}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    smtp_port: parseInt(e.target.value),
                  }))
                }
                placeholder="587"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="smtp_username">Username/Email *</Label>
            <Input
              id="smtp_username"
              value={formData.smtp_username}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  smtp_username: e.target.value,
                }))
              }
              placeholder="your-email@gmail.com"
              required
            />
          </div>

          <div>
            <Label htmlFor="smtp_password">Password/App Password *</Label>
            <div className="relative">
              <Input
                id="smtp_password"
                type={showPassword ? "text" : "password"}
                value={formData.smtp_password}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    smtp_password: e.target.value,
                  }))
                }
                placeholder="App password hoặc mật khẩu email"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="smtp_from_email">From Email *</Label>
              <Input
                id="smtp_from_email"
                type="email"
                value={formData.smtp_from_email}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    smtp_from_email: e.target.value,
                  }))
                }
                placeholder="noreply@company.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="smtp_from_name">From Name *</Label>
              <Input
                id="smtp_from_name"
                value={formData.smtp_from_name}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    smtp_from_name: e.target.value,
                  }))
                }
                placeholder="HR Department"
                required
              />
            </div>
          </div>

          {/* Security Settings */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <Switch
                id="smtp_use_tls"
                checked={formData.smtp_use_tls}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, smtp_use_tls: checked }))
                }
              />
              <Label htmlFor="smtp_use_tls">Sử dụng TLS</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="smtp_use_ssl"
                checked={formData.smtp_use_ssl}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, smtp_use_ssl: checked }))
                }
              />
              <Label htmlFor="smtp_use_ssl">Sử dụng SSL</Label>
            </div>
          </div>

          {/* Provider Guide */}
          {selectedProvider && (
            <EmailProviderGuide provider={selectedProvider} />
          )}

          {/* Test Connection Button */}
          <Button
            type="button"
            variant="outline"
            onClick={handleTestConnection}
            disabled={
              testing ||
              !formData.smtp_host ||
              !formData.smtp_username ||
              !formData.smtp_password
            }
          >
            {testing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Đang test...
              </>
            ) : (
              "Test kết nối SMTP"
            )}
          </Button>
        </div>
      )}

      {/* N8N Configuration (only for N8N method) */}
      {formData.email_method === "N8N" && (
        <div className="space-y-4 border-t pt-4">
          <h3 className="text-lg font-semibold">Cấu hình N8N Webhook</h3>

          <div>
            <Label htmlFor="n8n_webhook_url">N8N Webhook URL *</Label>
            <Input
              id="n8n_webhook_url"
              type="url"
              value={
                formData.n8n_webhook_url ||
                "https://n8n.kienthanhtin.com/webhook/hr-automation"
              }
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  n8n_webhook_url: e.target.value,
                }))
              }
              placeholder="https://n8n.kienthanhtin.com/webhook/hr-automation"
              required
            />
            <p className="text-sm text-gray-500 mt-1">
              URL webhook của N8N workflow để xử lý email tự động
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-800">
                  Lưu ý N8N Configuration
                </h4>
                <p className="text-sm text-blue-700 mt-1">
                  N8N workflow sẽ nhận payload và xử lý gửi email tự động. Đảm
                  bảo webhook URL đã được cấu hình đúng trong N8N.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rate Limiting */}
      <div className="space-y-4 border-t pt-4">
        <h3 className="text-lg font-semibold">Giới hạn gửi email</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="max_emails_per_hour">Tối đa email/giờ</Label>
            <Input
              id="max_emails_per_hour"
              type="number"
              value={formData.max_emails_per_hour}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  max_emails_per_hour: parseInt(e.target.value),
                }))
              }
              min="1"
              max="1000"
            />
          </div>
          <div>
            <Label htmlFor="max_emails_per_day">Tối đa email/ngày</Label>
            <Input
              id="max_emails_per_day"
              type="number"
              value={formData.max_emails_per_day}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  max_emails_per_day: parseInt(e.target.value),
                }))
              }
              min="1"
              max="10000"
            />
          </div>
        </div>
      </div>

      {/* Template Support */}
      <div className="space-y-4 border-t pt-4">
        <h3 className="text-lg font-semibold">Hỗ trợ template</h3>
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2">
            <Switch
              id="support_html"
              checked={formData.support_html}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, support_html: checked }))
              }
            />
            <Label htmlFor="support_html">Hỗ trợ HTML</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="support_plaintext"
              checked={formData.support_plaintext}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, support_plaintext: checked }))
              }
            />
            <Label htmlFor="support_plaintext">Hỗ trợ Plain Text</Label>
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex items-center space-x-2 pt-4 border-t">
        <Button type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Đang lưu...
            </>
          ) : config ? (
            "Cập nhật"
          ) : (
            "Tạo cấu hình"
          )}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Hủy
        </Button>
      </div>
    </form>
  );
};
