/**
 * 📄 Wiki Detail Page - Public Access
 *
 * Display full wiki post with PDF viewer and rich content
 * - No authentication required
 * - Track view counts
 * - Display acknowledgment UI (authenticated users can acknowledge)
 */

import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  wikiPortalService,
  WikiPost,
  WikiCategory,
} from "@/services/wikiPortalService";
import { wikiPostViewsService } from "@/services/wikiPostViewsService";
import { wikiNotificationReadService } from "@/services/wikiNotificationReadService";
import { docSignService, DocSignDocument } from "@/services/docSignService";
// Build Verified: 2025-12-21 (Fix ReferenceError TDZ)
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  PenTool,
  Download,
  ArrowLeft,
  Calendar,
  Eye,
  User,
  FileText,
  CheckCircle,
  AlertCircle,
  Share2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { PageLoading } from "@/components/ui/loading-states";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { sanitizeWikiContent } from "@/utils/htmlSanitizer";
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid,
  StatsCard,
} from "@/components/ui/responsive-layout";
import {
  detectDevice,
  getClientIP,
  generateDeviceFingerprint,
} from "@/utils/deviceDetection";
import { useWikiPermissions } from "@/hooks/useWikiPermissions";
import { SignaturePad } from "@/components/SignaturePad";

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

const CATEGORY_COLORS: Record<WikiCategory, string> = {
  policy: "bg-blue-100 text-blue-800 border-blue-200",
  regulation: "bg-red-100 text-red-800 border-red-200",
  announcement: "bg-purple-100 text-purple-800 border-purple-200",
  guide: "bg-green-100 text-green-800 border-green-200",
  benefit: "bg-yellow-100 text-yellow-800 border-yellow-200",
  handbook: "bg-indigo-100 text-indigo-800 border-indigo-200",
  faq: "bg-pink-100 text-pink-800 border-pink-200",
  decision: "bg-orange-100 text-orange-800 border-orange-200",
  general: "bg-gray-100 text-gray-800 border-gray-200",
};

// Helper to detect if we should use Google Docs Viewer/Canvas (Mobile/Android)
// Moved to top level to avoid recreation on render
function isMobileView() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

