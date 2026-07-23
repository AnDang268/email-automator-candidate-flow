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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useResizableColumns } from "@/hooks/useResizableColumns";
import { ResizableTableHead } from "@/components/ui/resizable-table-head";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { useTableExport } from "@/hooks/useTableExport";
import { formatters } from "@/utils/tableExport";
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
  Filter,
  X,
} from "lucide-react";
import {
  ScheduledEmailService,
  ScheduledEmail,
  EmailStatistics,
} from "@/services/scheduledEmailService";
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

// Column configurations for resizable table
const tableColumns = [
  { key: "select", minWidth: 50, defaultWidth: 60 },
  { key: "recipient", minWidth: 180, defaultWidth: 220 },
  { key: "template", minWidth: 120, defaultWidth: 150 },
  { key: "scheduled_time", minWidth: 150, defaultWidth: 180 },
  { key: "priority", minWidth: 100, defaultWidth: 120 },
  { key: "status", minWidth: 120, defaultWidth: 140 },
  { key: "actions", minWidth: 150, defaultWidth: 180 },
];

export function ScheduledEmailManagement() {
  const [scheduledEmails, setScheduledEmails] = useState<ScheduledEmail[]>([]);
  const [statistics, setStatistics] = useState<EmailStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingEmail, setEditingEmail] = useState<ScheduledEmail | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [dateFilterApplied, setDateFilterApplied] = useState(false);
  const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set());

  const { toast } = useToast();
  const { can } = usePermissions();

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } =
    useResizableColumns({
      columns: tableColumns,
      storageKey: "scheduled-email-column-widths",
    });

  // Export functionality
  const { exportCSV, exportExcel, exportJSON } = useTableExport({
    filename: "scheduled-emails",
    columns: [
      { key: "recipient_name", label: "Người nhận" },
      { key: "recipient_email", label: "Email" },
      { key: "template_code", label: "Template" },
      {
        key: "scheduled_send_time",
        label: "Thời gian gửi",
        format: formatters.datetime,
      },
      { key: "priority", label: "Ưu tiên" },
      { key: "status", label: "Trạng thái" },
      { key: "sent_at", label: "Đã gửi lúc", format: formatters.datetime },
      { key: "error_message", label: "Lỗi" },
    ],
  });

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

        // Apply search filter with null safety
        if (searchTerm) {
          emails = emails.filter(
            (email) =>
              (email.recipient_name?.toLowerCase() || "").includes(
                searchTerm.toLowerCase(),
              ) ||
              (email.recipient_email?.toLowerCase() || "").includes(
                searchTerm.toLowerCase(),
              ),
          );
        }

        // Apply date range filter if active
        if (dateFilterApplied && fromDate && toDate) {
          const from = new Date(fromDate);
          const to = new Date(toDate);

          emails = emails.filter((email) => {
            if (!email.scheduled_send_time) return false;
            const emailDate = new Date(email.scheduled_send_time);
            return emailDate >= from && emailDate <= to;
          });
        }

        setScheduledEmails(emails);
        console.log(`✅ Loaded ${emails.length} scheduled emails`);
      } else {
        console.error("❌ Failed to fetch scheduled emails:", result.error);
        toast({
          title: "Lỗi tải dữ liệu",
          description:
            result.error || "Không thể tải danh sách email đã đặt lịch",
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
  }, [statusFilter, searchTerm, dateFilterApplied, fromDate, toDate, toast]);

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

  // Set default date values on mount
  useEffect(() => {
    // Set default to last 30 days
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);

    // Format to datetime-local input format (YYYY-MM-DDTHH:MM)
    const formatDateTimeLocal = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    setFromDate(formatDateTimeLocal(thirtyDaysAgo));
    setToDate(formatDateTimeLocal(today));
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

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = new Set(scheduledEmails.map((email) => email.id));
      setSelectedEmails(allIds);
    } else {
      setSelectedEmails(new Set());
    }
  };

  const handleSelectEmail = (emailId: string, checked: boolean) => {
    const newSelected = new Set(selectedEmails);
    if (checked) {
      newSelected.add(emailId);
    } else {
      newSelected.delete(emailId);
    }
    setSelectedEmails(newSelected);
  };

  const handleBulkDelete = async () => {
    try {
      // Mode 1: Delete by selected checkboxes
      if (selectedEmails.size > 0) {
        let successCount = 0;
        let errorCount = 0;

        for (const emailId of selectedEmails) {
          const result =
            await ScheduledEmailService.deleteScheduledEmail(emailId);
          if (result.success) {
            successCount++;
          } else {
            errorCount++;
          }
        }

        toast({
          title: "Đã xóa thành công",
          description: `Đã xóa ${successCount} email${errorCount > 0 ? `, ${errorCount} lỗi` : ""}`,
        });

        setSelectedEmails(new Set());
        fetchScheduledEmails();
        fetchStatistics();
        setBulkDeleteConfirm(false);
        return;
      }

      // Mode 2: Delete by date range
      if (!fromDate || !toDate) {
        toast({
          title: "Thiếu thông tin",
          description: "Vui lòng chọn email hoặc chọn khoảng thời gian",
          variant: "destructive",
        });
        return;
      }

      // Validate date range
      const from = new Date(fromDate);
      const to = new Date(toDate);

      if (from > to) {
        toast({
          title: "Khoảng thời gian không hợp lệ",
          description: "Ngày bắt đầu phải trước ngày kết thúc",
          variant: "destructive",
        });
        return;
      }

      // Determine status filter based on current status filter
      let statusToDelete: ("SENT" | "FAILED" | "CANCELLED")[] | undefined;
      if (statusFilter === "sent") {
        statusToDelete = ["SENT"];
      } else if (statusFilter === "failed") {
        statusToDelete = ["FAILED"];
      } else if (statusFilter === "cancelled") {
        statusToDelete = ["CANCELLED"];
      } else {
        // Default: delete all non-pending
        statusToDelete = ["SENT", "FAILED", "CANCELLED"];
      }

      const result = await ScheduledEmailService.bulkDeleteByDateRange({
        fromDate: from,
        toDate: to,
        status: statusToDelete,
      });

      if (result.success) {
        toast({
          title: "Đã xóa thành công",
          description: `Đã xóa ${result.deletedCount || 0} email`,
        });
        fetchScheduledEmails();
        fetchStatistics();
        setFromDate("");
        setToDate("");
      } else {
        toast({
          title: "Lỗi xóa",
          description: result.error || "Không thể xóa email",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ Error bulk deleting:", error);
      toast({
        title: "Lỗi hệ thống",
        description: "Không thể xóa email",
        variant: "destructive",
      });
    }
    setBulkDeleteConfirm(false);
  };

  const handleApplyDateFilter = () => {
    if (!fromDate || !toDate) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng chọn cả ngày bắt đầu và ngày kết thúc",
        variant: "destructive",
      });
      return;
    }

    const from = new Date(fromDate);
    const to = new Date(toDate);

    if (from > to) {
      toast({
        title: "Khoảng thời gian không hợp lệ",
        description: "Ngày bắt đầu phải trước ngày kết thúc",
        variant: "destructive",
      });
      return;
    }

    setDateFilterApplied(true);
  };

  const handleClearDateFilter = () => {
    setDateFilterApplied(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <Badge variant="outline" className="bg-yellow-50">
            <Clock className="h-3 w-3 mr-1" />
            Chờ gửi
          </Badge>
        );
      case "SENT":
        return (
          <Badge variant="outline" className="bg-green-50">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Đã gửi
          </Badge>
        );
      case "FAILED":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Thất bại
          </Badge>
        );
      case "CANCELLED":
        return (
          <Badge variant="outline" className="bg-gray-50">
            <Ban className="h-3 w-3 mr-1" />
            Đã hủy
          </Badge>
        );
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
      {/* Filters */}
      <div className="flex flex-col gap-4">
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
          <div className="flex gap-2">
            <Button
              onClick={() => {
                fetchScheduledEmails();
                fetchStatistics();
              }}
              variant="outline"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>
            <TableActionButtons
              onExportCSV={() => exportCSV(scheduledEmails)}
              onExportExcel={() => exportExcel(scheduledEmails)}
              onExportJSON={() => exportJSON(scheduledEmails)}
              onResetColumns={resetColumnWidths}
              showImport={false}
            />
          </div>
        </div>

        {/* Date Range Filter */}
        <div className="flex flex-col sm:flex-row gap-4 p-4 border rounded-lg bg-blue-50/50">
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted-foreground">Từ ngày</label>
              <Input
                type="datetime-local"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  if (dateFilterApplied) setDateFilterApplied(false);
                }}
                className="sm:max-w-[200px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted-foreground">Đến ngày</label>
              <Input
                type="datetime-local"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  if (dateFilterApplied) setDateFilterApplied(false);
                }}
                className="sm:max-w-[200px]"
              />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <Button
              onClick={handleApplyDateFilter}
              variant={dateFilterApplied ? "default" : "outline"}
              disabled={!fromDate || !toDate}
            >
              <Filter className="h-4 w-4 mr-2" />
              {dateFilterApplied ? "Đang lọc" : "Lọc"}
            </Button>
            {dateFilterApplied && (
              <Button onClick={handleClearDateFilter} variant="ghost">
                <X className="h-4 w-4 mr-2" />
                Xóa lọc
              </Button>
            )}
          </div>
        </div>

        {/* Bulk Delete by Date Range */}
        {can.deleteEmailAutomation() && (
          <div className="flex flex-col sm:flex-row gap-4 p-4 border rounded-lg bg-red-50/50">
            <div className="flex items-center flex-1">
              {selectedEmails.size > 0 ? (
                <div className="text-sm text-muted-foreground">
                  Đã chọn: <strong>{selectedEmails.size}</strong> email
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  Xóa email đã gửi/thất bại/đã hủy trong khoảng thời gian đã
                  chọn
                </div>
              )}
            </div>
            <div className="flex items-end gap-2">
              <Button
                onClick={() => setBulkDeleteConfirm(true)}
                variant="destructive"
                disabled={selectedEmails.size === 0 && (!fromDate || !toDate)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {selectedEmails.size > 0
                  ? `Xóa ${selectedEmails.size} email`
                  : "Xóa theo thời gian"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <ResizableTableHead
                  columnKey="select"
                  width={columnWidths.select}
                  minWidth={50}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "select"}
                  className="text-center"
                >
                  <Checkbox
                    checked={
                      selectedEmails.size === scheduledEmails.length &&
                      scheduledEmails.length > 0
                    }
                    onCheckedChange={handleSelectAll}
                  />
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="recipient"
                  width={columnWidths.recipient}
                  minWidth={180}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "recipient"}
                >
                  Người nhận
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="template"
                  width={columnWidths.template}
                  minWidth={120}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "template"}
                >
                  Template
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="scheduled_time"
                  width={columnWidths.scheduled_time}
                  minWidth={150}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "scheduled_time"}
                >
                  Thời gian gửi
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="priority"
                  width={columnWidths.priority}
                  minWidth={100}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "priority"}
                >
                  Ưu tiên
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="status"
                  width={columnWidths.status}
                  minWidth={120}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "status"}
                >
                  Trạng thái
                </ResizableTableHead>
                <ResizableTableHead
                  columnKey="actions"
                  width={columnWidths.actions}
                  minWidth={150}
                  onResizeStart={handleResizeStart}
                  isResizing={resizingColumn === "actions"}
                  className="text-right"
                >
                  Thao tác
                </ResizableTableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                    Đang tải...
                  </TableCell>
                </TableRow>
              ) : scheduledEmails.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center py-8 text-muted-foreground"
                  >
                    <AlertCircle className="h-6 w-6 mx-auto mb-2" />
                    Không có email nào được đặt lịch
                  </TableCell>
                </TableRow>
              ) : (
                scheduledEmails.map((email) => (
                  <TableRow key={email.id}>
                    <TableCell className="text-center">
                      <Checkbox
                        checked={selectedEmails.has(email.id)}
                        onCheckedChange={(checked) =>
                          handleSelectEmail(email.id, checked as boolean)
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {email.recipient_name || "N/A"}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {email.recipient_email || "N/A"}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {email.template_code || "N/A"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {email.scheduled_send_time
                          ? new Date(email.scheduled_send_time).toLocaleString(
                              "vi-VN",
                            )
                          : "N/A"}
                      </div>
                      {email.sent_at && (
                        <div className="text-xs text-muted-foreground">
                          Đã gửi:{" "}
                          {new Date(email.sent_at).toLocaleString("vi-VN")}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {getPriorityBadge(email.priority || 5)}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(email.status || "PENDING")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {email.status === "PENDING" && (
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
                        {email.status === "FAILED" && email.error_message && (
                          <div
                            className="text-xs text-red-600 max-w-xs truncate"
                            title={email.error_message}
                          >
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
          candidate={
            {
              id: editingEmail.candidate_id || "",
              full_name: editingEmail.recipient_name,
              email: editingEmail.recipient_email,
              gender: "",
              application: {
                position: editingEmail.template_variables?.position || "N/A",
                status: "PENDING",
              },
            } as any
          }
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
      <AlertDialog
        open={!!deleteConfirm}
        onOpenChange={() => setDeleteConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận hủy/xóa email</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn hủy email này? Email sẽ không được gửi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Không</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirm && handleCancelEmail(deleteConfirm)}
            >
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

      {/* Bulk Delete Confirmation */}
      <AlertDialog open={bulkDeleteConfirm} onOpenChange={setBulkDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa hàng loạt</AlertDialogTitle>
            <AlertDialogDescription>
              {selectedEmails.size > 0 ? (
                <>
                  Bạn có chắc chắn muốn xóa{" "}
                  <strong>{selectedEmails.size}</strong> email đã chọn?
                  <br />
                  <br />
                  <span className="text-red-600 font-semibold">
                    ⚠️ Hành động này không thể hoàn tác!
                  </span>
                </>
              ) : (
                <>
                  Bạn có chắc chắn muốn xóa tất cả email đã gửi/thất bại/đã hủy
                  trong khoảng thời gian từ{" "}
                  <strong>
                    {fromDate ? new Date(fromDate).toLocaleString("vi-VN") : ""}
                  </strong>{" "}
                  đến{" "}
                  <strong>
                    {toDate ? new Date(toDate).toLocaleString("vi-VN") : ""}
                  </strong>
                  ?
                  <br />
                  <br />
                  <span className="text-red-600 font-semibold">
                    ⚠️ Hành động này không thể hoàn tác!
                  </span>
                  {statusFilter !== "all" && (
                    <>
                      <br />
                      <br />
                      <span className="text-muted-foreground">
                        Chỉ xóa email có trạng thái:{" "}
                        <strong>
                          {statusFilter === "sent"
                            ? "Đã gửi"
                            : statusFilter === "failed"
                              ? "Thất bại"
                              : "Đã hủy"}
                        </strong>
                      </span>
                    </>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Xác nhận xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
