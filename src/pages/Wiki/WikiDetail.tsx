/**
 * 📄 Wiki Detail Page - Public Access
 * 
 * Display full wiki post with PDF viewer and rich content
 * - No authentication required
 * - Track view counts
 * - Display acknowledgment UI (authenticated users can acknowledge)
 */

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { wikiPortalService, WikiPost, WikiCategory } from '@/services/wikiPortalService';
import { wikiPostViewsService } from '@/services/wikiPostViewsService';
import { wikiNotificationReadService } from '@/services/wikiNotificationReadService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import {
  ArrowLeft,
  Calendar,
  Eye,
  User,
  Tag,
  FileText,
  CheckCircle,
  AlertCircle,
  Share2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PageLoading } from '@/components/ui/loading-states';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { sanitizeWikiContent } from '@/utils/htmlSanitizer';
import { detectDevice, getClientIP, generateDeviceFingerprint } from '@/utils/deviceDetection';
import { useWikiPermissions } from '@/hooks/useWikiPermissions';
import { SignaturePad } from '@/components/SignaturePad';

const CATEGORY_LABELS: Record<WikiCategory, string> = {
  policy: 'Chính sách',
  regulation: 'Quy định',
  announcement: 'Thông báo',
  guide: 'Hướng dẫn',
  benefit: 'Phúc lợi',
  handbook: 'Sổ tay',
  faq: 'Câu hỏi thường gặp',
  decision: 'Quyết định',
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
  decision: 'bg-orange-100 text-orange-800 border-orange-200',
  general: 'bg-gray-100 text-gray-800 border-gray-200'
};

