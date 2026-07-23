import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { EmailQueueStatus } from "@/types/database";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  RefreshCw,
  Mail,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export function EmailQueueMonitor() {
  const [emailQueue, setEmailQueue] = useState<EmailQueueStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    sent: 0,
    failed: 0,
  });
  const { toast } = useToast();

  const loadEmailQueue = useCallback(async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("v_email_queue_status")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      setEmailQueue(data || []);

      // Calculate stats
      const total = data?.length || 0;
      const pending =
        data?.filter((item) => item.email_status === "PENDING").length || 0;
      const sent =
        data?.filter((item) => item.email_status === "SENT").length || 0;
      const failed =
        data?.filter((item) => item.email_status === "FAILED").length || 0;

      setStats({ total, pending, sent, failed });
    } catch (error) {
      console.error("Error loading email queue:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu hàng đợi email",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadEmailQueue();

    // Set up real-time subscription
    const subscription = supabase
      .channel("email_queue_monitor")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "webhook_queue",
          filter: "operation=eq.SEND_EMAIL",
        },
        () => {
          loadEmailQueue();
        },
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [loadEmailQueue]);

  const getStatusBadge = (status: string | null | undefined) => {
    switch (status) {
      case "SENT":
        return (
          <Badge variant="default" className="bg-green-500">
            <CheckCircle className="w-3 h-3 mr-1" />
            Đã gửi
          </Badge>
        );
      case "PENDING":
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" />
            Đang chờ
          </Badge>
        );
      case "FAILED":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Thất bại
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            <AlertCircle className="w-3 h-3 mr-1" />
            Không xác định
          </Badge>
        );
    }
  };

  const getTemplateBadge = (templateCode: string | null | undefined) => {
    switch (templateCode) {
      case "TEMPLATE_INTERVIEW_INVITATION":
        return <Badge variant="secondary">Mời phỏng vấn</Badge>;
      case "TEMPLATE_JOB_OFFER":
        return (
          <Badge variant="default" className="bg-green-500">
            Chấp nhận
          </Badge>
        );
      case "TEMPLATE_POLITE_REJECTION":
        return <Badge variant="destructive">Từ chối</Badge>;
      default:
        return (
          <Badge variant="outline">{templateCode || "Không xác định"}</Badge>
        );
    }
  };

  const filterByStatus = (status: string) => {
    return emailQueue.filter((item) => item.email_status === status);
  };

  const renderEmailTable = (data: EmailQueueStatus[], showAll = false) => (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Thời gian tạo</TableHead>
            <TableHead>Ứng viên</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Vị trí</TableHead>
            <TableHead>Trạng thái chuyển</TableHead>
            <TableHead>Template</TableHead>
            <TableHead>Trạng thái Email</TableHead>
            <TableHead>Thử lại</TableHead>
            {showAll && <TableHead>Lỗi</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item) => (
            <TableRow key={item.webhook_id}>
              <TableCell className="text-sm">
                {item.created_at
                  ? format(new Date(item.created_at), "dd/MM/yyyy HH:mm")
                  : "-"}
              </TableCell>
              <TableCell className="font-medium">
                {item.candidate_name || "-"}
              </TableCell>
              <TableCell className="text-sm text-gray-600">
                {item.candidate_email || "-"}
              </TableCell>
              <TableCell>{item.position || "-"}</TableCell>
              <TableCell>
                <div className="flex items-center space-x-1 text-sm">
                  <span>{item.status_from || "Mới"}</span>
                  <span>→</span>
                  <span className="font-medium">{item.target_status}</span>
                </div>
              </TableCell>
              <TableCell>{getTemplateBadge(item.template_code)}</TableCell>
              <TableCell>{getStatusBadge(item.email_status)}</TableCell>
              <TableCell>
                <span className="text-sm text-gray-500">
                  {item.attempts}/{item.max_attempts}
                </span>
              </TableCell>
              {showAll && (
                <TableCell className="max-w-xs">
                  {item.error_message && (
                    <span
                      className="text-sm text-red-600 truncate block"
                      title={item.error_message}
                    >
                      {item.error_message}
                    </span>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
          {data.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={showAll ? 9 : 8}
                className="text-center py-8 text-gray-500"
              >
                Không có dữ liệu
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tổng số</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Đang chờ</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {stats.pending}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Đã gửi</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats.sent}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Thất bại</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {stats.failed}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Hàng đợi Email tự động</CardTitle>
              <CardDescription>
                Theo dõi trạng thái gửi email cho các thay đổi trạng thái ứng
                viên
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadEmailQueue}
              disabled={isLoading}
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
              />
              Làm mới
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">Tất cả ({stats.total})</TabsTrigger>
              <TabsTrigger value="pending">
                Đang chờ ({stats.pending})
              </TabsTrigger>
              <TabsTrigger value="sent">Đã gửi ({stats.sent})</TabsTrigger>
              <TabsTrigger value="failed">
                Thất bại ({stats.failed})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-4">
              {renderEmailTable(emailQueue, true)}
            </TabsContent>

            <TabsContent value="pending" className="mt-4">
              {renderEmailTable(filterByStatus("PENDING"))}
            </TabsContent>

            <TabsContent value="sent" className="mt-4">
              {renderEmailTable(filterByStatus("SENT"))}
            </TabsContent>

            <TabsContent value="failed" className="mt-4">
              {renderEmailTable(filterByStatus("FAILED"), true)}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
