/**
 * 📚 Wiki List Page - Modern UI Redesign
 * 
 * Public portal with enhanced UX:
 * - Gradient header with search
 * - Stats cards (Important + Unread)
 * - Horizontal category filter
 * - Modern card design with left border
 * - Bottom navigation (mobile)
 * 
 * Updates:
 * - Added Pull-to-Refresh logic (refined)
 * - Added Version Display in Header (v1.0.2)
 * - Added Auto-mark as read on click (fix)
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
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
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

const CATEGORY_COLORS: Record<WikiCategory, { bg: string; text: string; icon: string }> = {
  policy: { bg: 'bg-yellow-50', text: 'text-yellow-700', icon: 'text-yellow-600' },
  regulation: { bg: 'bg-red-50', text: 'text-red-700', icon: 'text-red-600' },
  announcement: { bg: 'bg-blue-50', text: 'text-blue-700', icon: 'text-blue-600' },
  guide: { bg: 'bg-green-50', text: 'text-green-700', icon: 'text-green-600' },
  benefit: { bg: 'bg-purple-50', text: 'text-purple-700', icon: 'text-purple-600' },
  handbook: { bg: 'bg-indigo-50', text: 'text-indigo-700', icon: 'text-indigo-600' },
  faq: { bg: 'bg-pink-50', text: 'text-pink-700', icon: 'text-pink-600' },
  decision: { bg: 'bg-orange-50', text: 'text-orange-700', icon: 'text-orange-600' },
  general: { bg: 'bg-gray-50', text: 'text-gray-700', icon: 'text-gray-600' }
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
    // Try to load from cache first
    const cachedData = sessionStorage.getItem('wiki-cache');
    const cacheTimestamp = sessionStorage.getItem('wiki-cache-timestamp');
    const now = Date.now();
    const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

    if (cachedData && cacheTimestamp && (now - parseInt(cacheTimestamp)) < CACHE_DURATION) {
      try {
        const parsed = JSON.parse(cachedData);
        setPosts(parsed.posts || []);
        setViewedPostIds(parsed.viewedPostIds || []);
        setUnreadNotificationIds(parsed.unreadNotificationIds || []);
        setLoading(false);
        console.log('✅ Loaded from cache');
      } catch (error) {
        console.error('Cache parse error:', error);
        loadData();
      }
    } else {
      loadData();
    }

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

  // Pull to Refresh Logic
  useEffect(() => {
    let startY = 0;
    let refreshThreshold = 80; // Easier to trigger
    const ptrElement = document.getElementById('ptr-spinner');

    // Robust check for "top of page"
    const isAtTop = () => window.scrollY <= 5;

    const handleTouchStart = (e: TouchEvent) => {
      if (isAtTop()) {
        startY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      // Only enable pull to refresh if we are at the top
      if (!isAtTop()) return;

      const y = e.touches[0].clientY;
      const diff = y - startY;

      if (diff > 0 && ptrElement) {
        // Visualize pulling
        if (diff < 200) {
          // Add resistance
          ptrElement.style.transform = `translateY(${diff * 0.4}px)`;
          ptrElement.style.opacity = '1';
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!isAtTop() || !ptrElement) return;

      const y = e.changedTouches[0].clientY;
      const diff = y - startY;

      if (diff > refreshThreshold) {
        // Trigger Refresh
        ptrElement.style.transform = 'translateY(60px)';
        loadData();
        setTimeout(() => {
          ptrElement.style.transform = 'translateY(-100%)';
        }, 1500);
      } else {
        // Reset
        ptrElement.style.transform = 'translateY(-100%)';
      }
    };

    // Attach to window to catch all events
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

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

      // Save to cache after successful load
      if (result.success && result.data) {
        try {
          const cacheData = {
            posts: result.data,
            viewedPostIds: viewsResult.data || [],
            unreadNotificationIds: unreadResult.data || []
          };
          sessionStorage.setItem('wiki-cache', JSON.stringify(cacheData));
          sessionStorage.setItem('wiki-cache-timestamp', Date.now().toString());
          console.log('💾 Saved to cache');
        } catch (error) {
          console.error('Failed to save cache:', error);
        }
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
    <div className="min-h-screen bg-gray-50/50 pb-24 md:pb-8 font-sans relative">
      {/* Pull to Refresh Spinner */}
      <div
        id="ptr-spinner"
        className="fixed top-0 left-0 right-0 flex justify-center pt-16 transition-transform duration-300 pointer-events-none z-[100] -translate-y-full"
      >
        <div className="bg-white p-2 rounded-full shadow-lg border border-gray-100 flex items-center justify-center">
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-brand-red-600 border-t-transparent"></div>
        </div>
      </div>

      {/* Gradient Header */}
      <header className="bg-gradient-to-r from-brand-red-600 via-brand-red-600 to-brand-red-700 shadow-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4 md:py-6">
          {/* Title with icon and notification */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-white/10 p-2.5 rounded-xl backdrop-blur-md border border-white/10 shadow-inner">
                <span className="text-xl">📚</span>
              </div>
              <div>
                <h1 className="text-lg md:text-2xl font-bold !text-white flex items-center gap-2 tracking-tight">
                  <span style={{ color: '#ffffff' }}>Wiki KIEN THANH TIN</span> ✨ <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded-full font-mono font-bold ml-1 border border-white">v1.0.5</span>
                </h1>
                <p className="text-xs md:text-sm text-white/90 font-medium" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Chính sách & Quy định nội bộ</p>
              </div>
            </div>

            {/* Notification Bell */}
            <DropdownMenu open={showNotifications} onOpenChange={setShowNotifications}>
              <DropdownMenuTrigger asChild>
                <button className="relative bg-white/10 p-2.5 rounded-full hover:bg-white/20 transition-all active:scale-95 border border-white/10">
                  <Bell className="h-5 w-5 text-white" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-sm border-2 border-brand-red-600">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 max-h-[80vh] overflow-y-auto shadow-xl border-gray-100 rounded-xl">
                <div className="px-4 py-3 border-b bg-gray-50/50 sticky top-0 backdrop-blur-sm z-10">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-gray-900 text-sm">
                      {showAllNotifications ? `Tất cả tin (${posts.length})` : `Tin chưa đọc (${unreadCount})`}
                    </p>
                    {unreadNotificationIds.length > 0 && (
                      <button
                        onClick={handleClearHistory}
                        className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 font-medium px-2 py-1 rounded-md hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                        Xóa lịch sử
                      </button>
                    )}
                  </div>
                </div>

                {!showAllNotifications && unreadCount === 0 ? (
                  <div className="px-4 py-12 text-center text-gray-500">
                    <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Bell className="h-8 w-8 text-gray-300" />
                    </div>
                    <p className="text-sm font-medium text-gray-900">Bạn đã xem hết!</p>
                    <p className="text-xs text-gray-500 mt-1">Không có thông báo mới nào.</p>
                  </div>
                ) : (
                  posts
                    .filter(p => showAllNotifications || unreadNotificationIds.includes(p.id))
                    .slice(0, 10)
                    .map(post => {
                      const isUnread = unreadNotificationIds.includes(post.id);

                      const handleToggleRead = async (e: React.MouseEvent) => {
                        e.stopPropagation();
                        try {
                          if (isUnread) {
                            const result = await wikiNotificationReadService.markAsRead(post.id, deviceFingerprint);
                            if (result.success) {
                              setUnreadNotificationIds(prev => prev.filter(id => id !== post.id));
                              try {
                                const channel = new BroadcastChannel('wiki-notifications');
                                channel.postMessage({ type: 'notification-update' });
                                channel.close();
                              } catch (error) { console.warn('BroadcastChannel failed:', error); }
                              toast({ title: "Đã đánh dấu đã đọc", description: post.title.substring(0, 50) + '...' });
                            }
                          } else {
                            const result = await wikiNotificationReadService.unmarkAsRead(post.id, deviceFingerprint);
                            if (result.success) {
                              setUnreadNotificationIds(prev => [...prev, post.id]);
                              try {
                                const channel = new BroadcastChannel('wiki-notifications');
                                channel.postMessage({ type: 'notification-update' });
                                channel.close();
                              } catch (error) { console.warn('BroadcastChannel failed:', error); }
                              toast({ title: "Đã đánh dấu chưa đọc", description: post.title.substring(0, 50) + '...' });
                            }
                          }
                        } catch (error) { console.error('Error toggling read status:', error); }
                      };

                      const handleNavigate = () => {
                        // Clear cache to ensure fresh data on return (update "New" badges)
                        sessionStorage.removeItem('wiki-cache');

                        const urlParam = post.slug || post.id;
                        navigate(`/wiki/${urlParam}`);
                        setShowNotifications(false);
                      };

                      return (
                        <div
                          key={post.id}
                          className={`px-4 py-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors ${isUnread ? 'bg-blue-50/30' : ''}`}
                          onClick={handleNavigate}
                        >
                          <div className="flex items-start gap-3 w-full">
                            <div className="relative cursor-pointer mt-0.5">
                              <span className="text-xl flex-shrink-0 block">{post.icon_emoji || '📄'}</span>
                              {isUnread && (
                                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-blue-500 rounded-full border-2 border-white ring-1 ring-blue-100"></span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm line-clamp-2 mb-0.5 ${isUnread ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                                {post.title}
                              </p>
                              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                                <span className={`inline-block w-1.5 h-1.5 rounded-full ${isUnread ? 'bg-blue-400' : 'bg-gray-300'}`}></span>
                                {CATEGORY_LABELS[post.category]}
                              </p>
                            </div>
                            <div className="flex flex-col gap-1 flex-shrink-0">
                              <button
                                onClick={handleToggleRead}
                                onMouseDown={(e) => e.stopPropagation()}
                                onTouchStart={(e) => e.stopPropagation()}
                                className={`
                                  h-10 w-10 rounded-full flex items-center justify-center transition-all
                                  ${isUnread
                                    ? 'text-blue-600 hover:bg-blue-100 bg-blue-50'
                                    : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                                  }
                                `}
                                title={isUnread ? 'Đánh dấu đã đọc' : 'Đánh dấu chưa đọc'}
                              >
                                {isUnread ? <CheckCircle className="h-5 w-5" /> : <div className="h-3 w-3 rounded-full bg-gray-300 ring-4 ring-gray-100" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}

                {!showAllNotifications && unreadCount > 0 && (
                  <div className="p-2 bg-gray-50 border-t sticky bottom-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200 h-8"
                      onClick={() => setShowAllNotifications(true)}
                    >
                      Xem tất cả ({posts.length})
                    </Button>
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Search Bar */}
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-brand-red-500 transition-colors" />
            <Input
              id="wiki-search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm tài liệu, thông báo..."
              className="pl-12 py-6 text-base bg-white rounded-2xl shadow-sm border-0 ring-1 ring-black/5 focus-visible:ring-2 focus-visible:ring-white/50 placeholder:text-gray-400"
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 max-w-3xl">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-1.5 mb-6">
          <Card className="p-4 bg-white shadow-sm border border-gray-100 hover:border-red-100 hover:shadow-md transition-all cursor-pointer group">
            <div className="flex items-center gap-3">
              <div className="bg-red-50 p-2.5 rounded-xl group-hover:bg-red-100 transition-colors">
                <Flame className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Quan trọng</p>
                <p className="text-xl font-bold text-gray-900">{importantCount}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 bg-white shadow-sm border border-gray-100 hover:border-blue-100 hover:shadow-md transition-all cursor-pointer relative overflow-hidden group">
            <div className="flex items-center gap-3">
              <div className="bg-blue-50 p-2.5 rounded-xl group-hover:bg-blue-100 transition-colors relative">
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-[8px] font-bold px-1 py-0.5 rounded-full shadow-sm ring-1 ring-white">
                    NEW
                  </span>
                )}
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Chưa đọc</p>
                <p className="text-xl font-bold text-gray-900">{unreadCount}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Category Filter (Horizontal Scrollable Tabs) */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2 text-sm tracking-tight">
              <span className="w-1 h-4 bg-gray-900 rounded-full"></span>
              Danh mục
            </h3>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-4 -mx-4 px-4 scrollbar-hide snap-x">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`
                snap-start flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 
                border shadow-sm active:scale-95
                ${selectedCategory === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-offset-1 ring-slate-900/10'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                }
              `}
            >
              Tất cả <span className={`ml-1.5 text-xs ${selectedCategory === 'all' ? 'opacity-70' : 'opacity-50'}`}>
                {posts.length}
              </span>
            </button>
            {(Object.keys(CATEGORY_LABELS) as WikiCategory[]).map(cat => (
              categoryCounts[cat] > 0 && (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`
                    snap-start flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 
                    border shadow-sm active:scale-95 whitespace-nowrap
                    ${selectedCategory === cat
                      ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-offset-1 ring-slate-900/10'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                    }
                  `}
                >
                  {CATEGORY_LABELS[cat]}
                  <span className={`ml-1.5 text-xs ${selectedCategory === cat ? 'opacity-70' : 'opacity-50'}`}>
                    {categoryCounts[cat]}
                  </span>
                </button>
              )
            ))}
          </div>
        </div>

        {/* Sort & Count */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-500 font-medium">
            {filteredPosts.length} tài liệu
          </p>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
            <SelectTrigger className="w-auto h-8 gap-2 border-0 bg-transparent hover:bg-gray-100 rounded-lg px-2 text-sm font-medium text-gray-600 focus:ring-0">
              <span className="mr-1">Sắp xếp:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="latest">Mới nhất</SelectItem>
              <SelectItem value="mostViewed">Xem nhiều nhất</SelectItem>
              <SelectItem value="alphabetical">Tên A-Z</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Posts List - Responsive Grid/List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
          {paginatedPosts.map((post) => {
            const isUnread = unreadNotificationIds.includes(post.id);
            const colors = CATEGORY_COLORS[post.category];
            const urlParam = post.slug || post.id;

            // Handle Click: Mark Read + Navigate
            const handlePostClick = async () => {
              // Invalidate cache immediately to ensure fresh data on return
              sessionStorage.removeItem('wiki-cache');

              if (isUnread) {
                // Optimistic update
                setViewedPostIds(prev => [...prev, post.id]);
                setUnreadNotificationIds(prev => prev.filter(id => id !== post.id));

                // Background sync
                wikiNotificationReadService.markAsRead(post.id, deviceFingerprint).catch(console.error);

                // Notify other tabs
                try {
                  const channel = new BroadcastChannel('wiki-notifications');
                  channel.postMessage({ type: 'notification-update' });
                  channel.close();
                } catch (e) { console.error(e); }
              }

              // Navigate
              navigate(`/wiki/${urlParam}`);
            };

            return (
              <div key={post.id} onClick={handlePostClick} className="block group cursor-pointer h-full">
                <Card className={`
                  border shadow-sm h-full flex flex-col justify-between
                  hover:shadow-md hover:border-gray-300 hover:-translate-y-1
                  transition-all duration-200 rounded-xl relative overflow-hidden
                  ${isUnread ? 'bg-blue-50/40 border-blue-100' : 'bg-white border-gray-100'}
                `}>
                  {isUnread && (
                    <div className="absolute top-0 right-0 p-0 z-10">
                      <div className="bg-blue-600 text-white text-[9px] font-bold px-2 py-1 rounded-bl-lg shadow-sm">
                        MỚI
                      </div>
                    </div>
                  )}

                  <div className="p-4 flex flex-row md:flex-col gap-4 items-start md:items-stretch relative z-0 h-full">
                    {/* Icon - Left on Mobile, Top/Left on Desktop */}
                    <div className="flex-shrink-0">
                      <div className={`
                        w-12 h-12 md:w-14 md:h-14 rounded-xl flex items-center justify-center text-2xl md:text-3xl
                        ${colors.bg} transition-transform group-hover:scale-110 duration-200 shadow-sm
                      `}>
                        {post.icon_emoji || '📄'}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 flex flex-col h-full">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`
                          text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border
                          ${colors.bg.replace('bg-', 'bg-opacity-50 ')} ${colors.text} border-transparent
                        `}>
                          {CATEGORY_LABELS[post.category]}
                        </span>
                        {post.is_important && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-100 flex items-center gap-1">
                            <Flame className="h-3 w-3" /> <span className="hidden md:inline">Quan trọng</span>
                          </span>
                        )}
                      </div>

                      <h3 className={`
                        text-base md:text-lg leading-snug mb-2 line-clamp-2 group-hover:text-brand-red-600 transition-colors
                        ${isUnread ? 'font-bold text-gray-900' : 'font-semibold text-gray-800'}
                      `}>
                        {post.title}
                      </h3>

                      {post.summary && (
                        <p className="text-xs md:text-sm text-gray-500 line-clamp-2 md:line-clamp-3 mb-3 leading-relaxed hidden md:block">
                          {post.summary}
                        </p>
                      )}

                      {/* Meta - Pushed to bottom on desktop */}
                      <div className="mt-auto pt-2 flex items-center justify-between text-xs text-gray-400 font-medium border-t border-gray-50 md:border-transparent">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(post.created_at)}
                        </span>

                        {post.require_acknowledge && (
                          <span className="flex items-center gap-1 text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100">
                            <CheckCircle className="h-3 w-3" />
                            <span className="hidden sm:inline">Cần ký</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>

        {/* Version Footer - Redundant but good for scroll testing */}
        <div className="mt-8 text-center pb-4 opacity-50">
          {/* Hidden redundant version */}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-full border-gray-200"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium text-gray-600 px-2">
              Trang {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-full border-gray-200"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Bottom Navigation (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-t border-gray-200 shadow-lg md:hidden z-50 pb-safe">
        <div className="grid grid-cols-3 h-16">
          {/* Tab 1: Trang chủ */}
          <button
            onClick={() => {
              navigate('/wiki');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center gap-1 text-brand-red-600 relative group"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-brand-red-600 rounded-b-full"></div>
            <Home className="h-6 w-6" />
            <span className="text-[10px] font-bold">Trang chủ</span>
          </button>

          {/* Tab 2: Tìm kiếm */}
          <button
            onClick={() => {
              document.getElementById('wiki-search')?.focus();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <Search className="h-6 w-6" />
            <span className="text-[10px] font-medium">Tìm kiếm</span>
          </button>

          {/* Tab 3: Thông báo */}
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-gray-600 transition-colors relative"
          >
            <div className="relative">
              <Bell className="h-6 w-6" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-bold rounded-full h-4 w-4 flex items-center justify-center ring-2 ring-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium">Thông báo</span>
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
        .pb-safe {
          padding-bottom: env(safe-area-inset-bottom);
        }
      `}</style>
    </div>
  );
}