export default function WikiDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAdmin, isLoading: permissionsLoading } = useWikiPermissions();

  const [post, setPost] = useState<WikiPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for PDF Viewer
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<any>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Initialize PDF Worker
  useEffect(() => {
    const initPdf = async () => {
      try {
        // Use dynamic import for worker to avoid build issues
        // @ts-ignore
        const { GlobalWorkerOptions } = await import('pdfjs-dist');
        // @ts-ignore
        GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
      } catch (e) {
        console.error('PDF Worker Init Error', e);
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
        const { getDocument } = await import('pdfjs-dist');
        const loadingTask = getDocument(url);
        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        setNumPages(pdf.numPages);
        setPageNumber(1);
        setPdfError(null);
      } catch (error) {
        console.error('Error loading PDF:', error);
        setPdfError('Không thể tải tài liệu. Vui lòng thử lại sau.');
      }
    };

    if (post) loadPdf();
  }, [post, pdfPublicUrl]);

  // Render Page
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    const renderPage = async () => {
      try {
        // Cancel previous render if existing
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const page = await pdfDoc.getPage(pageNumber);

        // Calculate scale to fit width
        const containerWidth = canvasRef.current?.parentElement?.clientWidth || window.innerWidth;
        const viewport = page.getViewport({ scale: 1 });
        const scale = (containerWidth - 32) / viewport.width; // -32 for padding
        const scaledViewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        if (canvas) {
          const context = canvas.getContext('2d');
          canvas.height = scaledViewport.height;
          canvas.width = scaledViewport.width;

          const renderContext = {
            canvasContext: context!,
            viewport: scaledViewport,
          };

          const renderTask = page.render(renderContext);
          renderTaskRef.current = renderTask;
          await renderTask.promise;
        }
      } catch (error: any) {
        if (error.name !== 'RenderingCancelledException') {
          console.error('Render error:', error);
        }
      }
    };

    renderPage();
  }, [pdfDoc, pageNumber]);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [acknowledging, setAcknowledging] = useState(false);
  const [deviceFingerprint, setDeviceFingerprint] = useState<string>('');
  const [clientIP, setClientIP] = useState<string | null>(null);
  const [pdfPublicUrl, setPdfPublicUrl] = useState<string | null>(null);
  const [existingSignature, setExistingSignature] = useState<string | undefined>(undefined);

  // Debug permissions
  useEffect(() => {
    console.log('🔐 Admin permissions:', { isAdmin, permissionsLoading });
  }, [isAdmin, permissionsLoading]);

  useEffect(() => {
    checkAuth();
    // Generate device fingerprint for anonymous tracking
    setDeviceFingerprint(generateDeviceFingerprint());
    // Get client IP (async)
    getClientIP().then(ip => setClientIP(ip));

    if (slug) {
      loadPost(slug);
    }
  }, [slug]);

  // Content protection - disable copy, screenshot, right-click (ONLY for non-admin users)
  useEffect(() => {
    // CRITICAL: Don't apply protection if still loading permissions
    // or if user is admin (full access)
    if (permissionsLoading || isAdmin) {
      return; // Skip protection while loading OR for admins
    }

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

    // Combined keyboard event handler for better performance
    const preventKeyboardActions = (e: KeyboardEvent) => {
      // Prevent Ctrl+P (Print)
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        toast({
          title: "Không được phép",
          description: "Chức năng in bị vô hiệu hóa",
          variant: "destructive"
        });
        return false;
      }

      // Prevent PrintScreen, Win+Shift+S, etc. (Screenshot)
      if (
        e.key === 'PrintScreen' ||
        (e.metaKey && e.shiftKey && e.key === 's') ||
        (e.metaKey && e.shiftKey && e.key === 'S')
      ) {
        e.preventDefault();
        toast({
          title: "Không được phép",
          description: "Không thể chụp màn hình nội dung này",
          variant: "destructive"
        });
      }
    };

    const preventDragDrop = (e: DragEvent) => {
      e.preventDefault();
    };

    // Add event listeners (optimized - single keydown listener)
    document.addEventListener('copy', preventCopy);
    document.addEventListener('cut', preventCopy);
    document.addEventListener('contextmenu', preventRightClick);
    document.addEventListener('keydown', preventKeyboardActions);
    window.addEventListener('beforeprint', (e) => {
      e.preventDefault();
      toast({
        title: "Không được phép",
        description: "Chức năng in bị vô hiệu hóa",
        variant: "destructive"
      });
      return false;
    });
    document.addEventListener('dragstart', preventDragDrop);

    // Cleanup event listeners
    return () => {
      document.removeEventListener('copy', preventCopy);
      document.removeEventListener('cut', preventCopy);
      document.removeEventListener('contextmenu', preventRightClick);
      document.removeEventListener('keydown', preventKeyboardActions);
      document.removeEventListener('dragstart', preventDragDrop);
    };
  }, [toast, isAdmin]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    setIsAuthenticated(!!session);
  };

  const loadPost = async (identifier: string) => {
    setLoading(true);
    setError(null);

    // Check if identifier is UUID (ID) or text (slug)
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);

    const result = isUUID
      ? await wikiPortalService.getPostById(identifier)
      : await wikiPortalService.getPostBySlug(identifier);

    if (result.success && result.data) {
      setPost(result.data);

      // Convert PDF path to public URL (only if it's a storage path, not already a full URL)
      if (result.data.pdf_url) {
        // Check if pdf_url is already a full URL
        if (result.data.pdf_url.startsWith('http://') || result.data.pdf_url.startsWith('https://')) {
          // Already a full URL, encode special characters properly
          const encodedUrl = result.data.pdf_url.split('/').map((part, index) =>
            index < 3 ? part : encodeURIComponent(decodeURIComponent(part))
          ).join('/');
          setPdfPublicUrl(encodedUrl);
          console.log('📄 PDF Public URL (direct):', result.data.pdf_url);
          console.log('📄 PDF Encoded URL:', encodedUrl);
        } else {
          // It's a storage path, convert to public URL
          const { data: urlData } = supabase.storage
            .from('company-documents')
            .getPublicUrl(result.data.pdf_url);

          if (urlData?.publicUrl) {
            setPdfPublicUrl(urlData.publicUrl);
            console.log('📄 PDF Public URL (converted):', urlData.publicUrl);
          } else {
            console.error('❌ Failed to get PDF public URL for:', result.data.pdf_url);
          }
        }
      }

      // Mark post as viewed (async, don't wait)
      wikiPostViewsService.markAsViewed(result.data.id);

      // AUTO: Mark notification as read when user opens the page
      if (deviceFingerprint) {
        wikiNotificationReadService.markAsRead(result.data.id, deviceFingerprint);

        // Broadcast to other tabs for real-time sync (with proper feature detection)
        if (typeof BroadcastChannel !== 'undefined') {
          try {
            const channel = new BroadcastChannel('wiki-notifications');
            channel.postMessage({ type: 'notification-update' });
            channel.close();
          } catch (error) {
            // Silently ignore BroadcastChannel errors (extension conflicts, etc.)
          }
        }
      }

      // Check if user has acknowledged and get signature (authenticated or anonymous)
      if (isAuthenticated || (clientIP && deviceFingerprint)) {
        const ackDetailsResult = await wikiPortalService.getAcknowledgmentDetails(
          result.data.id,
          !isAuthenticated && clientIP && deviceFingerprint
            ? { ip: clientIP, fingerprint: deviceFingerprint }
            : undefined
        );
        if (ackDetailsResult.success && ackDetailsResult.data) {
          setHasAcknowledged(true);
          setExistingSignature(ackDetailsResult.data.signature_data);
        }
      }
    } else {
      setError(result.error || 'Không tìm thấy tài liệu');
    }

    setLoading(false);
  };

  const handleAcknowledge = async (signatureData: string) => {
    if (!post) return;

    // For anonymous users, require IP and fingerprint
    if (!isAuthenticated && (!clientIP || !deviceFingerprint)) {
      toast({
        title: "Không thể xác nhận",
        description: "Đang tải thông tin thiết bị. Vui lòng thử lại sau giây lát.",
        variant: "destructive"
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
          deviceType: deviceInfo.deviceType
        }
        : clientIP ? { ip: clientIP, fingerprint: deviceFingerprint } : undefined,
      signatureData
    );

    if (result.success) {
      setHasAcknowledged(true);
      setExistingSignature(signatureData);
      toast({
        title: "Đã xác nhận",
        description: "Cảm ơn bạn đã xác nhận đã đọc tài liệu này",
      });
    } else {
      toast({
        title: "Lỗi",
        description: result.error || "Không thể xác nhận",
        variant: "destructive"
      });
    }

    setAcknowledging(false);
  };

  const handleShare = async () => {
    if (!post) return;

    // Use production domain for sharing
    const baseUrl = 'https://hrflow.kienthanhtin.com';
    const shareUrl = `${baseUrl}/wiki/${slug || post?.id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: post.summary || post.title,
          url: shareUrl
        });
      } catch (error) {
        // User cancelled share
      }
    } else {
      // Fallback: Copy to clipboard
      navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Đã sao chép",
        description: "Link đã được sao chép vào clipboard",
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // ... (keeping existing parse functions)

  // Helper to detect if we should use Google Docs Viewer (Mobile/Android)
  const isMobileView = () => {
    return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  };

  // ... (inside render)

  // ... (inside PDF section)
  {/* Watermark overlay - ONLY for non-admin users */ }
  {
    !isAdmin && !permissionsLoading && (
      <div className="absolute inset-0 pointer-events-none z-10 opacity-5">
        <div className="absolute inset-0 grid grid-cols-3 gap-4 p-8">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex items-center justify-center">
              <span className="text-4xl font-bold text-gray-900 rotate-[-45deg]">
                KIÊN THÀNH TÍN
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  {
    isMobileView() ? (
      <div className="flex flex-col items-center w-full bg-gray-50 rounded-lg p-2 min-h-[300px]">
        {pdfError ? (
          <div className="text-red-500 py-10 text-center text-sm">{pdfError}</div>
        ) : (
          <>
            <canvas ref={canvasRef} className="shadow-sm max-w-full rounded bg-white mb-4" />

            {/* Pagination Controls */}
            {numPages > 1 && (
              <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-full shadow-sm border border-gray-200 sticky bottom-4">
                <Button
                  variant="outline" size="icon" className="h-8 w-8 rounded-full"
                  onClick={() => setPageNumber(prev => Math.max(1, prev - 1))}
                  disabled={pageNumber <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-medium whitespace-nowrap">
                  {pageNumber} / {numPages}
                </span>
                <Button
                  variant="outline" size="icon" className="h-8 w-8 rounded-full"
                  onClick={() => setPageNumber(prev => Math.min(numPages, prev + 1))}
                  disabled={pageNumber >= numPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
            <p className="text-xs text-gray-400 mt-2">Chế độ xem bảo mật (Chống sao chép)</p>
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
            <p className="text-gray-600 mb-4">Không thể hiển thị PDF trong trình duyệt này</p>
            {isAdmin && (
              <Button
                variant="outline"
                onClick={() => window.open(pdfPublicUrl || post.pdf_url, '_blank')}
              >
                Mở PDF trong tab mới
              </Button>
            )}
          </div>
        </div>
      </object>
    )
  }
  const parseTipTapContent = (nodes: any[]): string => {
    return nodes.map((node: any) => {
      switch (node.type) {
        case 'paragraph':
          return `<p>${parseInlineContent(node.content)}</p>`;

        case 'heading':
          const level = node.attrs?.level || 1;
          return `<h${level}>${parseInlineContent(node.content)}</h${level}>`;

        case 'bulletList':
          return `<ul>${parseTipTapContent(node.content)}</ul>`;

        case 'orderedList':
          return `<ol>${parseTipTapContent(node.content)}</ol>`;

        case 'listItem':
          return `<li>${parseTipTapContent(node.content)}</li>`;

        case 'codeBlock':
          const code = parseInlineContent(node.content);
          return `<pre><code>${code}</code></pre>`;

        case 'blockquote':
          return `<blockquote>${parseTipTapContent(node.content)}</blockquote>`;

        case 'hardBreak':
          return '<br>';

        case 'horizontalRule':
          return '<hr>';

        case 'image':
          const src = node.attrs?.src || '';
          const alt = node.attrs?.alt || '';
          return `<img src="${src}" alt="${alt}" />`;

        default:
          return '';
      }
    }).join('');
  };

  // Parse inline content (text with marks)
  const parseInlineContent = (content: any[]): string => {
    if (!content || !Array.isArray(content)) return '';

    return content.map((node: any) => {
      if (node.type === 'text') {
        let text = node.text || '';

        // Apply marks (bold, italic, etc.)
        if (node.marks && Array.isArray(node.marks)) {
          node.marks.forEach((mark: any) => {
            switch (mark.type) {
              case 'bold':
                text = `<strong>${text}</strong>`;
                break;
              case 'italic':
                text = `<em>${text}</em>`;
                break;
              case 'code':
                text = `<code>${text}</code>`;
                break;
              case 'link':
                const href = mark.attrs?.href || '#';
                text = `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
                break;
              case 'strike':
                text = `<s>${text}</s>`;
                break;
              case 'underline':
                text = `<u>${text}</u>`;
                break;
            }
          });
        }

        return text;
      } else if (node.type === 'hardBreak') {
        return '<br>';
      }
      return '';
    }).join('');
  };

  const renderContent = (content: any) => {
    // Recursive function to unwrap nested HTML structures
    const unwrapContent = (data: any, depth = 0): string => {
      // Prevent infinite loops
      if (depth > 10) {
        console.error('Max unwrap depth exceeded:', data);
        return '';
      }

      // Case 1: Already a plain HTML string
      if (typeof data === 'string') {
        // Check if it's JSON-encoded
        if (data.trim().startsWith('{"html"') || data.trim().startsWith('{\"html\"')) {
          try {
            const parsed = JSON.parse(data);
            return unwrapContent(parsed, depth + 1);
          } catch {
            // Not valid JSON, return as-is
            return data;
          }
        }
        return data;
      }

      // Case 2: Object with html property
      if (data && typeof data === 'object' && data.html) {
        return unwrapContent(data.html, depth + 1);
      }

      // Case 3: TipTap/ProseMirror JSON format
      if (data?.type === 'doc' && data?.content) {
        return parseTipTapContent(data.content);
      }

      // Case 4: Block-based content (like Editor.js)
      if (data?.blocks) {
        return data.blocks.map((block: any) => {
          if (block.type === 'paragraph') {
            return `<p>${block.data.text}</p>`;
          } else if (block.type === 'header') {
            return `<h${block.data.level}>${block.data.text}</h${block.data.level}>`;
          } else if (block.type === 'list') {
            const tag = block.data.style === 'ordered' ? 'ol' : 'ul';
            const items = block.data.items.map((item: string) => `<li>${item}</li>`).join('');
            return `<${tag}>${items}</${tag}>`;
          }
          return '';
        }).join('');
      }

      // Case 5: Unknown object structure
      if (typeof data === 'object') {
        console.warn('Unknown content format:', data);
        return '';
      }

      return '';
    };

    // Get HTML content
    const htmlContent = unwrapContent(content);

    // Handle empty content
    if (!htmlContent || htmlContent.trim() === '') {
      return (
        <div className="text-center py-12 text-gray-500">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
          <p>Nội dung trống hoặc chưa được nhập.</p>
        </div>
      );
    }

    // Sanitize HTML to prevent XSS
    const sanitizedHtml = sanitizeWikiContent(htmlContent);

    return (
      <div
        className="prose prose-slate max-w-none prose-img:rounded-lg prose-img:shadow-lg prose-img:max-w-full prose-img:h-auto"
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        style={{
          /* Fix image display issues */
          '--tw-prose-img-margin-top': '1.5rem',
          '--tw-prose-img-margin-bottom': '1.5rem'
        } as any}
      />
    );
  };

  if (loading) {
    return <PageLoading message="Đang tải tài liệu..." />;
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="py-12 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Không tìm thấy tài liệu</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button onClick={() => navigate('/wiki')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Quay lại Wiki
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100 select-none [user-select:none] [-webkit-user-select:none] pb-20 md:pb-8">
      {/* Breadcrumb Navigation */}
      <div className="bg-gray-50 border-b">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center gap-2 text-sm">
            <button
              onClick={() => navigate('/wiki')}
              className="text-gray-600 hover:text-brand-red-600 transition"
            >
              Wiki
            </button>
            <span className="text-gray-400">›</span>
            <span className="text-gray-900 font-medium truncate">{post.title}</span>
          </div>
        </div>
      </div>

      {/* Header with Back Button */}
      <header className="bg-gradient-to-r from-brand-red-500 via-brand-red-600 to-brand-red-700 shadow-lg sticky top-0 z-10">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
          <button
            onClick={() => navigate('/wiki')}
            className="flex items-center gap-2 text-white hover:bg-white/20 rounded-lg px-3 sm:px-4 py-2 transition-all duration-200 mb-2 sm:mb-3 text-sm sm:text-base"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="font-medium">Quay lại danh sách Wiki</span>
          </button>
          <div className="flex items-center justify-between">

            {/* Mobile: Only show share button */}
            <div className="md:hidden w-full flex justify-end">
              <Button variant="outline" onClick={handleShare} size="sm">
                <Share2 className="h-4 w-4 mr-2" />
                Chia sẻ
              </Button>
            </div>

            {/* Desktop: Show share button */}
            <Button variant="outline" onClick={handleShare} className="hidden md:flex">
              <Share2 className="h-4 w-4 mr-2" />
              Chia sẻ
            </Button>
          </div>
        </div>
      </header>

      <main
        className="container mx-auto px-3 sm:px-4 py-6 sm:py-8 max-w-4xl"
        onCopy={!isAdmin && !permissionsLoading ? (e) => { e.preventDefault(); toast({ title: "⚠️ Không thể copy", description: "Nội dung được bảo vệ", variant: "destructive" }); } : undefined}
        onCut={!isAdmin && !permissionsLoading ? (e) => { e.preventDefault(); toast({ title: "⚠️ Không thể cut", description: "Nội dung được bảo vệ", variant: "destructive" }); } : undefined}
        onPaste={!isAdmin && !permissionsLoading ? (e) => { e.preventDefault(); } : undefined}
        onContextMenu={!isAdmin && !permissionsLoading ? (e) => { e.preventDefault(); toast({ title: "⚠️ Right-click bị vô hiệu hóa", description: "Nội dung được bảo vệ", variant: "destructive" }); } : undefined}
        onSelectStart={!isAdmin && !permissionsLoading ? (e) => { e.preventDefault(); } : undefined}
        onDragStart={!isAdmin && !permissionsLoading ? (e) => { e.preventDefault(); } : undefined}
        style={!isAdmin && !permissionsLoading ? { userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none' } : undefined}
      >
        {/* Admin Mode Badge */}
        {isAdmin && (
          <Alert className="mb-6 bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription>
              <strong>Chế độ Admin:</strong> Bạn có thể xem, sao chép và tải xuống tất cả nội dung
            </AlertDescription>
          </Alert>
        )}

        {/* Important Alert */}
        {post.is_important && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Tài liệu quan trọng!</strong> Vui lòng đọc kỹ và xác nhận đã đọc ở cuối trang.
            </AlertDescription>
          </Alert>
        )}

        {/* Post Header */}
        <Card className="mb-6">
          <CardHeader className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
              <div className="text-4xl sm:text-5xl self-center sm:self-start">{post.icon_emoji || '📄'}</div>
              <div className="flex-1 w-full">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge className={`${CATEGORY_COLORS[post.category]} border text-xs`} variant="outline">
                    {CATEGORY_LABELS[post.category]}
                  </Badge>
                  {post.is_featured && (
                    <Badge variant="secondary" className="text-xs">⭐ Nổi bật</Badge>
                  )}
                  {post.is_important && (
                    <Badge variant="destructive" className="text-xs">⚠️ Quan trọng</Badge>
                  )}
                </div>

                <CardTitle className="text-xl sm:text-2xl md:text-3xl mb-2 sm:mb-3 leading-tight">{post.title}</CardTitle>

                {post.summary && (
                  <CardDescription className="text-sm sm:text-base leading-relaxed whitespace-pre-line">{post.summary}</CardDescription>
                )}

                {/* Meta Info */}
                <div className="flex flex-wrap gap-3 sm:gap-4 mt-3 sm:mt-4 text-xs sm:text-sm text-gray-600">
                  {post.author_name && (
                    <span className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      {post.author_name}
                    </span>
                  )}
                  {post.published_at && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {formatDate(post.published_at)}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {post.view_count_public + post.view_count_internal} lượt xem
                  </span>
                </div>

                {/* Tags */}
                {post.tags && post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {post.tags.map(tag => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        <Tag className="h-3 w-3 mr-1" />
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* PDF Viewer */}
        {post.pdf_url && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Tài liệu PDF
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className="aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden relative"
                onContextMenu={!isAdmin && !permissionsLoading ? (e) => e.preventDefault() : undefined}
                onCopy={!isAdmin && !permissionsLoading ? (e) => e.preventDefault() : undefined}
                onCut={!isAdmin && !permissionsLoading ? (e) => e.preventDefault() : undefined}
                onDragStart={!isAdmin && !permissionsLoading ? (e) => e.preventDefault() : undefined}
                style={!isAdmin && !permissionsLoading ? {
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitPrintColorAdjust: 'exact'
                } : undefined}
              >
                {/* Watermark overlay - ONLY for non-admin users */}
                {!isAdmin && !permissionsLoading && (
                  <div className="absolute inset-0 pointer-events-none z-10 opacity-5">
                    <div className="absolute inset-0 grid grid-cols-3 gap-4 p-8">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div key={i} className="flex items-center justify-center">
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
                      <div className="text-red-500 py-10 text-center text-sm">{pdfError}</div>
                    ) : (
                      <>
                        <canvas ref={canvasRef} className="shadow-sm max-w-full rounded bg-white mb-4" />

                        {/* Pagination Controls */}
                        {numPages > 1 && (
                          <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-full shadow-sm border border-gray-200 sticky bottom-4">
                            <Button
                              variant="outline" size="icon" className="h-8 w-8 rounded-full"
                              onClick={() => setPageNumber(prev => Math.max(1, prev - 1))}
                              disabled={pageNumber <= 1}
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="text-sm font-medium whitespace-nowrap">
                              {pageNumber} / {numPages}
                            </span>
                            <Button
                              variant="outline" size="icon" className="h-8 w-8 rounded-full"
                              onClick={() => setPageNumber(prev => Math.min(numPages, prev + 1))}
                              disabled={pageNumber >= numPages}
                            >
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                        <p className="text-xs text-gray-400 mt-2">Chế độ xem bảo mật (Chống sao chép)</p>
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
                        <p className="text-gray-600 mb-4">Không thể hiển thị PDF trong trình duyệt này</p>
                        {isAdmin && (
                          <Button
                            variant="outline"
                            onClick={() => window.open(pdfPublicUrl || post.pdf_url, '_blank')}
                          >
                            Mở PDF trong tab mới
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
                    onClick={() => window.open(pdfPublicUrl || post.pdf_url, '_blank')}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Mở PDF trong tab mới
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = pdfPublicUrl || post.pdf_url;
                      link.download = `${post.slug}.pdf`;
                      link.click();
                    }}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Tải xuống PDF
                  </Button>
                </div>
              ) : !permissionsLoading ? (
                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-center text-sm text-blue-800 font-medium">
                    📖 Bạn có thể xem và đọc PDF trực tuyến
                  </p>
                  <p className="text-center text-xs text-blue-700 mt-1">
                    Chức năng tải xuống chỉ dành cho quản trị viên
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
                File đính kèm
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {post.attachment_urls.map((url, index) => {
                  const fileName = url.split('/').pop() || `File ${index + 1}`;
                  const fileExt = fileName.split('.').pop()?.toLowerCase() || '';
                  const isExcel = ['xlsx', 'xls', 'csv'].includes(fileExt);
                  const isWord = ['docx', 'doc'].includes(fileExt);
                  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExt);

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
                          {!isExcel && !isWord && !isImage && <FileText className="h-5 w-5 text-blue-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">{fileName}</p>
                          <p className="text-sm text-gray-500 uppercase">{fileExt}</p>
                        </div>
                        <Badge variant="outline" className="flex-shrink-0">Tải xuống</Badge>
                      </a>
                    );
                  } else {
                    // Public: Disabled, view-only
                    return (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50 opacity-50 cursor-not-allowed"
                        title="Download không khả dụng - Chỉ xem nội dung trên hệ thống"
                      >
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                          {isExcel && <span className="text-2xl">📊</span>}
                          {isWord && <span className="text-2xl">📝</span>}
                          {isImage && <span className="text-2xl">🖼️</span>}
                          {!isExcel && !isWord && !isImage && <FileText className="h-5 w-5 text-blue-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-400 truncate line-through">{fileName}</p>
                          <p className="text-sm text-gray-400 uppercase">{fileExt}</p>
                        </div>
                        <Badge variant="outline" className="flex-shrink-0 opacity-50">Không khả dụng</Badge>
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
                    <div key={i} className="flex items-center justify-center">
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
            <CardContent className={`p-0 relative ${!isAdmin && !permissionsLoading ? 'select-none' : ''}`}>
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
                className={`w-full h-auto rounded-lg ${!isAdmin && !permissionsLoading ? 'pointer-events-none' : ''}`}
                draggable={isAdmin && !permissionsLoading}
                onContextMenu={isAdmin && !permissionsLoading ? undefined : (e) => e.preventDefault()}
              />
            </CardContent>
          </Card>
        )}

        <Separator className="my-6" />

        {/* Acknowledgment Section with Signature */}
        {post.require_acknowledge && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Xác nhận đã đọc</CardTitle>
              <CardDescription>
                Tài liệu này yêu cầu xác nhận bằng chữ ký của bạn
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!isAuthenticated && !hasAcknowledged && (
                <Alert className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Bạn đang xác nhận ẩn danh. Chúng tôi sẽ lưu chữ ký cùng địa chỉ IP và thông tin thiết bị.
                    <Link
                      to="/auth"
                      state={{ from: { pathname: `/wiki/${slug}` } }}
                      className="ml-1 font-semibold underline"
                    >
                      Đăng nhập
                    </Link> nếu bạn muốn liên kết với tài khoản.
                  </AlertDescription>
                </Alert>
              )}
              <SignaturePad
                onSave={handleAcknowledge}
                existingSignature={existingSignature}
                disabled={hasAcknowledged || acknowledging || (!isAuthenticated && (!clientIP || !deviceFingerprint))}
              />
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center text-sm text-gray-500">
          <p>Cập nhật lần cuối: {formatDate(post.updated_at)}</p>
          {post.effective_date && (
            <p>Có hiệu lực từ: {formatDate(post.effective_date)}</p>
          )}
        </div>
      </main>
    </div>
  );
}
