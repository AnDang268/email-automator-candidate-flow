/**
 * 💰 Payment Tracker Component
 * Dashboard for tracking asset/device/contract payments
 */

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
} from "lucide-react";
import {
  PaymentService,
  PaymentRecord,
  PaymentSummary,
} from "@/services/paymentService";
import { useToast } from "@/hooks/use-toast";

export function PaymentTracker() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [overduePayments, setOverduePayments] = useState<PaymentRecord[]>([]);
  const [upcomingPayments, setUpcomingPayments] = useState<PaymentRecord[]>([]);
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const paymentService = new PaymentService();

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const [overdue, upcoming, summaryData] = await Promise.all([
        paymentService.getOverduePayments(),
        paymentService.getUpcomingPayments(30),
        paymentService.getPaymentSummary(),
      ]);

      setOverduePayments(overdue);
      setUpcomingPayments(upcoming);
      setSummary(summaryData);
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu thanh toán",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const markAsPaid = async (paymentId: string) => {
    const result = await paymentService.markAsPaid(
      paymentId,
      new Date().toISOString().split("T")[0],
      "Bank Transfer",
    );

    if (result.success) {
      toast({
        title: "Thành công",
        description: "Đã cập nhật trạng thái thanh toán",
      });
      loadPayments();
    } else {
      toast({
        title: "Lỗi",
        description: result.error || "Không thể cập nhật",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      PENDING: {
        variant: "secondary",
        icon: <Clock className="h-3 w-3 mr-1" />,
        label: "Chờ thanh toán",
      },
      PAID: {
        variant: "default",
        icon: <CheckCircle className="h-3 w-3 mr-1" />,
        label: "Đã thanh toán",
      },
      OVERDUE: {
        variant: "destructive",
        icon: <AlertTriangle className="h-3 w-3 mr-1" />,
        label: "Quá hạn",
      },
      CANCELLED: { variant: "outline", icon: null, label: "Đã hủy" },
    };

    const config = variants[status] || variants.PENDING;

    return (
      <Badge variant={config.variant} className="flex items-center w-fit">
        {config.icon}
        {config.label}
      </Badge>
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p>Đang tải...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Tổng thanh toán
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary?.total_payments || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatCurrency(summary?.total_amount_vnd || 0)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Chờ thanh toán
            </CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {formatCurrency(summary?.pending_amount || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              {upcomingPayments.length} khoản sắp đến hạn
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quá hạn</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(summary?.overdue_amount || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              {overduePayments.length} khoản cần xử lý
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Đã thanh toán</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(summary?.paid_amount || 0)}
            </div>
            <p className="text-xs text-muted-foreground">Đã hoàn thành</p>
          </CardContent>
        </Card>
      </div>

      {/* Payment Lists */}
      <Tabs defaultValue="overdue" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overdue">
            Quá hạn ({overduePayments.length})
          </TabsTrigger>
          <TabsTrigger value="upcoming">
            Sắp đến hạn ({upcomingPayments.length})
          </TabsTrigger>
          <TabsTrigger value="summary">Thống kê</TabsTrigger>
        </TabsList>

        <TabsContent value="overdue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                Thanh toán quá hạn
              </CardTitle>
              <CardDescription>
                Các khoản thanh toán cần xử lý ngay
              </CardDescription>
            </CardHeader>
            <CardContent>
              {overduePayments.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Không có khoản thanh toán quá hạn
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nhà cung cấp</TableHead>
                      <TableHead>Loại</TableHead>
                      <TableHead>Số tiền</TableHead>
                      <TableHead>Ngày đáo hạn</TableHead>
                      <TableHead>Quá hạn</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overduePayments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">
                          {payment.vendor_name}
                        </TableCell>
                        <TableCell>{payment.payment_type}</TableCell>
                        <TableCell>
                          {formatCurrency(payment.amount_vnd || payment.amount)}
                        </TableCell>
                        <TableCell>{payment.due_date}</TableCell>
                        <TableCell className="text-red-600 font-semibold">
                          {Math.abs(payment.days_until_due || 0)} ngày
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(payment.payment_status || "PENDING")}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => markAsPaid(payment.id)}
                          >
                            Đánh dấu đã trả
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-yellow-500" />
                Thanh toán sắp đến hạn (30 ngày tới)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingPayments.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Không có khoản thanh toán sắp đến hạn
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nhà cung cấp</TableHead>
                      <TableHead>Loại</TableHead>
                      <TableHead>Số tiền</TableHead>
                      <TableHead>Ngày đáo hạn</TableHead>
                      <TableHead>Còn lại</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {upcomingPayments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">
                          {payment.vendor_name}
                        </TableCell>
                        <TableCell>{payment.payment_type}</TableCell>
                        <TableCell>
                          {formatCurrency(payment.amount_vnd || payment.amount)}
                        </TableCell>
                        <TableCell>{payment.due_date}</TableCell>
                        <TableCell className="text-yellow-600">
                          {payment.days_until_due} ngày
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(payment.payment_status || "PENDING")}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => markAsPaid(payment.id)}
                          >
                            Đánh dấu đã trả
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="summary" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Thống kê theo loại thanh toán
              </CardTitle>
            </CardHeader>
            <CardContent>
              {summary && Object.keys(summary.by_type).length > 0 ? (
                <div className="space-y-4">
                  {Object.entries(summary.by_type).map(([type, data]) => (
                    <div
                      key={type}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{type}</p>
                        <p className="text-sm text-muted-foreground">
                          {data.count} khoản thanh toán
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">
                          {formatCurrency(data.total_amount)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Chưa có dữ liệu thống kê
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