// Parse inline content (text with marks)
function parseInlineContent(content: any[]): string {
  if (!content || !Array.isArray(content)) return "";

  return content
    .map((node: any) => {
      if (node.type === "text") {
        let text = node.text || "";

        // Apply marks (bold, italic, etc.)
        if (node.marks && Array.isArray(node.marks)) {
          node.marks.forEach((mark: any) => {
            switch (mark.type) {
              case "bold":
                text = `<strong>${text}</strong>`;
                break;
              case "italic":
                text = `<em>${text}</em>`;
                break;
              case "code":
                text = `<code>${text}</code>`;
                break;
              case "link":
                const href = mark.attrs?.href || "#";
                text = `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
                break;
              case "strike":
                text = `<s>${text}</s>`;
                break;
              case "underline":
                text = `<u>${text}</u>`;
                break;
            }
          });
        }

        return text;
      } else if (node.type === "hardBreak") {
        return "<br>";
      }
      return "";
    })
    .join("");
}

// Parse TipTap/ProseMirror JSON to HTML
function parseTipTapContent(nodes: any[]): string {
  return nodes
    .map((node: any) => {
      switch (node.type) {
        case "paragraph":
          return `<p>${parseInlineContent(node.content)}</p>`;

        case "heading":
          const level = node.attrs?.level || 1;
          return `<h${level}>${parseInlineContent(node.content)}</h${level}>`;

        case "bulletList":
          return `<ul>${parseTipTapContent(node.content)}</ul>`;

        case "orderedList":
          return `<ol>${parseTipTapContent(node.content)}</ol>`;

        case "listItem":
          return `<li>${parseTipTapContent(node.content)}</li>`;

        case "codeBlock":
          const code = parseInlineContent(node.content);
          return `<pre><code>${code}</code></pre>`;

        case "blockquote":
          return `<blockquote>${parseTipTapContent(node.content)}</blockquote>`;

        case "hardBreak":
          return "<br>";

        case "horizontalRule":
          return "<hr>";

        case "image":
          const src = node.attrs?.src || "";
          const alt = node.attrs?.alt || "";
          return `<img src="${src}" alt="${alt}" />`;

        default:
          return "";
      }
    })
    .join("");
}

export default function WikiDetail() {
  const { t } = useTranslation();
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAdmin, isLoading: permissionsLoading } = useWikiPermissions();

  // --- STATE DECLARATIONS (MOVED TO TOP TO FIX TDZ) ---
  const [post, setPost] = useState<WikiPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // PDF Viewer State
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfPublicUrl, setPdfPublicUrl] = useState<string | null>(null);

  // Auth & Acknowledgment State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [acknowledging, setAcknowledging] = useState(false);
  const [deviceFingerprint, setDeviceFingerprint] = useState<string>("");
  const [clientIP, setClientIP] = useState<string | null>(null);
  const [existingSignature, setExistingSignature] = useState<
    string | undefined
  >(undefined);
  const [docSignData, setDocSignData] = useState<DocSignDocument | null>(null);

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<any>(null);

  // --- HELPER FUNCTIONS ---

  const checkAuth = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    setIsAuthenticated(!!session);
  };

  const loadPost = async (identifier: string) => {
    setLoading(true);
    setError(null);

    // Check if identifier is UUID (ID) or text (slug)
    const isUUID =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        identifier,
      );

    const result = isUUID
      ? await wikiPortalService.getPostById(identifier)
      : await wikiPortalService.getPostBySlug(identifier);

    if (result.success && result.data) {
      setPost(result.data);

      // Convert PDF path to public URL
      if (result.data.pdf_url) {
        if (
          result.data.pdf_url.startsWith("http://") ||
          result.data.pdf_url.startsWith("https://")
        ) {
          // Already a full URL
          const encodedUrl = result.data.pdf_url
            .split("/")
            .map((part, index) =>
              index < 3 ? part : encodeURIComponent(decodeURIComponent(part)),
            )
            .join("/");
          setPdfPublicUrl(encodedUrl);
        } else {
          // Storage path
          const { data: urlData } = supabase.storage
            .from("company-documents")
            .getPublicUrl(result.data.pdf_url);

          if (urlData?.publicUrl) {
            setPdfPublicUrl(urlData.publicUrl);
          } else {
            console.error(
              "❌ Failed to get PDF public URL for:",
              result.data.pdf_url,
            );
          }
        }
      }

      // Mark as viewed
      wikiPostViewsService.markAsViewed(result.data.id);

      // Mark notification as read
      if (deviceFingerprint) {
        wikiNotificationReadService.markAsRead(
          result.data.id,
          deviceFingerprint,
        );

        if (typeof BroadcastChannel !== "undefined") {
          try {
            const channel = new BroadcastChannel("wiki-notifications");
            channel.postMessage({ type: "notification-update" });
            channel.close();
          } catch (error) {
            // Ignore
          }
        }
      }

      // Check acknowledgment
      if (isAuthenticated || (clientIP && deviceFingerprint)) {
        const ackDetailsResult =
          await wikiPortalService.getAcknowledgmentDetails(
            result.data.id,
            !isAuthenticated && clientIP && deviceFingerprint
              ? { ip: clientIP, fingerprint: deviceFingerprint }
              : undefined,
          );
        if (ackDetailsResult.success && ackDetailsResult.data) {
          setHasAcknowledged(true);
          setExistingSignature(ackDetailsResult.data.signature_data);
        }
      }

      // Load DocSign data if available
      if (result.data.docsign_id) {
        const dsResult = await docSignService.getDocumentById(
          result.data.docsign_id,
        );
        if (dsResult.success && dsResult.data) {
          setDocSignData(dsResult.data);
        }
      }
    } else {
      setError(result.error || t("wiki.docNotFound"));
    }

    setLoading(false);
  };

  const handleAcknowledge = async (signatureData: string) => {
    if (!post) return;

    if (!isAuthenticated && (!clientIP || !deviceFingerprint)) {
      toast({
        title: t("wiki.ackErrorToast"),
        description: t("wiki.deviceLoading"),
        variant: "destructive",
      });
      return;
    }

    setAcknowledging(true);

    const deviceInfo = detectDevice();
    const result = await wikiPortalService.acknowledgePost(
      post.id,
      !isAuthenticated && clientIP && deviceFingerprint
        ? {
            ip: clientIP,
            fingerprint: deviceFingerprint,
            browser: deviceInfo.browser,
            os: deviceInfo.os,
            deviceType: deviceInfo.deviceType,
          }
        : clientIP
          ? { ip: clientIP, fingerprint: deviceFingerprint }
          : undefined,
      signatureData,
    );

    if (result.success) {
      setHasAcknowledged(true);
      setExistingSignature(signatureData);
      toast({
        title: t("wiki.acknowledged"),
        description: t("wiki.confirmAcknowledgeDesc"),
      });
    } else {
      toast({
        title: t("common.error"),
        description: result.error || t("wiki.ackErrorToast"),
        variant: "destructive",
      });
    }

    setAcknowledging(false);
  };

  const handleShare = async () => {
    if (!post) return;
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://portal.kienthanhtin.com";
    const shareUrl = `${baseUrl}/wiki/${slug || post?.id || ""}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: post.summary || post.title,
          url: shareUrl,
        });
      } catch (error) {
        // Cancelled
      }
    } else {
      navigator.clipboard.writeText(shareUrl);
      toast({
        title: t("wiki.shareSuccess"),
        description: t("wiki.shareSuccess"),
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(
      t("common.language") === "vi" ? "vi-VN" : "en-US",
      {
        year: "numeric",
        month: "long",
        day: "numeric",
      },
    );
  };

  const renderContent = (content: any) => {
    // Recursive function to unwrap nested HTML structures
    const unwrapContent = (data: any, depth = 0): string => {
      if (depth > 10) {
        console.error("Max unwrap depth exceeded");
        return "";
      }

      if (typeof data === "string") {
        if (
          data.trim().startsWith('{"html"') ||
          data.trim().startsWith('{\"html\"')
        ) {
          try {
            const parsed = JSON.parse(data);
            return unwrapContent(parsed, depth + 1);
          } catch {
            return data;
          }
        }
        return data;
      }

      if (data && typeof data === "object" && data.html) {
        return unwrapContent(data.html, depth + 1);
      }

      if (data?.type === "doc" && data?.content) {
        return parseTipTapContent(data.content);
      }

      if (data?.blocks) {
        return data.blocks
          .map((block: any) => {
            if (block.type === "paragraph") {
              return `<p>${block.data.text}</p>`;
            } else if (block.type === "header") {
              return `<h${block.data.level}>${block.data.text}</h${block.data.level}>`;
            } else if (block.type === "list") {
              const tag = block.data.style === "ordered" ? "ol" : "ul";
              const items = block.data.items
                .map((item: string) => `<li>${item}</li>`)
                .join("");
              return `<${tag}>${items}</${tag}>`;
            }
            return "";
          })
          .join("");
      }

      return "";
    };

    const htmlContent = unwrapContent(content);

    if (!htmlContent || htmlContent.trim() === "") {
      return (
        <div className="text-center py-12 text-gray-500">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
          <p>{t("wiki.noDocs")}</p>
        </div>
      );
    }

    const sanitizedHtml = sanitizeWikiContent(htmlContent);

    return (
      <div
        className="prose prose-slate max-w-none prose-img:rounded-lg prose-img:shadow-lg prose-img:max-w-full prose-img:h-auto"
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        style={
          {
            "--tw-prose-img-margin-top": "1.5rem",
            "--tw-prose-img-margin-bottom": "1.5rem",
          } as any
        }
      />
    );
  };

  // --- USE EFFECTS (MOVED TO BOTTOM) ---

  // Initialize PDF Worker
  useEffect(() => {
    const initPdf = async () => {
      try {
        // @ts-ignore
        const { GlobalWorkerOptions } = await import("pdfjs-dist");
        // @ts-ignore
        GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
      } catch (e) {
        console.error("PDF Worker Init Error", e);
      }
    };
    initPdf();
  }, []);

  // Load PDF Document
  useEffect(() => {
    const loadPdf = async () => {
      const url = pdfPublicUrl || post?.pdf_url;
      if (!url) return;

      try {
        // @ts-ignore
        const { getDocument } = await import("pdfjs-dist");
        const loadingTask = getDocument({
          url,
          cMapUrl: "https://unpkg.com/pdfjs-dist@5.4.149/cmaps/",
          cMapPacked: true,
          enableXfa: true,
        });
        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        setNumPages(pdf.numPages);
        setPageNumber(1);
        setPdfError(null);
      } catch (error) {
        console.error("Error loading PDF:", error);
        setPdfError(t("wiki.pdfLoadError"));
      }
    };

    if (post) loadPdf();
  }, [post, pdfPublicUrl]);

  // Render Page
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    const renderPage = async () => {
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const page = await pdfDoc.getPage(pageNumber);

        // Calculate scale
        const containerWidth =
          canvasRef.current?.parentElement?.clientWidth || window.innerWidth;
        const viewport = page.getViewport({ scale: 1 });
        const scale = (containerWidth - 32) / viewport.width;

        // High DPI Support
        const outputScale = window.devicePixelRatio || 1;
        const scaledViewport = page.getViewport({ scale: scale });

        const canvas = canvasRef.current;
        if (canvas) {
          const context = canvas.getContext("2d");

          // Set dimensions based on outputScale
          canvas.width = Math.floor(scaledViewport.width * outputScale);
          canvas.height = Math.floor(scaledViewport.height * outputScale);

          // Maintain visual size via CSS
          canvas.style.width = Math.floor(scaledViewport.width) + "px";
          canvas.style.height = Math.floor(scaledViewport.height) + "px";

          const renderContext = {
            canvasContext: context!,
            viewport: scaledViewport,
            transform: [outputScale, 0, 0, outputScale, 0, 0],
          };

          const renderTask = page.render(renderContext);
          renderTaskRef.current = renderTask;
          await renderTask.promise;
        }
      } catch (error: any) {
        if (error.name !== "RenderingCancelledException") {
          console.error("Render error:", error);
        }
      }
    };

    renderPage();
  }, [pdfDoc, pageNumber]);

  // Debug permissions
  useEffect(() => {
    console.log("🔐 Admin permissions:", { isAdmin, permissionsLoading });
  }, [isAdmin, permissionsLoading]);

  // Initial Data Load
  useEffect(() => {
    checkAuth();
    setDeviceFingerprint(generateDeviceFingerprint());
    getClientIP().then((ip) => setClientIP(ip));

    if (slug) {
      loadPost(slug);
    }
  }, [slug]);

  // Content Protection
  useEffect(() => {
    if (permissionsLoading || isAdmin) {
      return;
    }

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

    const preventKeyboardActions = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        toast({
          title: t("wiki.notAllowed"),
          description: t("wiki.printDisabled"),
          variant: "destructive",
        });
        return false;
      }

      if (
        e.key === "PrintScreen" ||
        (e.metaKey && e.shiftKey && e.key === "s") ||
        (e.metaKey && e.shiftKey && e.key === "S")
      ) {
        e.preventDefault();
        toast({
          title: t("wiki.notAllowed"),
          description: t("wiki.screenshotDisabled"),
          variant: "destructive",
        });
      }
    };

    const preventDragDrop = (e: DragEvent) => {
      e.preventDefault();
    };

    document.addEventListener("copy", preventCopy);
    document.addEventListener("cut", preventCopy);
    document.addEventListener("contextmenu", preventRightClick);
    document.addEventListener("keydown", preventKeyboardActions);
    window.addEventListener("beforeprint", (e) => {
      e.preventDefault();
      toast({
        title: t("wiki.notAllowed"),
        description: t("wiki.printDisabled"),
        variant: "destructive",
      });
      return false;
    });
    document.addEventListener("dragstart", preventDragDrop);

    return () => {
      document.removeEventListener("copy", preventCopy);
      document.removeEventListener("cut", preventCopy);
      document.removeEventListener("contextmenu", preventRightClick);
      document.removeEventListener("keydown", preventKeyboardActions);
      document.removeEventListener("dragstart", preventDragDrop);
    };
  }, [toast, isAdmin, permissionsLoading]);

  // --- RENDER ---

  if (loading) {
    return (
      <PageLoading message={t("wiki.loadingConfigs", "Đang tải tài liệu...")} />
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="py-12 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">
              {t("wiki.docNotFound")}
            </h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button onClick={() => navigate("/wiki")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t("wiki.backToWiki")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50 select-none">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-white border-b flex-shrink-0">
        <PageHeader
          title={post.title}
          description={post.summary || t("wiki.detailsTitle")}
          breadcrumbs={[
            { label: t("sidebar.menu.Company Wiki Portal"), href: "/wiki" },
            { label: post.title },
          ]}
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleShare}
                size="sm"
                className="bg-white hover:bg-gray-50 h-9"
              >
                <Share2 className="h-4 w-4 mr-2" />
                {t("wiki.shareBtn")}
              </Button>
            </div>
          }
        />
      </div>

      <div
        className="page-body flex-1 overflow-y-auto p-4 md:p-8 lg:p-12"
        onCopy={
          !isAdmin && !permissionsLoading
            ? (e) => {
                e.preventDefault();
                toast({
                  title: "⚠️ " + t("wiki.notAllowed"),
                  description: t("wiki.contentProtected"),
                  variant: "destructive",
                });
              }
            : undefined
        }
        onCut={
          !isAdmin && !permissionsLoading
            ? (e) => {
                e.preventDefault();
                toast({
                  title: "⚠️ " + t("wiki.notAllowed"),
                  description: t("wiki.contentProtected"),
                  variant: "destructive",
                });
              }
            : undefined
        }
        onPaste={
          !isAdmin && !permissionsLoading
            ? (e) => {
                e.preventDefault();
              }
            : undefined
        }
        onContextMenu={
          !isAdmin && !permissionsLoading
            ? (e) => {
                e.preventDefault();
                toast({
                  title: "⚠️ Right-click " + t("wiki.notAllowed"),
                  description: t("wiki.contentProtected"),
                  variant: "destructive",
                });
              }
            : undefined
        }
        // @ts-ignore
        onSelectStart={
          !isAdmin && !permissionsLoading
            ? (e: any) => {
                e.preventDefault();
              }
            : undefined
        }
        onDragStart={
          !isAdmin && !permissionsLoading
            ? (e) => {
                e.preventDefault();
              }
            : undefined
        }
        style={
          !isAdmin && !permissionsLoading
            ? {
                userSelect: "none",
                WebkitUserSelect: "none",
                MozUserSelect: "none",
                msUserSelect: "none",
              }
            : undefined
        }
      >
        {/* Actions Bar (Share, etc.) - Floating on Desktop, fixed bottom on Mobile? No, keep simple top right for now */}
        <div className="flex justify-end mb-6">
          <Button
            variant="outline"
            onClick={handleShare}
            size="sm"
            className="bg-white hover:bg-gray-50"
          >
            <Share2 className="h-4 w-4 mr-2" />
            {t("wiki.shareBtn")}
          </Button>
        </div>
        {/* Admin Mode Badge */}
        {isAdmin && (
          <Alert className="mb-6 bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription>{t("wiki.adminMode")}</AlertDescription>
          </Alert>
        )}

        {/* DocSign Banner */}
        {post.docsign_id && docSignData?.status === "completed" && (
          <div className="mb-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4 rounded-xl shadow-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                <CheckCircle className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="font-bold uppercase tracking-tight">
                  {t("wiki.approvedDoc")}
                </p>
                <p className="text-xs text-blue-100 italic">
                  {t("wiki.bodSigned")}
                </p>
              </div>
            </div>
            <Badge className="bg-white/20 hover:bg-white/30 text-white border-white/30 uppercase text-[10px] font-bold">
              {t("wiki.verifiedByDocsign")}
            </Badge>
          </div>
        )}

        {/* Important Alert */}
        {post.is_important && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>{t("wiki.important")}!</strong>{" "}
              {t("wiki.acknowledgePrompt")}
            </AlertDescription>
          </Alert>
        )}

        {/* Post Header - Clean & Minimal */}
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0">
            <div className="mb-8 md:mb-12 text-center md:text-left">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                <div className="flex-shrink-0 w-20 h-20 md:w-24 md:h-24 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center text-5xl md:text-6xl text-center">
                  {post.icon_emoji || "📄"}
                </div>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-4">
                    <Badge
                      className={`${CATEGORY_COLORS[post.category]} border-none px-3 py-1 text-xs uppercase tracking-wide font-semibold`}
                    >
                      {t("wiki.categories." + post.category)}
                    </Badge>
                    {post.is_featured && (
                      <Badge variant="secondary" className="text-xs">
                        ⭐ {t("common.featured")}
                      </Badge>
                    )}
                    {post.is_important && (
                      <Badge variant="destructive" className="text-xs">
                        ⚠️ {t("wiki.important")}
                      </Badge>
                    )}
                  </div>

                  <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-slate-900 mb-4 leading-tight tracking-tight text-left">
                    {post.title}
                  </h1>

                  {post.summary && (
                    <p className="text-lg text-gray-600 mb-6 leading-relaxed max-w-2xl mx-auto md:mx-0 text-left">
                      {post.summary}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-sm text-gray-500 font-medium border-t border-gray-100 pt-4 mt-4">
                    {post.author_name && (
                      <span className="flex items-center gap-1.5">
                        <User className="h-4 w-4 text-gray-400" />
                        {post.author_name}
                      </span>
                    )}
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      {formatDate(post.published_at || "")}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Eye className="h-4 w-4 text-gray-400" />
                      {post.view_count_public + post.view_count_internal}{" "}
                      {t("wiki.views")}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* PDF Viewer */}
            {post.pdf_url && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    {t("wiki.pdfDocument")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    className="aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden relative"
                    onContextMenu={
                      !isAdmin && !permissionsLoading
                        ? (e) => e.preventDefault()
                        : undefined
                    }
                    onCopy={
                      !isAdmin && !permissionsLoading
                        ? (e) => e.preventDefault()
                        : undefined
                    }
                    onCut={
                      !isAdmin && !permissionsLoading
                        ? (e) => e.preventDefault()
                        : undefined
                    }
                    onDragStart={
                      !isAdmin && !permissionsLoading
                        ? (e) => e.preventDefault()
                        : undefined
                    }
                    style={
                      !isAdmin && !permissionsLoading
                        ? {
                            userSelect: "none",
                            WebkitUserSelect: "none",
                            WebkitTouchCallout: "none",
                            WebkitPrintColorAdjust: "exact",
                          }
                        : undefined
                    }
                  >
                    {/* Watermark overlay - ONLY for non-admin users */}
                    {!isAdmin && !permissionsLoading && (
                      <div className="absolute inset-0 pointer-events-none z-10 opacity-5">
                        <div className="absolute inset-0 grid grid-cols-3 gap-4 p-8">
                          {Array.from({ length: 12 }).map((_, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-center"
                            >
                              <span className="text-4xl font-bold text-gray-900 rotate-[-45deg]">
                                KIÊN THÀNH TÍN
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {isMobileView() ? (
                      <div className="flex flex-col items-center w-full bg-gray-50 rounded-lg p-2 min-h-[300px]">
                        {pdfError ? (
                          <div className="text-red-500 py-10 text-center text-sm">
                            {pdfError}
                          </div>
                        ) : (
                          <>
                            <canvas
                              ref={canvasRef}
                              className="shadow-sm max-w-full rounded bg-white mb-4"
                            />

                            {/* Pagination Controls */}
                            {numPages > 1 && (
                              <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-full shadow-sm border border-gray-200 sticky bottom-4">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 rounded-full"
                                  onClick={() =>
                                    setPageNumber((prev) =>
                                      Math.max(1, prev - 1),
                                    )
                                  }
                                  disabled={pageNumber <= 1}
                                >
                                  <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <span className="text-sm font-medium whitespace-nowrap">
                                  {pageNumber} / {numPages}
                                </span>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 rounded-full"
                                  onClick={() =>
                                    setPageNumber((prev) =>
                                      Math.min(numPages, prev + 1),
                                    )
                                  }
                                  disabled={pageNumber >= numPages}
                                >
                                  <ChevronRight className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                            <p className="text-xs text-gray-400 mt-2">
                              {t("wiki.secureView")}
                            </p>
                          </>
                        )}
                      </div>
                    ) : (
                      <object
                        data={pdfPublicUrl || post.pdf_url}
                        type="application/pdf"
                        className="w-full h-full"
                        title={post.title}
                      >
                        <embed
                          src={pdfPublicUrl || post.pdf_url}
                          type="application/pdf"
                          className="w-full h-full"
                        />
                        <div className="flex items-center justify-center h-full">
                          <div className="text-center">
                            <p className="text-gray-600 mb-4">
                              {t("wiki.pdfEmbedError")}
                            </p>
                            {isAdmin && (
                              <Button
                                variant="outline"
                                onClick={() =>
                                  window.open(
                                    pdfPublicUrl || post.pdf_url,
                                    "_blank",
                                  )
                                }
                              >
                                {t("wiki.openPdfInNewTab")}
                              </Button>
                            )}
                          </div>
                        </div>
                      </object>
                    )}
                  </div>

                  {/* Action buttons - Admin vs Public */}
                  {isAdmin && !permissionsLoading ? (
                    <div className="flex gap-2 mt-3 justify-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          window.open(pdfPublicUrl || post.pdf_url, "_blank")
                        }
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        {t("wiki.openPdfInNewTab")}
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          const link = document.createElement("a");
                          link.href = pdfPublicUrl || post.pdf_url || "";
                          link.download = `${post.slug}.pdf`;
                          link.click();
                        }}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        {t("wiki.downloadPdf")}
                      </Button>
                    </div>
                  ) : !permissionsLoading ? (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <p className="text-center text-sm text-blue-800 font-medium">
                        {t("wiki.viewPdfOnline")}
                      </p>
                      <p className="text-center text-xs text-blue-700 mt-1">
                        {t("wiki.downloadOnlyForAdmin")}
                      </p>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            )}

            {/* Attachments */}
            {post.attachment_urls && post.attachment_urls.length > 0 && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    {t("wiki.attachments")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {post.attachment_urls.map((url, index) => {
                      const fileName =
                        url.split("/").pop() || `File ${index + 1}`;
                      const fileExt =
                        fileName.split(".").pop()?.toLowerCase() || "";
                      const isExcel = ["xlsx", "xls", "csv"].includes(fileExt);
                      const isWord = ["docx", "doc"].includes(fileExt);
                      const isImage = [
                        "jpg",
                        "jpeg",
                        "png",
                        "gif",
                        "webp",
                      ].includes(fileExt);

                      if (isAdmin) {
                        // Admin: Full download capability
                        return (
                          <a
                            key={index}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                              {isExcel && <span className="text-2xl">📊</span>}
                              {isWord && <span className="text-2xl">📝</span>}
                              {isImage && <span className="text-2xl">🖼️</span>}
                              {!isExcel && !isWord && !isImage && (
                                <FileText className="h-5 w-5 text-blue-600" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 truncate">
                                {fileName}
                              </p>
                              <p className="text-sm text-gray-500 uppercase">
                                {fileExt}
                              </p>
                            </div>
                            <Badge variant="outline" className="flex-shrink-0">
                              {t("common.download")}
                            </Badge>
                          </a>
                        );
                      } else {
                        // Public: Disabled, view-only
                        return (
                          <div
                            key={index}
                            className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50 opacity-50 cursor-not-allowed"
                            title={t("wiki.downloadUnavailableDesc")}
                          >
                            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                              {isExcel && <span className="text-2xl">📊</span>}
                              {isWord && <span className="text-2xl">📝</span>}
                              {isImage && <span className="text-2xl">🖼️</span>}
                              {!isExcel && !isWord && !isImage && (
                                <FileText className="h-5 w-5 text-blue-600" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-400 truncate line-through">
                                {fileName}
                              </p>
                              <p className="text-sm text-gray-400 uppercase">
                                {fileExt}
                              </p>
                            </div>
                            <Badge
                              variant="outline"
                              className="flex-shrink-0 opacity-50"
                            >
                              {t("common.unavailable")}
                            </Badge>
                          </div>
                        );
                      }
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Main Content */}
            <Card className="mb-6">
              <CardContent className="py-6 relative">
                {/* Watermark overlay - ONLY for non-admin users */}
                {!isAdmin && !permissionsLoading && (
                  <div className="absolute inset-0 pointer-events-none z-0 opacity-5 overflow-hidden">
                    <div className="absolute inset-0 grid grid-cols-2 gap-8 p-8">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-center"
                        >
                          <span className="text-3xl font-bold text-gray-900 rotate-[-45deg] whitespace-nowrap">
                            KIÊN THÀNH TÍN
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="relative z-10">
                  {renderContent(post.content)}
                </div>
              </CardContent>
            </Card>

            {/* Cover Image */}
            {post.cover_image_url && (
              <Card className="mb-6">
                <CardContent
                  className={`p-0 relative ${!isAdmin && !permissionsLoading ? "select-none" : ""}`}
                >
                  {/* Watermark overlay - ONLY for non-admin users */}
                  {!isAdmin && !permissionsLoading && (
                    <div className="absolute inset-0 pointer-events-none z-10 opacity-10">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-6xl font-bold text-white rotate-[-45deg]">
                          KIÊN THÀNH TÍN
                        </span>
                      </div>
                    </div>
                  )}
                  <img
                    src={post.cover_image_url}
                    alt={post.title}
                    className={`w-full h-auto rounded-lg ${!isAdmin && !permissionsLoading ? "pointer-events-none" : ""}`}
                    draggable={isAdmin && !permissionsLoading}
                    onContextMenu={
                      isAdmin && !permissionsLoading
                        ? undefined
                        : (e) => e.preventDefault()
                    }
                  />
                </CardContent>
              </Card>
            )}

            <Separator className="my-6" />

            {/* Acknowledgment Section with Signature */}
            {post.require_acknowledge && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-lg">
                    {t("wiki.confirmAcknowledge")}
                  </CardTitle>
                  <CardDescription>
                    {t("wiki.confirmAcknowledgeDesc")}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {!isAuthenticated && !hasAcknowledged && (
                    <Alert className="mb-4">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        {t("wiki.anonymousAckWarning")}
                        <Link
                          to="/auth"
                          state={{ from: { pathname: `/wiki/${slug}` } }}
                          className="ml-1 font-semibold underline"
                        >
                          {t("common.login")}
                        </Link>{" "}
                        {t("wiki.loginToLinkAccount")}
                      </AlertDescription>
                    </Alert>
                  )}
                  <SignaturePad
                    onSave={handleAcknowledge}
                    existingSignature={existingSignature}
                    disabled={
                      hasAcknowledged ||
                      acknowledging ||
                      (!isAuthenticated && (!clientIP || !deviceFingerprint))
                    }
                  />
                </CardContent>
              </Card>
            )}

            {/* Footer */}
            <div className="text-center text-sm text-gray-500 mt-8 pt-4 border-t">
              <p>
                {t("wiki.lastUpdated")} {formatDate(post.updated_at)}
              </p>
              {post.effective_date && (
                <p>
                  {t("wiki.effectiveFrom")} {formatDate(post.effective_date)}
                </p>
              )}
            </div>
          </div>

          {/* DocSign Signers Sidebar */}
          {post.docsign_id && docSignData && (
            <div className="w-full lg:w-72 shrink-0 space-y-6">
              <Card className="sticky top-24 border-blue-100 bg-blue-50/10">
                <CardHeader className="pb-3 border-b">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                    <PenTool className="h-4 w-4 text-blue-600" />
                    {t("wiki.approvalSignatures")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 px-3">
                  <div className="space-y-4">
                    {docSignData.signers?.map((s, idx) => (
                      <div key={s.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div
                            className={cn(
                              "w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold",
                              s.status === "signed"
                                ? "bg-green-500 border-green-500 text-white"
                                : "border-gray-200 text-gray-400",
                            )}
                          >
                            {s.status === "signed" ? (
                              <CheckCircle className="h-3 w-3" />
                            ) : (
                              idx + 1
                            )}
                          </div>
                          {idx < (docSignData.signers?.length || 0) - 1 && (
                            <div className="w-[2px] h-full bg-gray-100 my-1" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-gray-900 text-xs truncate uppercase tracking-tighter">
                            {s.signer_name}
                          </p>
                          <p className="text-[10px] text-gray-500 truncate">
                            {s.signer_role}
                          </p>
                          {s.signed_at && (
                            <p className="text-[9px] text-green-600 font-medium mt-0.5">
                              {t("wiki.signedAt")}{" "}
                              {new Date(s.signed_at).toLocaleDateString(
                                t("common.language") === "vi"
                                  ? "vi-VN"
                                  : "en-US",
                              )}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                    <div className="pt-2 mt-2 border-t text-[10px] text-gray-400 italic leading-relaxed">
                      {t("wiki.docsignLegalNotice")}
                    </div>
                    <Button
                      variant="outline"
                      className="w-full text-[10px] h-8 gap-2 border-dashed border-blue-200 text-blue-600 hover:bg-blue-50"
                    >
                      <Download className="h-3 w-3" />{" "}
                      {t("wiki.downloadCertificate")}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-amber-100 bg-amber-50/30">
                <CardContent className="p-4 flex gap-3 text-amber-800 text-[11px] leading-relaxed">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                  <div>
                    <strong>{t("common.note")}</strong>{" "}
                    {t("wiki.docsignWarning")}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes bounce-subtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .animate-bounce-subtle {
          animation: bounce-subtle 3s ease-in-out infinite;
        }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
