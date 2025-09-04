import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, Mail, MailCheck, RefreshCw, AlertCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { IntelligentUpdateService } from "@/services/intelligentUpdateService";

interface EmailQueueItem {
  id: string;
  application_id: string;
  candidate_name: string;
  to_email: string;
  template_key: string;
  application_status: string;
  processed: boolean;
  created_at: string;
  processed_at?: string;
}

export function EmailQueueStatus() {
  const [emails, setEmails] = useState<EmailQueueItem[]>([]);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadEmailQueue = async () => {
    try {
      setRefreshing(true);

      // Get pending count
      const count = await IntelligentUpdateService.getPendingEmailsCount();
      setPendingCount(count);

      // Note: This would need the actual implementation with the email_queue_status view
      // For now, we'll simulate the data structure
      setEmails([]);
    } catch (error) {
      console.error("Error loading email queue:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải trạng thái email queue",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadEmailQueue();

    // Auto refresh every 30 seconds
    const interval = setInterval(loadEmailQueue, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusBadge = (processed: boolean, template_key: string) => {
    if (processed) {
      return (
        <Badge variant="default" className="text-green-700 bg-green-100">
          <MailCheck className="w-3 h-3 mr-1" />
          Đã gửi
        </Badge>
      );
    }

    const statusMap: Record<string, { label: string; color: string }> = {
      application_pending: {
        label: "Chờ xử lý",
        color: "bg-blue-100 text-blue-700",
      },
      application_review: {
        label: "Đang xem xét",
        color: "bg-yellow-100 text-yellow-700",
      },
      application_interview: {
        label: "Phỏng vấn",
        color: "bg-purple-100 text-purple-700",
      },
      application_accept: {
        label: "Chấp nhận",
        color: "bg-green-100 text-green-700",
      },
      application_reject: {
        label: "Từ chối",
        color: "bg-red-100 text-red-700",
      },
    };

    const status = statusMap[template_key] || {
      label: "Chờ gửi",
      color: "bg-gray-100 text-gray-700",
    };

    return (
      <Badge variant="outline" className={status.color}>
        <Mail className="w-3 h-3 mr-1" />
        {status.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Mail className="w-5 h-5" />
            <span>Trạng thái Email Queue</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            <span>Đang tải...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center space-x-2">
              <Mail className="w-5 h-5" />
              <span>Email Queue Status</span>
              {pendingCount > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {pendingCount} chờ gửi
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              Theo dõi trạng thái email tự động được gửi cho ứng viên
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadEmailQueue}
            disabled={refreshing}
          >
            {refreshing ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {pendingCount === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MailCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Không có email nào trong queue</p>
            <p className="text-sm">Tất cả email đã được gửi thành công</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
              <div>
                <p className="font-medium text-yellow-800">
                  Có {pendingCount} email đang chờ được gửi
                </p>
                <p className="text-sm text-yellow-700">
                  Emails sẽ được xử lý tự động bởi webhook service
                </p>
              </div>
            </div>

            {emails.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Email gần đây:</h4>
                {emails.slice(0, 10).map((email) => (
                  <div
                    key={email.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">
                          {email.candidate_name}
                        </span>
                        {getStatusBadge(email.processed, email.template_key)}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {email.to_email}
                      </p>
                    </div>
                    <div className="text-right text-sm text-muted-foreground">
                      {new Date(email.created_at).toLocaleString("vi-VN")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
