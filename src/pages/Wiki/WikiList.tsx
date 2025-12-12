/**
 * 📚 Wiki List Page - Public Access
 * 
 * Public portal for company policies, announcements, and documents
 * - No authentication required
 * - Responsive design (mobile & desktop)
 * - Category filtering
 * - Search functionality
 */

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { wikiPortalService, WikiPost, WikiCategory } from '@/services/wikiPortalService';
import { wikiPostViewsService } from '@/services/wikiPostViewsService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Search, Filter, Eye, Calendar, Tag, FileText, ArrowRight, Home, Bell, Trash2, ChevronDown } from 'lucide-react';
import { PageLoading } from '@/components/ui/loading-states';
import { useToast } from '@/hooks/use-toast';

const CATEGORY_LABELS: Record<WikiCategory, string> = {
  policy: 'Chính sách',
  regulation: 'Quy định',
  announcement: 'Thông báo',
  guide: 'Hướng dẫn',
  benefit: 'Phúc lợi',
  handbook: 'Sổ tay',
  faq: 'Câu hỏi thường gặp',
  general: 'Chung'
};

const CATEGORY_COLORS: Record<WikiCategory, string> = {
  policy: 'bg-blue-100 text-blue-800 border-blue-200',
  regulation: 'bg-red-100 text-red-800 border-red-200',
  announcement: 'bg-purple-100 text-purple-800 border-purple-200',
  guide: 'bg-green-100 text-green-800 border-green-200',
  benefit: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  handbook: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  faq: 'bg-pink-100 text-pink-800 border-pink-200',
  general: 'bg-gray-100 text-gray-800 border-gray-200'
};

