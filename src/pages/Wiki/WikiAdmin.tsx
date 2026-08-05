/**
 * 🔧 Wiki Admin Panel - Protected Access
 *
 * Admin interface for managing company wiki posts
 * - Create/Edit/Delete posts
 * - Upload PDFs and cover images
 * - Manage categories and tags
 * - Set publication status
 */

import { useState, useEffect, useCallback } from "react";
import { SendWikiEmailDialog } from "./SendWikiEmailDialog";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  wikiPortalService,
  WikiPost,
  WikiCategory,
  CreateWikiPostInput,
} from "@/services/wikiPortalService";
import { wikiPostViewsService } from "@/services/wikiPostViewsService";
import { docSignService } from "@/services/docSignService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Edit,
  Trash2,
  FileText,
  Eye,
  EyeOff,
  Save,
  X,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Send,
  Link,
  Wrench,
} from "lucide-react";
import { PageLoading } from "@/components/ui/loading-states";
import { PageHeader } from "@/components/ui/responsive-layout";
import { useToast } from "@/hooks/use-toast";
import { RichTextEditor } from "@/components/RichTextEditor";
const COMMON_EMOJIS = [
  "📄",
  "📝",
  "📋",
  "📌",
  "📍",
  "📎",
  "🔖",
  "📚",
  "📖",
  "📗",
  "📘",
  "📙",
  "📕",
  "📒",
  "📓",
  "📔",
  "📰",
  "🗞️",
  "📑",
  "🔐",
  "🔒",
  "🔓",
  "🔑",
  "✅",
  "❌",
  "⚠️",
  "🔔",
  "🔕",
  "⭐",
  "💡",
  "🎯",
  "🏆",
  "🎓",
  "💼",
  "📊",
  "📈",
  "📉",
  "💰",
  "💳",
  "🏢",
  "🏭",
  "🏗️",
  "🛠️",
  "⚙️",
  "🔧",
  "🔨",
  "🖥️",
  "💻",
  "⌨️",
  "🖨️",
  "📱",
  "☎️",
  "📞",
  "👤",
  "👥",
  "👨‍💼",
  "👩‍💼",
  "🤝",
  "✍️",
  "📝",
  "🗓️",
  "📅",
  "⏰",
];

const CATEGORY_LABELS: Record<WikiCategory, string> = {
  policy: "Chính sách",
  regulation: "Quy định",
  announcement: "Thông báo",
  guide: "Hướng dẫn",
  benefit: "Phúc lợi",
  handbook: "Sổ tay",
  faq: "Câu hỏi thường gặp",
  decision: "Quyết định",
  general: "Chung",
};

interface FormData {
  title: string;
  summary: string;
  content: string; // Simple HTML content
  category: WikiCategory;
  icon_emoji: string;
  tags: string[];
  is_public: boolean;
  is_featured: boolean;
  is_important: boolean;
  require_acknowledge: boolean;
  effective_date: string;
  expiry_date: string;
}

const INITIAL_FORM_DATA: FormData = {
  title: "",
  summary: "",
  content: "",
  category: "general",
  icon_emoji: "📄",
  tags: [],
  is_public: false,
  is_featured: false,
  is_important: false,
  require_acknowledge: false,
  effective_date: "",
  expiry_date: "",
};

type FilterType = "all" | "public" | "draft" | "featured" | "important";
type SortField = "created_at" | "title" | "category" | "updated_at";
type SortDirection = "asc" | "desc";

