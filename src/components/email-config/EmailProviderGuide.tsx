import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, ExternalLink, Shield, Key, Mail } from "lucide-react";

interface EmailProviderGuideProps {
  provider: string;
}

export const EmailProviderGuide: React.FC<EmailProviderGuideProps> = ({
  provider,
}) => {
  const getProviderGuide = (providerName: string) => {
    switch (providerName) {
      case "Gmail":
        return {
          title: "Cấu hình Gmail SMTP",
          description: "Hướng dẫn thiết lập Gmail để gửi email qua SMTP",
          steps: [
            {
              title: "Bật xác thực 2 bước (2FA)",
              description:
                "Truy cập Google Account > Security > 2-Step Verification và bật tính năng này",
              icon: Shield,
              important: true,
            },
            {
              title: "Tạo App Password",
              description:
                "Vào Google Account > Security > App passwords và tạo password cho 'Mail'",
              icon: Key,
              important: true,
            },
            {
              title: "Sử dụng thông tin sau",
              description: "SMTP Host: smtp.gmail.com, Port: 587, TLS: Bật",
              icon: Mail,
              important: false,
            },
          ],
          warnings: [
            "Không sử dụng mật khẩu Gmail thông thường",
            "App Password chỉ hiển thị 1 lần, hãy lưu lại",
            "Nếu không có 2FA, Gmail sẽ từ chối kết nối",
          ],
          links: [
            {
              title: "Hướng dẫn tạo App Password",
              url: "https://support.google.com/accounts/answer/185833",
            },
          ],
        };

      case "Outlook/Hotmail":
        return {
          title: "Cấu hình Outlook/Hotmail SMTP",
          description: "Hướng dẫn thiết lập Outlook để gửi email qua SMTP",
          steps: [
            {
              title: "Sử dụng email và password thông thường",
              description:
                "Outlook cho phép sử dụng email và password bình thường",
              icon: Mail,
              important: false,
            },
            {
              title: "Kiểm tra cài đặt bảo mật",
              description: "Đảm bảo 'Less secure app access' được bật nếu cần",
              icon: Shield,
              important: true,
            },
          ],
          warnings: [
            "Một số tài khoản có thể yêu cầu App Password",
            "Kiểm tra spam folder nếu email không đến",
          ],
          links: [
            {
              title: "Cài đặt SMTP Outlook",
              url: "https://support.microsoft.com/en-us/office/pop-imap-and-smtp-settings-8361e398-8af4-4e97-b147-6c6c4ac95353",
            },
          ],
        };

      case "Yahoo Mail":
        return {
          title: "Cấu hình Yahoo Mail SMTP",
          description: "Hướng dẫn thiết lập Yahoo Mail để gửi email qua SMTP",
          steps: [
            {
              title: "Bật xác thực 2 bước",
              description:
                "Vào Yahoo Account Security và bật 2-Step Verification",
              icon: Shield,
              important: true,
            },
            {
              title: "Tạo App Password",
              description: "Tạo App Password cho ứng dụng Mail",
              icon: Key,
              important: true,
            },
          ],
          warnings: [
            "Yahoo yêu cầu bắt buộc App Password",
            "Không thể sử dụng mật khẩu Yahoo thông thường",
          ],
          links: [
            {
              title: "Hướng dẫn Yahoo App Password",
              url: "https://help.yahoo.com/kb/generate-third-party-passwords-sln15241.html",
            },
          ],
        };

      case "SendGrid":
        return {
          title: "Cấu hình SendGrid SMTP",
          description: "Hướng dẫn thiết lập SendGrid API để gửi email",
          steps: [
            {
              title: "Tạo tài khoản SendGrid",
              description: "Đăng ký tài khoản tại sendgrid.com",
              icon: Mail,
              important: false,
            },
            {
              title: "Tạo API Key",
              description:
                "Vào Settings > API Keys và tạo key mới với quyền Mail Send",
              icon: Key,
              important: true,
            },
            {
              title: "Sử dụng API Key làm password",
              description: "Username: 'apikey', Password: API Key vừa tạo",
              icon: Shield,
              important: true,
            },
          ],
          warnings: [
            "SendGrid có giới hạn gửi email miễn phí",
            "Cần verify domain để tránh spam",
          ],
          links: [
            {
              title: "SendGrid SMTP Documentation",
              url: "https://docs.sendgrid.com/for-developers/sending-email/smtp-api-v3",
            },
          ],
        };

      case "Mailgun":
        return {
          title: "Cấu hình Mailgun SMTP",
          description: "Hướng dẫn thiết lập Mailgun để gửi email qua SMTP",
          steps: [
            {
              title: "Tạo tài khoản Mailgun",
              description: "Đăng ký tại mailgun.com và verify domain",
              icon: Mail,
              important: false,
            },
            {
              title: "Lấy SMTP credentials",
              description: "Vào Domains > chọn domain > SMTP credentials",
              icon: Key,
              important: true,
            },
          ],
          warnings: [
            "Cần verify domain trước khi gửi email",
            "Có giới hạn gửi email miễn phí",
          ],
          links: [
            {
              title: "Mailgun SMTP Guide",
              url: "https://documentation.mailgun.com/en/latest/user_manual.html#smtp",
            },
          ],
        };

      default:
        return {
          title: "Cấu hình SMTP tùy chỉnh",
          description: "Hướng dẫn chung cho việc cấu hình SMTP server",
          steps: [
            {
              title: "Liên hệ nhà cung cấp email",
              description:
                "Xin thông tin SMTP server từ nhà cung cấp dịch vụ email",
              icon: Mail,
              important: true,
            },
            {
              title: "Kiểm tra cài đặt bảo mật",
              description: "Đảm bảo SMTP server cho phép kết nối từ bên ngoài",
              icon: Shield,
              important: true,
            },
          ],
          warnings: [
            "Kiểm tra firewall và port mở",
            "Một số server yêu cầu whitelist IP",
          ],
          links: [],
        };
    }
  };

  const guide = getProviderGuide(provider);

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Info className="w-5 h-5 mr-2" />
          {guide.title}
        </CardTitle>
        <CardDescription>{guide.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Steps */}
        <div className="space-y-3">
          {guide.steps.map((step, index) => (
            <div key={index} className="flex items-start space-x-3">
              <div
                className={`p-2 rounded-lg ${step.important ? "bg-red-100" : "bg-blue-100"}`}
              >
                <step.icon
                  className={`w-4 h-4 ${step.important ? "text-red-600" : "text-blue-600"}`}
                />
              </div>
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-medium">{step.title}</h4>
                  {step.important && (
                    <Badge variant="destructive" className="text-xs">
                      Quan trọng
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Warnings */}
        {guide.warnings.length > 0 && (
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              <strong>Lưu ý quan trọng:</strong>
              <ul className="list-disc list-inside mt-2 space-y-1">
                {guide.warnings.map((warning, index) => (
                  <li key={index} className="text-sm">
                    {warning}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Links */}
        {guide.links.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">Tài liệu tham khảo:</h4>
            {guide.links.map((link, index) => (
              <a
                key={index}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center text-blue-600 hover:text-blue-800 text-sm"
              >
                <ExternalLink className="w-4 h-4 mr-1" />
                {link.title}
              </a>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