export default function WikiList() {
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [posts, setPosts] = useState<WikiPost[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<WikiPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<WikiCategory | 'all'>('all');
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false); // Mobile filter toggle

  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [viewedPostIds, setViewedPostIds] = useState<string[]>([]); // Track viewed posts
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 10;

  useEffect(() => {
    document.title = 'Wiki Kiên Thành Tín - Tài liệu nội bộ';
    loadPosts();
    loadCategoryCounts();
    loadViewedPosts();
  }, []);

  useEffect(() => {
    filterPosts();
  }, [posts, searchTerm, selectedCategory, showFeaturedOnly]);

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

  const loadPosts = async () => {
    setLoading(true);
    setError(null);

    const result = await wikiPortalService.getPublicPosts({}, 100);

    if (result.success && result.data) {
      setPosts(result.data);
    } else {
      setError(result.error || 'Không thể tải danh sách tài liệu');
    }

    setLoading(false);
  };

  const loadCategoryCounts = async () => {
    const result = await wikiPortalService.getCategoryCounts();
    if (result.success && result.data) {
      setCategoryCounts(result.data);
    }
  };

  const loadViewedPosts = async () => {
    const result = await wikiPostViewsService.getViewedPostIds();
    if (result.success && result.data) {
      setViewedPostIds(result.data);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm('Xóa toàn bộ lịch sử đã xem? Tất cả bài viết sẽ hiển thị badge "Mới".')) {
      return;
    }

    const result = await wikiPostViewsService.clearViewHistory();
    if (result.success) {
      setViewedPostIds([]);
      toast({
        title: "Đã xóa lịch sử",
        description: "Tất cả bài viết giờ hiển thị là mới"
      });
    } else {
      toast({
        title: "Lỗi",
        description: result.error || "Không thể xóa lịch sử",
        variant: "destructive"
      });
    }
  };

  const filterPosts = () => {
    let filtered = [...posts];

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(post => post.category === selectedCategory);
    }

    // Filter by featured
    if (showFeaturedOnly) {
      filtered = filtered.filter(post => post.is_featured);
    }

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(post =>
        post.title.toLowerCase().includes(term) ||
        post.summary?.toLowerCase().includes(term) ||
        post.tags?.some(tag => tag.toLowerCase().includes(term))
      );
    }

    setFilteredPosts(filtered);
    setCurrentPage(1); // Reset to first page when filtering
  };

  // Pagination
  const totalPages = Math.ceil(filteredPosts.length / postsPerPage);
  const startIndex = (currentPage - 1) * postsPerPage;
  const endIndex = startIndex + postsPerPage;
  const paginatedPosts = filteredPosts.slice(startIndex, endIndex);

    setFilteredPosts(filtered);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return <PageLoading message="Đang tải Wiki..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100 select-none [user-select:none] [-webkit-user-select:none]">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-6">
          {/* Back to Home Button */}
          <div className="mb-4">
            <Button variant="ghost" size="sm" className="gap-2" onClick={() => navigate('/')}>
              <Home className="h-4 w-4" />
              Về trang chủ
            </Button>
          </div>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-2 md:gap-3">
                📚 Wiki Kiên Thành Tín
              </h1>
              <p className="text-sm md:text-base text-gray-600 mt-1">
                Chính sách, quy định và tài liệu quan trọng
              </p>
            </div>
          </div>

          {/* Search */}
          <div className="relative w-full mt-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Tìm kiếm tài liệu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Mobile Filter Toggle */}
        <div className="lg:hidden mb-4">
          <Button
            variant="outline"
            className="w-full gap-2"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="h-4 w-4" />
            {showFilters ? 'Ẩn bộ lọc' : 'Hiện bộ lọc'}
            <ChevronDown className={`h-4 w-4 ml-auto transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar - Categories */}
          <aside className={`lg:col-span-1 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Bộ lọc
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Featured Toggle */}
                <Button
                  variant={showFeaturedOnly ? 'default' : 'outline'}
                  className="w-full justify-start"
                  onClick={() => setShowFeaturedOnly(!showFeaturedOnly)}
                >
                  ⭐ Nổi bật
                </Button>

                {/* Categories */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700">Danh mục</p>
                  
                  <Button
                    variant={selectedCategory === 'all' ? 'default' : 'outline'}
                    className="w-full justify-start"
                    onClick={() => setSelectedCategory('all')}
                  >
                    Tất cả ({posts.length})
                  </Button>

                  {(Object.keys(CATEGORY_LABELS) as WikiCategory[]).map(category => {
                    const count = categoryCounts[category] || 0;
                    if (count === 0) return null;

                    return (
                      <Button
                        key={category}
                        variant={selectedCategory === category ? 'default' : 'outline'}
                        className="w-full justify-start text-left"
                        onClick={() => setSelectedCategory(category)}
                      >
                        <span className="flex-1">{CATEGORY_LABELS[category]}</span>
                        <Badge variant="secondary" className="ml-2">
                          {count}
                        </Badge>
                      </Button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </aside>

          {/* Main Content - Posts List */}
          <div className="lg:col-span-3">
            {/* Results Header */}
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Tìm thấy <strong>{filteredPosts.length}</strong> tài liệu
              </p>
            </div>

            {/* Posts Grid */}
            {paginatedPosts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Không tìm thấy tài liệu nào</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {paginatedPosts.map(post => {
                  const isNew = !viewedPostIds.includes(post.id);
                  
                  return (
                  <Link key={post.id} to={`/wiki/${post.slug}`}>
                    <Card className="h-full hover:shadow-lg transition-shadow duration-200 cursor-pointer border-2 hover:border-primary">
                      <CardHeader>
                        <div className="flex items-start gap-3">
                          <div className="text-3xl flex-shrink-0">
                            {post.icon_emoji || '📄'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <CardTitle className="text-base md:text-lg leading-tight line-clamp-2">
                                {post.title}
                              </CardTitle>
                              <div className="flex gap-1 flex-shrink-0">
                                {isNew && (
                                  <Badge variant="default" className="bg-red-500 hover:bg-red-600 gap-1 whitespace-nowrap">
                                    <Bell className="h-3 w-3" />
                                    <span className="hidden sm:inline">Mới</span>
                                  </Badge>
                                )}
                                {post.is_important && (
                                  <Badge variant="destructive" className="whitespace-nowrap">
                                    Quan trọng
                                  </Badge>
                                )}
                              </div>
                            </div>
                            
                            {/* Category Badge */}
                            <Badge 
                              className={`${CATEGORY_COLORS[post.category]} border`}
                              variant="outline"
                            >
                              {CATEGORY_LABELS[post.category]}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent>
                        {/* Summary */}
                        {post.summary && (
                          <CardDescription className="mb-4 line-clamp-3">
                            {post.summary}
                          </CardDescription>
                        )}

                        {/* Tags */}
                        {post.tags && post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {post.tags.slice(0, 3).map(tag => (
                              <Badge key={tag} variant="secondary" className="text-xs">
                                <Tag className="h-3 w-3 mr-1" />
                                {tag}
                              </Badge>
                            ))}
                            {post.tags.length > 3 && (
                              <Badge variant="secondary" className="text-xs">
                                +{post.tags.length - 3}
                              </Badge>
                            )}
                          </div>
                        )}

                        {/* Meta Info */}
                        <div className="flex items-center justify-between text-xs text-gray-500 mt-4 pt-4 border-t">
                          <div className="flex items-center gap-4">
                            {post.published_at && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(post.published_at)}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {post.view_count_public + post.view_count_internal} lượt xem
                            </span>
                          </div>
                          
                          <ArrowRight className="h-4 w-4 text-primary" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  ← Trước
                </Button>
                
                <div className="flex items-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                    // Show first, last, current, and adjacent pages
                    if (
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <Button
                          key={page}
                          variant={currentPage === page ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          className="min-w-[40px]"
                        >
                          {page}
                        </Button>
                      );
                    } else if (
                      page === currentPage - 2 ||
                      page === currentPage + 2
                    ) {
                      return <span key={page}>...</span>;
                    }
                    return null;
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Sau →
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-gray-600">
          <p>© 2025 Công ty TNHH Kiên Thành Tín - Wiki Nội bộ</p>
        </div>
      </footer>
    </div>
  );
}
