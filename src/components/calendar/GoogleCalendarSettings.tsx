/**
 * Google Calendar Settings Dialog
 *
 * Manage Google Calendar connection and sync settings
 */

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GoogleCalendarService } from '@/services/googleCalendarService';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle2, XCircle, ExternalLink, Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface GoogleCalendarSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnectionChanged: () => void;
}

export default function GoogleCalendarSettings({
  open,
  onOpenChange,
  onConnectionChanged,
}: GoogleCalendarSettingsProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [authUrl, setAuthUrl] = useState('');

  // Check connection status when dialog opens
  useEffect(() => {
    if (open) {
      checkConnection();
    }
  }, [open]);

  const checkConnection = async () => {
    const connected = await GoogleCalendarService.isConnected();
    setIsConnected(connected);

    if (!connected) {
      // Generate auth URL
      const url = await GoogleCalendarService.getAuthUrl();
      setAuthUrl(url);
    }
  };

  const handleConnect = async () => {
    if (!authUrl) {
      toast({
        title: 'Lỗi',
        description: 'Không thể tạo link xác thực. Vui lòng thử lại.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);
      toast({
        title: 'Đang kết nối',
        description: 'Đang mở cửa sổ xác thức Google...',
      });

      // Open Google OAuth in new window
      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const authWindow = window.open(
        authUrl,
        'Google Calendar Authorization',
        `width=${width},height=${height},left=${left},top=${top}`
      );

      if (!authWindow) {
        throw new Error('Không thể mở cửa sổ xác thực. Vui lòng cho phép popup.');
      }

      // Poll for OAuth callback
      const pollTimer = setInterval(() => {
        try {
          if (authWindow.closed) {
            clearInterval(pollTimer);
            setLoading(false);
            
            // Recheck connection after auth window closes
            setTimeout(async () => {
              const wasConnected = await GoogleCalendarService.isConnected();
              if (wasConnected) {
                setIsConnected(true);
                onConnectionChanged();
                toast({
                  title: 'Thành công!',
                  description: 'Đã kết nối Google Calendar thành công',
                });
              } else {
                toast({
                  title: 'Thông báo',
                  description: 'Quá trình xác thực đã bị hủy hoặc thất bại',
                  variant: 'destructive',
                });
              }
            }, 1500);
          }
        } catch (error) {
          // Cross-origin errors are expected during OAuth flow
          console.log('Polling error (expected):', error);
        }
      }, 1000);

      // Timeout after 5 minutes
      setTimeout(() => {
        if (!authWindow.closed) {
          authWindow.close();
          clearInterval(pollTimer);
          setLoading(false);
          toast({
            title: 'Timeout',
            description: 'Quá trình xác thực đã hết thời gian chờ',
            variant: 'destructive',
          });
        }
      }, 300000); // 5 minutes
      
    } catch (error) {
      setLoading(false);
      console.error('Connect error:', error);
      toast({
        title: 'Lỗi kết nối',
        description: error instanceof Error ? error.message : 'Không thể kết nối Google Calendar',
        variant: 'destructive',
      });
    }
  };

  const handleDisconnect = async () => {
    setLoading(true);
    try {
      const result = await GoogleCalendarService.disconnect();
      if (result.success) {
        setIsConnected(false);
        onConnectionChanged();
        toast({
          title: 'Thành công',
          description: 'Đã ngắt kết nối Google Calendar',
        });
      } else {
        toast({
          title: 'Lỗi',
          description: 'Không thể ngắt kết nối',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error disconnecting:', error);
      toast({
        title: 'Lỗi',
        description: 'Đã xảy ra lỗi khi ngắt kết nối',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cài đặt Google Calendar</DialogTitle>
          <DialogDescription>
            Kết nối với Google Calendar để tự động đồng bộ sự kiện
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Connection Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Trạng thái kết nối</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {isConnected ? (
                    <>
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                      <div>
                        <div className="font-semibold">Đã kết nối</div>
                        <div className="text-sm text-muted-foreground">
                          Sự kiện sẽ tự động đồng bộ với Google Calendar
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-6 h-6 text-red-600" />
                      <div>
                        <div className="font-semibold">Chưa kết nối</div>
                        <div className="text-sm text-muted-foreground">
                          Kết nối để đồng bộ sự kiện với Google Calendar
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {isConnected ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Ngắt kết nối
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Ngắt kết nối Google Calendar</AlertDialogTitle>
                        <AlertDialogDescription>
                          Bạn có chắc muốn ngắt kết nối? Sự kiện sẽ không còn được đồng bộ tự động.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Hủy</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDisconnect}>
                          Ngắt kết nối
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <Button onClick={handleConnect} disabled={loading || !authUrl}>
                    {loading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ExternalLink className="mr-2 h-4 w-4" />
                    )}
                    {loading ? 'Đang kết nối...' : 'Kết nối với Google'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Features */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tính năng đồng bộ</CardTitle>
              <CardDescription>
                Các tính năng khi kết nối Google Calendar
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <div className="font-medium">Tự động tạo sự kiện</div>
                    <div className="text-sm text-muted-foreground">
                      Sự kiện mới sẽ tự động được thêm vào Google Calendar
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <div className="font-medium">Đồng bộ cập nhật</div>
                    <div className="text-sm text-muted-foreground">
                      Thay đổi sẽ được cập nhật trên cả hai nền tảng
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <div className="font-medium">Tạo Google Meet tự động</div>
                    <div className="text-sm text-muted-foreground">
                      Sự kiện phỏng vấn sẽ tự động có link Google Meet
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <div className="font-medium">Nhắc nhở email</div>
                    <div className="text-sm text-muted-foreground">
                      Google sẽ gửi email nhắc nhở trước sự kiện
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Setup Instructions */}
          {!isConnected && (
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-lg">Hướng dẫn kết nối</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>Nhấn nút "Kết nối với Google"</li>
                  <li>Đăng nhập vào tài khoản Google của bạn</li>
                  <li>Cho phép ứng dụng truy cập Google Calendar</li>
                  <li>Đợi chuyển hướng về trang này</li>
                </ol>
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
