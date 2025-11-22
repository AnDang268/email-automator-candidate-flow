/**
 * Scheduled Email Management Component
 *
 * Displays and manages all scheduled emails with statistics
 */

import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Mail,
  Trash2,
  Edit,
  RefreshCw,
  Send,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Ban,
} from "lucide-react";
import { ScheduledEmailService, ScheduledEmail, EmailStatistics } from "@/services/scheduledEmailService";
import { ScheduledEmailDialog } from "./ScheduledEmailDialog";
import { StatsCard } from "@/components/ui/responsive-layout";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function ScheduledEmailManagement() {
  const [scheduledEmails, setScheduledEmails] = useState<ScheduledEmail[]>([]);
  const [statistics, setStatistics] = useState<EmailStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingEmail, setEditingEmail] = useState<ScheduledEmail | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const { toast } = useToast();
  const { can } = usePermissions();

  const fetchScheduledEmails = useCallback(async () => {
    try {
      setLoading(true);
      console.log("📋 Fetching scheduled emails...");

      const filters: any = {};
      if (statusFilter !== "all") {
        filters.status = statusFilter.toUpperCase();
      }

      const result = await ScheduledEmailService.getScheduledEmails(filters);

      if (result.success && result.data) {
        let emails = result.data;

        // Apply search filter
        if (searchTerm) {
          emails = emails.filter(email =>
            email.recipient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            email.recipient_email.toLowerCase().includes(searchTerm.toLowerCase())
          );
        }

        setScheduledEmails(emails);
        console.log(`✅ Loaded ${emails.length} scheduled emails`);
      } else {
        console.error("❌ Failed to fetch scheduled emails:", result.error);
        toast({
          title: "Lỗi tải dữ liệu",
          description: result.error || "Không thể tải danh sách email đã đặt lịch",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ Exception fetching scheduled emails:", error);
      toast({
        title: "Lỗi hệ thống",
        description: "Không thể kết nối đến hệ thống",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm, toast]);

  const fetchStatistics = useCallback(async () => {
    try {
      const result = await ScheduledEmailService.getEmailStatistics();
      if (result.success && result.data) {
        setStatistics(result.data);
      }
    } catch (error) {
      console.error("❌ Error fetching statistics:", error);
    }
  }, []);

  useEffect(() => {
    fetchScheduledEmails();
    fetchStatistics();
  }, [fetchScheduledEmails, fetchStatistics]);

  const handleCancelEmail = async (id: string) => {
    try {
      const result = await ScheduledEmailService.cancelScheduledEmail(id);

      if (result.success) {
        toast({
          title: "Đã hủy lịch gửi",
          description: "Email đã được hủy thành công",
        });
        fetchScheduledEmails();
        fetchStatistics();
      } else {
        toast({
          title: "Lỗi hủy lịch",
          description: result.error || "Không thể hủy email này",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ Error cancelling email:", error);
      toast({
        title: "Lỗi hệ thống",
        description: "Không thể hủy email",
        variant: "destructive",
      });
    }
    setDeleteConfirm(null);
  };

  const handleDeleteEmail = async (id: string) => {
    try {
      const result = await ScheduledEmailService.deleteScheduledEmail(id);

      if (result.success) {
        toast({
          title: "Đã xóa",
          description: "Email đã được xóa khỏi hệ thống",
        });
        fetchScheduledEmails();
        fetchStatistics();
      } else {
        toast({
          title: "Lỗi xóa",
          description: result.error || "Không thể xóa email này",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ Error deleting email:", error);
      toast({
        title: "Lỗi hệ thống",
        description: "Không thể xóa email",
        variant: "destructive",
      });
    }
    setDeleteConfirm(null);
  };

  const handleEditEmail = (email: ScheduledEmail) => {
    // Convert to candidate-like object for dialog
    const candidateMock = {
      id: email.candidate_id || "",
      full_name: email.recipient_name,
      email: email.recipient_email,
      gender: "",
      application: {
        position: email.template_variables?.position || "N/A",
        status: "PENDING",
      },
    } as any;

    setEditingEmail(email);
    setShowEditDialog(true);
  };

  const handleTriggerSend = async (id: string) => {
    try {
      const result = await ScheduledEmailService.triggerSend(id);

      if (result.success) {
        toast({
          title: "Đã kích hoạt gửi",
          description: "Email sẽ được gửi ngay lập tức",
        });
        fetchScheduledEmails();
      } else {
        toast({
          title: "Lỗi",
          description: result.error || "Không thể kích hoạt gửi",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ Error triggering send:", error);
      toast({
        title: "Lỗi hệ thống",
        description: "Không thể kích hoạt gửi email",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline" className="bg-yellow-50"><Clock className="h-3 w-3 mr-1" />Chờ gửi</Badge>;
      case "SENT":
        return <Badge variant="outline" className="bg-green-50"><CheckCircle2 className="h-3 w-3 mr-1" />Đã gửi</Badge>;
      case "FAILED":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Thất bại</Badge>;
      case "CANCELLED":
        return <Badge variant="outline" className="bg-gray-50"><Ban className="h-3 w-3 mr-1" />Đã hủy</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: number) => {
    if (priority <= 2) return <Badge variant="destructive">Cao nhất</Badge>;
    if (priority <= 4) return <Badge variant="default">Cao</Badge>;
    if (priority <= 6) return <Badge variant="secondary">Trung bình</Badge>;
    return <Badge variant="outline">Thấp</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      {statistics && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Tổng email đã đặt"
            value={statistics.total_scheduled}
            icon={<Mail className="h-4 w-4" />}
            description="Tất cả email trong hệ thống"
          />
          <StatsCard
            title="Đã gửi thành công"
            value={statistics.total_sent}
            icon={<CheckCircle2 className="h-4 w-4 text-green-600" />}
            description={`Tỷ lệ thành công: ${statistics.success_rate}%`}
            trend={statistics.success_rate >= 80 ? "up" : "down"}
          />
          <StatsCard
            title="Đang chờ gửi"
            value={statistics.total_pending}
            icon={<Clock className="h-4 w-4 text-yellow-600" />}
            description="Email sẽ được gửi"
          />
          <StatsCard
            title="Gửi 24h qua"
            value={statistics.last_24h_sent}
            icon={<TrendingUp className="h-4 w-4 text-blue-600" />}
            description={`7 ngày: ${statistics.last_7d_sent} | 30 ngày: ${statistics.last_30d_sent}`}
          />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Input
          placeholder="Tìm kiếm theo tên hoặc email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="sm:max-w-[200px]">
            <SelectValue placeholder="Lọc theo trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="pending">Chờ gửi</SelectItem>
            <SelectItem value="sent">Đã gửi</SelectItem>
            <SelectItem value="failed">Thất bại</SelectItem>
            <SelectItem value="cancelled">Đã hủy</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={() => { fetchScheduledEmails(); fetchStatistics(); }} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Làm mới
        </Button>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Người nhận</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>Thời gian gửi</TableHead>
                <TableHead>Ưu tiên</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                    Đang tải...
                  </TableCell>
                </TableRow>
              ) : scheduledEmails.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    <AlertCircle className="h-6 w-6 mx-auto mb-2" />
                    Không có email nào được đặt lịch
                  </TableCell>
                </TableRow>
              ) : (
                scheduledEmails.map((email) => (
                  <TableRow key={email.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{email.recipient_name}</div>
                        <div className="text-sm text-muted-foreground">{email.recipient_email}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{email.template_code}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {new Date(email.scheduled_send_time).toLocaleString('vi-VN')}
                      </div>
                      {email.sent_at && (
                        <div className="text-xs text-muted-foreground">
                          Đã gửi: {new Date(email.sent_at).toLocaleString('vi-VN')}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{getPriorityBadge(email.priority)}</TableCell>
                    <TableCell>{getStatusBadge(email.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {email.status === 'PENDING' && (
                          <>
                            {can.editEmailAutomation() && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditEmail(email)}
                                title="Chỉnh sửa"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            {can.editEmailAutomation() && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleTriggerSend(email.id)}
                                title="Gửi ngay"
                              >
                                <Send className="h-4 w-4" />
                              </Button>
                            )}
                            {can.deleteEmailAutomation() && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteConfirm(email.id)}
                                title="Hủy/Xóa"
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            )}
                          </>
                        )}
                        {email.status === 'FAILED' && email.error_message && (
                          <div className="text-xs text-red-600 max-w-xs truncate" title={email.error_message}>
                            {email.error_message}
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Edit Dialog */}
      {editingEmail && (
        <ScheduledEmailDialog
          candidate={{
            id: editingEmail.candidate_id || "",
            full_name: editingEmail.recipient_name,
            email: editingEmail.recipient_email,
            gender: "",
            application: {
              position: editingEmail.template_variables?.position || "N/A",
              status: "PENDING",
            },
          } as any}
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          onUpdate={() => {
            fetchScheduledEmails();
            fetchStatistics();
            setEditingEmail(null);
          }}
          existingSchedule={editingEmail}
        />
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận hủy/xóa email</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn hủy email này? Email sẽ không được gửi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Không</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteConfirm && handleCancelEmail(deleteConfirm)}>
              Hủy email
            </AlertDialogAction>
            <AlertDialogAction
              onClick={() => deleteConfirm && handleDeleteEmail(deleteConfirm)}
              className="bg-red-600 hover:bg-red-700"
            >
              Xóa vĩnh viễn
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
