/**
 * 👤 Sender Configuration Form
 *
 * Component form để cấu hình thông tin người gửi email linh hoạt
 * Hỗ trợ thay đổi email, tên hiển thị và loại password
 */

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  User,
  Mail,
  Key,
  Eye,
  EyeOff,
  TestTube,
  AlertCircle,
  CheckCircle,
  Loader2,
  HelpCircle,
} from "lucide-react";

interface SenderConfigFormProps {
  initialData?: {
    senderEmail: string;
    senderName: string;
    password: string;
  };
  onSave?: (data: SenderFormData) => void;
  onTest?: (
    data: SenderFormData,
  ) => Promise<{ success: boolean; message: string }>;
  showAdvanced?: boolean;
}

export interface SenderFormData {
  senderEmail: string;
  senderName: string;
  password: string;
  passwordType: "app_password" | "personal";
  smtpHost: string;
  smtpPort: number;
  useTLS: boolean;
}

export default function SenderConfigForm({
  initialData,
  onSave,
  onTest,
  showAdvanced = false,
}: SenderConfigFormProps) {
  const [formData, setFormData] = useState<SenderFormData>({
    senderEmail: initialData?.senderEmail || "",
    senderName: initialData?.senderName || "",
    password: initialData?.password || "",
    passwordType: "app_password",
    smtpHost: "smtp.gmail.com",
    smtpPort: 587,
    useTLS: true,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // Auto-detect SMTP settings based on email domain
  const handleEmailChange = (email: string) => {
    setFormData((prev) => ({ ...prev, senderEmail: email }));

    const domain = email.split("@")[1]?.toLowerCase();
    if (domain) {
      let smtpSettings = { host: "smtp.gmail.com", port: 587 }; // Default to Gmail

      switch (domain) {
        case "gmail.com":
          smtpSettings = { host: "smtp.gmail.com", port: 587 };
          break;
        case "outlook.com":
        case "hotmail.com":
        case "live.com":
          smtpSettings = { host: "smtp-mail.outlook.com", port: 587 };
          break;
        case "yahoo.com":
          smtpSettings = { host: "smtp.mail.yahoo.com", port: 587 };
          break;
        default:
          // Keep current settings for custom domains
          return;
      }

      setFormData((prev) => ({
        ...prev,
        smtpHost: smtpSettings.host,
        smtpPort: smtpSettings.port,
      }));
    }
  };

  const handleTest = async () => {
    if (!onTest) return;

    setTesting(true);
    setTestResult(null);

    try {
      const result = await onTest(formData);
      setTestResult(result);
    } catch (error) {
      setTestResult({
        success: false,
        message: error instanceof Error ? error.message : "Test failed",
      });
    } finally {
      setTesting(false);
    }
  };

  const isFormValid = formData.senderEmail && formData.password;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Cấu hình người gửi email
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Email và tên người gửi */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="senderEmail">Email người gửi *</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="senderEmail"
                type="email"
                placeholder="your-email@gmail.com"
                value={formData.senderEmail}
                onChange={(e) => handleEmailChange(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="senderName">Tên hiển thị</Label>
            <Input
              id="senderName"
              placeholder="HR Team - Công ty ABC"
              value={formData.senderName}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, senderName: e.target.value }))
              }
            />
          </div>
        </div>

        {/* Loại password */}
        <div>
          <Label>Loại mật khẩu</Label>
          <Select
            value={formData.passwordType}
            onValueChange={(value: "app_password" | "personal") =>
              setFormData((prev) => ({
                ...prev,
                passwordType: value,
                password: "",
              }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="app_password">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  App Password (Google) - Bảo mật cao
                </div>
              </SelectItem>
              <SelectItem value="personal">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  Mật khẩu cá nhân - Ít bảo mật
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Label htmlFor="password">
              {formData.passwordType === "app_password"
                ? "App Password *"
                : "Mật khẩu *"}
            </Label>
            {formData.passwordType === "app_password" && (
              <Badge variant="outline" className="text-xs">
                <HelpCircle className="h-3 w-3 mr-1" />
                16 ký tự
              </Badge>
            )}
          </div>

          <div className="relative">
            <Key className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder={
                formData.passwordType === "app_password"
                  ? "abcd efgh ijkl mnop"
                  : "Mật khẩu Gmail của bạn"
              }
              value={formData.password}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, password: e.target.value }))
              }
              className="pl-10 pr-10"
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

          {/* Password helpers */}
          {formData.passwordType === "app_password" && (
            <Alert className="mt-2">
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-1">
                  <p className="font-medium">Cách tạo App Password:</p>
                  <ol className="text-sm list-decimal list-inside space-y-1">
                    <li>Vào Google Account → Security</li>
                    <li>Bật 2-Step Verification</li>
                    <li>Tạo App Password cho "Mail"</li>
                    <li>Copy 16 ký tự vào đây</li>
                  </ol>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {formData.passwordType === "personal" && (
            <Alert variant="destructive" className="mt-2">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Cảnh báo bảo mật:</strong> Dùng mật khẩu cá nhân có thể
                gặp lỗi "Less secure app". Khuyến nghị sử dụng App Password để
                bảo mật tốt hơn.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Advanced SMTP settings */}
        {showAdvanced && (
          <div className="border-t pt-4">
            <h4 className="font-medium mb-3">Cài đặt SMTP nâng cao</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="smtpHost">SMTP Host</Label>
                <Input
                  id="smtpHost"
                  value={formData.smtpHost}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      smtpHost: e.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <Label htmlFor="smtpPort">SMTP Port</Label>
                <Input
                  id="smtpPort"
                  type="number"
                  value={formData.smtpPort}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      smtpPort: parseInt(e.target.value) || 587,
                    }))
                  }
                />
              </div>

              <div className="flex items-center space-x-2 pt-6">
                <input
                  type="checkbox"
                  id="useTLS"
                  checked={formData.useTLS}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      useTLS: e.target.checked,
                    }))
                  }
                />
                <Label htmlFor="useTLS">Use TLS</Label>
              </div>
            </div>
          </div>
        )}

        {/* Test result */}
        {testResult && (
          <Alert variant={testResult.success ? "default" : "destructive"}>
            {testResult.success ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <AlertDescription>
              <strong>
                {testResult.success ? "Test thành công!" : "Test thất bại:"}
              </strong>
              <br />
              {testResult.message}
            </AlertDescription>
          </Alert>
        )}

        {/* Actions */}
        <div className="flex justify-between pt-4">
          <Button
            variant="outline"
            onClick={handleTest}
            disabled={!isFormValid || testing || !onTest}
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <TestTube className="h-4 w-4 mr-2" />
            )}
            Test kết nối
          </Button>

          <Button onClick={() => onSave?.(formData)} disabled={!isFormValid}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Lưu cấu hình
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
