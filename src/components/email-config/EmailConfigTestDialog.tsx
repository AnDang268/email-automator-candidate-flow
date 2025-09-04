import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Mail, CheckCircle, XCircle } from "lucide-react";
import { EmailConfig } from "@/types/emailConfig";
import { EmailConfigService } from "@/services/emailConfigService";

interface EmailConfigTestDialogProps {
  config: EmailConfig;
  open: boolean;
  onClose: () => void;
}

export const EmailConfigTestDialog: React.FC<EmailConfigTestDialogProps> = ({
  config,
  open,
  onClose,
}) => {
  const [testData, setTestData] = useState({
    toEmail: "",
    subject: "Test Email từ HR System",
    body: `Xin chào,

Đây là email test từ hệ thống HR để kiểm tra cấu hình email.

Thông tin cấu hình:
- Tên: ${config.config_name}
- SMTP Host: ${config.smtp_host}
- From Email: ${config.smtp_from_email}

Nếu bạn nhận được email này, cấu hình đã hoạt động chính xác.

Trân trọng,
HR System`,
  });

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const { toast } = useToast();

  const handleTestConnection = async () => {
    if (!config.smtp_host || !config.smtp_username || !config.smtp_password) {
      toast({
        title: "Lỗi",
        description: "Cấu hình SMTP không đầy đủ",
        variant: "destructive",
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const result = await EmailConfigService.testSMTPConnection(
        config.smtp_host,
        config.smtp_port || 587,
        config.smtp_username,
        config.smtp_password,
        config.smtp_use_tls ?? true
      );

      setTestResult(result);
      
      if (result.success) {
        toast({
          title: "Kết nối thành công",
          description: "SMTP server có thể kết nối được",
        });
      } else {
        toast({
          title: "Kết nối thất bại",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      const errorResult = {
        success: false,
        message: `Lỗi kết nối: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
      setTestResult(errorResult);
      
      toast({
        title: "Lỗi test kết nối",
        description: errorResult.message,
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testData.toEmail) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập email người nhận",
        variant: "destructive",
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(testData.toEmail)) {
      toast({
        title: "Lỗi",
        description: "Định dạng email không hợp lệ",
        variant: "destructive",
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const result = await EmailConfigService.sendTestEmail(
        config.id,
        testData.toEmail,
        testData.subject,
        testData.body
      );

      setTestResult(result);
      
      if (result.success) {
        toast({
          title: "Gửi email thành công",
          description: `Email test đã được gửi đến ${testData.toEmail}`,
        });
      } else {
        toast({
          title: "Gửi email thất bại",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      const errorResult = {
        success: false,
        message: `Lỗi gửi email: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
      setTestResult(errorResult);
      
      toast({
        title: "Lỗi gửi email",
        description: errorResult.message,
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Mail className="w-5 h-5 mr-2" />
            Test Email Configuration
          </DialogTitle>
          <DialogDescription>
            Test kết nối SMTP và gửi email thử nghiệm cho cấu hình "{config.config_name}"
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Configuration Info */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold mb-2">Thông tin cấu hình</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="font-medium">SMTP Host:</span>
                <span className="ml-2">{config.smtp_host}</span>
              </div>
              <div>
                <span className="font-medium">Port:</span>
                <span className="ml-2">{config.smtp_port}</span>
              </div>
              <div>
                <span className="font-medium">Username:</span>
                <span className="ml-2">{config.smtp_username}</span>
              </div>
              <div>
                <span className="font-medium">From Email:</span>
                <span className="ml-2">{config.smtp_from_email}</span>
              </div>
              <div>
                <span className="font-medium">TLS:</span>
                <span className="ml-2">{config.smtp_use_tls ? "Có" : "Không"}</span>
              </div>
              <div>
                <span className="font-medium">SSL:</span>
                <span className="ml-2">{config.smtp_use_ssl ? "Có" : "Không"}</span>
              </div>
            </div>
          </div>

          {/* Test Connection */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">1. Test kết nối SMTP</h3>
              <Button
                variant="outline"
                onClick={handleTestConnection}
                disabled={testing}
              >
                {testing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Đang test...
                  </>
                ) : (
                  "Test kết nối"
                )}
              </Button>
            </div>

            {testResult && (
              <div className={`flex items-center p-3 rounded-lg ${
                testResult.success 
                  ? "bg-green-50 text-green-800 border border-green-200" 
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}>
                {testResult.success ? (
                  <CheckCircle className="w-5 h-5 mr-2" />
                ) : (
                  <XCircle className="w-5 h-5 mr-2" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          {/* Send Test Email */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold">2. Gửi email test</h3>
            
            <div>
              <Label htmlFor="test_email">Email người nhận *</Label>
              <Input
                id="test_email"
                type="email"
                value={testData.toEmail}
                onChange={(e) => setTestData(prev => ({ ...prev, toEmail: e.target.value }))}
                placeholder="test@example.com"
                required
              />
            </div>

            <div>
              <Label htmlFor="test_subject">Tiêu đề email</Label>
              <Input
                id="test_subject"
                value={testData.subject}
                onChange={(e) => setTestData(prev => ({ ...prev, subject: e.target.value }))}
                placeholder="Test Email Subject"
              />
            </div>

            <div>
              <Label htmlFor="test_body">Nội dung email</Label>
              <Textarea
                id="test_body"
                value={testData.body}
                onChange={(e) => setTestData(prev => ({ ...prev, body: e.target.value }))}
                rows={8}
                placeholder="Nội dung email test..."
              />
            </div>

            <Button
              onClick={handleSendTestEmail}
              disabled={testing || !testData.toEmail}
              className="w-full"
            >
              {testing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Đang gửi email...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 mr-2" />
                  Gửi email test
                </>
              )}
            </Button>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h4 className="font-semibold text-blue-800 mb-2">Hướng dẫn</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Test kết nối trước để đảm bảo SMTP server có thể kết nối</li>
              <li>• Gửi email test để kiểm tra việc gửi email thực tế</li>
              <li>• Kiểm tra cả hộp thư đến và spam folder</li>
              <li>• Đối với Gmail: cần sử dụng App Password thay vì mật khẩu thường</li>
            </ul>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
