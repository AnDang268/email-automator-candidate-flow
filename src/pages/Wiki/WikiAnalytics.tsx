/**
 * 📊 Wiki Analytics Dashboard
 * 
 * Admin-only analytics for Wiki posts:
 * - View statistics (total, unique users, device breakdown)
 * - User tracking (who viewed, when, from where)
 * - Device and browser analytics
 * - IP tracking for anonymous users
 */

import { useState, useEffect } from 'react';
import { wikiPostViewsService, WikiPostAnalytics, WikiPostViewDetail } from '@/services/wikiPostViewsService';
import { wikiPortalService, WikiAcknowledgmentDetail } from '@/services/wikiPortalService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  Image as ImageIcon
} from 'lucide-react';
import { PageLoading } from '@/components/ui/loading-states';
import { useToast } from '@/hooks/use-toast';

export default function WikiAnalytics() {
  const { toast } = useToast();

  const [analytics, setAnalytics] = useState<WikiPostAnalytics[]>([]);
  const [viewDetails, setViewDetails] = useState<WikiPostViewDetail[]>([]);
  const [acknowledgments, setAcknowledgments] = useState<WikiAcknowledgmentDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<string>('all');
  const [viewerTypeFilter, setViewerTypeFilter] = useState<string>('all');
  const [ackSearchQuery, setAckSearchQuery] = useState('');
  const [selectedSignatureView, setSelectedSignatureView] = useState<string | null>(null);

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
        variant: "destructive"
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
        variant: "destructive"
      });
    }

    // Load acknowledgments with signatures
    const ackResult = await wikiPortalService.getAllAcknowledgments(undefined, 500);
    if (ackResult.success && ackResult.data) {
      setAcknowledgments(ackResult.data);
    } else {
      toast({
        title: "Lỗi",
        description: ackResult.error || "Không thể tải danh sách xác nhận",
        variant: "destructive"
      });
    }

    setLoading(false);
  };

  // Calculate totals
  const totalViews = analytics.reduce((sum, a) => sum + a.total_views, 0);
  const totalUniqueUsers = analytics.reduce((sum, a) => sum + a.unique_users, 0);
  const totalAuthenticatedViews = analytics.reduce((sum, a) => sum + a.authenticated_views, 0);
  const totalAnonymousViews = analytics.reduce((sum, a) => sum + a.anonymous_views, 0);
  const totalMobileViews = analytics.reduce((sum, a) => sum + a.mobile_views, 0);
  const totalDesktopViews = analytics.reduce((sum, a) => sum + a.desktop_views, 0);
  const totalTabletViews = analytics.reduce((sum, a) => sum + a.tablet_views, 0);

  // Filter view details
  const filteredViewDetails = viewDetails.filter(view => {
    const matchesSearch = !searchQuery || 
      view.post_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      view.user_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      view.ip_address?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesPost = selectedPost === 'all' || view.post_id === selectedPost;
    const matchesViewerType = viewerTypeFilter === 'all' || 
      (viewerTypeFilter === 'authenticated' && view.viewer_type === 'Authenticated') ||
      (viewerTypeFilter === 'anonymous' && view.viewer_type === 'Anonymous');

    return matchesSearch && matchesPost && matchesViewerType;
  });

  // Filter acknowledgments
  const filteredAcknowledgments = acknowledgments.filter(ack => {
    const matchesSearch = !ackSearchQuery ||
      ack.post_title.toLowerCase().includes(ackSearchQuery.toLowerCase()) ||
      ack.user_email?.toLowerCase().includes(ackSearchQuery.toLowerCase()) ||
      ack.user_name?.toLowerCase().includes(ackSearchQuery.toLowerCase()) ||
      ack.ip_address?.toLowerCase().includes(ackSearchQuery.toLowerCase());

    const matchesPost = selectedPost === 'all' || ack.post_id === selectedPost;

    return matchesSearch && matchesPost;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const exportToCSV = () => {
    const headers = [
      'Bài viết',
      'Người xem',
      'Email',
      'Thời gian',
      'IP',
      'Thiết bị',
      'Trình duyệt',
      'Hệ điều hành',
      'Quốc gia',
      'Thành phố',
      'Loại'
    ];

    const rows = filteredViewDetails.map(view => [
      view.post_title,
      view.user_name || 'Anonymous',
      view.user_email || 'N/A',
      formatDate(view.viewed_at),
      view.ip_address || 'N/A',
      view.device_type || 'Unknown',
      view.browser || 'Unknown',
      view.os || 'Unknown',
      view.country || 'N/A',
      view.city || 'N/A',
      view.viewer_type
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `wiki-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    toast({
      title: "Đã export",
      description: "File CSV đã được tải xuống"
    });
  };

  if (loading) {
    return <PageLoading message="Đang tải analytics..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">📊 Wiki Analytics</h1>
          <p className="text-gray-600 mt-1">Thống kê lượt xem và người dùng</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Làm mới
          </Button>
          <Button onClick={exportToCSV}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Tổng lượt xem</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Eye className="h-8 w-8 text-blue-600" />
              <p className="text-3xl font-bold">{totalViews}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Người dùng</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-3xl font-bold">{totalUniqueUsers}</p>
                <p className="text-xs text-gray-500">
                  {totalAuthenticatedViews} đã đăng nhập, {totalAnonymousViews} ẩn danh
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Thiết bị</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-purple-600" />
                  <span className="text-sm">Mobile</span>
                </div>
                <Badge variant="secondary">{totalMobileViews}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">Desktop</span>
                </div>
                <Badge variant="secondary">{totalDesktopViews}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Tablet className="h-4 w-4 text-green-600" />
                  <span className="text-sm">Tablet</span>
                </div>
                <Badge variant="secondary">{totalTabletViews}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Top bài viết</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.length > 0 && (
              <div>
                <p className="font-semibold text-sm line-clamp-2">{analytics[0].title}</p>
                <p className="text-2xl font-bold text-brand-red-600 mt-1">
                  {analytics[0].total_views} views
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Post Analytics Table */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>📄 Thống kê theo bài viết</CardTitle>
          <CardDescription>Lượt xem và tỷ lệ xác nhận cho từng bài viết</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tiêu đề</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead className="text-right">Lượt xem</TableHead>
                  <TableHead className="text-right">Người dùng</TableHead>
                  <TableHead className="text-right">Mobile</TableHead>
                  <TableHead className="text-right">Desktop</TableHead>
                  <TableHead className="text-right">Xác nhận</TableHead>
                  <TableHead>Lần xem cuối</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.map((post) => (
                  <TableRow key={post.post_id}>
                    <TableCell className="font-medium max-w-xs">
                      <div className="line-clamp-2">{post.title}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{post.category}</Badge>
                    </TableCell>
                    <TableCell className="text-right">{post.total_views}</TableCell>
                    <TableCell className="text-right">
                      {post.unique_users}
                      <span className="text-xs text-gray-500 block">
                        ({post.authenticated_views}+{post.anonymous_views})
                      </span>
                    </TableCell>
                    <TableCell className="text-right">{post.mobile_views}</TableCell>
                    <TableCell className="text-right">{post.desktop_views}</TableCell>
                    <TableCell className="text-right">
                      {post.acknowledgment_rate !== null ? (
                        <div className="flex flex-col items-end">
                          <span className="font-semibold">{post.acknowledgment_count}</span>
                          <span className="text-xs text-gray-500">{post.acknowledgment_rate}%</span>
                        </div>
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {post.last_viewed_at ? formatDate(post.last_viewed_at) : 'Chưa xem'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* View Details Table */}
      <Card>
        <CardHeader>
          <CardTitle>👥 Chi tiết lượt xem</CardTitle>
          <CardDescription>Danh sách người xem với thông tin thiết bị và vị trí</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <Input
              placeholder="Tìm kiếm bài viết, email, IP..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            
            <Select value={selectedPost} onValueChange={setSelectedPost}>
              <SelectTrigger>
                <SelectValue placeholder="Lọc theo bài viết" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả bài viết</SelectItem>
                {analytics.map(post => (
                  <SelectItem key={post.post_id} value={post.post_id}>
                    {post.title.substring(0, 50)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={viewerTypeFilter} onValueChange={setViewerTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Loại người xem" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="authenticated">Đã đăng nhập</SelectItem>
                <SelectItem value="anonymous">Ẩn danh</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Results count */}
          <p className="text-sm text-gray-600 mb-4">
            Hiển thị {filteredViewDetails.length} / {viewDetails.length} lượt xem
          </p>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bài viết</TableHead>
                  <TableHead>Người xem</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead>Thiết bị</TableHead>
                  <TableHead>Vị trí</TableHead>
                  <TableHead>Loại</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredViewDetails.slice(0, 100).map((view) => (
                  <TableRow key={view.view_id}>
                    <TableCell className="font-medium max-w-xs">
                      <div className="line-clamp-2">{view.post_title}</div>
                    </TableCell>
                    <TableCell>
                      {view.user_email ? (
                        <div>
                          <div className="font-medium">{view.user_name || 'Unknown'}</div>
                          <div className="text-xs text-gray-500">{view.user_email}</div>
                        </div>
                      ) : (
                        <Badge variant="secondary">Ẩn danh</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-gray-400" />
                        {formatDate(view.viewed_at)}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {view.ip_address || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-sm">
                          {view.device_type === 'mobile' && <Smartphone className="h-3 w-3" />}
                          {view.device_type === 'desktop' && <Monitor className="h-3 w-3" />}
                          {view.device_type === 'tablet' && <Tablet className="h-3 w-3" />}
                          <span className="capitalize">{view.device_type || 'Unknown'}</span>
                        </div>
                        <div className="text-xs text-gray-500">
                          {view.browser} / {view.os}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {view.country || view.city ? (
                        <div className="flex items-center gap-1 text-sm">
                          <MapPin className="h-3 w-3 text-gray-400" />
                          {view.city}, {view.country}
                        </div>
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={view.viewer_type === 'Authenticated' ? 'default' : 'secondary'}>
                        {view.viewer_type === 'Authenticated' ? (
                          <>
                            <User className="h-3 w-3 mr-1" />
                            Đã đăng nhập
                          </>
                        ) : (
                          <>
                            <Globe className="h-3 w-3 mr-1" />
                            Ẩn danh
                          </>
                        )}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredViewDetails.length > 100 && (
            <p className="text-sm text-gray-500 text-center mt-4">
              Chỉ hiển thị 100 kết quả đầu tiên. Sử dụng bộ lọc để thu hẹp kết quả.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Acknowledgments with Signatures */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>✍️ Danh sách xác nhận & Chữ ký</CardTitle>
          <CardDescription>
            Người dùng đã xác nhận đọc tài liệu cùng chữ ký số
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <Input
              placeholder="Tìm kiếm bài viết, tên, email, IP..."
              value={ackSearchQuery}
              onChange={(e) => setAckSearchQuery(e.target.value)}
            />

            <Select value={selectedPost} onValueChange={setSelectedPost}>
              <SelectTrigger>
                <SelectValue placeholder="Lọc theo bài viết" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả bài viết</SelectItem>
                {analytics.map(post => (
                  <SelectItem key={post.post_id} value={post.post_id}>
                    {post.title.substring(0, 50)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Results count */}
          <p className="text-sm text-gray-600 mb-4">
            Hiển thị {filteredAcknowledgments.length} / {acknowledgments.length} xác nhận
            {' - '}
            {acknowledgments.filter(a => a.signature_data).length} có chữ ký số
          </p>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bài viết</TableHead>
                  <TableHead>Người xác nhận</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>Chữ ký</TableHead>
                  <TableHead>Thiết bị</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead>Loại</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAcknowledgments.slice(0, 100).map((ack) => (
                  <TableRow key={ack.id}>
                    <TableCell className="font-medium max-w-xs">
                      <div className="line-clamp-2">{ack.post_title}</div>
                    </TableCell>
                    <TableCell>
                      {ack.user_email ? (
                        <div>
                          <div className="font-medium">{ack.user_name || 'Unknown'}</div>
                          <div className="text-xs text-gray-500">{ack.user_email}</div>
                        </div>
                      ) : (
                        <Badge variant="secondary">Ẩn danh</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-gray-400" />
                        {formatDate(ack.acknowledged_at)}
                      </div>
                    </TableCell>
                    <TableCell>
                      {ack.signature_data ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedSignatureView(ack.signature_data!)}
                            className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-sm"
                          >
                            <ImageIcon className="h-4 w-4" />
                            Xem chữ ký
                          </button>
                        </div>
                      ) : (
                        <Badge variant="outline" className="text-gray-400">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Legacy (chưa có chữ ký)
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-sm">
                          {ack.device_type === 'mobile' && <Smartphone className="h-3 w-3" />}
                          {ack.device_type === 'desktop' && <Monitor className="h-3 w-3" />}
                          {ack.device_type === 'tablet' && <Tablet className="h-3 w-3" />}
                          <span className="capitalize">{ack.device_type || 'Unknown'}</span>
                        </div>
                        {ack.browser && ack.os && (
                          <div className="text-xs text-gray-500">
                            {ack.browser} / {ack.os}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {ack.ip_address || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={ack.is_anonymous ? 'secondary' : 'default'}>
                        {ack.is_anonymous ? (
                          <>
                            <Globe className="h-3 w-3 mr-1" />
                            Ẩn danh
                          </>
                        ) : (
                          <>
                            <User className="h-3 w-3 mr-1" />
                            Đã đăng nhập
                          </>
                        )}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredAcknowledgments.length > 100 && (
            <p className="text-sm text-gray-500 text-center mt-4">
              Chỉ hiển thị 100 kết quả đầu tiên. Sử dụng bộ lọc để thu hẹp kết quả.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Signature View Modal */}
      {selectedSignatureView && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedSignatureView(null)}
        >
          <Card className="max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PenTool className="h-5 w-5" />
                Xem chữ ký
              </CardTitle>
            </CardHeader>
            <CardContent>
              <img
                src={selectedSignatureView}
                alt="Chữ ký"
                className="w-full border border-gray-300 rounded bg-white"
              />
              <div className="mt-4 flex justify-end">
                <Button onClick={() => setSelectedSignatureView(null)}>
                  Đóng
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
