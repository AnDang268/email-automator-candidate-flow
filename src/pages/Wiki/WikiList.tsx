/**
 * 📚 Wiki List Page - Modern UI Redesign
 * 
 * Public portal with enhanced UX:
 * - Gradient header with search
 * - Stats cards (Important + Unread)
 * - Horizontal category filter
 * - Modern card design with left border
 * - Bottom navigation (mobile)
 */

import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { wikiPortalService, WikiPost, WikiCategory } from '@/services/wikiPortalService';
import { wikiPostViewsService } from '@/services/wikiPostViewsService';
import { wikiNotificationReadService } from '@/services/wikiNotificationReadService';
import { generateDeviceFingerprint } from '@/utils/deviceDetection';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  Bell,
  Home,
  FileText,
  Flame,
  Eye,
  Calendar,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { PageLoading } from '@/components/ui/loading-states';
import { useToast } from '@/hooks/use-toast';

const CATEGORY_LABELS: Record<WikiCategory, string> = {
  policy: 'Chính sách',
  regulation: 'Quy định',
  announcement: 'Thông báo',
  guide: 'Hướng dẫn',
  benefit: 'Phúc lợi',
  handbook: 'Sổ tay',
  faq: 'FAQ',
  decision: 'Quyết định',
  general: 'Chung'
};

const CATEGORY_BORDER_COLORS: Record<WikiCategory, string> = {
  policy: 'border-l-yellow-400',
  regulation: 'border-l-red-500',
  announcement: 'border-l-blue-500',
  guide: 'border-l-green-500',
  benefit: 'border-l-purple-500',
  handbook: 'border-l-indigo-500',
  faq: 'border-l-pink-500',
  decision: 'border-l-orange-500',
  general: 'border-l-gray-400'
};

type SortOption = 'latest' | 'mostViewed' | 'alphabetical';

