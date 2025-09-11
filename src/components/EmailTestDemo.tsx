/**
 * 🧪 Email Test Demo Component
 * 
 * Component để test hệ thống email unified
 * Tự động sử dụng config đang active (DIRECT hoặc N8N)
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Mail, Send, Loader2, Settings, BarChart3 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { UnifiedEmailService } from '@/services/unifiedEmailService';
import { AuthEmailService } from '@/services/authEmailService';

export default function EmailTestDemo() {
  const [emailType, setEmailType] = useState<string>('custom');
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [fullName, setFullName] = useState('');
  const [sending, setSending] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const { toast } = useToast();

  const handleSendEmail = async () => {
    if (!recipient) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng nhập email người nhận",
        variant: "destructive"
      });
      return;
    }

    try {
      setSending(true);

      let result;

      switch (emailType) {
        case 'activation':
          if (!fullName) {
            toast({
              title: "Thiếu thông tin",
              description: "Vui lòng nhập tên đầy đủ",
              variant: "destructive"
            });
            return;
          }
          result = await AuthEmailService.sendActivationEmail(recipient, fullName);
          break;

        case 'password_reset':
          result = await AuthEmailService.sendPasswordResetEmail(recipient);
          break;

        case 'welcome':
          if (!fullName) {
            toast({
              title: "Thiếu thông tin",
              description: "Vui lòng nhập tên đầy đủ",
              variant: "destructive"
            });
            return;
          }
          result = await AuthEmailService.sendWelcomeEmail(recipient, fullName);
          break;

        case 'custom':
          if (!subject || !content) {
            toast({
              title: "Thiếu thông tin",
              description: "Vui lòng nhập chủ đề và nội dung",
              variant: "destructive"
            });
            return;
          }
          const emailResult = await UnifiedEmailService.sendEmail({
            to: recipient,
            subject: subject,
            htmlContent: content.replace(/\n/g, '<br>')
          });
          result = emailResult.success;
          break;

        default:
          toast({
            title: "Lỗi",
            description: "Loại email không được hỗ trợ",
            variant: "destructive"
          });
          return;
      }

      if (result) {
        toast({
          title: "Thành công!",
          description: "Email đã được gửi thành công",
          variant: "default"
        });
        // Reset form
        setRecipient('');
        setSubject('');
        setContent('');
        setFullName('');
      }
    } catch (error) {
      console.error('Send email error:', error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi gửi email",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  const loadEmailStats = async () => {
    try {
      setLoadingStats(true);
      const emailStats = await AuthEmailService.getEmailStats();
      setStats(emailStats);
    } catch (error) {
      console.error('Load stats error:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải thống kê email",
        variant: "destructive"
      });
    } finally {
      setLoadingStats(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Email Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Thống kê Email
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadEmailStats}
              disabled={loadingStats}
            >
              {loadingStats ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Tải thống kê"
              )}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.totalSent}</div>
                <div className="text-sm text-gray-600">Tổng gửi</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.successRate.toFixed(1)}%</div>
                <div className="text-sm text-gray-600">Tỷ lệ thành công</div>
              </div>
              <div className="text-center">
                <Badge variant={stats.activeConfig?.email_method === 'DIRECT' ? 'default' : 'secondary'}>
                  {stats.activeConfig?.email_method || 'N/A'}
                </Badge>
                <div className="text-sm text-gray-600">Phương thức active</div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500">
                  {stats.lastUsed ? new Date(stats.lastUsed).toLocaleDateString() : 'Chưa có'}
                </div>
                <div className="text-sm text-gray-600">Lần cuối</div>
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-500">Nhấn "Tải thống kê" để xem dữ liệu</div>
          )}
        </CardContent>
      </Card>

      {/* Email Test Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Test Email Unified System
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Email Type */}
          <div>
            <Label htmlFor="emailType">Loại email</Label>
            <Select value={emailType} onValueChange={setEmailType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="activation">Email Kích hoạt</SelectItem>
                <SelectItem value="password_reset">Đặt lại mật khẩu</SelectItem>
                <SelectItem value="welcome">Email Chào mừng</SelectItem>
                <SelectItem value="custom">Email Tùy chỉnh</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Recipient */}
          <div>
            <Label htmlFor="recipient">Email người nhận *</Label>
            <Input
              id="recipient"
              type="email"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="example@gmail.com"
            />
          </div>

          {/* Full Name (for auth emails) */}
          {['activation', 'welcome'].includes(emailType) && (
            <div>
              <Label htmlFor="fullName">Tên đầy đủ *</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
              />
            </div>
          )}

          {/* Custom Email Fields */}
          {emailType === 'custom' && (
            <>
              <div>
                <Label htmlFor="subject">Chủ đề *</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Tiêu đề email..."
                />
              </div>
              <div>
                <Label htmlFor="content">Nội dung *</Label>
                <Textarea
                  id="content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Nội dung email..."
                  rows={5}
                />
              </div>
            </>
          )}

          {/* Send Button */}
          <Button
            onClick={handleSendEmail}
            disabled={sending}
            className="w-full"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            {sending ? "Đang gửi..." : "Gửi Email"}
          </Button>

          {/* Info */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <Settings className="h-4 w-4 inline mr-2" />
              <strong>Tự động sử dụng config đang active:</strong>
              <br />
              • Nếu DIRECT SMTP: Gửi qua SMTP server
              <br />
              • Nếu N8N: Gửi qua N8N webhook workflow
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}