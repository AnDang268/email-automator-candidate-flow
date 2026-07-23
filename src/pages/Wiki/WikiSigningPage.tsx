import { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  docSignService,
  DocSignDocument,
  DocSignSigner,
} from "@/services/docSignService";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { PageLoading } from "@/components/ui/loading-states";
import {
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  PenTool,
  Download,
  Printer,
  Paperclip,
  FileText,
  MousePointer2,
  Type,
  Check,
  RotateCcw,
  Info,
  Copy,
  Plus,
  Minus,
} from "lucide-react";
import SignatureCanvas from "react-signature-canvas";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import DOMPurify from "dompurify";
import { configService } from "@/services/configService";
import { supabase } from "@/integrations/supabase/client";

export default function WikiSigningPage() {
  const { documentId } = useParams<{ documentId: string }>();
  const [searchParams] = useSearchParams();
  const signerId = searchParams.get("signerId");
  const [zoom, setZoom] = useState(0.85); // Default zoom for signer view
  const [pdfPages, setPdfPages] = useState<string[]>([]);
  const [renderingPdf, setRenderingPdf] = useState(false);
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [docData, setDocData] = useState<DocSignDocument | null>(null);
  const [signer, setSigner] = useState<DocSignSigner | null>(null);
  const [copied, setCopied] = useState(false);
  const [nextSignerLink, setNextSignerLink] = useState<string | null>(null);
  const [nextSignerName, setNextSignerName] = useState<string | null>(null);
  const [isSigned, setIsSigned] = useState(false);

  // New Enhanced States
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hasScrolledToEnd, setHasScrolledToEnd] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<
    "draw" | "type" | "upload" | "confirm"
  >("draw");
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [isConfirmingSignature, setIsConfirmingSignature] = useState(false);

  const updateConfig = (newConfig: any) => {
    if (!docData) return;
    const updated = { ...docData.signing_config, ...newConfig };
    setDocData({ ...docData, signing_config: updated });
  };

  const sigCanvas = useRef<SignatureCanvas | null>(null);
  const docContainerRef = useRef<HTMLDivElement>(null);

  const [companyInfo, setCompanyInfo] = useState({
    name: "CÔNG TY TNHH KIÊN THÀNH TÍN",
    subName: "Silent Rotation - Super Solution",
    logoUrl: "/logo-ktt-do.png",
  });

  useEffect(() => {
    const loadCompanyConfig = async () => {
      try {
        const [info] = await Promise.all([configService.getCompanyInfo()]);

        let logo = "/logo-ktt.png";
        const { data: company } = await supabase
          .from("company_info")
          .select("company_logo_url")
          .eq("code", "KTT")
          .maybeSingle();
        if (company?.company_logo_url) {
          logo = company.company_logo_url;
        }

        setCompanyInfo({
          name: info.name,
          subName: "Silent Rotation - Super Solution",
          logoUrl: logo,
        });
      } catch (err) {
        console.error("Error loading company info:", err);
      }
    };
    loadCompanyConfig();
  }, []);

  const isContract =
    docData?.category === "contract" || docData?.category === "hd";
  const requireScroll =
    isContract || (docData as any)?.signing_config?.require_scroll;
  // is_raw_html: check top-level column (after migration) AND signing_config JSONB fallback
  const isRawHtml =
    docData?.is_raw_html ||
    (docData as any)?.signing_config?.is_raw_html ||
    false;
  const isLandscape =
    (docData?.signing_config as any)?.orientation === "landscape";
  const paperSize = (docData?.signing_config as any)?.papersize || "A4";
  const isA3 = paperSize === "A3";
  const isA2 = paperSize === "A2";

  // Handle Copy Link
  const handleCopyLink = (link: string) => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast({ title: "Đã copy link ký cho người tiếp theo!" });
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    if (documentId) {
      loadData();
    }
  }, [documentId]);

  // Set document title for PDF filename encoding fix
  useEffect(() => {
    if (docData?.title) {
      document.title = docData.title;
    }
  }, [docData?.title]);

  const loadData = async () => {
    setLoading(true);
    try {
      const docResult = await docSignService.getDocumentById(documentId!);
      if (docResult.success && docResult.data) {
        setDocData(docResult.data);

        // Handle PDF Rendering
        if (docResult.data.is_pdf_doc && docResult.data.pdf_url) {
          renderPdfToImages(docResult.data.pdf_url);
        }

        // Find current signer if signerId provided
        if (signerId) {
          const currentSigner = docResult.data.signers?.find(
            (s) => s.id === signerId,
          );
          if (currentSigner) {
            setSigner(currentSigner);
            setIsSigned(!!currentSigner.signed_at);

            const allSigned =
              docResult.data.signers?.every((s) => s.signed_at) || false;
            if (!allSigned && currentSigner.signed_at) {
              // If current signer has signed and not all have signed
              // Find next signer
              const nextSigner = docResult.data.signers?.find(
                (s) => s.signer_order === (currentSigner.signer_order || 0) + 1,
              );
              if (nextSigner) {
                setNextSignerName(nextSigner.signer_name);
                const baseUrl = window.location.origin;
                setNextSignerLink(
                  `${baseUrl}/wiki/sign/${docResult.data.id}?signerId=${nextSigner.id}&token=${nextSigner.token}`,
                );
              }
            }
          }
        }
      } else {
        toast({
          title: "Lỗi",
          description: "Không tìm thấy văn bản hoặc token không hợp lệ",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const renderPdfToImages = async (url: string) => {
    setRenderingPdf(true);
    try {
      const pdfjs = await import("pdfjs-dist");

      // Use modern ESM worker pattern for Vite compatibility
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.mjs",
        import.meta.url,
      ).toString();

      const loadingTask = pdfjs.getDocument({
        url,
        withCredentials: false,
        isEvalSupported: true,
      });
      const pdf = await loadingTask.promise;
      const pages: string[] = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await (page as any).render({
          canvasContext: context!,
          viewport: viewport,
        }).promise;

        pages.push(canvas.toDataURL("image/png"));
      }
      setPdfPages(pages);
    } catch (err) {
      console.error("PDF Render error:", err);
      toast({
        title: "Lỗi hiển thị",
        description:
          "Không thể nạp nội dung PDF. Đang thử lại hoặc vui lòng tải trực tiếp.",
        variant: "destructive",
      });
    } finally {
      setRenderingPdf(false);
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const progress =
      (target.scrollTop / (target.scrollHeight - target.clientHeight)) * 100;
    setScrollProgress(Math.min(100, Math.round(progress)));

    if (progress > 90) {
      setHasScrolledToEnd(true);
    }
  };

  const clearCanvas = () => {
    sigCanvas.current?.clear();
    setSignatureData(null);
  };

  const handleSign = async () => {
    if (!documentId || !signerId || isSigned) return;

    // Validate signature based on method
    let finalSignature = "";
    if (signatureMethod === "draw") {
      // Use the already captured signatureData state, or capture now if possible
      finalSignature = signatureData?.startsWith("data:image")
        ? signatureData
        : sigCanvas.current?.getTrimmedCanvas().toDataURL("image/png") || "";

      if (!finalSignature || finalSignature === "has-signature") {
        toast({
          title: "Lỗi",
          description: "Vui lòng vẽ chữ ký của bạn",
          variant: "destructive",
        });
        return;
      }
    } else if (signatureMethod === "type") {
      if (!typedName.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập tên của bạn",
          variant: "destructive",
        });
        return;
      }
      finalSignature = `type:${typedName}`;
    } else {
      finalSignature = `confirmed:${Date.now()}`;
    }

    if (!consentGiven) {
      toast({
        title: "Lỗi",
        description: "Bạn phải đồng ý với các điều khoản trước khi ký",
        variant: "destructive",
      });
      return;
    }

    if (requireScroll && !hasScrolledToEnd) {
      toast({
        title: "Lỗi",
        description: "Vui lòng cuộn xem hết tài liệu trước khi ký",
        variant: "destructive",
      });
      return;
    }

    setSigning(true);
    try {
      const result = await docSignService.signDocument(documentId, signerId, {
        method: signatureMethod,
        signature: finalSignature,
        consent: consentGiven,
      });

      if (result.success) {
        toast({
          title: "Đã ký thành công",
          description: "Cảm ơn bạn đã phê duyệt văn bản này",
        });
        setIsSigned(true);
        loadData(); // Refresh UI
      } else {
        toast({
          title: "Lỗi",
          description: result.error,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi thực hiện ký",
        variant: "destructive",
      });
    } finally {
      setSigning(false);
    }
  };

  const renderSigningDate = () => {
    if (!(docData?.signing_config as any)?.show_signing_date) return null;

    const now = docData?.completed_at
      ? new Date(docData.completed_at)
      : new Date();
    const day = now.getDate();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const location =
      (docData?.signing_config as any)?.signing_location || "TP. Hồ Chí Minh";

    return (
      <div className="text-right my-2 font-serif italic text-[12pt] text-slate-700">
        {location}, ngày {day} tháng {month} năm {year}
      </div>
    );
  };

  const renderSignatureBlock = () => (
    <div
      className={cn(
        "grid gap-x-8 gap-y-4",
        (docData?.signers?.length || 0) > 1 ? "grid-cols-2" : "grid-cols-1",
      )}
      style={{ width: "100%" }}
    >
      {docData?.signers
        ?.sort((a, b: any) => (a.signer_order || 0) - (b.signer_order || 0))
        .map((s: any, idx: number) => {
          const isCurrentSigner = s.id === signerId;
          return (
            <div
              key={idx}
              className="flex flex-col items-center text-center page-break-inside-avoid"
            >
              <p className="text-[11pt] font-bold text-slate-800 uppercase mb-1 min-h-[20px]">
                {s.signer_role || "PHÊ DUYỆT"}
              </p>

              <div className="w-full min-h-[80px] flex flex-col items-center justify-center relative py-1">
                {s.signed_at ? (
                  <div className="flex flex-col items-center justify-center min-h-[60px] relative">
                    {/* Priority: Drawn Image (data:image or signature_url) > Typed Text */}
                    {s.signature_data?.startsWith("data:image") ||
                    s.signature_url ? (
                      <img
                        src={s.signature_url || s.signature_data}
                        className="h-14 w-auto object-contain mix-blend-multiply"
                        alt="Signature"
                        style={{ maxHeight: "80px", maxWidth: "200px" }}
                      />
                    ) : (
                      <div
                        style={{
                          fontFamily: '"Great Vibes", cursive',
                          fontSize: "20pt",
                          color: "#1e40af",
                          lineHeight: 1,
                        }}
                        className="pt-2"
                      >
                        {s.signature_data?.startsWith("type:")
                          ? s.signature_data.split("type:")[1]
                          : s.signer_name || s.name}
                      </div>
                    )}
                    <div className="text-[7pt] text-green-600 font-bold mt-2 opacity-70 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      ĐÃ KÝ DIGITAL{" "}
                      {new Date(s.signed_at).toLocaleDateString("vi-VN")}
                    </div>
                  </div>
                ) : (
                  <div className="w-4/5 h-16 border-b border-dashed flex items-center justify-center">
                    <span
                      className={cn(
                        "text-[9pt] uppercase font-bold tracking-widest",
                        isCurrentSigner ? "text-indigo-400" : "text-slate-200",
                      )}
                    >
                      (Chờ ký duyệt)
                    </span>
                  </div>
                )}
              </div>
              <p
                style={{
                  fontSize: "11pt",
                  fontWeight: "bold",
                  margin: "6px 0 0 0",
                  color: "#111",
                }}
              >
                {s.signer_name}
              </p>
            </div>
          );
        })}
    </div>
  );

  if (loading) return <PageLoading message="Đang tải văn bản trình ký..." />;
  if (!docData)
    return (
      <div className="p-20 text-center text-red-500 font-bold">
        Văn bản không tồn tại
      </div>
    );

  return (
    <div
      id="signing-root-container"
      className="min-h-screen bg-slate-100 flex flex-col"
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap"
        rel="stylesheet"
      />
      <style>{`
        @media print {
          /* Page setup - Dynamic orientation */
            /* --- Improved Print Scaling & Orientation --- */
            @page {
              size: ${
                isA2
                  ? isLandscape
                    ? "594mm 420mm"
                    : "420mm 594mm"
                  : isA3
                    ? isLandscape
                      ? "420mm 297mm"
                      : "297mm 420mm"
                    : isLandscape
                      ? "297mm 210mm"
                      : "210mm 297mm"
              };
              margin: 15mm;
            }
            
            @media print {
              body, html { margin: 0; padding: 0; }
              .print-hidden, .zoom-controls, .metadata-alert, .action-bar, .mobile-view-only { display: none !important; }
              
              /* Hide HTML content if this is a PDF document during print */
              ${docData.is_pdf_doc ? ".doc-preview-content { display: none !important; }" : ""}
              
              .print-container {
                width: 100% !important;
                margin: 0 !important;
                padding: ${docData.is_pdf_doc ? "0" : "15mm"} !important;
                box-shadow: none !important;
                transform: scale(1) !important;
                display: block !important;
                min-height: auto !important;
              }
            }
          @page:first {
            margin-top: 10mm; /* Reduced top margin for the first page to fit the main header */
          }

          html, body { 
            background: white !important; 
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            overflow: visible !important;
            visibility: visible !important;
            counter-reset: page-counter;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Ensure ALL parents don't interfere with print layout */
          #root, .app-layout, main, .flex-1 {
            display: block !important;
            padding: 0 !important;
            margin: 0 !important;
            height: auto !important;
            overflow: visible !important;
            position: static !important;
          }

          /* IT Papersize Fix - Specific column narrowing for wide tables */
          .doc-preview-content table th[id*="C2"], .doc-preview-content table td:nth-child(3) { width: 220px !important; max-width: 220px !important; min-width: 220px !important; }
          .doc-preview-content table th[id*="Ghi chú"], .doc-preview-content table td:last-child { min-width: 350px !important; }
          .doc-preview-content table { table-layout: auto !important; width: auto !important; min-width: 100% !important; border-collapse: collapse !important; }
          .doc-preview-content table td { word-wrap: break-word !important; white-space: normal !important; }

          /* General styling to avoid cutting text and showing borders */
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          table, th, td { border-color: #000 !important; }
          
          .doc-preview-content table { border-collapse: collapse !important; border-spacing: 0 !important; }
          .doc-preview-content table td, .doc-preview-content table th { border: 1px solid #000 !important; }

          /* Hide UI chrome */
          .print-hidden,
          nav, header, footer,
          [class*="sidebar"],
          [class*="sign-panel"],
          [class*="right-panel"],
          .zoom-controls,
          .metadata-alert {
            display: none !important;
          }

          /* Main Container Setup */
          #signing-root-container {
            background: white !important;
            display: block !important;
            min-height: auto !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          /* The Document Page */
          .print-container {
            display: block !important;
            visibility: visible !important;
            position: static !important;
            width: 100% !important;
            min-height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            background: white !important;
            transform: none !important;
            box-sizing: border-box !important;
          }
          .print-container * { visibility: visible !important; }
          .pdf-page-image { width: 100% !important; display: block !important; }
          /* Only break after if it's NOT the last page and NOT followed by signatures */
          .pdf-page-image:not(:last-child) { page-break-after: auto; }

          /* Fixed Repeating Header for Page 2+ */
          .print-header-repeat {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            height: 25mm;
            display: none; /* Only show in print */
            visibility: visible !important;
            z-index: 1000;
          }
          
          /* Hide fixed header on Page 1 to avoid overlap with static header */
          @page :first {
            .print-header-repeat { display: none !important; }
          }
          
          /* Auto Footer numbering - fixed position for all pages */
          .print-footer {
            position: fixed;
            bottom: -15mm; /* Relative to page margin bottom */
            left: 0;
            right: 0;
            display: flex !important;
            justify-content: space-between;
            align-items: center;
            font-size: 8pt;
            color: #94a3b8;
            border-top: 0.1px solid #eee;
            padding: 2mm 0;
            z-index: 9999;
          }
          
          .page-number-counter::after {
            counter-increment: page-counter;
            content: "Trang " counter(page-counter);
          }
          
          /* Flow Control and Avoid White Pages */
          p, tr, li, h1, h2, h3 { 
            page-break-inside: avoid; 
          }
          .print-static-footer { display: none !important; }
          
          /* Avoid extra empty pages at the end */
          .print-container:last-child {
            page-break-after: avoid !important;
          }

          /* Hide spreadsheet headers in print */
          .doc-preview-content .ritz .waffle tr:first-child, 
          .doc-preview-content .ritz .waffle td:first-child,
          .doc-preview-content .ritz .waffle th:first-child { display: none !important; }
          .doc-preview-content table tr:first-child td[class*="column-header"],
          .doc-preview-content table td[class*="row-header"] { display: none !important; }

          .doc-preview-content .t-plus-header, .doc-preview-content .t-column-header, .doc-preview-content .t-row-header { display: none !important; }

          ${
            (docData.signing_config as any)?.hide_excel_headers
              ? `
            .doc-preview-content table > tbody > tr:first-child,
            .doc-preview-content table > tr:first-child { display: none !important; }
            .doc-preview-content table td:first-child,
            .doc-preview-content table th:first-child { display: none !important; }
          `
              : ""
          }
        }
        
        /* On-screen view fixes */
        .doc-preview-content table { 
          border-collapse: collapse !important; 
          border-spacing: 0 !important;
          width: auto !important;
          min-width: 100% !important;
          table-layout: auto !important;
        }
        .doc-preview-content table td, .doc-preview-content table th { 
          border: 1px solid #000 !important; 
        }
        
        .doc-preview-content .ritz .waffle tr:first-child, 
        .doc-preview-content .ritz .waffle td:first-child,
        .doc-preview-content .ritz .waffle th:first-child { display: none !important; }
        .doc-preview-content table tr:first-child td[class*="column-header"],
        .doc-preview-content table td[class*="row-header"] { display: none !important; }
        .doc-preview-content .t-plus-header, .doc-preview-content .t-column-header, .doc-preview-content .t-row-header { display: none !important; }

        ${
          (docData.signing_config as any)?.hide_excel_headers
            ? `
          .doc-preview-content table > tbody > tr:first-child,
          .doc-preview-content table > tr:first-child { display: none !important; }
          .doc-preview-content table td:first-child,
          .doc-preview-content table th:first-child { display: none !important; }
        `
            : ""
        }
      `}</style>

      {/* Repeating Print Header (Visible only on Page 2+) */}
      {docData.signing_config?.show_header !== false && (
        <div className="hidden print:block print-header-repeat">
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              marginBottom: "15px",
              tableLayout: "fixed",
            }}
          >
            <tbody>
              <tr>
                <td
                  style={{
                    border: "1pt solid #111",
                    width: "21%",
                    textAlign: "center",
                    padding: "8px",
                  }}
                >
                  <img
                    src={companyInfo.logoUrl}
                    style={{ maxHeight: "45px", width: "auto" }}
                    alt="Logo"
                  />
                </td>
                <td
                  style={{
                    border: "1pt solid #111",
                    width: "30%",
                    padding: "8px",
                    verticalAlign: "middle",
                  }}
                >
                  <div style={{ fontSize: "9pt", fontWeight: "bold" }}>
                    {companyInfo.name}
                  </div>
                </td>
                <td
                  style={{
                    border: "1pt solid #111",
                    width: "49%",
                    padding: "0",
                  }}
                >
                  <div
                    style={{
                      padding: "4px 8px",
                      fontSize: "8pt",
                      borderBottom: "0.1pt solid #111",
                      textAlign: "center",
                    }}
                  >
                    {docData.title}
                  </div>
                  <div
                    style={{
                      padding: "4px 8px",
                      fontSize: "8pt",
                      textAlign: "center",
                    }}
                  >
                    Số: {docData.doc_number} — Trang{" "}
                    <span className="page-number-counter"></span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-50 shadow-sm px-6 py-2 flex items-center justify-between print-hidden">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
            DS
          </div>
          <div>
            <h1 className="font-bold text-gray-900 leading-tight text-sm">
              DocSign Engine v2.0
            </h1>
            <p className="text-[9px] text-gray-400 uppercase tracking-widest flex items-center gap-1">
              <ShieldCheck className="w-2.5 h-2.5 text-green-600" />{" "}
              Professional E-Signature
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Layout Controls - Added per User Request */}
          <div className="hidden lg:flex items-center bg-slate-100/80 backdrop-blur-sm rounded-xl p-1 gap-1 mr-4 border border-slate-200">
            <div className="flex items-center gap-0.5 px-2 mr-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Layout
              </span>
            </div>
            <Button
              variant={
                docData.signing_config?.orientation === "portrait"
                  ? "secondary"
                  : "ghost"
              }
              size="sm"
              className={cn(
                "h-7 text-[10px] font-bold px-3 rounded-lg",
                docData.signing_config?.orientation === "portrait"
                  ? "bg-white shadow-sm"
                  : "",
              )}
              onClick={() => updateConfig({ orientation: "portrait" })}
            >
              DỌC
            </Button>
            <Button
              variant={
                docData.signing_config?.orientation === "landscape"
                  ? "secondary"
                  : "ghost"
              }
              size="sm"
              className={cn(
                "h-7 text-[10px] font-bold px-3 rounded-lg",
                docData.signing_config?.orientation === "landscape"
                  ? "bg-white shadow-sm"
                  : "",
              )}
              onClick={() => updateConfig({ orientation: "landscape" })}
            >
              NGANG
            </Button>
            <div className="w-[1px] h-4 bg-slate-200 mx-1" />
            <Button
              variant={
                (docData.signing_config as any)?.papersize === "A4" ||
                !(docData.signing_config as any)?.papersize
                  ? "secondary"
                  : "ghost"
              }
              size="sm"
              className={cn(
                "h-7 text-[10px] font-bold px-3 rounded-lg",
                (docData.signing_config as any)?.papersize === "A4" ||
                  !(docData.signing_config as any)?.papersize
                  ? "bg-white shadow-sm"
                  : "",
              )}
              onClick={() => updateConfig({ papersize: "A4" })}
            >
              A4
            </Button>
            <Button
              variant={
                (docData.signing_config as any)?.papersize === "A3"
                  ? "default"
                  : "outline"
              }
              size="sm"
              className={cn(
                "h-8 px-4 rounded-lg text-xs font-bold transition-all",
                (docData.signing_config as any)?.papersize === "A3"
                  ? "bg-indigo-600 shadow-sm"
                  : "hover:bg-slate-50",
              )}
              onClick={() => updateConfig({ papersize: "A3" })}
            >
              A3
            </Button>
            <Button
              variant={
                (docData.signing_config as any)?.papersize === "A2"
                  ? "default"
                  : "outline"
              }
              size="sm"
              className={cn(
                "h-8 px-4 rounded-lg text-xs font-bold transition-all",
                (docData.signing_config as any)?.papersize === "A2"
                  ? "bg-indigo-600 shadow-sm"
                  : "hover:bg-slate-50",
              )}
              onClick={() => updateConfig({ papersize: "A2" })}
            >
              A2
            </Button>
          </div>

          <div className="hidden md:flex flex-col items-end mr-4">
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-tight">
              Tiến độ xem
            </span>
            <Progress
              value={scrollProgress}
              className="w-32 h-1.5 mt-1 bg-slate-100"
            />
          </div>
          <Button
            variant="default"
            size="sm"
            className="h-10 bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-100 px-6 rounded-xl gap-2 transition-all active:scale-95"
            onClick={() => window.print()}
          >
            <Printer className="w-4 h-4" /> IN TRÌNH KÝ
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Document View */}
        <div
          ref={docContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-auto flex flex-col items-center pt-8 sm:pt-16 pb-20 relative group/zoom"
        >
          {/* Zoom Controls */}
          <div className="absolute top-6 right-6 z-10 flex flex-col gap-2 print-hidden zoom-controls">
            <div className="bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl p-1.5 shadow-xl flex flex-col gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8"
                onClick={() => setZoom((z) => Math.min(z + 0.1, 2))}
                title="Zoom In"
              >
                <Plus className="w-4 h-4" />
              </Button>
              <div className="h-4 flex items-center justify-center text-[10px] font-bold text-gray-400">
                {Math.round(zoom * 100)}%
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8"
                onClick={() => setZoom((z) => Math.max(z - 0.1, 0.3))}
                title="Zoom Out"
              >
                <Minus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Document Metadata Alert for Expired */}
          {docData.status === "expired" && (
            <div
              className="w-full mb-6 bg-red-50 border border-red-100 rounded-lg p-4 flex items-center gap-3 text-red-700 print-hidden metadata-alert mx-auto"
              style={{
                maxWidth: isRawHtml
                  ? "100%"
                  : isA2
                    ? isLandscape
                      ? "594mm"
                      : "420mm"
                    : isA3
                      ? isLandscape
                        ? "420mm"
                        : "297mm"
                      : isLandscape
                        ? "297mm"
                        : "210mm",
              }}
            >
              <AlertCircle className="w-6 h-6 shrink-0" />
              <div className="text-sm">
                <p className="font-bold">Đã hết hạn ký!</p>
                <p className="text-xs opacity-80">
                  Văn bản này đã quá thời hạn phê duyệt (
                  {new Date(docData.expiry_date!).toLocaleDateString("vi-VN")})
                </p>
              </div>
            </div>
          )}

          {/* Paper Container (A4 or PDF Responsive) */}
          <div
            className="bg-white shadow-2xl origin-top mb-10 transition-all duration-300 relative flex flex-col print-container"
            style={{
              width: isRawHtml
                ? "100%"
                : isA2
                  ? isLandscape
                    ? "594mm"
                    : "420mm"
                  : isA3
                    ? isLandscape
                      ? "420mm"
                      : "297mm"
                    : isLandscape
                      ? "297mm"
                      : "210mm",
              maxWidth: "100%",
              minHeight:
                isRawHtml || docData.is_pdf_doc
                  ? "auto"
                  : isA2
                    ? isLandscape
                      ? "420mm"
                      : "594mm"
                    : isA3
                      ? isLandscape
                        ? "297mm"
                        : "420mm"
                      : isLandscape
                        ? "210mm"
                        : "297mm",
              padding: isRawHtml || docData.is_pdf_doc ? "0" : "25mm 20mm",
              transform: `scale(${zoom})`,
              boxSizing: "border-box",
            }}
          >
            {!docData.is_pdf_doc ? (
              <>
                {/* HEADER TABLE - driven by config */}
                {docData.signing_config?.show_header !== false && (
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      marginBottom: "15px",
                      marginTop: "-10px",
                      tableLayout: "fixed",
                    }}
                  >
                    <tbody>
                      <tr>
                        <td
                          style={{
                            border: "1pt solid #111",
                            width: "21%",
                            textAlign: "center",
                            padding: "8px",
                          }}
                        >
                          <img
                            src={companyInfo.logoUrl}
                            style={{
                              maxHeight: "55px",
                              width: "auto",
                              margin: "0 auto",
                              objectFit: "contain",
                            }}
                            alt="Logo"
                          />
                        </td>
                        <td
                          style={{
                            border: "1pt solid #111",
                            width: "30%",
                            padding: "8px",
                            verticalAlign: "middle",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "11pt",
                              fontWeight: "bold",
                              textTransform: "uppercase",
                              marginBottom: "2px",
                              lineHeight: "1.2",
                              textAlign: "left",
                            }}
                          >
                            {companyInfo.name}
                          </div>
                          <div
                            style={{
                              fontSize: "9pt",
                              color: "#555",
                              fontStyle: "italic",
                              opacity: 0.8,
                              textAlign: "left",
                            }}
                          >
                            {companyInfo.subName}
                          </div>
                        </td>
                        <td
                          style={{
                            border: "1pt solid #111",
                            width: "49%",
                            padding: "0",
                          }}
                        >
                          <table
                            style={{
                              width: "100%",
                              borderCollapse: "collapse",
                            }}
                          >
                            <tbody>
                              <tr>
                                <td
                                  style={{
                                    borderBottom: "1pt solid #111",
                                    padding: "5px 8px",
                                    width: "40%",
                                    fontSize: "9pt",
                                    fontWeight: "bold",
                                    backgroundColor: "#f9fafb",
                                  }}
                                >
                                  SỐ HIỆU / DOC NO.
                                </td>
                                <td
                                  style={{
                                    borderBottom: "1pt solid #111",
                                    padding: "5px 8px",
                                    fontSize: "10pt",
                                  }}
                                >
                                  {docData.doc_number ||
                                    documentId?.substring(0, 8).toUpperCase()}
                                </td>
                              </tr>
                              <tr>
                                <td
                                  style={{
                                    borderBottom: "1pt solid #111",
                                    padding: "5px 8px",
                                    fontSize: "9pt",
                                    fontWeight: "bold",
                                    backgroundColor: "#f9fafb",
                                  }}
                                >
                                  NGÀY KÝ / DATE
                                </td>
                                <td
                                  style={{
                                    borderBottom: "1pt solid #111",
                                    padding: "5px 8px",
                                    fontSize: "10pt",
                                  }}
                                >
                                  {docData.completed_at
                                    ? new Date(
                                        docData.completed_at,
                                      ).toLocaleDateString("vi-VN")
                                    : new Date(
                                        docData.created_at,
                                      ).toLocaleDateString("vi-VN")}
                                </td>
                              </tr>
                              <tr>
                                <td
                                  style={{
                                    padding: "5px 8px",
                                    fontSize: "9pt",
                                    fontWeight: "bold",
                                    backgroundColor: "#f9fafb",
                                  }}
                                >
                                  LOẠI / TYPE
                                </td>
                                <td
                                  style={{
                                    padding: "5px 8px",
                                    fontSize: "10pt",
                                  }}
                                >
                                  {docData.category?.toUpperCase()}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                )}

                {/* Title - driven by config */}
                {docData.signing_config?.show_title !== false && (
                  <div
                    style={{
                      textAlign: "center",
                      marginBottom: "35px",
                      marginTop: "40px",
                    }}
                    className="page-break-inside-avoid"
                  >
                    <h1
                      style={{
                        fontSize: "18pt",
                        fontWeight: "bold",
                        textTransform: "uppercase",
                        margin: "0 0 8px 0",
                        letterSpacing: "0.02em",
                      }}
                    >
                      {docData.title}
                    </h1>
                    {docData.subject && (
                      <p
                        style={{
                          fontSize: "12pt",
                          fontStyle: "italic",
                          margin: 0,
                          color: "#333",
                        }}
                      >
                        V/v: {docData.subject}
                      </p>
                    )}
                  </div>
                )}

                {/* Recipients - driven by config */}
                {docData.signing_config?.show_recipients !== false && (
                  <div className="mb-6">
                    <p className="text-[12pt] font-bold text-slate-800">
                      Kính gửi:{" "}
                      <span className="font-medium">{docData.recipients}</span>
                    </p>
                  </div>
                )}

                {/* BODY CONTENT */}
                <div
                  className="doc-preview-content flex flex-col"
                  style={{
                    fontSize: isRawHtml ? "inherit" : "12pt",
                    lineHeight: "1.65",
                    textAlign: "justify",
                    overflowX: isRawHtml ? "auto" : "visible",
                  }}
                >
                  {(docData.content_html || "").includes("[[SIGNATURES]]") ? (
                    <>
                      <div
                        dangerouslySetInnerHTML={{
                          __html: DOMPurify.sanitize(
                            (docData.content_html || "").split(
                              "[[SIGNATURES]]",
                            )[0],
                            {
                              ADD_TAGS: ["style"],
                              ADD_ATTR: [
                                "class",
                                "style",
                                "colspan",
                                "rowspan",
                                "dir",
                                "id",
                                "cellspacing",
                                "cellpadding",
                                "width",
                                "height",
                              ],
                            },
                          ),
                        }}
                      />

                      {/* Internal Signature Block */}
                      <div className="mt-8 flex flex-col items-end page-break-inside-avoid">
                        {renderSigningDate()}
                        <div
                          className={cn(
                            (docData?.signers?.length || 0) === 1
                              ? "w-[50%]"
                              : "w-full",
                          )}
                        >
                          {renderSignatureBlock()}
                        </div>
                      </div>

                      <div
                        dangerouslySetInnerHTML={{
                          __html: DOMPurify.sanitize(
                            (docData.content_html || "").split(
                              "[[SIGNATURES]]",
                            )[1] || "",
                            {
                              ADD_TAGS: ["style"],
                              ADD_ATTR: [
                                "class",
                                "style",
                                "colspan",
                                "rowspan",
                                "dir",
                                "id",
                                "cellspacing",
                                "cellpadding",
                                "width",
                                "height",
                              ],
                            },
                          ),
                        }}
                      />
                    </>
                  ) : (
                    <div
                      dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(docData.content_html || "", {
                          ADD_TAGS: ["style"],
                          ADD_ATTR: [
                            "class",
                            "style",
                            "colspan",
                            "rowspan",
                            "dir",
                            "id",
                            "cellspacing",
                            "cellpadding",
                            "width",
                            "height",
                          ],
                        }),
                      }}
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 w-full flex flex-col relative print:min-h-0">
                {/* PDF VIEWER FOR SIGNER */}
                {renderingPdf ? (
                  <div className="flex-1 min-h-[500px] flex flex-col items-center justify-center bg-slate-50 gap-4">
                    <RotateCcw className="w-10 h-10 text-indigo-400 animate-spin" />
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                      Đang tải nội dung gốc...
                    </p>
                  </div>
                ) : pdfPages.length > 0 ? (
                  <div className="flex flex-col w-full bg-slate-500/10">
                    {pdfPages.map((page, idx) => (
                      <img
                        key={idx}
                        src={page}
                        className="w-full shadow-sm mb-4 last:mb-0 pdf-page-image"
                        alt={`Page ${idx + 1}`}
                      />
                    ))}

                    {/* SIGNATURES INTEGRATED AT THE END OF PDF - No forced page break unless needed */}
                    <div className="bg-white p-6 pt-8 mt-2 border-t border-dashed border-slate-200 flex flex-col items-end page-break-inside-avoid shadow-sm print:shadow-none">
                      <div className="w-full">
                        <div className="text-center mb-6 opacity-60">
                          <div className="flex items-center justify-center gap-2 mb-1">
                            <ShieldCheck className="w-3 h-3 text-green-600" />
                            <h3 className="text-[10px] font-bold uppercase tracking-tight text-slate-800">
                              Xác nhận ký số / Digital Signature Verification
                            </h3>
                          </div>
                          <p className="text-[8px] text-slate-400 italic">
                            Tài liệu đã được phê duyệt điện tử và lưu trữ tại hệ
                            thống DocSign
                          </p>
                        </div>

                        <div className="flex flex-col items-end">
                          {renderSigningDate()}
                          <div
                            className={cn(
                              (docData?.signers?.length || 0) === 1
                                ? "w-[50%]"
                                : "w-full",
                            )}
                          >
                            {renderSignatureBlock()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 min-h-[500px] flex flex-col items-center justify-center p-12 bg-slate-50 border-2 border-dashed border-slate-200">
                    <FileText className="w-12 h-12 text-slate-300 mb-4" />
                    <p className="text-slate-500 italic text-center max-w-sm">
                      Không thể nạp nội dung PDF trực tiếp. Vui lòng bấm "Xem
                      file gốc" bên dưới.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => window.open(docData.pdf_url, "_blank")}
                    >
                      MỞ FILE TRONG TAB MỚI
                    </Button>
                  </div>
                )}

                <div className="absolute top-0 right-0 p-3 bg-red-600/90 backdrop-blur-sm text-white text-[11px] font-bold rounded-bl-xl shadow-lg print:hidden z-10">
                  TÀI LIỆU GỐC PDF
                </div>
              </div>
            )}

            {/* Signature Block - Footer version (only if not internal) */}
            {!docData.is_pdf_doc &&
              !(docData.content_html || "").includes("[[SIGNATURES]]") && (
                <div className="mt-4 flex flex-col gap-4 page-break-inside-avoid">
                  {/* Recipients List - driven by config */}
                  {(docData.signing_config as any)?.show_footer_noi_nhan !==
                    false && (
                    <div
                      style={{
                        fontSize: "11pt",
                        color: "#444",
                        marginBottom: "10px",
                        opacity: 0.8,
                      }}
                    >
                      <p
                        style={{
                          fontWeight: "bold",
                          textDecoration: "underline",
                          textTransform: "uppercase",
                          fontSize: "10pt",
                          margin: "0 0 4px 0",
                        }}
                      >
                        Nơi nhận:
                      </p>
                      <p style={{ margin: "0 0 2px 0" }}>- Như trên;</p>
                      <p style={{ margin: 0 }}>- Lưu: P. HCNS.</p>
                    </div>
                  )}

                  {/* Signers Grid - driven by config */}
                  {(docData.signing_config as any)?.show_signer_block !==
                    false && (
                    <div className="mt-8 flex flex-col items-end page-break-inside-avoid">
                      {renderSigningDate()}
                      <div
                        className={cn(
                          (docData?.signers?.length || 0) === 1
                            ? "w-[50%]"
                            : "w-full",
                        )}
                      >
                        {renderSignatureBlock()}
                      </div>
                    </div>
                  )}
                </div>
              )}

            {/* Footer / Page Number - Static view */}
            <div
              style={{
                position: "absolute",
                bottom: "25px",
                left: "25mm",
                right: "15mm",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                borderTop: "0.1pt solid #eee",
                paddingTop: "10px",
                fontSize: "8pt",
                color: "#999",
              }}
              className="print-static-footer"
            >
              <div>
                <div
                  style={{
                    fontWeight: "bold",
                    color: "#ccc",
                    fontSize: "7pt",
                    letterSpacing: "1px",
                  }}
                >
                  KTT DOCSIGN SECURE
                </div>
                <div>
                  Mã hồ sơ: {docData.doc_number || documentId?.substring(0, 13)}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: "bold" }}>Trang 1/1</div>
                <div style={{ fontStyle: "italic", fontSize: "6pt" }}>
                  Tài liệu bảo mật - Chỉ lưu hành nội bộ
                </div>
              </div>
            </div>

            {/* Fixed Print Footer for Auto Page Numbers */}
            <div className="hidden print:flex print-footer items-center justify-between">
              <div
                className="doc-id-counter text-[7pt] opacity-50"
                data-doc-id={docData.doc_number || documentId?.substring(0, 13)}
              ></div>
              <span className="page-number-counter font-bold"></span>
            </div>
          </div>

          {/* Attachments for Doc View */}
          {docData.attachment_urls && docData.attachment_urls.length > 0 && (
            <div className="w-full max-w-[210mm] mt-4 p-6 bg-white rounded-xl shadow-sm border text-sm mb-10">
              <h4 className="font-bold text-gray-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-blue-600" /> Tài liệu đính
                kèm ({docData.attachment_urls.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {docData.attachment_urls.map((url, idx) => {
                  const name =
                    docData.attachment_paths?.[idx]?.split("/").pop() ||
                    `Attachment-${idx + 1}`;
                  return (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-lg group hover:border-blue-200 hover:bg-blue-50 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-700 truncate">
                          {name}
                        </span>
                      </div>
                      <Download className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer messages */}
          <div className="mt-4 mb-20 text-center max-w-[210mm] print-hidden">
            <p className="text-[10px] text-gray-400 uppercase tracking-widest leading-loose">
              Văn bản này được ký bằng chữ ký điện tử có giá trị pháp lý nội bộ
              tại Công ty TNHH Kiên Thành Tín.
              <br />
              Mọi hình thức sao chép, giả mạo chữ ký đều bị xử lý theo quy định
              công ty.
            </p>
          </div>
        </div>

        {/* Right Column: Signing Panel */}
        <div className="w-[380px] bg-white border-l flex flex-col shadow-xl z-20 print-hidden">
          <div className="p-6 border-b flex items-center justify-between">
            <div>
              <h2 className="font-bold text-indigo-900 flex items-center gap-2">
                <PenTool className="w-5 h-5" /> THAO TÁC
              </h2>
              <p className="text-[11px] text-slate-500 mt-1 uppercase tracking-tight">
                Hồ sơ: {docData.doc_number}
              </p>
            </div>
            <Button
              variant="default"
              className="h-10 bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 shadow-md w-fit px-4"
              onClick={() => window.print()}
            >
              <Download className="w-4 h-4" /> TẢI VĂN BẢN
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-8">
            {/* Progress Tracker */}
            <section>
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">
                Trình tự ký
              </h3>
              <div className="space-y-3">
                {docData.signers?.map((s: DocSignSigner, idx: number) => (
                  <div
                    key={s.id}
                    className={cn(
                      "p-3 rounded-xl border flex items-center gap-3 transition-all",
                      s.signed_at
                        ? "bg-green-50 border-green-100"
                        : s.id === signerId && !isSigned
                          ? "bg-indigo-50 border-indigo-200 ring-2 ring-indigo-500/10"
                          : "bg-slate-50 border-slate-100 opacity-60",
                    )}
                  >
                    <div
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-sm",
                        s.signed_at
                          ? "bg-green-500 text-white"
                          : s.id === signerId && !isSigned
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-200 text-slate-500",
                      )}
                    >
                      {s.signed_at ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate tracking-tight">
                        {s.signer_name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {s.signer_role}
                      </p>
                    </div>
                    {s.signed_at && (
                      <Badge className="bg-green-600/10 text-green-700 text-[10px] font-bold border-none">
                        Đã ký
                      </Badge>
                    )}
                    {!s.signed_at && s.id === signerId && !isSigned && (
                      <Badge className="bg-indigo-100 text-indigo-700 text-[10px] font-bold border-none animate-pulse">
                        Đến lượt
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {!isSigned && signer && (
              <div className="space-y-6">
                {/* Approval Action Button - MOVED TO TOP */}
                <Button
                  onClick={() => setIsConfirmingSignature(true)}
                  disabled={
                    signing ||
                    (requireScroll && !hasScrolledToEnd) ||
                    !consentGiven ||
                    (signatureMethod === "draw" && !signatureData) ||
                    (signatureMethod === "type" && !typedName)
                  }
                  className={cn(
                    "w-full font-bold h-14 shadow-xl transition-all uppercase tracking-widest text-sm",
                    (requireScroll && !hasScrolledToEnd) || !consentGiven
                      ? "bg-slate-200 text-slate-400"
                      : "bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.01] active:scale-[0.99] shadow-indigo-100",
                  )}
                >
                  {signing ? (
                    <span className="flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 animate-spin" /> Đang xử
                      lý...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" /> Xác nhận ký phê duyệt
                    </span>
                  )}
                </Button>

                {/* Scroll Requirement Alert */}
                {requireScroll && !hasScrolledToEnd && (
                  <Card className="bg-amber-50 border-amber-200 shadow-none">
                    <CardContent className="p-4 flex gap-3 text-amber-800 italic text-xs leading-relaxed">
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Vui lòng cuộn xem hết toàn bộ nội dung tài liệu trước
                        khi thực hiện ký.
                      </span>
                    </CardContent>
                  </Card>
                )}

                {/* Signature Methods */}
                <section
                  className={cn(
                    "space-y-4 transition-opacity duration-500",
                    requireScroll && !hasScrolledToEnd
                      ? "opacity-30 pointer-events-none"
                      : "opacity-100",
                  )}
                >
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Phương thức ký
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "draw", icon: MousePointer2, label: "Vẽ" },
                      { id: "type", icon: Type, label: "Gõ" },
                      { id: "confirm", icon: CheckCircle, label: "Xác nhận" },
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setSignatureMethod(m.id as any);
                          setIsConfirmingSignature(false);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-2",
                          signatureMethod === m.id
                            ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200 scale-105"
                            : "bg-white border-slate-200 text-slate-500 hover:border-indigo-300",
                        )}
                      >
                        <m.icon className="w-5 h-5" />
                        <span className="text-[11px] font-bold tracking-tight">
                          {m.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Signature Interaction Area */}
                  <Card className="border-dashed border-2 bg-slate-50/50 shadow-none overflow-hidden">
                    <CardContent className="p-0">
                      <div
                        className={cn(
                          "space-y-0",
                          isConfirmingSignature ? "hidden" : "block",
                        )}
                      >
                        {signatureMethod === "draw" && (
                          <div className="relative h-44 group">
                            <SignatureCanvas
                              ref={sigCanvas}
                              penColor="blue"
                              canvasProps={{
                                className:
                                  "w-full h-full cursor-crosshair border-b",
                                style: { width: "100%", height: "100%" },
                              }}
                              onEnd={() => setSignatureData("has-signature")}
                            />
                            <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8 bg-white"
                                onClick={clearCanvas}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                            {!signatureData && (
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 text-slate-400 text-xs italic">
                                Vẽ chữ ký của bạn tại đây
                              </div>
                            )}
                          </div>
                        )}

                        {signatureMethod === "type" && (
                          <div className="p-8 text-center bg-white border-b">
                            <label className="text-[10px] font-black text-slate-400 uppercase mb-3 block tracking-widest">
                              Họ và tên của bạn
                            </label>
                            <input
                              type="text"
                              value={typedName}
                              onChange={(e) => setTypedName(e.target.value)}
                              placeholder="Nhập tên..."
                              className="w-full bg-transparent border-b-2 border-indigo-100 focus:border-indigo-500 outline-none text-3xl font-serif italic text-indigo-900 placeholder:text-slate-200 transition-all text-center py-2"
                            />
                          </div>
                        )}

                        {signatureMethod === "confirm" && (
                          <div className="p-10 text-center space-y-4 bg-white border-b">
                            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center text-green-600 mx-auto shadow-sm border border-green-100">
                              <ShieldCheck className="w-8 h-8" />
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm font-bold text-slate-800">
                                Ký xác nhận danh tính
                              </p>
                              <p className="text-[11px] text-slate-400 leading-relaxed uppercase tracking-tighter">
                                Bạn đồng ý sử dụng chữ ký số được định danh bởi
                                hệ thống.
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Ready to confirm button inside the zone */}
                        {(signatureData ||
                          (signatureMethod === "type" && typedName) ||
                          signatureMethod === "confirm") && (
                          <div className="p-3 bg-white flex justify-center border-t">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:bg-indigo-50 px-6 h-8 rounded-full border border-indigo-50"
                              onClick={() => setIsConfirmingSignature(true)}
                            >
                              TIẾP TỤC <Check className="w-3.5 h-3.5 ml-2" />
                            </Button>
                          </div>
                        )}
                      </div>

                      <div
                        className={cn(
                          "p-8 text-center bg-indigo-50/50 space-y-4 animate-in fade-in zoom-in duration-300",
                          !isConfirmingSignature ? "hidden" : "block",
                        )}
                      >
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border-2 border-indigo-100 mx-auto">
                          <PenTool className="w-6 h-6 text-indigo-600" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-800 tracking-tight">
                            Xác nhận lưu chữ ký?
                          </h4>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            Sau khi xác nhận, bạn sẽ thực hiện ký phê duyệt văn
                            bản này.
                          </p>
                        </div>
                        <div className="flex gap-2 justify-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsConfirmingSignature(false)}
                            className="h-8 text-[10px] uppercase font-bold tracking-widest border-indigo-200 text-indigo-700"
                          >
                            Ký lại
                          </Button>
                          <Button
                            size="sm"
                            onClick={handleSign}
                            disabled={signing}
                            className="h-8 text-[10px] uppercase font-bold tracking-widest bg-indigo-600 hover:bg-indigo-700"
                          >
                            {signing ? "Đang gửi..." : "Xác nhận ký"}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Consent Box */}
                  <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <Checkbox
                      id="consent"
                      checked={consentGiven}
                      onCheckedChange={(checked) => setConsentGiven(!!checked)}
                      className="mt-1 border-slate-300 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
                    />
                    <label
                      htmlFor="consent"
                      className="text-[11px] text-slate-600 leading-relaxed cursor-pointer select-none"
                    >
                      Tôi xác nhận đã đọc kỹ nội dung, các điều khoản và đồng ý
                      thực hiện ký phê duyệt văn bản này bằng hình thức điện tử.
                    </label>
                  </div>
                </section>
              </div>
            )}

            {isSigned && (
              <div className="py-10 flex flex-col items-center text-center space-y-4">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600 animate-in zoom-in duration-500">
                  <CheckCircle className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-black text-xl text-slate-900 tracking-tight">
                    Hồ sơ đã được phê duyệt!
                  </h3>
                  <p className="text-sm text-slate-500 max-w-[250px] mx-auto leading-relaxed italic">
                    Bạn đã hoàn thành việc ký tài liệu này. Bản gốc đã được lưu
                    trữ an toàn trong hệ thống.
                  </p>
                </div>
                <Button
                  onClick={() => window.print()}
                  className="w-full bg-green-600 hover:bg-green-700 font-bold h-12 shadow-lg shadow-green-100 uppercase tracking-widest text-xs"
                >
                  <Download className="w-4 h-4 mr-2" /> Tải văn bản đã ký
                </Button>

                {nextSignerLink && (
                  <div className="w-full p-4 bg-indigo-50 border border-indigo-100 rounded-xl mt-2 animate-in slide-in-from-bottom duration-500">
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">
                      Người ký tiếp theo: {nextSignerName}
                    </p>
                    <Button
                      variant="outline"
                      className="w-full bg-white border-indigo-200 text-indigo-600 hover:bg-indigo-50 font-bold h-10 text-[11px]"
                      onClick={() => handleCopyLink(nextSignerLink)}
                    >
                      {copied ? (
                        <CheckCircle className="w-4 h-4 mr-2" />
                      ) : (
                        <Copy className="w-4 h-4 mr-2" />
                      )}
                      {copied
                        ? "ĐÃ COPY LINK"
                        : "COPY LINK CHO NGƯỜI TIẾP THEO"}
                    </Button>
                    <p className="text-[9px] text-slate-400 mt-2 italic">
                      Dùng link này gửi qua Zalo/Message nếu cần ký gấp
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
