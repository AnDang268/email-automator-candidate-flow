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

import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  wikiPortalService,
  WikiPost,
  WikiCategory,
} from "@/services/wikiPortalService";
import { wikiNotificationReadService } from "@/services/wikiNotificationReadService";
import { generateDeviceFingerprint } from "@/utils/deviceDetection";
import TemplateGallery from "./components/TemplateGallery";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/ui/responsive-layout";
import {
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Search,
  Bell,
  Flame,
  FileText,
  Calendar,
  CheckCircle,
  Home,
} from "lucide-react";
import { PageLoading } from "@/components/ui/loading-states";
import { useToast } from "@/hooks/use-toast";

const CATEGORY_LABELS: Record<WikiCategory, string> = {
  policy: "Chính sách",
  regulation: "Quy định",
  announcement: "Thông báo",
  guide: "Hướng dẫn",
  benefit: "Phúc lợi",
  handbook: "Sổ tay",
  faq: "FAQ",
  decision: "Quyết định",
  general: "Chung",
};

const CATEGORY_COLORS: Record<
  WikiCategory,
  { bg: string; text: string; icon: string }
> = {
  policy: {
    bg: "bg-yellow-50",
    text: "text-yellow-700",
    icon: "text-yellow-600",
  },
  regulation: { bg: "bg-red-50", text: "text-red-700", icon: "text-red-600" },
  announcement: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    icon: "text-blue-600",
  },
  guide: { bg: "bg-green-50", text: "text-green-700", icon: "text-green-600" },
  benefit: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    icon: "text-purple-600",
  },
  handbook: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    icon: "text-indigo-600",
  },
  faq: { bg: "bg-pink-50", text: "text-pink-700", icon: "text-pink-600" },
  decision: {
    bg: "bg-orange-50",
    text: "text-orange-700",
    icon: "text-orange-600",
  },
  general: { bg: "bg-gray-50", text: "text-gray-700", icon: "text-gray-600" },
};

const CATEGORY_BORDER_COLORS: Record<WikiCategory, string> = {
  policy: "border-l-[4px] border-l-amber-500",
  regulation: "border-l-[4px] border-l-red-500",
  announcement: "border-l-[4px] border-l-blue-500",
  guide: "border-l-[4px] border-l-emerald-500",
  benefit: "border-l-[4px] border-l-purple-500",
  handbook: "border-l-[4px] border-l-indigo-500",
  faq: "border-l-[4px] border-l-pink-500",
  decision: "border-l-[4px] border-l-orange-500",
  general: "border-l-[4px] border-l-slate-400",
};

type SortOption = "latest" | "mostViewed" | "alphabetical";

