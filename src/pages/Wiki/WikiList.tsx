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
    <div className="min-h-screen bg-slate-50 font-sans pb-20 md:pb-8 relative">
      {/* Pull to Refresh Spinner */}
      <div
        id="ptr-spinner"
        className="fixed top-0 left-0 right-0 flex justify-center pt-16 transition-transform duration-300 pointer-events-none z-[100] -translate-y-full"
      >
        <div className="bg-white p-2 rounded-full shadow-lg border border-slate-100 flex items-center justify-center">
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
        </div>
      </div>

      {/* Header - Clean White */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            {/* Title & Back */}
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="shrink-0 text-slate-500 hover:text-slate-900 -ml-2" onClick={() => navigate('/')}>
                <ChevronLeft className="w-6 h-6" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2 tracking-tight">
                  Wiki Thư Viện <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-mono border border-slate-200">v1.0.6</span>
                </h1>
                <p className="text-xs text-slate-500 font-medium hidden md:block">Kiến thức & Quy định công ty</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              {/* Search Trigger (Mobile) or Input (Desktop) */}
              <div className="hidden md:block relative w-64 lg:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm kiếm tài liệu..."
                  className="pl-9 bg-slate-50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>

              {/* Notification Bell */}
              <DropdownMenu open={showNotifications} onOpenChange={setShowNotifications}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative text-slate-500 hover:bg-slate-50 rounded-full">
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-0 rounded-xl border-slate-200 shadow-xl">
                  {/* Notification Content */}
                  <div className="px-4 py-3 border-b border-slate-100 bg-white rounded-t-xl flex justify-between items-center">
                    <span className="font-semibold text-sm">Thông báo</span>
                    {unreadNotificationIds.length > 0 && (
                      <button onClick={handleClearHistory} className="text-xs text-red-600 hover:underline">Xóa đọc</button>
                    )}
                  </div>
                  <div className="max-h-[60vh] overflow-y-auto">
                    {posts
                      .filter(p => showAllNotifications || unreadNotificationIds.includes(p.id))
                      .slice(0, 5)
                      .map(post => (
                        <div
                          key={post.id}
                          className="px-4 py-3 hover:bg-slate-50 border-b border-slate-100 last:border-0 cursor-pointer"
                          onClick={() => {
                            navigate(`/wiki/${post.slug || post.id}`);
                            setShowNotifications(false);
                          }}
                        >
                          <div className="flex gap-3">
                            <div className="mt-1">{post.icon_emoji || '📄'}</div>
                            <div>
                              <p className="text-sm font-medium text-slate-900 line-clamp-2">{post.title}</p>
                              <p className="text-xs text-slate-500 mt-1">{formatDate(post.created_at)}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    {unreadCount === 0 && (
                      <div className="p-8 text-center text-slate-400 text-sm">Không có thông báo mới</div>
                    )}
                  </div>
                  {/* View All Button */}
                  {!showAllNotifications && unreadCount > 0 && (
                    <div className="p-2 border-t border-slate-100">
                      <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setShowAllNotifications(true)}>Xem tất cả</Button>
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Mobile Search Bar (Below Header) */}
          <div className="mt-3 md:hidden">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm..."
                className="pl-9 bg-slate-50 border-slate-200 w-full"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 max-w-5xl">

        {/* Stats Cards - Modern Clean */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">Quan trọng</p>
              <p className="text-2xl font-bold text-slate-900">{importantCount}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">Chưa đọc</p>
              <p className="text-2xl font-bold text-slate-900">{unreadCount}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
              <FileText className="w-5 h-5" />
            </div>
          </div>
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
      </main>

      {/* Bottom Navigation (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-t border-slate-200 shadow-lg md:hidden z-50 pb-safe">
        <div className="grid grid-cols-3 h-16">
          {/* Tab 1: Trang chủ */}
          <button
            onClick={() => {
              navigate('/wiki');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center gap-1 text-slate-900 relative group"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-slate-900 rounded-b-full"></div>
            <Home className="h-6 w-6" />
            <span className="text-[10px] font-bold">Trang chủ</span>
          </button>

          {/* Tab 2: Tìm kiếm */}
          <button
            onClick={() => {
              document.getElementById('wiki-search')?.focus();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <Search className="h-6 w-6" />
            <span className="text-[10px] font-medium">Tìm kiếm</span>
          </button>

          {/* Tab 3: Thông báo */}
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-slate-600 transition-colors relative"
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
    </div >
  );
}