export default function WikiList() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [posts, setPosts] = useState<WikiPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<WikiCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [viewedPostIds, setViewedPostIds] = useState<string[]>([]);
  const [unreadNotificationIds, setUnreadNotificationIds] = useState<string[]>([]);
  const [deviceFingerprint] = useState(generateDeviceFingerprint());
  const [currentPage, setCurrentPage] = useState(1);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const postsPerPage = 10;

  useEffect(() => {
    loadData();
    
    // Setup BroadcastChannel for cross-tab synchronization
    const channel = new BroadcastChannel('wiki-notifications');
    
    // Listen for notification updates from other tabs
    channel.onmessage = (event) => {
      if (event.data.type === 'notification-update') {
        console.log('🔄 Received notification update from another tab');
        // Refresh unread count
        wikiNotificationReadService.getUnreadPostIds(deviceFingerprint).then(result => {
          if (result.success && result.data) {
            setUnreadNotificationIds(result.data);
          }
        });
      }
    };
    
    return () => {
      channel.close();
    };
  }, [deviceFingerprint]);

  // Refresh unread notifications when:
  // 1. Navigating back to this page (location.pathname changes)
  // 2. Window regains focus (user returns from another tab/app)
  // This ensures count is always up-to-date after marking notifications as read
  useEffect(() => {
    const refreshUnreadNotifications = async () => {
      try {
        const unreadResult = await wikiNotificationReadService.getUnreadPostIds(deviceFingerprint);
        if (unreadResult.success && unreadResult.data) {
          setUnreadNotificationIds(prev => {
            const previousCount = prev.length;
            const newCount = unreadResult.data.length;
            
            if (previousCount !== newCount) {
              console.log(`🔔 Notification count updated: ${previousCount} → ${newCount}`);
            }
            
            return unreadResult.data;
          });
        }
      } catch (error) {
        console.error('Failed to refresh unread notifications:', error);
      }
    };

    // Refresh on navigation (when coming back from detail page)
    refreshUnreadNotifications();

    // Also refresh when window regains focus (user switches back to tab)
    window.addEventListener('focus', refreshUnreadNotifications);
    
    return () => {
      window.removeEventListener('focus', refreshUnreadNotifications);
    };
  }, [location.pathname, deviceFingerprint]); // Re-run when path or fingerprint changes

  // Content protection
  useEffect(() => {
    const preventCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      toast({
        title: "Không được phép",
        description: "Nội dung này được bảo vệ, không thể sao chép",
        variant: "destructive"
      });
    };

    const preventRightClick = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener('copy', preventCopy);
    document.addEventListener('cut', preventCopy);
    document.addEventListener('contextmenu', preventRightClick);

    return () => {
      document.removeEventListener('copy', preventCopy);
      document.removeEventListener('cut', preventCopy);
      document.removeEventListener('contextmenu', preventRightClick);
    };
  }, [toast]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await wikiPortalService.getPublicPosts({}, 100);
      if (result.success && result.data) {
        setPosts(result.data);
        console.log(`✅ Loaded ${result.data.length} posts`, result.data.map(p => ({
          title: p.title.substring(0, 50),
          is_public: p.is_public,
          is_featured: p.is_featured,
          is_important: p.is_important,
          published_at: p.published_at,
          expiry_date: p.expiry_date
        })));
      } else {
        console.error('Failed to load posts:', result.error);
        toast({
          title: "Lỗi tải dữ liệu",
          description: result.error || "Không thể tải danh sách tài liệu",
          variant: "destructive"
        });
      }
      
      // Load viewed post IDs (for "Mới" badges)
      const viewsResult = await wikiPostViewsService.getViewedPostIds();
      if (viewsResult.success && viewsResult.data) {
        setViewedPostIds(viewsResult.data);
      }

      // Load unread notification IDs (for notification bell)
      const unreadResult = await wikiNotificationReadService.getUnreadPostIds(deviceFingerprint);
      if (unreadResult.success && unreadResult.data) {
        setUnreadNotificationIds(unreadResult.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi tải dữ liệu",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const handleClearHistory = async () => {
    if (!confirm('Xóa toàn bộ lịch sử thông báo đã đọc? Tất cả bài viết sẽ hiển thị lại trong chuông.')) {
      return;
    }

    const result = await wikiNotificationReadService.clearAllReads(deviceFingerprint);
    if (result.success) {
      // Reload unread notification IDs
      const unreadResult = await wikiNotificationReadService.getUnreadPostIds(deviceFingerprint);
      if (unreadResult.success && unreadResult.data) {
        setUnreadNotificationIds(unreadResult.data);
      }
      
      toast({
        title: "Đã xóa lịch sử",
        description: `Đã xóa ${result.data || 0} thông báo đã đọc`
      });
    } else {
      toast({
        title: "Lỗi",
        description: result.error || "Không thể xóa lịch sử",
        variant: "destructive"
      });
    }
  };

  // Stats
  const importantCount = posts.filter(p => p.is_important).length;
  const unreadCount = unreadNotificationIds.length;

  // Category counts
  const categoryCounts = posts.reduce((acc, post) => {
    acc[post.category] = (acc[post.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Filtering and sorting
  const filteredPosts = posts.filter(post => {
    const matchesSearch = !searchTerm || 
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.summary?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'latest':
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case 'alphabetical':
        return a.title.localeCompare(b.title, 'vi');
      default:
        return 0;
    }
  });

  // Pagination
  const totalPages = Math.ceil(filteredPosts.length / postsPerPage);
  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * postsPerPage,
    currentPage * postsPerPage
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (loading) {
    return <PageLoading message="Đang tải Wiki..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-8">
      {/* Gradient Header */}
      <header className="bg-gradient-to-r from-brand-red-500 via-brand-red-600 to-brand-red-700 shadow-lg">
        <div className="container mx-auto px-4 py-6">
          {/* Title with icon and notification */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-3 rounded-lg backdrop-blur-sm">
                📚
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold !text-white flex items-center gap-2" style={{ color: '#ffffff' }}>
                  Wiki KIEN THANH TIN ✨
                </h1>
                <p className="text-sm !text-white" style={{ color: '#ffffff' }}>Chính sách & Quy định nội bộ</p>
              </div>
            </div>
            
            {/* Notification Bell */}
            <DropdownMenu open={showNotifications} onOpenChange={setShowNotifications}>
              <DropdownMenuTrigger asChild>
                <button className="relative bg-white/20 p-3 rounded-full hover:bg-white/30 transition">
                  <Bell className="h-5 w-5 text-white" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
                <div className="px-4 py-3 border-b bg-gray-50">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-gray-900">
                      {showAllNotifications ? `Tất cả tin (${posts.length})` : `Tin chưa đọc (${unreadCount})`}
                    </p>
                    {unreadNotificationIds.length > 0 && (
                      <button
                        onClick={handleClearHistory}
                        className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" />
                        Xóa lịch sử
                      </button>
                    )}
                  </div>
                </div>
                
                {!showAllNotifications && unreadCount === 0 ? (
                  <div className="px-4 py-8 text-center text-gray-500">
                    <Bell className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm">Bạn đã xem hết tất cả!</p>
                  </div>
                ) : (
                  posts
                    .filter(p => showAllNotifications || unreadNotificationIds.includes(p.id))
                    .slice(0, 10)
                    .map(post => {
                      const isUnread = unreadNotificationIds.includes(post.id);
                      
                      const handleToggleRead = async (e: React.MouseEvent) => {
                        e.stopPropagation(); // Prevent navigation
                        
                        try {
                          if (isUnread) {
                            // Mark as read
                            const result = await wikiNotificationReadService.markAsRead(post.id, deviceFingerprint);
                            if (result.success) {
                              setUnreadNotificationIds(prev => prev.filter(id => id !== post.id));
                              
                              // Broadcast to other tabs
                              try {
                                const channel = new BroadcastChannel('wiki-notifications');
                                channel.postMessage({ type: 'notification-update' });
                                channel.close();
                              } catch (error) {
                                console.warn('BroadcastChannel failed:', error);
                              }
                              
                              toast({
                                title: "Đã đánh dấu đã đọc",
                                description: post.title.substring(0, 50) + '...'
                              });
                            }
                          } else {
                            // Mark as unread
                            console.log('🔄 Unmarking as read:', { postId: post.id, deviceFingerprint });
                            const result = await wikiNotificationReadService.unmarkAsRead(post.id, deviceFingerprint);
                            console.log('🔄 Unmark result:', result);
                            
                            if (result.success) {
                              setUnreadNotificationIds(prev => [...prev, post.id]);
                              
                              // Broadcast to other tabs
                              try {
                                const channel = new BroadcastChannel('wiki-notifications');
                                channel.postMessage({ type: 'notification-update' });
                                channel.close();
                              } catch (error) {
                                console.warn('BroadcastChannel failed:', error);
                              }
                              
                              toast({
                                title: "Đã đánh dấu chưa đọc",
                                description: post.title.substring(0, 50) + '...'
                              });
                            } else {
                              toast({
                                title: "Lỗi",
                                description: result.error || "Không thể đánh dấu chưa đọc",
                                variant: "destructive"
                              });
                            }
                          }
                        } catch (error) {
                          console.error('Error toggling read status:', error);
                          toast({
                            title: "Lỗi",
                            description: "Không thể thay đổi trạng thái",
                            variant: "destructive"
                          });
                        }
                      };
                      
                      const handleNavigate = () => {
                        const urlParam = post.slug || post.id;
                        navigate(`/wiki/${urlParam}`);
                        setShowNotifications(false);
                      };
                      
                      return (
                        <div
                          key={post.id}
                          className="px-4 py-3 hover:bg-blue-50 border-b last:border-b-0"
                        >
                          <div className="flex items-start gap-3 w-full">
                            <div className="relative cursor-pointer" onClick={handleNavigate}>
                              <span className="text-2xl flex-shrink-0">{post.icon_emoji || '📄'}</span>
                              {isUnread && (
                                <span className="absolute -top-1 -right-1 h-3 w-3 bg-blue-500 rounded-full border-2 border-white"></span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0 cursor-pointer" onClick={handleNavigate}>
                              <p className={`font-medium text-sm line-clamp-2 ${isUnread ? 'font-bold' : ''}`}>
                                {post.title}
                              </p>
                              <p className="text-xs text-gray-500">
                                {CATEGORY_LABELS[post.category]}
                              </p>
                            </div>
                            <div className="flex flex-col gap-1 flex-shrink-0">
                              {post.is_important && (
                                <Badge variant="destructive" className="text-xs">⚠️</Badge>
                              )}
                              <button
                                onClick={handleToggleRead}
                                onMouseDown={(e) => e.stopPropagation()}
                                onTouchStart={(e) => e.stopPropagation()}
                                className={`
                                  min-w-[100px] px-3 py-2 rounded-md font-medium text-sm
                                  flex items-center justify-center gap-1.5
                                  transition-all duration-200 border-2
                                  ${isUnread 
                                    ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 hover:border-blue-700 shadow-sm' 
                                    : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50 hover:border-gray-400'
                                  }
                                `}
                                title={isUnread ? 'Click để đánh dấu đã đọc' : 'Click để đánh dấu chưa đọc'}
                              >
                                {isUnread ? (
                                  <>
                                    <span className="text-base">✓</span>
                                    <span>Đã đọc</span>
                                  </>
                                ) : (
                                  <>
                                    <span className="text-base">○</span>
                                    <span>Chưa đọc</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}
                
                {showAllNotifications && posts.length > 10 && (
                  <>
                    <DropdownMenuSeparator />
                    <div className="px-4 py-2 text-center text-xs text-gray-500">
                      Hiển thị 10/{posts.length} tin
                    </div>
                  </>
                )}

                {!showAllNotifications && unreadCount > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <div className="px-4 py-2 text-center">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-brand-red-600 hover:text-brand-red-700 w-full text-xs"
                        onClick={() => setShowAllNotifications(true)}
                      >
                        Xem tất cả tin ({posts.length})
                      </Button>
                    </div>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              id="wiki-search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm tài liệu, thông báo..."
              className="pl-12 py-6 text-base bg-white rounded-full shadow-md border-none"
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card className="p-4 bg-white shadow-md hover:shadow-lg transition cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="bg-red-100 p-3 rounded-full">
                <Flame className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Quan trọng</p>
                <p className="text-2xl font-bold text-gray-900">{importantCount} tài liệu</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-white shadow-md hover:shadow-lg transition cursor-pointer relative overflow-hidden">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-3 rounded-full relative">
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                    NEW
                  </span>
                )}
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Chưa đọc</p>
                <p className="text-2xl font-bold text-gray-900">{unreadCount} tài liệu</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Category Filter (Horizontal Pills) */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="bg-brand-red-50 p-2 rounded-full">
              <svg className="h-4 w-4 text-brand-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900">Danh mục</h3>
            <ChevronRight className="h-4 w-4 text-gray-400" />
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`flex-shrink-0 px-4 py-2 rounded-full font-medium transition whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-brand-red-600 text-white shadow-md'
                  : 'bg-white text-gray-700 border border-gray-200 hover:border-brand-red-300'
              }`}
            >
              📋 Tất cả <span className="ml-1 text-sm">({posts.length})</span>
            </button>
            {(Object.keys(CATEGORY_LABELS) as WikiCategory[]).map(cat => (
              categoryCounts[cat] > 0 && (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex-shrink-0 px-4 py-2 rounded-full font-medium transition whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-brand-red-600 text-white shadow-md'
                      : 'bg-white text-gray-700 border border-gray-200 hover:border-brand-red-300'
                  }`}
                >
                  📄 {CATEGORY_LABELS[cat]} <span className="ml-1 text-sm">({categoryCounts[cat]})</span>
                </button>
              )
            ))}
          </div>
        </div>

        {/* Sort Dropdown */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-600">
            Hiển thị <span className="font-semibold">{filteredPosts.length}</span> tài liệu
          </p>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="latest">Sắp xếp ↓</SelectItem>
              <SelectItem value="mostViewed">Xem nhiều nhất</SelectItem>
              <SelectItem value="alphabetical">Theo tên A-Z</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Posts List */}
        <div className="space-y-3">
          {paginatedPosts.map((post) => {
            const isUnread = !viewedPostIds.includes(post.id);
            const borderColor = CATEGORY_BORDER_COLORS[post.category];
            const urlParam = post.slug || post.id; // Fallback to ID if slug missing
            
            return (
              <Link key={post.id} to={`/wiki/${urlParam}`}>
                <Card className={`p-4 hover:shadow-lg transition cursor-pointer border-l-4 ${borderColor} relative`}>
                  {isUnread && (
                    <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full"></span>
                  )}
                  
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div className="flex-shrink-0 text-4xl bg-gray-50 p-3 rounded-xl">
                      {post.icon_emoji || '📄'}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900 mb-2 line-clamp-2">
                        {post.title}
                      </h3>
                      
                      {/* Badges */}
                      <div className="flex flex-wrap gap-2 mb-2">
                        <Badge variant="outline" className="text-xs">
                          {CATEGORY_LABELS[post.category]}
                        </Badge>
                        {post.is_important && (
                          <Badge variant="destructive" className="text-xs">
                            ⚠️ Quan trọng
                          </Badge>
                        )}
                        {post.require_acknowledge && (
                          <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-800 border-purple-200">
                            📝 Cần xác nhận
                          </Badge>
                        )}
                      </div>

                      {/* Meta */}
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(post.created_at)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          126
                        </span>
                      </div>
                    </div>

                    {/* Arrow */}
                    <button 
                      className="flex-shrink-0 bg-brand-red-50 hover:bg-brand-red-100 p-2 rounded-full transition"
                      aria-label="Xem chi tiết"
                    >
                      <ArrowRight className="h-4 w-4 text-brand-red-600" />
                    </button>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-gray-600">
              Trang {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Bottom Navigation (Mobile) - Optimized 3 Tabs */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg md:hidden z-50">
        <div className="grid grid-cols-3 h-16">
          {/* Tab 1: Trang chủ */}
          <button 
            onClick={() => {
              navigate('/wiki');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center gap-1 bg-brand-red-50 text-brand-red-600 border-t-2 border-brand-red-600"
          >
            <Home className="h-5 w-5" />
            <span className="text-xs font-medium">Trang chủ</span>
          </button>

          {/* Tab 2: Tìm kiếm */}
          <button 
            onClick={() => {
              document.getElementById('wiki-search')?.focus();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center gap-1 text-gray-600 hover:bg-gray-50 transition-colors"
            title="Tìm kiếm tài liệu"
          >
            <Search className="h-5 w-5" />
            <span className="text-xs">Tìm kiếm</span>
          </button>

          {/* Tab 3: Thông báo */}
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="flex flex-col items-center justify-center gap-1 text-gray-600 hover:bg-gray-50 relative transition-colors"
            title="Xem thông báo mới"
          >
            <Bell className="h-5 w-5" />
            <span className="text-xs">Thông báo</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-8 bg-red-500 text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Add scrollbar hide CSS */}
      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