export default function WikiList() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [posts, setPosts] = useState<WikiPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    WikiCategory | "all"
  >("all");
  const [sortBy, setSortBy] = useState<SortOption>("latest");
  const [unreadNotificationIds, setUnreadNotificationIds] = useState<string[]>(
    [],
  );
  const [deviceFingerprint] = useState(generateDeviceFingerprint());
  const [currentPage, setCurrentPage] = useState(1);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const [viewMode, setViewMode] = useState<"posts" | "templates">("posts");
  const postsPerPage = 10;

  useEffect(() => {
    // Try to load from cache first
    const cachedData = sessionStorage.getItem("wiki-cache");
    const cacheTimestamp = sessionStorage.getItem("wiki-cache-timestamp");
    const now = Date.now();
    const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

    if (
      cachedData &&
      cacheTimestamp &&
      now - parseInt(cacheTimestamp) < CACHE_DURATION
    ) {
      try {
        const parsed = JSON.parse(cachedData);
        setPosts(parsed.posts || []);
        setUnreadNotificationIds(parsed.unreadNotificationIds || []);
        setLoading(false);
        console.log("✅ Loaded from cache");
      } catch (error) {
        console.error("Cache parse error:", error);
        loadData();
      }
    } else {
      loadData();
    }

    // Setup BroadcastChannel for cross-tab synchronization
    const channel = new BroadcastChannel("wiki-notifications");

    // Listen for notification updates from other tabs
    channel.onmessage = (event) => {
      if (event.data.type === "notification-update") {
        console.log("🔄 Received notification update from another tab");
        // Refresh unread count
        wikiNotificationReadService
          .getUnreadPostIds(deviceFingerprint)
          .then((result) => {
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
    const ptrElement = document.getElementById("ptr-spinner");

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
          ptrElement.style.opacity = "1";
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!isAtTop() || !ptrElement) return;

      const y = e.changedTouches[0].clientY;
      const diff = y - startY;

      if (diff > refreshThreshold) {
        // Trigger Refresh
        ptrElement.style.transform = "translateY(60px)";
        loadData();
        setTimeout(() => {
          ptrElement.style.transform = "translateY(-100%)";
        }, 1500);
      } else {
        // Reset
        ptrElement.style.transform = "translateY(-100%)";
      }
    };

    // Attach to window to catch all events
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, []);

  // Refresh unread notifications when:
  // 1. Navigating back to this page (location.pathname changes)
  // 2. Window regains focus (user returns from another tab/app)
  // This ensures count is always up-to-date after marking notifications as read
  useEffect(() => {
    const refreshUnreadNotifications = async () => {
      try {
        const unreadResult =
          await wikiNotificationReadService.getUnreadPostIds(deviceFingerprint);
        if (unreadResult.success && unreadResult.data) {
          setUnreadNotificationIds((prev) => {
            const previousCount = prev.length;
            const newCount = unreadResult.data.length;

            if (previousCount !== newCount) {
              console.log(
                `🔔 Notification count updated: ${previousCount} → ${newCount}`,
              );
            }

            return unreadResult.data;
          });
        }
      } catch (error) {
        console.error("Failed to refresh unread notifications:", error);
      }
    };

    // Refresh on navigation (when coming back from detail page)
    refreshUnreadNotifications();

    // Also refresh when window regains focus (user switches back to tab)
    window.addEventListener("focus", refreshUnreadNotifications);

    return () => {
      window.removeEventListener("focus", refreshUnreadNotifications);
    };
  }, [location.pathname, deviceFingerprint]); // Re-run when path or fingerprint changes

  // Content protection
  useEffect(() => {
    const preventCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      toast({
        title: t("wiki.notAllowed"),
        description: t("wiki.contentProtected"),
        variant: "destructive",
      });
    };

    const preventRightClick = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener("copy", preventCopy);
    document.addEventListener("cut", preventCopy);
    document.addEventListener("contextmenu", preventRightClick);

    return () => {
      document.removeEventListener("copy", preventCopy);
      document.removeEventListener("cut", preventCopy);
      document.removeEventListener("contextmenu", preventRightClick);
    };
  }, [toast, t]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await wikiPortalService.getPublicPosts({}, 100);
      if (result.success && result.data) {
        setPosts(result.data);
      } else {
        console.error("Failed to load posts:", result.error);
        toast({
          title: t("common.error"),
          description: result.error || t("wiki.noDocs"),
          variant: "destructive",
        });
      }

      // Load unread notification IDs (for notification bell)
      const unreadResult =
        await wikiNotificationReadService.getUnreadPostIds(deviceFingerprint);
      if (unreadResult.success && unreadResult.data) {
        setUnreadNotificationIds(unreadResult.data);
      }

      // Save to cache after successful load
      if (result.success && result.data) {
        try {
          const cacheData = {
            posts: result.data,
            unreadNotificationIds: unreadResult.data || [],
          };
          sessionStorage.setItem("wiki-cache", JSON.stringify(cacheData));
          sessionStorage.setItem("wiki-cache-timestamp", Date.now().toString());
          console.log("💾 Saved to cache");
        } catch (error) {
          console.error("Failed to save cache:", error);
        }
      }
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: t("common.error"),
        description: t("common.error"),
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const handleClearHistory = async () => {
    if (!confirm(t("wiki.clearHistoryConfirm"))) {
      return;
    }

    const result =
      await wikiNotificationReadService.clearAllReads(deviceFingerprint);
    if (result.success) {
      // Reload unread notification IDs
      const unreadResult =
        await wikiNotificationReadService.getUnreadPostIds(deviceFingerprint);
      if (unreadResult.success && unreadResult.data) {
        setUnreadNotificationIds(unreadResult.data);
      }

      toast({
        title: t("wiki.clearHistoryTitle", "Đã xóa lịch sử"),
        description: t("wiki.clearHistorySuccess", { count: result.data || 0 }),
      });
    } else {
      toast({
        title: t("common.error"),
        description: result.error || t("common.error"),
        variant: "destructive",
      });
    }
  };

  // Stats
  const importantCount = posts.filter((p) => p.is_important).length;
  const unreadCount = unreadNotificationIds.length;

  // Category counts
  const categoryCounts = posts.reduce(
    (acc, post) => {
      acc[post.category] = (acc[post.category] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  // Filtering and sorting
  const filteredPosts = posts
    .filter((post) => {
      const matchesSearch =
        !searchTerm ||
        post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.summary?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === "all" || post.category === selectedCategory;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "latest":
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        case "alphabetical":
          return a.title.localeCompare(b.title, "vi");
        default:
          return 0;
      }
    });

  // Pagination
  const totalPages = Math.ceil(filteredPosts.length / postsPerPage);
  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * postsPerPage,
    currentPage * postsPerPage,
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(
      t("common.language") === "vi" ? "vi-VN" : "en-US",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      },
    );
  };

  if (loading) {
    return (
      <PageLoading message={t("wiki.loadingConfigs", "Đang tải Wiki...")} />
    );
  }

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50">
      {/* Pull to Refresh Spinner - Adjusted for page-body */}
      <div
        id="ptr-spinner"
        className="fixed top-0 left-0 right-0 flex justify-center pt-24 transition-transform duration-300 pointer-events-none z-[100] -translate-y-full"
      >
        <div className="bg-white p-2 rounded-full shadow-lg border border-slate-100 flex items-center justify-center">
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
        </div>
      </div>

      <div className="page-header-wrapper sticky top-0 z-[50] bg-white border-b flex-shrink-0">
        <PageHeader
          title={t("wiki.title")}
          description={t("wiki.subtitle")}
          actions={
            <div className="flex items-center gap-2">
              <DropdownMenu
                open={showNotifications}
                onOpenChange={setShowNotifications}
              >
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative text-slate-500 hover:bg-slate-50 rounded-full h-9 w-9"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-80 p-0 rounded-xl border-slate-200 shadow-xl"
                >
                  <div className="px-4 py-3 border-b border-slate-100 bg-white rounded-t-xl flex justify-between items-center">
                    <span className="font-semibold text-sm">
                      {t("wiki.notifications")}
                    </span>
                    {unreadNotificationIds.length > 0 && (
                      <button
                        onClick={handleClearHistory}
                        className="text-xs text-red-600 hover:underline font-medium"
                      >
                        {t("wiki.clearNotificationReads")}
                      </button>
                    )}
                  </div>
                  <div className="max-h-[60vh] overflow-y-auto">
                    {posts
                      .filter(
                        (p) =>
                          showAllNotifications ||
                          unreadNotificationIds.includes(p.id),
                      )
                      .slice(0, 5)
                      .map((post) => (
                        <div
                          key={post.id}
                          className="px-4 py-3 hover:bg-slate-50 border-b border-slate-100 last:border-0 cursor-pointer"
                          onClick={() => {
                            navigate(`/wiki/${post.slug || post.id}`);
                            setShowNotifications(false);
                          }}
                        >
                          <div className="flex gap-3">
                            <div className="mt-1 text-lg">
                              {post.icon_emoji || "📄"}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900 line-clamp-2 leading-snug">
                                {post.title}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-bold">
                                {formatDate(post.created_at)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    {unreadCount === 0 && (
                      <div className="p-8 text-center text-slate-400 text-sm">
                        {t("wiki.noNotifications")}
                      </div>
                    )}
                  </div>
                  {!showAllNotifications && unreadCount > 0 && (
                    <div className="p-2 border-t border-slate-100">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-xs font-semibold"
                        onClick={() => setShowAllNotifications(true)}
                      >
                        {t("wiki.viewAll")}
                      </Button>
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          }
        />
      </div>

      <div className="page-body flex-1 overflow-y-auto p-4 md:p-6 pb-24 md:pb-12">
        <div className="max-w-5xl mx-auto">
          {/* Unified Layout Toolbar */}
          <div className="bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200/60 dark:border-slate-800/60 rounded-xl p-4 mb-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Left group: Search, Segmented View Mode, Sort */}
              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
                {/* Search Input */}
                <div className="relative w-full md:w-64 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t("wiki.searchPlaceholder")}
                    className="pl-9 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 h-8 text-xs focus-visible:ring-1"
                  />
                </div>

                {/* Segmented View Mode */}
                <div className="flex p-0.5 bg-slate-200/60 dark:bg-slate-800 rounded-lg h-8 items-center">
                  <button
                    onClick={() => setViewMode("posts")}
                    className={`
                      px-4 h-7 rounded-md text-xs font-bold transition-all uppercase tracking-wider
                      ${
                        viewMode === "posts"
                          ? "bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-sm"
                          : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                      }
                    `}
                  >
                    {t("wiki.wikiDocs")}
                  </button>
                  <button
                    onClick={() => setViewMode("templates")}
                    className={`
                      px-4 h-7 rounded-md text-xs font-bold transition-all uppercase tracking-wider
                      ${
                        viewMode === "templates"
                          ? "bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-sm"
                          : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                      }
                    `}
                  >
                    {t("wiki.templatesGallery")}
                  </button>
                </div>

                {/* Sort Select */}
                {viewMode === "posts" && (
                  <Select
                    value={sortBy}
                    onValueChange={(v) => setSortBy(v as SortOption)}
                  >
                    <SelectTrigger className="w-fit h-8 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg px-3 text-xs font-semibold text-slate-650 dark:text-slate-350 focus:ring-0 uppercase tracking-tight">
                      <span className="mr-1 opacity-60">{t("wiki.sortBy")}</span>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      align="end"
                      className="rounded-xl border-slate-200"
                    >
                      <SelectItem value="latest">
                        {t("wiki.sortOptions.latest")}
                      </SelectItem>
                      <SelectItem value="alphabetical">
                        {t("wiki.sortOptions.alphabetical")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Right group: Compact Stats Badges */}
              <div className="flex items-center gap-2 self-end md:self-auto">
                {/* Important Count */}
                <div className="flex items-center gap-1.5 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-100/50 dark:border-red-900/30 px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <Flame className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                  <span className="opacity-80 uppercase tracking-wider text-[10px]">{t("wiki.important")}:</span>
                  <span className="font-bold">{importantCount}</span>
                </div>

                {/* Unread Count */}
                <div className="flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 border border-blue-100/50 dark:border-blue-900/30 px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <FileText className="w-3.5 h-3.5 text-blue-500" />
                  <span className="opacity-80 uppercase tracking-wider text-[10px]">{t("wiki.unread")}:</span>
                  <span className="font-bold">{unreadCount}</span>
                </div>
              </div>
            </div>

            {/* Category Filter Tags (Inside the unified toolbar card) */}
            {viewMode === "posts" && (
              <div className="border-t border-slate-200/60 dark:border-slate-800/60 pt-3 mt-3">
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide snap-x">
                  <button
                    onClick={() => setSelectedCategory("all")}
                    className={`
                      snap-start flex-shrink-0 px-3 py-1 rounded-lg text-[11px] font-bold transition-all duration-150 
                      border active:scale-95 uppercase tracking-wider
                      ${
                        selectedCategory === "all"
                          ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-sm"
                          : "bg-white dark:bg-slate-950 text-slate-650 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50"
                      }
                    `}
                  >
                    {t("wiki.categories.all")}{" "}
                    <span className="ml-1 text-[9px] opacity-70">
                      ({posts.length})
                    </span>
                  </button>
                  {(Object.keys(CATEGORY_LABELS) as WikiCategory[]).map(
                    (cat) =>
                      categoryCounts[cat] > 0 && (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={`
                            snap-start flex-shrink-0 px-3 py-1 rounded-lg text-[11px] font-bold transition-all duration-150 
                            border active:scale-95 whitespace-nowrap uppercase tracking-wider
                            ${
                              selectedCategory === cat
                                ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-sm"
                                : "bg-white dark:bg-slate-950 text-slate-650 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50"
                            }
                          `}
                        >
                          {t("wiki.categories." + cat)}
                          <span className="ml-1 text-[9px] opacity-70">
                            ({categoryCounts[cat]})
                          </span>
                        </button>
                      ),
                  )}
                </div>
              </div>
            )}
          </div>

          {viewMode === "posts" ? (
            <>
              {/* Sort & Count / Result Header */}
              <div className="flex items-center justify-between mb-4 px-1">
                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                  {t("wiki.documentsFound", { count: filteredPosts.length })}
                </p>
              </div>

              {/* Posts List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {paginatedPosts.map((post) => {
                  const isUnread = unreadNotificationIds.includes(post.id);
                  const colors = CATEGORY_COLORS[post.category];
                  const urlParam = post.slug || post.id;

                  const handlePostClick = async () => {
                    sessionStorage.removeItem("wiki-cache");
                    if (isUnread) {
                      setUnreadNotificationIds((prev) =>
                        prev.filter((id) => id !== post.id),
                      );
                      wikiNotificationReadService
                        .markAsRead(post.id, deviceFingerprint)
                        .catch(console.error);
                      try {
                        const channel = new BroadcastChannel(
                          "wiki-notifications",
                        );
                        channel.postMessage({ type: "notification-update" });
                        channel.close();
                      } catch (e) {
                        console.error(e);
                      }
                    }
                    navigate(`/wiki/${urlParam}`);
                  };

                  return (
                    <div
                      key={post.id}
                      onClick={handlePostClick}
                      className="block group cursor-pointer h-full"
                    >
                      <Card
                        className={`
                          border shadow-sm h-full flex flex-col justify-between
                          hover:shadow-md hover:-translate-y-1 transition-all duration-300 rounded-2xl relative overflow-hidden
                          ${CATEGORY_BORDER_COLORS[post.category]}
                          ${isUnread ? "bg-blue-50/30 border-blue-200/50" : "bg-white border-slate-100"}
                        `}
                      >
                        {isUnread && (
                          <div className="absolute top-0 right-0 z-10">
                            <div className="bg-blue-600 text-white text-[9px] font-black px-2.5 py-1 rounded-bl-xl shadow-sm tracking-tighter">
                              {t("wiki.newBadge")}
                            </div>
                          </div>
                        )}

                        <div className="p-5 flex flex-row md:flex-col gap-4 items-start md:items-stretch h-full">
                          <div className="flex-shrink-0">
                            <div
                              className={`
                          w-12 h-12 md:w-16 md:h-16 rounded-2xl flex items-center justify-center text-2xl md:text-4xl
                          ${colors.bg} transition-transform group-hover:scale-110 duration-500 shadow-sm border border-white/50
                        `}
                            >
                              {post.icon_emoji || "📄"}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col h-full">
                            <div className="flex items-center gap-2 mb-2.5">
                              <span
                                className={`
                            text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest border
                            ${colors.bg} ${colors.text} border-slate-100 shadow-sm
                          `}
                              >
                                {t("wiki.categories." + post.category)}
                              </span>
                              {post.is_important && (
                                <span className="text-[9px] font-black px-2 py-0.5 rounded-lg bg-red-50 text-red-600 border border-red-100 flex items-center gap-1 shadow-sm uppercase tracking-widest">
                                  <Flame className="h-3 w-3" />{" "}
                                  {t("wiki.important")}
                                </span>
                              )}
                            </div>

                            <div
                              className={`
                          text-sm md:text-base leading-tight mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors
                          ${isUnread ? "font-black text-slate-900" : "font-bold text-slate-800"}
                        `}
                            >
                              {post.title}
                            </div>

                            {post.summary && (
                              <p className="text-xs text-slate-500 line-clamp-2 md:line-clamp-3 mb-4 leading-relaxed hidden md:block font-medium">
                                {post.summary}
                              </p>
                            )}

                            <div className="mt-auto pt-3 flex items-center justify-between text-[10px] text-slate-400 font-bold border-t border-slate-50 uppercase tracking-tighter">
                              <span className="flex items-center gap-1.5 opacity-80">
                                <Calendar className="h-3 w-3" />
                                {formatDate(post.created_at)}
                              </span>

                              {post.require_acknowledge && (
                                <span className="flex items-center gap-1 text-purple-600 bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-100 shadow-sm">
                                  <CheckCircle className="h-2.5 w-2.5" />
                                  {t("wiki.requireAcknowledge")}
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

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 mt-10">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 rounded-xl border-slate-200 shadow-sm hover:bg-white hover:border-blue-300"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <div className="bg-white px-4 py-2 rounded-xl border border-slate-100 shadow-sm font-bold text-xs text-slate-600">
                    <span className="opacity-50 font-normal">
                      {t("wiki.pageText")}
                    </span>{" "}
                    {currentPage}{" "}
                    <span className="opacity-30 font-light mx-1">/</span>{" "}
                    {totalPages}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 rounded-xl border-slate-200 shadow-sm hover:bg-white hover:border-blue-300"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
              )}
            </>
          ) : (
            <TemplateGallery />
          )}
        </div>
      </div>

      {/* Bottom Navigation (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 shadow-[0_-4px_12px_rgba(0,0,0,0.03)] md:hidden z-50 pb-safe">
        <div className="grid grid-cols-3 h-16">
          <button
            onClick={() => {
              navigate("/wiki");
              const body = document.querySelector(".page-body");
              body?.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex flex-col items-center justify-center gap-1 text-blue-600 relative"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-blue-600 rounded-b-full"></div>
            <Home className="h-6 w-6" />
            <span className="text-[10px] font-black uppercase tracking-tighter">
              {t("sidebar.menu.Trang chủ")}
            </span>
          </button>

          <button
            onClick={() => {
              navigate("/");
            }}
            className="flex flex-col items-center justify-center gap-1 text-slate-400"
          >
            <ArrowLeft className="h-6 w-6" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">
              {t("wiki.back")}
            </span>
          </button>

          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="flex flex-col items-center justify-center gap-1 text-slate-400 relative"
          >
            <div className="relative">
              <Bell className="h-6 w-6" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black rounded-full h-4 w-4 flex items-center justify-center ring-2 ring-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-tighter">
              {t("wiki.notifications")}
            </span>
          </button>
        </div>
      </nav>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        .pb-safe { padding-bottom: env(safe-area-inset-bottom); }
      `}</style>
    </div>
  );
}