export default function WikiAdmin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [sendEmailDialogOpen, setSendEmailDialogOpen] = useState(false);
  const [sendEmailPost, setSendEmailPost] = useState<WikiPost | null>(null);

  const handleOpenSendEmailDialog = (post: WikiPost) => {
    setSendEmailPost(post);
    setSendEmailDialogOpen(true);
  };

  const [posts, setPosts] = useState<WikiPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter & Sort States
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedCategory, setSelectedCategory] = useState<
    WikiCategory | "all"
  >("all");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Bulk Selection States
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<WikiPost | null>(null);
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA);
  const [tagInput, setTagInput] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [attachmentsToDelete, setAttachmentsToDelete] = useState<string[]>([]);
  const [deletePdf, setDeletePdf] = useState(false);
  const [deleteCoverImage, setDeleteCoverImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<WikiPost | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // View History Dialog States
  const [viewHistoryDialogOpen, setViewHistoryDialogOpen] = useState(false);
  const [viewHistoryPost, setViewHistoryPost] = useState<WikiPost | null>(null);
  const [viewHistoryData, setViewHistoryData] = useState<
    Array<{
      user_id: string;
      viewed_at: string;
      email?: string;
      full_name?: string;
    }>
  >([]);
  const [loadingViewHistory, setLoadingViewHistory] = useState(false);

  // Quick View States
  const [quickViewPost, setQuickViewPost] = useState<WikiPost | null>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const handleQuickView = (post: WikiPost) => {
    setQuickViewPost(post);
    setQuickViewOpen(true);
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    setLoading(true);
    setError(null);

    // Admin should see ALL posts (including drafts)
    const result = await wikiPortalService.getAllPosts(1000); // Increase limit

    if (result.success && result.data) {
      setPosts(result.data);
    } else {
      setError(result.error || t("wiki.admin.loadError"));
    }

    setLoading(false);
  };

  // Filter & Sort Logic
  const filteredAndSortedPosts = () => {
    let filtered = [...posts];

    // Apply filter type
    if (filterType === "public") {
      filtered = filtered.filter((p) => p.is_public);
    } else if (filterType === "draft") {
      filtered = filtered.filter((p) => !p.is_public);
    } else if (filterType === "featured") {
      filtered = filtered.filter((p) => p.is_featured);
    } else if (filterType === "important") {
      filtered = filtered.filter((p) => p.is_important);
    }

    // Apply category filter
    if (selectedCategory !== "all") {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }

    // Apply tag filter
    if (selectedTag && selectedTag !== "all") {
      filtered = filtered.filter((p) => p.tags?.includes(selectedTag));
    }

    // Apply search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.summary?.toLowerCase().includes(query) ||
          p.tags?.some((tag) => tag.toLowerCase().includes(query)),
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let aVal: any, bVal: any;

      switch (sortField) {
        case "title":
          aVal = a.title.toLowerCase();
          bVal = b.title.toLowerCase();
          break;
        case "category":
          aVal = a.category;
          bVal = b.category;
          break;
        case "updated_at":
          aVal = new Date(a.updated_at || a.created_at).getTime();
          bVal = new Date(b.updated_at || b.created_at).getTime();
          break;
        case "created_at":
        default:
          aVal = new Date(a.created_at).getTime();
          bVal = new Date(b.created_at).getTime();
          break;
      }

      if (sortDirection === "asc") {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    return filtered;
  };

  const paginatedPosts = () => {
    const filtered = filteredAndSortedPosts();
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return filtered.slice(start, end);
  };

  const totalPages = Math.ceil(filteredAndSortedPosts().length / pageSize);
  const totalFiltered = filteredAndSortedPosts().length;

  // Get all unique tags
  const allTags = Array.from(new Set(posts.flatMap((p) => p.tags || [])));

  // Bulk Selection Handlers - Optimized for performance (INP fix)
  const handleSelectAll = useCallback(() => {
    const currentPosts = paginatedPosts();
    const allSelected =
      selectedIds.size === currentPosts.length && currentPosts.length > 0;

    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(currentPosts.map((p) => p.id)));
    }
  }, [
    posts,
    currentPage,
    pageSize,
    filterType,
    selectedCategory,
    selectedTag,
    searchQuery,
    sortField,
    sortDirection,
  ]);

  const handleSelectToggle = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }, []);

  const isProtected = (post: WikiPost) => {
    // Important posts should be deleted with caution
    return post.is_important;
  };

  // Bulk Actions
  const handleBulkPublish = async (publish: boolean) => {
    if (selectedIds.size === 0) return;

    const action = publish
      ? t("wiki.admin.publishAction")
      : t("wiki.admin.unpublishAction");
    if (
      !confirm(
        t("wiki.admin.bulkActionConfirm", { action, count: selectedIds.size }),
      )
    ) {
      return;
    }

    let successCount = 0;
    let errorCount = 0;

    for (const id of selectedIds) {
      try {
        const post = posts.find((p) => p.id === id);
        if (!post) continue;

        const result = await wikiPortalService.updatePost(id, {
          is_public: publish,
          published_at: publish ? new Date().toISOString() : null,
        });
        if (result.success) {
          successCount++;
        } else {
          errorCount++;
        }
      } catch (error) {
        errorCount++;
        console.error(`Failed to update ${id}:`, error);
      }
    }

    if (successCount > 0) {
      sessionStorage.removeItem("wiki-cache");
      toast({
        title: t("common.success"),
        description: t("wiki.admin.bulkActionSuccess", {
          action,
          count: successCount,
        }),
      });
    }
    if (errorCount > 0) {
      toast({
        title: t("common.error"),
        description: t("wiki.admin.bulkActionError", {
          action,
          count: errorCount,
        }),
        variant: "destructive",
      });
    }

    setSelectedIds(new Set());
    loadPosts();
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    const protectedCount = Array.from(selectedIds).filter((id) => {
      const post = posts.find((p) => p.id === id);
      return post && isProtected(post);
    }).length;

    if (protectedCount > 0) {
      toast({
        title: t("wiki.admin.cannotDelete"),
        description: t("wiki.admin.bulkDeleteImportantError", {
          count: protectedCount,
        }),
        variant: "destructive",
      });
      return;
    }

    if (
      !confirm(t("wiki.admin.bulkDeleteConfirm", { count: selectedIds.size }))
    ) {
      return;
    }

    setBulkDeleting(true);
    let successCount = 0;
    let errorCount = 0;

    for (const id of selectedIds) {
      try {
        const result = await wikiPortalService.deletePost(id);
        if (result.success) {
          successCount++;
        } else {
          errorCount++;
        }
      } catch (error) {
        errorCount++;
        console.error(`Failed to delete ${id}:`, error);
      }
    }

    if (successCount > 0) {
      sessionStorage.removeItem("wiki-cache");
      toast({
        title: t("wiki.admin.deleteSuccessTitle"),
        description: t("wiki.admin.bulkDeleteSuccess", { count: successCount }),
      });
    }
    if (errorCount > 0) {
      toast({
        title: t("common.error"),
        description: t("wiki.admin.bulkDeleteError", { count: errorCount }),
        variant: "destructive",
      });
    }

    setSelectedIds(new Set());
    setBulkDeleting(false);
    loadPosts();
  };

  const handleOpenDialog = (post?: WikiPost) => {
    if (post) {
      if (post.docsign_id) {
        navigate(`/wiki/docsign/${post.docsign_id}`);
        return;
      }
      setEditingPost(post);
      setFormData({
        title: post.title,
        summary: post.summary || "",
        content: post.content
          ? typeof post.content === "string"
            ? post.content
            : (post.content as any).html || JSON.stringify(post.content)
          : "",
        category: post.category,
        icon_emoji: post.icon_emoji || "📄",
        tags: post.tags || [],
        is_public: post.is_public,
        is_featured: post.is_featured,
        is_important: post.is_important,
        require_acknowledge: post.require_acknowledge,
        effective_date: post.effective_date || "",
        expiry_date: post.expiry_date || "",
      });
    } else {
      setEditingPost(null);
      setFormData(INITIAL_FORM_DATA);
    }
    setPdfFile(null);
    setCoverImageFile(null);
    setAttachmentFiles([]);
    setAttachmentsToDelete([]);
    setDeletePdf(false);
    setDeleteCoverImage(false);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingPost(null);
    setFormData(INITIAL_FORM_DATA);
    setPdfFile(null);
    setCoverImageFile(null);
    setAttachmentFiles([]);
    setAttachmentsToDelete([]);
    setDeletePdf(false);
    setDeleteCoverImage(false);
  };

  const handleSave = async () => {
    // Validation
    if (!formData.title.trim()) {
      toast({
        title: t("common.error"),
        description: t("wiki.admin.titleRequired"),
        variant: "destructive",
      });
      return;
    }

    setSaving(true);

    try {
      // Upload PDF if selected OR handle deletion
      let pdfUrl: string | null | undefined = editingPost?.pdf_url;
      if (deletePdf) {
        pdfUrl = null; // Clear PDF explicitly
      } else if (pdfFile) {
        const uploadResult = await wikiPortalService.uploadPDF(
          pdfFile,
          editingPost?.id,
        );
        if (uploadResult.success && uploadResult.data) {
          pdfUrl = uploadResult.data.url;
        } else {
          toast({
            title: t("wiki.admin.pdfUploadError"),
            description: uploadResult.error,
            variant: "destructive",
          });
          setSaving(false);
          return;
        }
      }

      // Upload cover image if selected OR handle deletion
      let coverImageUrl: string | null | undefined =
        editingPost?.cover_image_url;
      if (deleteCoverImage) {
        coverImageUrl = null; // Clear cover image explicitly
      } else if (coverImageFile) {
        const uploadResult = await wikiPortalService.uploadCoverImage(
          coverImageFile,
          editingPost?.id,
        );
        if (uploadResult.success && uploadResult.data) {
          coverImageUrl = uploadResult.data.url;
        } else {
          toast({
            title: t("wiki.admin.coverUploadError"),
            description: uploadResult.error,
            variant: "destructive",
          });
          setSaving(false);
          return;
        }
      }

      // Upload attachments if selected
      let attachmentUrls = (editingPost?.attachment_urls || []).filter(
        (url) => !attachmentsToDelete.includes(url),
      );
      let attachmentPaths = (editingPost?.attachment_paths || []).filter(
        (_path, index) => {
          const url = editingPost?.attachment_urls?.[index];
          return url && !attachmentsToDelete.includes(url);
        },
      );
      if (attachmentFiles.length > 0) {
        const uploadResult = await wikiPortalService.uploadAttachments(
          attachmentFiles,
          editingPost?.id,
        );
        if (uploadResult.success && uploadResult.data) {
          attachmentUrls = [...attachmentUrls, ...uploadResult.data.urls];
          attachmentPaths = [...attachmentPaths, ...uploadResult.data.paths];
        } else {
          toast({
            title: t("wiki.admin.attachmentUploadError"),
            description: uploadResult.error,
            variant: "destructive",
          });
          // Continue anyway - attachments are optional
        }
      }

      // Prepare post data
      const postData: CreateWikiPostInput = {
        title: formData.title,
        summary: formData.summary.trim() ? formData.summary.trim() : null,
        // Store content as JSONB - handle both string and object formats
        // Accept content even if only contains images (no text)
        content:
          typeof formData.content === "string"
            ? { html: formData.content }
            : formData.content,
        content_html:
          typeof formData.content === "string"
            ? formData.content
            : (formData.content as any).html || "",
        category: formData.category,
        icon_emoji: formData.icon_emoji,
        tags: formData.tags.length > 0 ? formData.tags : null,
        is_public: formData.is_public,
        is_featured: formData.is_featured,
        is_important: formData.is_important,
        require_acknowledge: formData.require_acknowledge,
        effective_date: formData.effective_date || null,
        expiry_date: formData.expiry_date || null,
        pdf_url: pdfUrl,
        cover_image_url: coverImageUrl,
        // Send empty array to clear attachments if none exist
        attachment_urls: attachmentUrls,
        attachment_paths: attachmentPaths,
        // Auto-set published_at when is_public = true, preserve existing if already published
        published_at: formData.is_public
          ? editingPost?.published_at || new Date().toISOString()
          : undefined,
      };

      // Create or update
      let result;
      if (editingPost) {
        result = await wikiPortalService.updatePost(editingPost.id, postData);
      } else {
        result = await wikiPortalService.createPost(postData);
      }

      if (result.success) {
        sessionStorage.removeItem("wiki-cache");
        toast({
          title: t("common.success"),
          description: editingPost
            ? t("wiki.admin.saveSuccess.update")
            : t("wiki.admin.saveSuccess.create"),
        });
        handleCloseDialog();
        loadPosts();
      } else {
        toast({
          title: t("common.error"),
          description: result.error,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: t("common.error"),
        description: error instanceof Error ? error.message : t("common.error"),
        variant: "destructive",
      });
    }

    setSaving(false);
  };

  const handleViewHistory = async (post: WikiPost) => {
    setViewHistoryPost(post);
    setViewHistoryDialogOpen(true);
    setLoadingViewHistory(true);

    const result = await wikiPostViewsService.getPostViewers(post.id);
    if (result.success && result.data) {
      setViewHistoryData(result.data);
    } else {
      toast({
        title: t("common.error"),
        description: result.error || t("wiki.admin.loadHistoryError"),
        variant: "destructive",
      });
      setViewHistoryData([]);
    }
    setLoadingViewHistory(false);
  };

  const handleDelete = async () => {
    if (!postToDelete) return;

    setDeleting(true);

    const result = await wikiPortalService.deletePost(postToDelete.id);

    if (result.success) {
      toast({
        title: t("wiki.admin.deleteSuccessTitle"),
        description: t("wiki.admin.deleteSuccess"),
      });
      setDeleteDialogOpen(false);
      setPostToDelete(null);
      loadPosts();
    } else {
      toast({
        title: t("common.error"),
        description: result.error,
        variant: "destructive",
      });
    }

    setDeleting(false);
  };

  const handleCopySigningLink = async (post: WikiPost) => {
    if (!post.docsign_id) return;

    // Basic UUID validation to prevent 400 errors from malformed IDs
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(post.docsign_id)) {
      toast({
        title: t("common.error"),
        description: t("wiki.admin.invalidSignerId"),
        variant: "destructive",
      });
      return;
    }

    console.log("[WikiAdmin] Copying signing link for doc:", post.docsign_id);

    try {
      const result = await docSignService.getDocumentById(post.docsign_id);
      if (result.success && result.data && result.data.signers?.length) {
        // Find first signer who hasn't signed yet
        const pendingSigner =
          result.data.signers.find((s: any) => s.status === "pending") ||
          result.data.signers[0];
        const baseUrl = window.location.origin;
        const link = `${baseUrl}/wiki/sign/${post.docsign_id}?signerId=${pendingSigner.id}`;

        await navigator.clipboard.writeText(link);
        toast({
          title: t("wiki.admin.copiedSigningLink"),
          description: t("wiki.admin.copiedSigningLinkDesc", {
            name: pendingSigner.signer_name,
          }),
        });
      } else {
        toast({
          title: t("common.error"),
          description:
            result.data?.signers?.length === 0
              ? t("wiki.admin.copiedSigningLinkError")
              : t("wiki.admin.copiedSigningLinkFallback"),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: t("common.error"),
        description: t("wiki.admin.copiedSigningLinkFatalError"),
        variant: "destructive",
      });
    }
  };

  const handleAddTag = () => {
    const tag = tagInput.trim();
    if (tag && !formData.tags.includes(tag)) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tag],
      });
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((t) => t !== tag),
    });
  };

  const handleEmojiSelect = (emoji: string) => {
    setFormData({
      ...formData,
      icon_emoji: emoji,
    });
    setShowEmojiPicker(false);
  };

  const handleRemoveAttachment = (url: string) => {
    setAttachmentsToDelete([...attachmentsToDelete, url]);
  };

  const handleClearViewHistory = async () => {
    if (!confirm(t("wiki.admin.clearHistoryConfirm"))) {
      return;
    }

    const result = await wikiPostViewsService.clearViewHistory();
    if (result.success) {
      toast({
        title: t("wiki.admin.clearHistoryTitle"),
        description: t("wiki.admin.clearHistorySuccess"),
      });
    } else {
      toast({
        title: t("common.error"),
        description: result.error || t("wiki.admin.clearHistoryError"),
        variant: "destructive",
      });
    }
  };

  const handleClearAllAnalytics = async () => {
    const confirmed = confirm(t("wiki.admin.clearAnalyticsConfirm1"));

    if (!confirmed) return;

    // Double confirm
    const doubleConfirm = confirm(t("wiki.admin.clearAnalyticsConfirm2"));
    if (!doubleConfirm) return;

    const result = await wikiPostViewsService.clearAllAnalytics();
    if (result.success) {
      toast({
        title: t("wiki.admin.clearAnalyticsTitle"),
        description: t("wiki.admin.clearAnalyticsSuccess"),
      });
      // Reload page to refresh data
      window.location.reload();
    } else {
      toast({
        title: t("common.error"),
        description: result.error || t("wiki.admin.clearAnalyticsError"),
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <PageLoading message={t("common.loading")} />;
  }

  const currentPosts = paginatedPosts();
  const publicCount = posts.filter((p) => p.is_public).length;
  const draftCount = posts.filter((p) => !p.is_public).length;
  const featuredCount = posts.filter((p) => p.is_featured).length;
  const importantCount = posts.filter((p) => p.is_important).length;

  // Category counts
  const categoryCounts = posts.reduce(
    (acc, post) => {
      acc[post.category] = (acc[post.category] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={t("wiki.admin.title")}
          description={t("wiki.admin.subtitle")}
          breadcrumbs={[
            { label: t("sidebar.menu.Dashboard"), href: "/" },
            { label: "Wiki Admin", href: "/wiki/admin" },
          ]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/wiki/analytics")}
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                {t("wiki.admin.analytics")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearViewHistory}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {t("wiki.admin.clearPersonalHistory")}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleClearAllAnalytics}
                title={t("wiki.admin.clearAnalyticsConfirm1")}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {t("wiki.admin.clearAnalytics")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/wiki/docsign/new")}
              >
                <Send className="h-4 w-4 mr-2" />
                {t("wiki.admin.signDocument")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/wiki/templates/admin")}
              >
                <Wrench className="h-4 w-4 mr-2" />
                {t("wiki.admin.manageTemplates")}
              </Button>
              <Button size="sm" onClick={() => handleOpenDialog()}>
                <Plus className="h-4 w-4 mr-2" />
                {t("wiki.admin.createNewDoc")}
              </Button>
            </div>
          }
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto max-w-[1200px] space-y-6">
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Filters & Search */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              {/* Filter Buttons */}
              <div className="flex flex-wrap gap-2 mb-4">
                <Button
                  variant={filterType === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setFilterType("all");
                    setCurrentPage(1);
                  }}
                >
                  {t("wiki.admin.all")} ({posts.length})
                </Button>
                <Button
                  variant={filterType === "public" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setFilterType("public");
                    setCurrentPage(1);
                  }}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  {t("wiki.admin.public")} ({publicCount})
                </Button>
                <Button
                  variant={filterType === "draft" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setFilterType("draft");
                    setCurrentPage(1);
                  }}
                >
                  <EyeOff className="h-4 w-4 mr-1" />
                  {t("wiki.admin.draft")} ({draftCount})
                </Button>
                <Button
                  variant={filterType === "featured" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setFilterType("featured");
                    setCurrentPage(1);
                  }}
                >
                  ⭐ {t("wiki.admin.featured")} ({featuredCount})
                </Button>
                <Button
                  variant={filterType === "important" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setFilterType("important");
                    setCurrentPage(1);
                  }}
                >
                  ⚠️ {t("wiki.admin.important")} ({importantCount})
                </Button>
              </div>

              {/* Modern Category Filter (Horizontal Scrollable Tabs) */}
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 text-sm mb-3 flex items-center gap-2">
                  <span className="w-1 h-4 bg-slate-800 rounded-full"></span>
                  {t("wiki.admin.categoriesFilter")}
                </h3>
                <div className="flex gap-2.5 overflow-x-auto pb-4 -mx-6 px-6 scrollbar-hide snap-x">
                  <button
                    onClick={() => {
                      setSelectedCategory("all");
                      setCurrentPage(1);
                    }}
                    className={`
                  snap-start flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 
                  border shadow-sm active:scale-95
                  ${
                    selectedCategory === "all"
                      ? "bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-offset-1 ring-slate-900/10"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                  }
                `}
                  >
                    {t("wiki.admin.all")}{" "}
                    <span
                      className={`ml-1.5 text-xs ${selectedCategory === "all" ? "opacity-70" : "opacity-50"}`}
                    >
                      {posts.length}
                    </span>
                  </button>
                  {(Object.keys(CATEGORY_LABELS) as WikiCategory[]).map(
                    (cat) =>
                      categoryCounts[cat] > 0 && (
                        <button
                          key={cat}
                          onClick={() => {
                            setSelectedCategory(cat);
                            setCurrentPage(1);
                          }}
                          className={`
                      snap-start flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 
                      border shadow-sm active:scale-95 whitespace-nowrap
                      ${
                        selectedCategory === cat
                          ? "bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-offset-1 ring-slate-900/10"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                      }
                    `}
                        >
                          {t("wiki.categories." + cat)}
                          <span
                            className={`ml-1.5 text-xs ${selectedCategory === cat ? "opacity-70" : "opacity-50"}`}
                          >
                            {categoryCounts[cat]}
                          </span>
                        </button>
                      ),
                  )}
                </div>
              </div>

              {/* Search & Tag Filters */}
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder={t("wiki.admin.searchPlaceholder")}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="pl-10 h-10 border-slate-200 focus:border-slate-400 focus:ring-slate-400"
                  />
                </div>

                <Select
                  value={selectedTag}
                  onValueChange={(v) => {
                    setSelectedTag(v);
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="h-10 border-slate-200">
                    <SelectValue placeholder={t("wiki.admin.filterByTag")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("wiki.admin.allTags")}
                    </SelectItem>
                    {allTags.map((tag) => (
                      <SelectItem key={tag} value={tag}>
                        {tag}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Sort Controls */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-600">
                  {t("wiki.admin.sortBy")}
                </span>
                <Select
                  value={sortField}
                  onValueChange={(v) => setSortField(v as SortField)}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="created_at">
                      {t("wiki.admin.sortFields.created_at")}
                    </SelectItem>
                    <SelectItem value="updated_at">
                      {t("wiki.admin.sortFields.updated_at")}
                    </SelectItem>
                    <SelectItem value="title">
                      {t("wiki.admin.sortFields.title")}
                    </SelectItem>
                    <SelectItem value="category">
                      {t("wiki.admin.sortFields.category")}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSortDirection(sortDirection === "asc" ? "desc" : "asc")
                  }
                >
                  <ArrowUpDown className="h-4 w-4 mr-1" />
                  {sortDirection === "asc"
                    ? t("wiki.admin.sortAsc")
                    : t("wiki.admin.sortDesc")}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Bulk Actions Toolbar */}
          {selectedIds.size > 0 && (
            <Card className="mb-4 bg-blue-50 border-blue-200">
              <CardContent className="py-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-blue-900">
                    {t("wiki.admin.selectedCountStatus", {
                      selected: selectedIds.size,
                      total: currentPosts.length,
                    })}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleBulkPublish(true)}
                      disabled={bulkDeleting}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      {t("wiki.admin.publish")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleBulkPublish(false)}
                      disabled={bulkDeleting}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      {t("wiki.admin.unpublish")}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={handleBulkDelete}
                      disabled={bulkDeleting}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      {bulkDeleting
                        ? t("common.deleting")
                        : t("wiki.admin.deleteSelectedCount", {
                            count: selectedIds.size,
                          })}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Posts Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  {t("wiki.admin.docsListTitle", {
                    filtered: totalFiltered,
                    total: posts.length,
                  })}
                </CardTitle>

                {/* Select All Checkbox */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={
                      selectedIds.size === currentPosts.length &&
                      currentPosts.length > 0
                    }
                    onChange={handleSelectAll}
                    className="h-4 w-4 rounded border-gray-300"
                    aria-label={t("wiki.admin.selectAll")}
                  />
                  <span className="text-sm text-gray-600">
                    {selectedIds.size > 0
                      ? t("wiki.admin.selectedCountLabel", {
                          count: selectedIds.size,
                        })
                      : t("wiki.admin.selectAll")}
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {currentPosts.map((post) => (
                  <div
                    key={post.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={selectedIds.has(post.id)}
                      onChange={() => handleSelectToggle(post.id)}
                      className="h-5 w-5 rounded border-gray-300 mr-3 cursor-pointer"
                      aria-label={`Chọn ${post.title}`}
                    />

                    <div className="flex items-center gap-4 flex-1">
                      <div className="text-2xl">{post.icon_emoji || "📄"}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="text-base font-semibold text-slate-900 dark:text-white truncate">
                            {post.title === "THÔNG BÁO"
                              ? post.summary || post.title
                              : post.title}
                          </div>
                          {post.docsign_id && (
                            <Badge
                              variant="outline"
                              className="bg-blue-50 text-blue-700 border-blue-200"
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              DocSign
                            </Badge>
                          )}
                          {post.is_public ? (
                            <Badge variant="outline" className="bg-green-50">
                              <Eye className="h-3 w-3 mr-1" />
                              Public
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-gray-50">
                              <EyeOff className="h-3 w-3 mr-1" />
                              Draft
                            </Badge>
                          )}
                          {post.is_featured && (
                            <Badge variant="secondary">
                              ⭐ {t("wiki.admin.featured")}
                            </Badge>
                          )}
                          {post.is_important && (
                            <Badge variant="destructive">
                              ⚠️ {t("wiki.admin.important")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">
                          {t("wiki.categories." + post.category)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleQuickView(post)}
                        title={t("wiki.admin.quickView")}
                      >
                        <Eye className="h-4 w-4 text-orange-500" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDialog(post)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenSendEmailDialog(post)}
                        title={t("wiki.admin.sendEmailNotif")}
                      >
                        <Send className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewHistory(post)}
                        title={t("wiki.admin.viewHistory")}
                      >
                        <Eye className="h-4 w-4 text-blue-600" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPostToDelete(post);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                      {post.docsign_id && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopySigningLink(post)}
                          title={t(
                            "wiki.admin.copySigningLink",
                            "Sao chép link trình ký online",
                          )}
                          className="bg-blue-50/50 hover:bg-blue-50 border-blue-200"
                        >
                          <Link className="h-4 w-4 text-blue-600" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}

                {currentPosts.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <FileText className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                    <p>
                      {totalFiltered === 0 && posts.length > 0
                        ? t("wiki.admin.noDocsMatch")
                        : t("wiki.admin.noDocs")}
                    </p>
                  </div>
                )}
              </div>

              {/* Pagination Controls - Always visible */}
              <div className="flex flex-col md:flex-row items-center justify-between mt-6 pt-4 border-t gap-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm text-gray-600">
                    {t("wiki.admin.showCount")}
                  </span>
                  <Select
                    value={pageSize.toString()}
                    onValueChange={(v) => {
                      setPageSize(Number(v));
                      setCurrentPage(1);
                    }}
                  >
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                  <span className="text-sm text-gray-600">
                    / {t("wiki.admin.perPage")}
                  </span>
                  <span className="text-sm font-medium text-gray-700 ml-2">
                    (
                    {t("wiki.admin.recordsCount", {
                      start: (currentPage - 1) * pageSize + 1,
                      end: Math.min(currentPage * pageSize, totalFiltered),
                      total: totalFiltered,
                    })}
                    )
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">
                    {t("wiki.admin.pageOf", {
                      current: currentPage,
                      total: totalPages || 1,
                    })}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    {t("wiki.admin.prev")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage(Math.min(totalPages, currentPage + 1))
                    }
                    disabled={currentPage === totalPages || totalPages === 0}
                  >
                    {t("wiki.admin.next")}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick View Dialog */}
      <Dialog open={quickViewOpen} onOpenChange={setQuickViewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <span className="text-3xl">{quickViewPost?.icon_emoji}</span>
              <div>
                <DialogTitle className="text-xl font-bold">
                  {quickViewPost?.title}
                </DialogTitle>
                <DialogDescription>
                  {t(
                    "wiki.categories." + (quickViewPost?.category || "general"),
                  )}{" "}
                  •{" "}
                  {new Date(quickViewPost?.created_at || "").toLocaleDateString(
                    t("common.language") === "vi" ? "vi-VN" : "en-US",
                  )}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <Separator />
          <div className="py-4">
            {quickViewPost?.summary && (
              <div className="bg-slate-50 p-4 rounded-lg mb-6 border border-slate-100 italic text-slate-600">
                {quickViewPost.summary}
              </div>
            )}
            <div
              className="prose prose-slate max-w-none wiki-content-view"
              dangerouslySetInnerHTML={{
                __html:
                  quickViewPost?.content_html ||
                  (typeof quickViewPost?.content === "string"
                    ? quickViewPost?.content
                    : (quickViewPost?.content as any)?.html || ""),
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuickViewOpen(false)}>
              {t("common.close")}
            </Button>
            <Button
              onClick={() => {
                setQuickViewOpen(false);
                handleOpenDialog(quickViewPost!);
              }}
            >
              {t("common.edit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[95vw] w-[95vw] h-[95vh] max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPost
                ? t("wiki.admin.editDocTitle")
                : t("wiki.admin.createDocTitle")}
            </DialogTitle>
            <DialogDescription>{t("wiki.admin.fillDocInfo")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Title & Icon */}
            <div className="grid grid-cols-[auto_1fr] gap-4">
              <div>
                <Label>{t("wiki.admin.iconLabel", "Icon")}</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="text-3xl h-auto p-3"
                    onClick={() => setShowEmojiPicker(true)}
                  >
                    {formData.icon_emoji}
                  </Button>
                  <Input
                    type="text"
                    value={formData.icon_emoji}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        icon_emoji: e.target.value || "📄",
                      })
                    }
                    placeholder={t("wiki.admin.orEnterEmoji")}
                    className="w-32 text-2xl text-center"
                    maxLength={2}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="title">
                  {t("wiki.admin.formTitleRequired")}
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder={t("wiki.admin.enterTitlePlaceholder")}
                />
              </div>
            </div>

            {/* Summary */}
            <div>
              <Label htmlFor="summary">{t("wiki.admin.formSummary")}</Label>
              <Textarea
                id="summary"
                value={formData.summary}
                onChange={(e) =>
                  setFormData({ ...formData, summary: e.target.value })
                }
                placeholder={t("wiki.admin.enterSummaryPlaceholder")}
                rows={2}
              />
            </div>

            {/* Category */}
            <div>
              <Label htmlFor="category">
                {t("wiki.admin.formCategoryRequired")}
              </Label>
              <Select
                value={formData.category}
                onValueChange={(value: WikiCategory) =>
                  setFormData({ ...formData, category: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_LABELS) as WikiCategory[]).map(
                    (category) => (
                      <SelectItem key={category} value={category}>
                        {t("wiki.categories." + category)}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Content */}
            <div>
              <Label htmlFor="content">
                {t("wiki.admin.formContentRequired")}
              </Label>
              <RichTextEditor
                content={formData.content}
                onChange={(html) => setFormData({ ...formData, content: html })}
                placeholder={t("wiki.admin.enterContentPlaceholder")}
                minHeight="500px"
              />
              <p className="text-xs text-gray-500 mt-1">
                {t("wiki.admin.editorHelpText")}
              </p>
            </div>

            {/* Tags */}
            <div>
              <Label>{t("wiki.admin.tagsLabel", "Tags")}</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleAddTag()}
                  placeholder={t("wiki.admin.enterTagPlaceholder")}
                />
                <Button type="button" onClick={handleAddTag}>
                  {t("common.add")}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => handleRemoveTag(tag)}
                    />
                  </Badge>
                ))}
              </div>
            </div>

            {/* File Uploads */}
            <Separator />

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="pdf">{t("wiki.admin.pdfDocument")}</Label>
                <Input
                  id="pdf"
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  disabled={deletePdf}
                />
                {editingPost?.pdf_url && !pdfFile && !deletePdf && (
                  <div className="mt-2 p-2 bg-gray-50 rounded flex items-center justify-between">
                    <p className="text-xs text-gray-600 flex-1 truncate">
                      📄 {editingPost.pdf_url.split("/").pop()}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletePdf(true)}
                      className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                      title={t("wiki.admin.deletePdf")}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
                {deletePdf && (
                  <div className="mt-2 flex items-center gap-2">
                    <p className="text-xs text-red-600">
                      {t("wiki.admin.pdfWillBeDeleted")}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletePdf(false)}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      {t("common.undo")}
                    </Button>
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="coverImage">{t("wiki.admin.coverImage")}</Label>
                <Input
                  id="coverImage"
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setCoverImageFile(e.target.files?.[0] || null)
                  }
                  disabled={deleteCoverImage}
                />
                {editingPost?.cover_image_url &&
                  !coverImageFile &&
                  !deleteCoverImage && (
                    <div className="mt-2 space-y-2">
                      <img
                        src={editingPost.cover_image_url}
                        alt="Cover"
                        className="w-full h-32 object-cover rounded border"
                      />
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <p className="text-xs text-gray-600">
                          {t("wiki.admin.currentCoverImage")}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteCoverImage(true)}
                          className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          title={t("wiki.admin.deleteCoverImage")}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                {deleteCoverImage && (
                  <div className="mt-2 flex items-center gap-2">
                    <p className="text-xs text-red-600">
                      {t("wiki.admin.coverWillBeDeleted")}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteCoverImage(false)}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      {t("common.undo")}
                    </Button>
                  </div>
                )}
              </div>

              {/* Attachments */}
              <div>
                <Label htmlFor="attachments">
                  {t("wiki.admin.attachmentsLabel")}
                </Label>
                <Input
                  id="attachments"
                  type="file"
                  multiple
                  accept=".xlsx,.xls,.csv,.doc,.docx,.pdf,.zip,.rar"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setAttachmentFiles(files);
                  }}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {t("wiki.admin.attachmentsHelp")}
                </p>

                {/* New files to upload */}
                {attachmentFiles.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-xs font-medium text-gray-700">
                      {t("wiki.admin.newFilesUpload")}
                    </p>
                    {attachmentFiles.map((file, index) => (
                      <p key={index} className="text-xs text-green-600">
                        ✓ {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </p>
                    ))}
                  </div>
                )}

                {/* Existing files */}
                {editingPost?.attachment_urls &&
                  editingPost.attachment_urls.length > 0 && (
                    <div className="mt-2 space-y-2">
                      <p className="text-xs font-medium text-gray-700">
                        {t("wiki.admin.currentAttachments")}
                      </p>
                      {editingPost.attachment_urls
                        .filter((url) => !attachmentsToDelete.includes(url))
                        .map((url, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between gap-2 p-2 bg-gray-50 rounded"
                          >
                            <p className="text-xs text-gray-600 flex-1 truncate">
                              • {url.split("/").pop()}
                            </p>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveAttachment(url)}
                              className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              title={t("wiki.admin.deleteAttachment")}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      {attachmentsToDelete.length > 0 && (
                        <div className="flex items-center gap-2">
                          <p className="text-xs text-red-600">
                            {t("wiki.admin.attachmentsWillBeDeleted", {
                              count: attachmentsToDelete.length,
                            })}
                          </p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAttachmentsToDelete([])}
                            className="text-xs text-blue-600 hover:text-blue-700"
                          >
                            {t("wiki.admin.undoAll", "Hoàn tác tất cả")}
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
              </div>
            </div>

            {/* Dates */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="effectiveDate">
                  {t("wiki.admin.effectiveFrom")}
                </Label>
                <Input
                  id="effectiveDate"
                  type="date"
                  value={formData.effective_date}
                  onChange={(e) =>
                    setFormData({ ...formData, effective_date: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="expiryDate">{t("wiki.admin.expiryDate")}</Label>
                <Input
                  id="expiryDate"
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) =>
                    setFormData({ ...formData, expiry_date: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Toggles */}
            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="isPublic">
                  {t("wiki.admin.isPublicLabel")}
                </Label>
                <Switch
                  id="isPublic"
                  checked={formData.is_public}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, is_public: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="isFeatured">
                  {t("wiki.admin.isFeaturedLabel")}
                </Label>
                <Switch
                  id="isFeatured"
                  checked={formData.is_featured}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, is_featured: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="isImportant">
                  {t("wiki.admin.isImportantLabel")}
                </Label>
                <Switch
                  id="isImportant"
                  checked={formData.is_important}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, is_important: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="requiresAck">
                  {t("wiki.admin.requiresAckLabel")}
                </Label>
                <Switch
                  id="requiresAck"
                  checked={formData.require_acknowledge}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, require_acknowledge: checked })
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("wiki.admin.deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>
              {t("wiki.admin.deleteConfirmDesc", {
                title: postToDelete?.title,
              })}
              {t("wiki.admin.deleteConfirmUndoWarning")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? t("common.deleting") : t("common.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Emoji Picker Dialog */}
      <Dialog open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("wiki.admin.selectIcon")}</DialogTitle>
            <DialogDescription>
              {t("wiki.admin.selectEmojiDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-8 gap-2 max-h-96 overflow-y-auto p-4">
            {COMMON_EMOJIS.map((emoji) => (
              <Button
                key={emoji}
                type="button"
                variant="outline"
                className="text-2xl h-12 w-12 p-0 hover:bg-primary hover:text-primary-foreground"
                onClick={() => handleEmojiSelect(emoji)}
              >
                {emoji}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* View History Dialog */}
      <Dialog
        open={viewHistoryDialogOpen}
        onOpenChange={setViewHistoryDialogOpen}
      >
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t("wiki.admin.viewHistoryTitle", {
                title: viewHistoryPost?.title,
              })}
            </DialogTitle>
            <DialogDescription>
              {t("wiki.admin.viewersListDesc")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {loadingViewHistory && (
              <div className="text-center py-8 text-gray-500">
                {t("common.loading")}
              </div>
            )}

            {!loadingViewHistory && viewHistoryData.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <EyeOff className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                <p>{t("wiki.admin.noViewersYet")}</p>
              </div>
            )}

            {!loadingViewHistory && viewHistoryData.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-4 py-2 bg-gray-50 rounded font-medium text-sm">
                  <span>{t("wiki.admin.viewerHeader")}</span>
                  <span>{t("wiki.admin.timeHeader")}</span>
                </div>
                {viewHistoryData.map((view, index) => (
                  <div
                    key={`${view.user_id}-${index}`}
                    className="flex items-center justify-between px-4 py-3 border rounded hover:bg-gray-50"
                  >
                    <div>
                      <p className="font-medium">
                        {view.full_name || t("wiki.admin.unknownViewer")}
                      </p>
                      <p className="text-sm text-gray-500">
                        {view.email || view.user_id}
                      </p>
                    </div>
                    <p className="text-sm text-gray-600">
                      {new Date(view.viewed_at).toLocaleString(
                        t("common.language") === "vi" ? "vi-VN" : "en-US",
                      )}
                    </p>
                  </div>
                ))}
                <div className="mt-4 pt-4 border-t">
                  <p className="text-sm text-gray-600">
                    {t("wiki.admin.totalViewsLabel")}{" "}
                    <span className="font-medium">
                      {viewHistoryData.length}
                    </span>
                  </p>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setViewHistoryDialogOpen(false)}
            >
              {t("common.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Send Email Dialog */}
      <SendWikiEmailDialog
        open={sendEmailDialogOpen}
        onOpenChange={setSendEmailDialogOpen}
        post={sendEmailPost}
      />
    </div>
  );
}
