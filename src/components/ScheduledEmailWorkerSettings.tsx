/**
 * Scheduled Email Worker Settings Component
 *
 * UI for configuring and monitoring the scheduled email worker
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Play,
  Square,
  RefreshCw,
  Settings,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Trash2,
  ShieldAlert,
  Send,
  Mail,
} from "lucide-react";
import {
  scheduledEmailWorker,
  WorkerConfig,
  WorkerStats,
  WorkerLog,
} from "@/services/scheduledEmailWorkerService";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";

export function ScheduledEmailWorkerSettings() {
  const { can } = usePermissions();
  const [config, setConfig] = useState<WorkerConfig>(
    scheduledEmailWorker.getConfig(),
  );
  const [stats, setStats] = useState<WorkerStats | null>(null);
  const [logs, setLogs] = useState<WorkerLog[]>([]);
  const [loading, setLoading] = useState(false);

  // Queue state variables
  const [queueItems, setQueueItems] = useState<any[]>([]);
  const [queueFilter, setQueueFilter] = useState<"ALL" | "PENDING" | "SENT" | "FAILED">("ALL");
  const [queueLoading, setQueueLoading] = useState(false);

  const { toast } = useToast();

  // Load stats, logs, and queue
  useEffect(() => {
    loadStatsAndLogs();
    fetchQueue();

    // Refresh stats every 10 seconds
    const interval = setInterval(() => {
      loadStatsAndLogs();
      fetchQueue();
    }, 10000);

    return () => clearInterval(interval);
  }, [queueFilter]);

  const loadStatsAndLogs = async () => {
    const currentStats = await scheduledEmailWorker.getStats();
    const currentLogs = scheduledEmailWorker.getLogs(20);
    setStats(currentStats);
    setLogs(currentLogs);
  };

  const fetchQueue = async () => {
    setQueueLoading(true);
    try {
      let query = supabase
        .from("notification_queue")
        .select("id, recipient_email, subject, status, scheduled_send_time, error_message, created_at")
        .order("created_at", { ascending: false })
        .limit(50);

      if (queueFilter !== "ALL") {
        query = query.eq("status", queueFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      setQueueItems(data || []);
    } catch (err) {
      console.error("Error fetching queue:", err);
    } finally {
      setQueueLoading(false);
    }
  };

  const handleSendImmediately = async (id: string) => {
    try {
      const { error } = await supabase
        .from("notification_queue")
        .update({
          scheduled_send_time: new Date().toISOString(),
          status: "PENDING"
        })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Đang xử lý",
        description: "Đã kích hoạt gửi ngay cho email này",
      });

      // Trigger worker cycle
      await scheduledEmailWorker.runManually();
      
      // Refresh list
      fetchQueue();
      loadStatsAndLogs();
    } catch (err) {
      toast({
        title: "Lỗi",
        description: "Không thể kích hoạt gửi email ngay lập tức",
        variant: "destructive",
      });
    }
  };

  const handleDeleteQueueItem = async (id: string) => {
    try {
      const { error } = await supabase
        .from("notification_queue")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã hủy và xóa email khỏi hàng đợi",
      });

      fetchQueue();
      loadStatsAndLogs();
    } catch (err) {
      toast({
        title: "Lỗi",
        description: "Không thể xóa email khỏi hàng đợi",
        variant: "destructive",
      });
    }
  };

  const handleConfigChange = (key: keyof WorkerConfig, value: any) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveConfig = () => {
    scheduledEmailWorker.updateConfig(config);
    toast({
      title: "Đã lưu cấu hình",
      description: "Cấu hình worker đã được cập nhật",
    });
    loadStatsAndLogs();
  };

  const handleStartWorker = () => {
    scheduledEmailWorker.start();
    toast({
      title: "Worker đã khởi động",
      description: "Scheduled email worker đang chạy",
    });
    loadStatsAndLogs();
  };

  const handleStopWorker = () => {
    scheduledEmailWorker.stop();
    toast({
      title: "Worker đã dừng",
      description: "Scheduled email worker đã ngừng hoạt động",
    });
    loadStatsAndLogs();
  };

  const handleRunManually = async () => {
    setLoading(true);
    try {
      await scheduledEmailWorker.runManually();
      toast({
        title: "Đã chạy worker thủ công",
        description: "Kiểm tra logs để xem kết quả",
      });
      // Wait a bit for logs to update
      setTimeout(() => {
        loadStatsAndLogs();
        setLoading(false);
      }, 2000);
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Không thể chạy worker",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const handleClearLogs = () => {
    scheduledEmailWorker.clearLogs();
    toast({
      title: "Đã xóa logs",
      description: "Tất cả logs đã được xóa",
    });
    loadStatsAndLogs();
  };

  const handleResetStats = () => {
    scheduledEmailWorker.resetDailyStats();
    toast({
      title: "Đã reset thống kê",
      description: "Thống kê hôm nay đã được reset về 0",
    });
    loadStatsAndLogs();
  };

  const getLogIcon = (level: string) => {
    switch (level) {
      case "success":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "error":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      default:
        return <Activity className="h-4 w-4 text-blue-600" />;
    }
  };

  const getLogBadge = (level: string) => {
    switch (level) {
      case "success":
        return (
          <Badge variant="outline" className="bg-green-50">
            Success
          </Badge>
        );
      case "error":
        return <Badge variant="destructive">Error</Badge>;
      case "warning":
        return (
          <Badge variant="outline" className="bg-yellow-50">
            Warning
          </Badge>
        );
      default:
        return <Badge variant="outline">Info</Badge>;
    }
  };

  // Permission check
  if (!can.viewEmailAutomationWorker()) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Không có quyền truy cập</AlertTitle>
          <AlertDescription>
            Bạn không có quyền truy cập Worker Settings. Vui lòng liên hệ quản
            trị viên để được cấp quyền <code>email_automation.worker.view</code>
            .
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6" />
          Scheduled Email Worker
        </h2>
        <p className="text-muted-foreground mt-1">
          Cấu hình và giám sát worker tự động gửi scheduled emails
        </p>
      </div>

      {/* Worker Status Alert */}
      {stats && (
        <Alert
          className={
            stats.isRunning ? "border-green-500 bg-green-50" : "border-gray-300"
          }
        >
          <Activity
            className={`h-4 w-4 ${stats.isRunning ? "text-green-600" : "text-gray-600"}`}
          />
          <AlertTitle className="font-semibold">
            {stats.isRunning ? "Worker đang chạy" : "Worker đã dừng"}
          </AlertTitle>
          <AlertDescription>
            {stats.isRunning ? (
              <div className="space-y-1 text-sm">
                <div>
                  Lần chạy cuối:{" "}
                  {stats.lastRunTime
                    ? new Date(stats.lastRunTime).toLocaleString("vi-VN")
                    : "Chưa chạy"}
                </div>
                <div>
                  Lần chạy tiếp:{" "}
                  {stats.nextRunTime
                    ? new Date(stats.nextRunTime).toLocaleString("vi-VN")
                    : "N/A"}
                </div>
              </div>
            ) : (
              "Worker không hoạt động. Bật Auto-send và nhấn Start để khởi động."
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Configuration Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Cấu hình Worker
            </CardTitle>
            <CardDescription>
              Thiết lập thời gian và tần suất gửi email tự động
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Auto-send Toggle */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Auto-send</Label>
                <div className="text-sm text-muted-foreground">
                  Tự động gửi email theo lịch
                </div>
              </div>
              <Switch
                checked={config.enabled}
                onCheckedChange={(checked) =>
                  handleConfigChange("enabled", checked)
                }
              />
            </div>

            {/* Check Interval */}
            <div className="space-y-2">
              <Label htmlFor="interval">Kiểm tra mỗi (phút)</Label>
              <Input
                id="interval"
                type="number"
                min="1"
                max="60"
                value={config.checkIntervalMinutes}
                onChange={(e) =>
                  handleConfigChange(
                    "checkIntervalMinutes",
                    parseInt(e.target.value),
                  )
                }
              />
              <p className="text-xs text-muted-foreground">
                Worker sẽ check queue mỗi {config.checkIntervalMinutes} phút
              </p>
            </div>

            {/* Batch Size */}
            <div className="space-y-2">
              <Label htmlFor="batchSize">Số email mỗi lần</Label>
              <Input
                id="batchSize"
                type="number"
                min="1"
                max="100"
                value={config.batchSize}
                onChange={(e) =>
                  handleConfigChange("batchSize", parseInt(e.target.value))
                }
              />
              <p className="text-xs text-muted-foreground">
                Gửi tối đa {config.batchSize} email mỗi lần check
              </p>
            </div>

            {/* Max Retries */}
            <div className="space-y-2">
              <Label htmlFor="maxRetries">Số lần thử lại tối đa</Label>
              <Input
                id="maxRetries"
                type="number"
                min="0"
                max="10"
                value={config.maxRetriesPerEmail}
                onChange={(e) =>
                  handleConfigChange(
                    "maxRetriesPerEmail",
                    parseInt(e.target.value),
                  )
                }
              />
              <p className="text-xs text-muted-foreground">
                Thử gửi lại {config.maxRetriesPerEmail} lần nếu thất bại
              </p>
            </div>

            {/* Retry Delay */}
            <div className="space-y-2">
              <Label htmlFor="retryDelay">Khoảng cách thử lại (phút)</Label>
              <Input
                id="retryDelay"
                type="number"
                min="1"
                max="1440"
                value={config.retryDelayMinutes}
                onChange={(e) =>
                  handleConfigChange(
                    "retryDelayMinutes",
                    parseInt(e.target.value),
                  )
                }
              />
              <p className="text-xs text-muted-foreground">
                Chờ {config.retryDelayMinutes} phút trước khi thử lại
              </p>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              onClick={handleSaveConfig}
              className="w-full"
              disabled={!can.editEmailAutomationWorker()}
            >
              <Settings className="mr-2 h-4 w-4" />
              Lưu cấu hình
            </Button>
            {!can.editEmailAutomationWorker() && (
              <p className="text-xs text-muted-foreground mt-2">
                Bạn cần quyền <code>email_automation.worker.edit</code> để chỉnh
                sửa cấu hình.
              </p>
            )}
          </CardFooter>
        </Card>

        {/* Statistics Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Thống kê
            </CardTitle>
            <CardDescription>Tổng quan hoạt động của worker</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">
                      Hôm nay đã xử lý
                    </p>
                    <p className="text-2xl font-bold">
                      {stats.emailsProcessedToday}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">
                      Đã gửi thành công
                    </p>
                    <p className="text-2xl font-bold text-green-600">
                      {stats.emailsSentToday}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Thất bại</p>
                    <p className="text-2xl font-bold text-red-600">
                      {stats.emailsFailedToday}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">
                      Tỷ lệ thành công
                    </p>
                    <p className="text-2xl font-bold">
                      {stats.emailsProcessedToday > 0
                        ? Math.round(
                            (stats.emailsSentToday /
                              stats.emailsProcessedToday) *
                              100,
                          )
                        : 0}
                      %
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Tổng trong queue
                    </span>
                    <span className="font-medium">
                      {stats.totalEmailsInQueue}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Đang chờ gửi</span>
                    <span className="font-medium text-yellow-600">
                      {stats.pendingEmails}
                    </span>
                  </div>
                </div>
              </>
            )}
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button
              onClick={handleResetStats}
              variant="outline"
              className="flex-1"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Reset thống kê
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Control Buttons */}
      <Card>
        <CardHeader>
          <CardTitle>Điều khiển Worker</CardTitle>
          <CardDescription>Khởi động, dừng hoặc chạy thủ công</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button
              onClick={handleStartWorker}
              disabled={
                stats?.isRunning ||
                !config.enabled ||
                !can.editEmailAutomationWorker()
              }
              className="flex-1"
            >
              <Play className="mr-2 h-4 w-4" />
              Start Worker
            </Button>
            <Button
              onClick={handleStopWorker}
              disabled={!stats?.isRunning || !can.editEmailAutomationWorker()}
              variant="outline"
              className="flex-1"
            >
              <Square className="mr-2 h-4 w-4" />
              Stop Worker
            </Button>
            <Button
              onClick={handleRunManually}
              disabled={loading}
              variant="secondary"
              className="flex-1"
            >
              {loading ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Activity className="mr-2 h-4 w-4" />
              )}
              Chạy ngay
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Queue Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Danh sách hàng đợi gửi thư (Email Queue)
              </CardTitle>
              <CardDescription>
                Danh sách 50 email được tạo hoặc lên lịch gần đây nhất
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={queueFilter === "ALL" ? "default" : "outline"}
                size="sm"
                onClick={() => setQueueFilter("ALL")}
                className="h-8 text-xs"
              >
                Tất cả
              </Button>
              <Button
                variant={queueFilter === "PENDING" ? "default" : "outline"}
                size="sm"
                onClick={() => setQueueFilter("PENDING")}
                className="h-8 text-xs"
              >
                Chờ gửi
              </Button>
              <Button
                variant={queueFilter === "SENT" ? "default" : "outline"}
                size="sm"
                onClick={() => setQueueFilter("SENT")}
                className="h-8 text-xs"
              >
                Đã gửi
              </Button>
              <Button
                variant={queueFilter === "FAILED" ? "default" : "outline"}
                size="sm"
                onClick={() => setQueueFilter("FAILED")}
                className="h-8 text-xs"
              >
                Lỗi
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={fetchQueue}
                disabled={queueLoading}
                className="h-8 w-8 ml-1"
              >
                <RefreshCw className={`h-4 w-4 ${queueLoading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <div className="max-h-96 overflow-y-auto">
              {queueItems.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {queueLoading ? "Đang tải dữ liệu..." : "Không có email nào trong hàng đợi"}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[60px] text-center">STT</TableHead>
                      <TableHead className="w-[160px]">Người nhận</TableHead>
                      <TableHead>Tiêu đề</TableHead>
                      <TableHead className="w-[100px] text-center">Trạng thái</TableHead>
                      <TableHead className="w-[150px]">Lên lịch gửi</TableHead>
                      <TableHead className="w-[180px]">Chi tiết/Lỗi</TableHead>
                      <TableHead className="w-[80px] text-center">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {queueItems.map((item, idx) => (
                      <TableRow key={item.id}>
                        <TableCell className="text-center font-medium text-muted-foreground">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-medium text-xs break-all">
                          {item.recipient_email}
                        </TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate" title={item.subject}>
                          {item.subject}
                        </TableCell>
                        <TableCell className="text-center">
                          {item.status === "SENT" && (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[10px] py-0.5">
                              Đã gửi
                            </Badge>
                          )}
                          {item.status === "PENDING" && (
                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-[10px] py-0.5">
                              Chờ gửi
                            </Badge>
                          )}
                          {item.status === "FAILED" && (
                            <Badge variant="destructive" className="text-[10px] py-0.5">
                              Lỗi
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">
                          {item.scheduled_send_time
                            ? new Date(item.scheduled_send_time).toLocaleString("vi-VN")
                            : "N/A"}
                        </TableCell>
                        <TableCell className="text-xs max-w-[180px] truncate text-muted-foreground" title={item.error_message}>
                          {item.error_message || "-"}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            {item.status !== "SENT" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                                onClick={() => handleSendImmediately(item.id)}
                                title="Gửi ngay lập tức"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {item.status === "PENDING" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50"
                                onClick={() => handleDeleteQueueItem(item.id)}
                                title="Hủy gửi (Xóa)"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Logs Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Worker Logs
              </CardTitle>
              <CardDescription>
                Logs hoạt động gần đây (20 mục cuối)
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={handleClearLogs}>
              <Trash2 className="h-4 w-4 mr-2" />
              Xóa logs
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <div className="max-h-96 overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Chưa có logs nào
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[180px]">Thời gian</TableHead>
                      <TableHead className="w-[100px]">Mức độ</TableHead>
                      <TableHead>Nội dung</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log, index) => (
                      <TableRow key={index}>
                        <TableCell className="text-xs">
                          {new Date(log.timestamp).toLocaleString("vi-VN")}
                        </TableCell>
                        <TableCell>{getLogBadge(log.level)}</TableCell>
                        <TableCell className="flex items-start gap-2">
                          {getLogIcon(log.level)}
                          <div className="flex-1">
                            <div className="text-sm">{log.message}</div>
                            {log.details && (
                              <pre className="text-xs text-muted-foreground mt-1 overflow-x-auto">
                                {typeof log.details === "string"
                                  ? log.details
                                  : JSON.stringify(log.details, null, 2)}
                              </pre>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
