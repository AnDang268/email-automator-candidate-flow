/**
 * 📊 Wiki Analytics Dashboard
 *
 * Admin-only analytics for Wiki posts:
 * - View statistics (total, unique users, device breakdown)
 * - User tracking (who viewed, when, from where)
 * - Device and browser analytics
 * - IP tracking for anonymous users
 */

import { useState, useEffect } from "react";
import {
  wikiPostViewsService,
  WikiPostAnalytics,
  WikiPostViewDetail,
} from "@/services/wikiPostViewsService";
import {
  wikiPortalService,
  WikiAcknowledgmentDetail,
} from "@/services/wikiPortalService";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BarChart3,
  Users,
  Eye,
  Smartphone,
  Monitor,
  Tablet,
  Globe,
  CheckCircle,
  User,
  Calendar,
  MapPin,
  RefreshCw,
  Download,
  PenTool,
  Image as ImageIcon,
  FileSpreadsheet,
  ChevronDown,
} from "lucide-react";
import { PageLoading } from "@/components/ui/loading-states";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/ui/responsive-layout";

export default function WikiAnalytics() {
  const { toast } = useToast();

  const [analytics, setAnalytics] = useState<WikiPostAnalytics[]>([]);
  const [viewDetails, setViewDetails] = useState<WikiPostViewDetail[]>([]);
  const [acknowledgments, setAcknowledgments] = useState<
    WikiAcknowledgmentDetail[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPost, setSelectedPost] = useState<string>("all");
  const [viewerTypeFilter, setViewerTypeFilter] = useState<string>("all");
  const [ackSearchQuery, setAckSearchQuery] = useState("");
  const [selectedSignatureView, setSelectedSignatureView] = useState<
    string | null
  >(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);

    // Load aggregated analytics
    const analyticsResult = await wikiPostViewsService.getAllPostsAnalytics();
    if (analyticsResult.success && analyticsResult.data) {
      setAnalytics(analyticsResult.data);
    } else {
      toast({
        title: "Lỗi",
        description: analyticsResult.error || "Không thể tải analytics",
        variant: "destructive",
      });
    }

    // Load detailed view logs
    const detailsResult = await wikiPostViewsService.getAllViewDetails(1000);
    if (detailsResult.success && detailsResult.data) {
      setViewDetails(detailsResult.data);
    } else {
      toast({
        title: "Lỗi",
        description: detailsResult.error || "Không thể tải view logs",
        variant: "destructive",
      });
    }

    // Load acknowledgments with signatures
    const ackResult = await wikiPortalService.getAllAcknowledgments(
      undefined,
      500,
    );
    if (ackResult.success && ackResult.data) {
      setAcknowledgments(ackResult.data);
    } else {
      toast({
        title: "Lỗi",
        description: ackResult.error || "Không thể tải danh sách xác nhận",
        variant: "destructive",
      });
    }

    setLoading(false);
  };

  // Calculate totals
  const totalViews = analytics.reduce((sum, a) => sum + a.total_views, 0);
  const totalUniqueUsers = analytics.reduce(
    (sum, a) => sum + a.unique_users,
    0,
  );
  const totalAuthenticatedViews = analytics.reduce(
    (sum, a) => sum + a.authenticated_views,
    0,
  );
  const totalAnonymousViews = analytics.reduce(
    (sum, a) => sum + a.anonymous_views,
    0,
  );
  const totalMobileViews = analytics.reduce(
    (sum, a) => sum + a.mobile_views,
    0,
  );
  const totalDesktopViews = analytics.reduce(
    (sum, a) => sum + a.desktop_views,
    0,
  );
  const totalTabletViews = analytics.reduce(
    (sum, a) => sum + a.tablet_views,
    0,
  );

  // Filter view details
  const filteredViewDetails = viewDetails.filter((view) => {
    const matchesSearch =
      !searchQuery ||
      view.post_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      view.user_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      view.ip_address?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPost = selectedPost === "all" || view.post_id === selectedPost;
    const matchesViewerType =
      viewerTypeFilter === "all" ||
      (viewerTypeFilter === "authenticated" &&
        view.viewer_type === "Authenticated") ||
      (viewerTypeFilter === "anonymous" && view.viewer_type === "Anonymous");

    return matchesSearch && matchesPost && matchesViewerType;
  });

  // Filter acknowledgments
  const filteredAcknowledgments = acknowledgments.filter((ack) => {
    const matchesSearch =
      !ackSearchQuery ||
      ack.post_title.toLowerCase().includes(ackSearchQuery.toLowerCase()) ||
      ack.user_email?.toLowerCase().includes(ackSearchQuery.toLowerCase()) ||
      ack.user_name?.toLowerCase().includes(ackSearchQuery.toLowerCase()) ||
      ack.ip_address?.toLowerCase().includes(ackSearchQuery.toLowerCase());

    const matchesPost = selectedPost === "all" || ack.post_id === selectedPost;

    return matchesSearch && matchesPost;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const exportViewsToCSV = () => {
    const headers = [
      "Bài viết",
      "Người xem",
      "Email",
      "Thời gian",
      "IP",
      "Thiết bị",
      "Trình duyệt",
      "Hệ điều hành",
      "Quốc gia",
      "Thành phố",
      "Loại",
    ];

    const rows = filteredViewDetails.map((view) => [
      view.post_title,
      view.user_name || "Anonymous",
      view.user_email || "N/A",
      formatDate(view.viewed_at),
      view.ip_address || "N/A",
      view.device_type || "Unknown",
      view.browser || "Unknown",
      view.os || "Unknown",
      view.country || "N/A",
      view.city || "N/A",
      view.viewer_type,
    ]);

    downloadCSV(headers, rows, "wiki-views-analytics");
  };

  const exportAcknowledgmentsToCSV = () => {
    const headers = [
      "Bài viết",
      "Người xác nhận",
      "Email",
      "Thời gian",
      "Loại xác nhận",
      "Có chữ ký",
      "IP",
      "Thiết bị",
      "Trình duyệt",
      "Hệ điều hành",
    ];

    const rows = filteredAcknowledgments.map((ack) => [
      ack.post_title,
      ack.user_name || "Anonymous",
      ack.user_email || "N/A",
      formatDate(ack.acknowledged_at),
      ack.is_anonymous ? "Ẩn danh" : "Đã đăng nhập",
      ack.signature_data ? "Có" : "Không",
      ack.ip_address || "N/A",
      ack.device_type || "Unknown",
      ack.browser || "Unknown",
      ack.os || "Unknown",
    ]);

    downloadCSV(headers, rows, "wiki-acknowledgments");
  };

  const downloadCSV = (
    headers: string[],
    rows: (string | number)[][],
    filenamePrefix: string,
  ) => {
    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${filenamePrefix}-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();

    toast({
      title: "Đã export",
      description: "File CSV đã được tải xuống",
    });
  };

  if (loading) {
    return <PageLoading message="Đang tải analytics..." />;
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <PageHeader
        title="Wiki Analytics"
        description="Thống kê chi tiết lượt xem, tương tác và xác nhận đọc hiểu"
        badge="ANALYTICS"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Wiki", href: "/wiki" },
          { label: "Analytics", href: "/wiki/analytics" },
        ]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Làm mới
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export Data
                  <ChevronDown className="h-4 w-4 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  onClick={exportViewsToCSV}
                  className="cursor-pointer"
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  <span>Export Lượt xem (Views)</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={exportAcknowledgmentsToCSV}
                  className="cursor-pointer"
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  <span>Export Xác nhận (Signatures)</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                Tổng lượt xem
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Eye className="h-6 w-6 text-blue-600" />
                  </div>
                  <p className="text-3xl font-bold text-gray-900">
                    {totalViews}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                Người dùng
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-50 rounded-lg">
                  <Users className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">
                    {totalUniqueUsers}
                  </p>
                  <div className="flex gap-2 text-xs text-gray-500 mt-1">
                    <span className="flex items-center gap-1">
                      <User className="h-3 w-3" /> {totalAuthenticatedViews}
                    </span>
                    <span className="flex items-center gap-1">
                      <Globe className="h-3 w-3" /> {totalAnonymousViews}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                Thiết bị
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Smartphone className="h-4 w-4" /> Mobile
                  </div>
                  <span className="font-semibold">{totalMobileViews}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Monitor className="h-4 w-4" /> Desktop
                  </div>
                  <span className="font-semibold">{totalDesktopViews}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-orange-500 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                Top bài viết
              </CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.length > 0 ? (
                <div>
                  <p
                    className="font-medium text-sm line-clamp-2 text-gray-900 mb-1"
                    title={analytics[0].title}
                  >
                    {analytics[0].title}
                  </p>
                  <Badge
                    variant="secondary"
                    className="bg-orange-100 text-orange-700 hover:bg-orange-200"
                  >
                    {analytics[0].total_views} views
                  </Badge>
                </div>
              ) : (
                <p className="text-sm text-gray-400 italic">Chưa có dữ liệu</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Post Analytics Table */}
        <Card className="mb-8 shadow-sm">
          <CardHeader className="border-b bg-gray-50/50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileSpreadsheet className="h-5 w-5 text-gray-500" />
                  Thống kê theo bài viết
                </CardTitle>
                <CardDescription>
                  Tổng hợp lượt xem và tỷ lệ xác nhận cho từng tài liệu
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/50">
                    <TableHead className="w-[400px]">Tiêu đề</TableHead>
                    <TableHead>Danh mục</TableHead>
                    <TableHead className="text-right">Lượt xem</TableHead>
                    <TableHead className="text-right">Người dùng</TableHead>
                    <TableHead className="text-center">
                      Thiết bị (M/D)
                    </TableHead>
                    <TableHead className="text-right">Xác nhận</TableHead>
                    <TableHead className="text-right">Lần xem cuối</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analytics.map((post) => (
                    <TableRow
                      key={post.post_id}
                      className="hover:bg-gray-50/50"
                    >
                      <TableCell className="font-medium">
                        <div className="flex flex-col gap-1">
                          <span
                            className="line-clamp-2 text-blue-600 hover:underline cursor-pointer"
                            title={post.title}
                          >
                            {post.title}
                          </span>
                          {post.is_important && (
                            <Badge
                              variant="destructive"
                              className="w-fit text-[10px] px-1 py-0 h-4"
                            >
                              Quan trọng
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="capitalize bg-gray-50"
                        >
                          {post.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {post.total_views}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col items-end">
                          <span className="font-medium">
                            {post.unique_users}
                          </span>
                          <div className="flex gap-1 text-[10px] text-gray-500">
                            <span title="Đã đăng nhập">
                              {post.authenticated_views} auth
                            </span>
                            <span>/</span>
                            <span title="Ẩn danh">
                              {post.anonymous_views} anon
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-sm text-gray-600">
                        {post.mobile_views} / {post.desktop_views}
                      </TableCell>
                      <TableCell className="text-right">
                        {post.requires_acknowledgment ? (
                          <div className="flex flex-col items-end">
                            <div className="flex items-center gap-1">
                              <span className="font-bold text-green-600">
                                {post.acknowledgment_count}
                              </span>
                              <CheckCircle className="h-3 w-3 text-green-600" />
                            </div>
                            <span className="text-xs text-gray-500">
                              {post.acknowledgment_rate}% tỷ lệ
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-300 text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-sm text-gray-600">
                        {post.last_viewed_at
                          ? formatDate(post.last_viewed_at)
                          : "Chưa xem"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Acknowledgments with Signatures */}
        <Card className="mb-8 shadow-sm border-t-4 border-t-green-500">
          <CardHeader className="border-b bg-gray-50/50">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <PenTool className="h-5 w-5 text-green-600" />
                  Danh sách xác nhận & Chữ ký
                </CardTitle>
                <CardDescription>
                  Chi tiết người dùng đã xác nhận đọc hiểu tài liệu
                </CardDescription>
              </div>

              <div className="flex gap-2 w-full md:w-auto">
                <Input
                  placeholder="Tìm kiếm..."
                  value={ackSearchQuery}
                  onChange={(e) => setAckSearchQuery(e.target.value)}
                  className="w-full md:w-64"
                />
                <Select value={selectedPost} onValueChange={setSelectedPost}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Lọc theo bài viết" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả bài viết</SelectItem>
                    {analytics.map((post) => (
                      <SelectItem key={post.post_id} value={post.post_id}>
                        {post.title.substring(0, 30)}...
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/50">
                    <TableHead className="w-[300px]">Bài viết</TableHead>
                    <TableHead>Người xác nhận</TableHead>
                    <TableHead>Thời gian</TableHead>
                    <TableHead>Chữ ký số</TableHead>
                    <TableHead>Thiết bị</TableHead>
                    <TableHead>IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAcknowledgments.length > 0 ? (
                    filteredAcknowledgments.slice(0, 100).map((ack) => (
                      <TableRow key={ack.id} className="hover:bg-gray-50/50">
                        <TableCell className="font-medium max-w-xs">
                          <div className="line-clamp-2" title={ack.post_title}>
                            {ack.post_title}
                          </div>
                        </TableCell>
                        <TableCell>
                          {ack.user_email ? (
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs">
                                {ack.user_name?.charAt(0) || "U"}
                              </div>
                              <div>
                                <div className="font-medium text-sm">
                                  {ack.user_name || "Unknown"}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {ack.user_email}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                                <Globe className="h-4 w-4" />
                              </div>
                              <div>
                                <div className="font-medium text-sm">
                                  Khách ẩn danh
                                </div>
                                <Badge
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  Anonymous
                                </Badge>
                              </div>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          <div className="flex items-center gap-1 text-gray-600">
                            <Calendar className="h-3 w-3" />
                            {formatDate(ack.acknowledged_at)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {ack.signature_data ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1 text-blue-600 border-blue-200 hover:bg-blue-50"
                              onClick={() =>
                                setSelectedSignatureView(ack.signature_data!)
                              }
                            >
                              <ImageIcon className="h-3 w-3" />
                              Xem chữ ký
                            </Button>
                          ) : (
                            <span className="text-xs text-gray-400 italic flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Xác nhận nhanh
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col text-xs text-gray-500">
                            <span className="capitalize font-medium text-gray-700">
                              {ack.device_type || "Unknown"}
                            </span>
                            <span>
                              {ack.browser} / {ack.os}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-gray-500">
                          {ack.ip_address || "N/A"}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="h-24 text-center text-gray-500"
                      >
                        Không tìm thấy dữ liệu xác nhận nào
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {filteredAcknowledgments.length > 100 && (
              <div className="p-4 border-t bg-gray-50 text-center text-sm text-gray-500">
                Hiển thị 100 kết quả mới nhất. Sử dụng bộ lọc để tìm kiếm thêm.
              </div>
            )}
          </CardContent>
        </Card>

        {/* View Details Table */}
        <Card className="shadow-sm">
          <CardHeader className="border-b bg-gray-50/50">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5 text-purple-600" />
                  Chi tiết lượt xem
                </CardTitle>
                <CardDescription>
                  Log chi tiết truy cập hệ thống
                </CardDescription>
              </div>

              <div className="flex gap-2 w-full md:w-auto">
                <Input
                  placeholder="Tìm kiếm log..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full md:w-48"
                />
                <Select
                  value={viewerTypeFilter}
                  onValueChange={setViewerTypeFilter}
                >
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Loại người xem" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    <SelectItem value="authenticated">Đã đăng nhập</SelectItem>
                    <SelectItem value="anonymous">Ẩn danh</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/50">
                    <TableHead className="w-[300px]">Bài viết</TableHead>
                    <TableHead>Người xem</TableHead>
                    <TableHead>Thời gian</TableHead>
                    <TableHead>IP & Vị trí</TableHead>
                    <TableHead>Thiết bị</TableHead>
                    <TableHead>Loại</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredViewDetails.slice(0, 100).map((view) => (
                    <TableRow
                      key={view.view_id}
                      className="hover:bg-gray-50/50"
                    >
                      <TableCell className="font-medium max-w-xs">
                        <div className="line-clamp-2" title={view.post_title}>
                          {view.post_title}
                        </div>
                      </TableCell>
                      <TableCell>
                        {view.user_email ? (
                          <div>
                            <div className="font-medium text-sm">
                              {view.user_name || "Unknown"}
                            </div>
                            <div className="text-xs text-gray-500">
                              {view.user_email}
                            </div>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-500">
                            Khách vãng lai
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {formatDate(view.viewed_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs">
                          <span className="font-mono">
                            {view.ip_address || "N/A"}
                          </span>
                          <span className="text-gray-500">
                            {view.city
                              ? `${view.city}, ${view.country}`
                              : "Unknown Location"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm">
                          {view.device_type === "mobile" && (
                            <Smartphone className="h-4 w-4 text-gray-400" />
                          )}
                          {view.device_type === "desktop" && (
                            <Monitor className="h-4 w-4 text-gray-400" />
                          )}
                          {view.device_type === "tablet" && (
                            <Tablet className="h-4 w-4 text-gray-400" />
                          )}
                          <span className="capitalize text-gray-600">
                            {view.device_type || "Unknown"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            view.viewer_type === "Authenticated"
                              ? "default"
                              : "secondary"
                          }
                          className="text-[10px]"
                        >
                          {view.viewer_type === "Authenticated"
                            ? "Member"
                            : "Guest"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Signature View Modal */}
        {selectedSignatureView && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm"
            onClick={() => setSelectedSignatureView(null)}
          >
            <Card
              className="max-w-2xl w-full shadow-2xl animate-in fade-in zoom-in duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <PenTool className="h-5 w-5 text-blue-600" />
                  Chữ ký xác nhận
                </CardTitle>
                <CardDescription>
                  Hình ảnh chữ ký số của người dùng
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50 flex justify-center">
                <div className="bg-white border rounded-lg p-4 shadow-sm w-full">
                  <img
                    src={selectedSignatureView}
                    alt="Chữ ký"
                    className="max-h-[300px] mx-auto object-contain"
                  />
                </div>
              </CardContent>
              <div className="p-4 border-t flex justify-end bg-white rounded-b-lg">
                <Button onClick={() => setSelectedSignatureView(null)}>
                  Đóng
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
