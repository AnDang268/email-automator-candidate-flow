import React, { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Printer,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert,
  HardDrive,
  Info,
  Layers,
  Check,
  X,
  Laptop,
  FileText,
  Briefcase,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { LicenseRecord } from "@/constants/licenseMockData";
import {
  calculateAuditStats,
  LicensePricingConfig,
} from "@/utils/licenseAuditEngine";
import { exportLicenseAuditExcel } from "@/utils/licenseReportExcel";
import { getPrintTheme } from "@/utils/printTheme";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface LicenseAuditReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: LicenseRecord[];
  config?: LicensePricingConfig;
}

export const LicenseAuditReportModal: React.FC<LicenseAuditReportModalProps> = ({
  open,
  onOpenChange,
  data,
  config = {},
}) => {
  const { toast } = useToast();
  const printTheme = getPrintTheme();
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [reportView, setReportView] = useState<"executive" | "detailed" | "full">("executive");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(100);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 10, 150));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 10, 60));
  const handleZoomReset = () => setZoom(100);

  const stats = calculateAuditStats(data, config);
  const todayStr = new Date().toLocaleDateString("vi-VN");

  // In ấn qua trình duyệt (A4)
  const handlePrint = () => {
    window.print();
  };

  // Xuất file Excel
  const handleExportExcel = () => {
    try {
      const fileName = exportLicenseAuditExcel(data, config);
      toast({
        title: "Đã xuất báo cáo Excel!",
        description: `Tệp ${fileName} đã được tải về thành công.`,
      });
    } catch (err) {
      toast({
        title: "Lỗi xuất Excel",
        description: "Có lỗi xảy ra khi tạo file Excel báo cáo.",
        variant: "destructive",
      });
    }
  };

  // Xuất file PDF bằng html2canvas + jsPDF theo chuẩn kỹ thuật
  const handleExportPdf = async () => {
    if (!reportRef.current) return;
    setIsExportingPdf(true);

    const element = reportRef.current;

    // 1. Tạm thời xóa bỏ các class hạn chế cuộn để html2canvas chụp trọn vẹn bề rộng
    const originalStyles: {
      el: HTMLElement;
      className: string;
      styleOverflow: string;
      styleOverflowX: string;
    }[] = [];

    const overflowElms = element.querySelectorAll<HTMLElement>(
      ".overflow-x-auto, .overflow-y-auto, [class*='overflow-']"
    );

    overflowElms.forEach((el) => {
      originalStyles.push({
        el,
        className: el.className,
        styleOverflow: el.style.overflow,
        styleOverflowX: el.style.overflowX,
      });
      el.classList.remove("overflow-x-auto", "overflow-y-auto", "overflow-auto", "overflow-hidden");
      el.style.overflow = "visible";
      el.style.overflowX = "visible";
    });

    try {
      toast({
        title: "Đang tạo file PDF...",
        description: "Hệ thống đang xuất bản báo cáo độ phân giải cao A4.",
      });

      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      // Trang 1
      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      // Thêm các trang kế tiếp nếu báo cáo dài
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      const prefix =
        reportView === "executive"
          ? "BaoCao_QuanTri_BOD"
          : reportView === "detailed"
          ? "BaoCao_ChiTiet_ITO"
          : "BaoCao_ToanDien";
      const fileName = `${prefix}_${new Date().toISOString().split("T")[0]}.pdf`;
      pdf.save(fileName);

      toast({
        title: "Xuất file PDF thành công!",
        description: `Tệp ${fileName} đã được tải về máy của bạn.`,
      });
    } catch (error) {
      console.error("Lỗi xuất PDF:", error);
      toast({
        title: "Lỗi xuất PDF",
        description: "Có lỗi xảy ra khi tạo tệp PDF. Bạn có thể sử dụng nút 'In báo cáo' để Lưu dạng PDF.",
        variant: "destructive",
      });
    } finally {
      originalStyles.forEach((item) => {
        if (item.el) {
          item.el.className = item.className;
          item.el.style.overflow = item.styleOverflow;
          item.el.style.overflowX = item.styleOverflowX;
        }
      });
      setIsExportingPdf(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex flex-col p-0 gap-0 overflow-hidden bg-slate-900 border border-slate-700 shadow-2xl transition-all duration-200 print:border-none print:shadow-none print:bg-white print:p-0",
          isFullscreen
            ? "!fixed !inset-0 !left-0 !top-0 !translate-x-0 !translate-y-0 !w-screen !h-screen !max-w-none !max-h-none !rounded-none z-[100]"
            : "!fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 !w-[96vw] !max-w-[1500px] !h-[96vh] !max-h-[96vh] rounded-xl z-50"
        )}
        style={{
          width: isFullscreen ? "100vw" : "96vw",
          maxWidth: isFullscreen ? "100vw" : "1500px",
          height: isFullscreen ? "100vh" : "96vh",
          maxHeight: isFullscreen ? "100vh" : "96vh",
          top: isFullscreen ? "0" : "50%",
          left: isFullscreen ? "0" : "50%",
          transform: isFullscreen ? "none" : "translate(-50%, -50%)",
          borderRadius: isFullscreen ? 0 : "0.75rem",
          fontFamily: printTheme.fontFamily,
        }}
      >
        {/* TOP BAR: BROWSER PRINT PREVIEW CHROME (Đồng bộ chuẩn khung in như trên Trình duyệt) */}
        <div className="bg-slate-900 text-white px-5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0 select-none print:hidden">
          {/* Cụm trái: Logo/Tiêu đề & Badge A4 */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 tracking-wider shadow-md">
              A4
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-sm font-bold text-white truncate">
                  Xem trước Bản in Báo cáo Bản quyền IT
                </DialogTitle>
                <Badge className="bg-slate-800 text-slate-300 border-slate-700 text-[10px] px-1.5 py-0">
                  Khổ A4 (210 × 297 mm)
                </Badge>
              </div>
              <DialogDescription className="text-[11px] text-slate-400 truncate mt-0.5">
                Mã tài liệu: KTT-ITO-LIC-2026 • Lưu hành nội bộ - Bảo mật
              </DialogDescription>
            </div>
          </div>

          {/* Cụm giữa: Chuyển đổi góc nhìn (BOD / ITO / Đầy đủ) */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-800 p-1 rounded-lg border border-slate-700">
            <button
              type="button"
              onClick={() => setReportView("executive")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                reportView === "executive"
                  ? "bg-blue-600 text-white shadow-sm font-bold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Báo cáo Quản trị (BOD)
            </button>
            <button
              type="button"
              onClick={() => setReportView("detailed")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                reportView === "detailed"
                  ? "bg-red-600 text-white shadow-sm font-bold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              Báo cáo Chi tiết & Xử lý (ITO)
            </button>
            <button
              type="button"
              onClick={() => setReportView("full")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                reportView === "full"
                  ? "bg-slate-600 text-white shadow-sm font-bold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Toàn bộ Hồ sơ (Đầy đủ)
            </button>
          </div>

          {/* Cụm phải: Zoom controls, Action buttons & Window controls (chừa lề pr-10 cho nút X của Radix) */}
          <div className="flex items-center gap-2 shrink-0 pr-10">
            {/* Bộ điều khiển thu phóng trang A4 */}
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 mr-1 text-slate-300">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleZoomOut}
                disabled={zoom <= 60}
                className="h-7 w-7 p-0 text-slate-300 hover:text-white hover:bg-slate-700"
                title="Thu nhỏ (-10%)"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </Button>
              <button
                type="button"
                onClick={handleZoomReset}
                className="text-[11px] font-mono px-2 py-1 text-slate-200 hover:text-white hover:bg-slate-700/50 rounded transition-colors"
                title="Khôi phục 100%"
              >
                {zoom}%
              </button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleZoomIn}
                disabled={zoom >= 150}
                className="h-7 w-7 p-0 text-slate-300 hover:text-white hover:bg-slate-700"
                title="Phóng to (+10%)"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </Button>
            </div>

            {/* Các nút hành động In & Xuất */}
            <Button
              onClick={handleExportExcel}
              variant="outline"
              size="sm"
              className="h-8 text-xs font-medium bg-slate-800 border-slate-700 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-emerald-400" />
              Xuất Excel
            </Button>

            <Button
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              variant="outline"
              size="sm"
              className="h-8 text-xs font-medium bg-slate-800 border-slate-700 hover:bg-slate-700 text-sky-400 hover:text-sky-300"
            >
              <Download className="w-3.5 h-3.5 mr-1 text-sky-400" />
              {isExportingPdf ? "Đang tạo..." : "Tải PDF"}
            </Button>

            <Button
              onClick={handlePrint}
              size="sm"
              className="h-8 text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 shadow-md"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              In báo cáo A4
            </Button>

            {/* Nút Phóng to toàn màn hình */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="h-8 w-8 p-0 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg ml-1"
              title={isFullscreen ? "Thu nhỏ cửa sổ" : "Mở rộng toàn màn hình"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* SUB BAR: Thanh trạng thái & Bộ chuyển tab trên màn hình nhỏ */}
        <div className="bg-slate-800 text-slate-300 px-5 py-2 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 select-none print:hidden">
          {/* Tab selector on small screens */}
          <div className="flex lg:hidden items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-700">
            <button
              type="button"
              onClick={() => setReportView("executive")}
              className={`px-2.5 py-1 text-[11px] rounded transition-all ${
                reportView === "executive" ? "bg-blue-600 text-white font-bold" : "text-slate-400"
              }`}
            >
              BOD Quản trị
            </button>
            <button
              type="button"
              onClick={() => setReportView("detailed")}
              className={`px-2.5 py-1 text-[11px] rounded transition-all ${
                reportView === "detailed" ? "bg-red-600 text-white font-bold" : "text-slate-400"
              }`}
            >
              ITO Chi tiết
            </button>
            <button
              type="button"
              onClick={() => setReportView("full")}
              className={`px-2.5 py-1 text-[11px] rounded transition-all ${
                reportView === "full" ? "bg-slate-700 text-white font-bold" : "text-slate-400"
              }`}
            >
              Toàn bộ
            </button>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span>
              Tổng máy: <strong className="text-white">{stats.totalChecked}</strong>
            </span>
            <span className="text-slate-600">•</span>
            <span>
              Đạt chuẩn: <strong className="text-emerald-400">{stats.genuineCount} máy ({stats.complianceRate}%)</strong>
            </span>
            <span className="text-slate-600">•</span>
            <span>
              Cần xử lý: <strong className="text-red-400">{stats.nonCompliantCount} máy</strong>
            </span>
            <span className="text-slate-600">•</span>
            <span>
              Kinh phí đề xuất: <strong className="text-amber-400">{stats.totalEstimatedCost.toLocaleString("vi-VN")} đ</strong>
            </span>
          </div>

          <div className="text-[11px] text-slate-400 italic">
            * Nhấn &apos;In báo cáo A4&apos; để in hoặc lưu tệp PDF chuẩn trang.
          </div>
        </div>

        {/* KHUNG XEM TRƯỚC BẢN IN A4 (Print Canvas Desk như trình duyệt) */}
        <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center bg-slate-300/80 dark:bg-slate-950 relative">
          <div
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: "top center",
              marginBottom: zoom > 100 ? `${(zoom - 100) * 3.5}mm` : "3rem",
            }}
            className="transition-transform duration-150 shrink-0"
          >
            {/* TỜ GIẤY A4 CHUẨN THIẾT KẾ ĐÚNG TỶ LỆ */}
            <div
              ref={reportRef}
              id="printable-license-report"
              className="w-[210mm] min-w-[210mm] max-w-[210mm] min-h-[297mm] bg-white text-slate-900 shadow-[0_12px_45px_rgba(0,0,0,0.25)] border border-slate-300 p-8 sm:p-12 text-justify relative print:shadow-none print:border-none print:p-0 print:m-0 print:w-full print:max-w-none print:min-h-0 print:transform-none"
              style={{
                fontFamily: printTheme.fontFamily,
                fontSize: printTheme.sizes.body,
              }}
            >
            {/* CSS Print chuyên dụng chuẩn A4 */}
            <style>{`
              @media print {
                @page {
                  size: A4 portrait;
                  margin: 12mm 12mm 12mm 12mm;
                }
                body {
                  background-color: #fff !important;
                  color: #000 !important;
                }
                #printable-license-report {
                  width: 100% !important;
                  max-width: none !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  box-shadow: none !important;
                  border: none !important;
                }
                table {
                  page-break-inside: auto;
                  width: 100% !important;
                }
                tr {
                  page-break-inside: avoid;
                  page-break-after: auto;
                }
                thead {
                  display: table-header-group;
                }
                .no-print {
                  display: none !important;
                }
              }
            `}</style>

            {/* 1. HEADER DOANH NGHIỆP HIỆN ĐẠI (Bỏ quốc hiệu/tiêu ngữ hành chính nhà nước) */}
            <div className="flex justify-between items-start pb-4 border-b-2 border-slate-900">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded bg-slate-900 text-white flex items-center justify-center font-bold text-sm tracking-wider">
                    KTT
                  </div>
                  <div>
                    <strong className="uppercase block font-bold text-slate-900 text-sm tracking-wide">
                      CÔNG TY TNHH KIÊN THÀNH TÍN
                    </strong>
                    <span className="text-[11px] font-semibold text-slate-600 block">
                      Khối Vận hành Công nghệ Thông tin (ITO - IT Operations)
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500">
                  Hệ thống Quản lý Giám sát Bản quyền & Tài sản Thiết bị CNTT
                </p>
              </div>

              <div className="text-right space-y-0.5" style={{ fontSize: printTheme.sizes.small }}>
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-bold text-[10px] uppercase border border-slate-200">
                  Mã tài liệu: KTT-ITO-LIC-{new Date().getFullYear()}
                </span>
                <p className="text-[11px] text-slate-600 font-medium">
                  Ngày lập báo cáo: <strong>{todayStr}</strong>
                </p>
                <p className="text-[10px] text-slate-500 font-medium">
                  Phạm vi: Toàn bộ máy tính & thiết bị công ty
                </p>
                <p className="text-[10px] text-red-600 font-bold uppercase tracking-wider">
                  ● Lưu hành nội bộ - Bảo mật (Confidential)
                </p>
              </div>
            </div>

            {/* 2. TIÊU ĐỀ BÁO CÁO DOANH NGHIỆP */}
            <div className="text-center my-6">
              <h1
                className="font-extrabold uppercase text-slate-900 tracking-wide"
                style={{ fontSize: printTheme.sizes.title }}
              >
                {reportView === "executive" && "BÁO CÁO QUẢN TRỊ BẢN QUYỀN HỆ THỐNG & DỰ TOÁN NGÂN SÁCH"}
                {reportView === "detailed" && "BÁO CÁO KỸ THUẬT CHI TIẾT VI PHẠM & PHƯƠNG ÁN XỬ LÝ IT"}
                {reportView === "full" && "BÁO CÁO TOÀN DIỆN KIỂM ĐỊNH BẢN QUYỀN VÀ PHƯƠNG ÁN XỬ LÝ"}
              </h1>
              <p className="italic text-slate-600 mt-1 font-medium" style={{ fontSize: printTheme.sizes.small }}>
                {reportView === "executive" &&
                  "(Tờ trình thẩm định chuyên môn phục vụ Ban Giám đốc - BOD xem xét & phê duyệt chủ trương)"}
                {reportView === "detailed" &&
                  "(Hồ sơ kỹ thuật chuyên sâu phục vụ Khối Vận hành CNTT - ITO triển khai xử lý từng máy)"}
                {reportView === "full" &&
                  "(Hồ sơ thẩm định toàn diện kết hợp Tổng quan Quản trị & Phương án Kỹ thuật chi tiết)"}
              </p>
            </div>

            {/* 3. KHỐI KÍNH GỬI NỘI BỘ DOANH NGHIỆP */}
            <div className="mb-5" style={{ fontSize: printTheme.sizes.body }}>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                <p className="font-bold text-slate-900 mb-1">Kính gửi:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                  <div className="flex items-start gap-1.5">
                    <span className="font-bold text-slate-800 shrink-0">1. Ban Giám đốc (BOD):</span>
                    <span>Thẩm định hiện trạng rủi ro, thông qua chủ trương và phê duyệt ngân sách chuẩn hóa.</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className="font-bold text-slate-800 shrink-0">2. Khối Vận hành CNTT (ITO):</span>
                    <span>Chỉ đạo kỹ thuật, trực tiếp thực thi phương án xử lý và quản lý tài sản phần mềm.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            {/* PHẦN A: BÁO CÁO QUẢN TRỊ (EXECUTIVE SUMMARY CHO BOD)       */}
            {/* Hiển thị khi reportView === 'executive' hoặc 'full'       */}
            {/* ========================================================= */}
            {(reportView === "executive" || reportView === "full") && (
              <div className="space-y-6">
                {/* I. TỔNG QUAN HIỆN TRẠNG & TỶ LỆ TUÂN THỦ */}
                <div>
                  <h2
                    className="font-bold text-slate-900 uppercase border-l-4 border-slate-900 pl-2.5 mb-3 flex items-center justify-between"
                    style={{ fontSize: printTheme.sizes.subtitle }}
                  >
                    <span>I. TỔNG QUAN TÌNH TRẠNG & CHỈ SỐ TUÂN THỦ BẢN QUYỀN</span>
                    <span className="text-xs font-normal text-slate-500 normal-case">
                      (Dữ liệu quét tự động thực tế)
                    </span>
                  </h2>

                  {/* Bảng KPI Quản trị chung */}
                  <table
                    className="w-full table-fixed border-collapse border border-slate-300 text-left mb-3"
                    style={{ fontSize: printTheme.sizes.tableCell }}
                  >
                    <thead>
                      <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                        <th className="border border-slate-300 p-2 font-bold text-center w-[8%]">STT</th>
                        <th className="border border-slate-300 p-2 font-bold w-[38%]">Chỉ số kiểm định</th>
                        <th className="border border-slate-300 p-2 font-bold text-center w-[14%]">Số lượng</th>
                        <th className="border border-slate-300 p-2 font-bold text-center w-[12%]">Tỷ lệ</th>
                        <th className="border border-slate-300 p-2 font-bold w-[28%]">Đánh giá chuyên môn IT</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-center font-mono">1</td>
                        <td className="border border-slate-300 p-1.5 font-medium">Tổng số máy tính quản lý</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.total} máy</td>
                        <td className="border border-slate-300 p-1.5 text-center font-semibold">100%</td>
                        <td className="border border-slate-300 p-1.5 text-slate-600">Toàn bộ PC để bàn và Laptop nhân viên</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-center font-mono">2</td>
                        <td className="border border-slate-300 p-1.5 font-medium">Số máy đã kiểm tra tự động</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-blue-700">{stats.checked} máy</td>
                        <td className="border border-slate-300 p-1.5 text-center font-semibold text-blue-700">{stats.auditRate}%</td>
                        <td className="border border-slate-300 p-1.5 text-slate-600">Đã chạy script kiểm tra chi tiết</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-center font-mono">3</td>
                        <td className="border border-slate-300 p-1.5 font-medium">Số máy chưa kiểm tra</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-slate-500">{stats.unchecked} máy</td>
                        <td className="border border-slate-300 p-1.5 text-center font-semibold text-slate-500">{100 - stats.auditRate}%</td>
                        <td className="border border-slate-300 p-1.5 text-slate-600">Nhân sự đi công tác hoặc máy kho</td>
                      </tr>
                      <tr className="bg-emerald-50/50">
                        <td className="border border-slate-300 p-1.5 text-center font-mono font-bold">4</td>
                        <td className="border border-slate-300 p-1.5 font-bold text-emerald-800">
                          Số máy ĐẠT TIÊU CHUẨN (Tuân thủ 100%)
                        </td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-emerald-700">{stats.compliantCount} máy</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-emerald-700">{stats.complianceRate}%</td>
                        <td className="border border-slate-300 p-1.5 text-emerald-800 font-medium">Bản quyền chuẩn, sạch mã độc</td>
                      </tr>
                      <tr className="bg-red-50/50">
                        <td className="border border-slate-300 p-1.5 text-center font-mono font-bold">5</td>
                        <td className="border border-slate-300 p-1.5 font-bold text-red-800">
                          Số máy CHƯA ĐẠT (Cần xử lý / Trang bị)
                        </td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-red-700">{stats.nonCompliantCount} máy</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-red-700">{100 - stats.complianceRate}%</td>
                        <td className="border border-slate-300 p-1.5 text-red-700 font-medium">Dùng crack, chưa kích hoạt hoặc dính task lạ</td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Phân loại song song Windows và Office */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-3">
                    {/* Bảng Windows */}
                    <div>
                      <p className="font-bold text-xs mb-1.5 text-slate-800 flex items-center gap-1">
                        <span>● Phân loại Bản quyền Hệ điều hành Windows:</span>
                      </p>
                      <table
                        className="w-full table-fixed border-collapse border border-slate-300 text-left"
                        style={{ fontSize: printTheme.sizes.tableCell }}
                      >
                        <thead>
                          <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                            <th className="border border-slate-300 p-1.5 font-bold w-[45%]">Hiện trạng</th>
                            <th className="border border-slate-300 p-1.5 font-bold text-center w-[25%]">Số máy</th>
                            <th className="border border-slate-300 p-1.5 font-bold w-[30%]">Định hướng</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-slate-300 p-1.5 text-emerald-700 font-medium">Đúng bản quyền (Genuine)</td>
                            <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.winGenuineCount}</td>
                            <td className="border border-slate-300 p-1.5 text-[10px]">Duy trì</td>
                          </tr>
                          <tr>
                            <td className="border border-slate-300 p-1.5 text-red-700 font-medium">Windows Crack / KMS lậu</td>
                            <td className="border border-slate-300 p-1.5 text-center font-bold text-red-600">{stats.winCrackCount}</td>
                            <td className="border border-slate-300 p-1.5 text-[10px]">Mua Win 11 Pro</td>
                          </tr>
                          <tr className="bg-blue-50/40">
                            <td className="border border-slate-300 p-1.5 text-blue-800 font-medium">
                              Sai phiên bản (Có key BIOS)
                            </td>
                            <td className="border border-slate-300 p-1.5 text-center font-bold text-blue-700">{stats.winWrongEditionCount}</td>
                            <td className="border border-slate-300 p-1.5 text-[10px] text-emerald-700 font-bold">Cài lại key BIOS (0đ)</td>
                          </tr>
                          <tr>
                            <td className="border border-slate-300 p-1.5 text-slate-600">Chưa active / Cần check</td>
                            <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.winUnlicensedCount + stats.winManualCount}</td>
                            <td className="border border-slate-300 p-1.5 text-[10px]">Kiểm tra chứng từ</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Bảng Office */}
                    <div>
                      <p className="font-bold text-xs mb-1.5 text-slate-800 flex items-center gap-1">
                        <span>● Phân loại Bản quyền Microsoft Office:</span>
                      </p>
                      <table
                        className="w-full table-fixed border-collapse border border-slate-300 text-left"
                        style={{ fontSize: printTheme.sizes.tableCell }}
                      >
                        <thead>
                          <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                            <th className="border border-slate-300 p-1.5 font-bold w-[45%]">Hiện trạng</th>
                            <th className="border border-slate-300 p-1.5 font-bold text-center w-[25%]">Số máy</th>
                            <th className="border border-slate-300 p-1.5 font-bold w-[30%]">Định hướng</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-slate-300 p-1.5 text-emerald-700 font-medium">Chính hãng / M365</td>
                            <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.officeGenuineCount}</td>
                            <td className="border border-slate-300 p-1.5 text-[10px]">Duy trì</td>
                          </tr>
                          <tr>
                            <td className="border border-slate-300 p-1.5 text-red-700 font-medium">Office Crack / KMS / Ohook</td>
                            <td className="border border-slate-300 p-1.5 text-center font-bold text-red-600">{stats.officeCrackCount}</td>
                            <td className="border border-slate-300 p-1.5 text-[10px]">Gỡ crack, cấp M365</td>
                          </tr>
                          <tr>
                            <td className="border border-slate-300 p-1.5 text-amber-700 font-medium">Chưa kích hoạt / Grace</td>
                            <td className="border border-slate-300 p-1.5 text-center font-bold text-amber-600">{stats.officeUnlicensedCount}</td>
                            <td className="border border-slate-300 p-1.5 text-[10px]">Cấp bản quyền M365</td>
                          </tr>
                          <tr>
                            <td className="border border-slate-300 p-1.5 text-slate-500 italic">Không cài Office</td>
                            <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.officeNotInstalledCount}</td>
                            <td className="border border-slate-300 p-1.5 text-[10px]">Không tốn phí</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Cảnh báo an ninh mạng doanh nghiệp */}
                  <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg text-[11px] text-amber-900 mt-2 space-y-1">
                    <p className="font-bold flex items-center gap-1 text-amber-950">
                      <ShieldAlert className="w-4 h-4 text-red-600" />
                      Cảnh báo rủi ro an toàn thông tin & Mã độc tống tiền (Ransomware):
                    </p>
                    <p className="leading-relaxed text-justify">
                      Hệ thống phát hiện{" "}
                      <strong className="text-red-700">{stats.crackToolsCount} máy</strong> có công cụ bẻ khóa (KMSPico, MAS, Ohook, AAct),{" "}
                      <strong className="text-red-700">{stats.suspiciousTasksCount} máy</strong> dính Scheduled Tasks tự kích hoạt ngầm, và{" "}
                      <strong className="text-red-700">{stats.externalKmsCount} máy</strong> trỏ ra máy chủ KMS ngoại vi lạ qua Internet. Các công cụ này là con đường phổ biến nhất để hacker cắm mã độc hậu môn (Backdoor) và phát tán virus tống tiền mã hóa dữ liệu máy chủ doanh nghiệp.
                    </p>
                  </div>
                </div>

                {/* II. DỰ TOÁN KINH PHÍ & HIỆU QUẢ TỐI ƯU NGÂN SÁCH */}
                <div>
                  <h2
                    className="font-bold text-slate-900 uppercase border-l-4 border-slate-900 pl-2.5 mb-3"
                    style={{ fontSize: printTheme.sizes.subtitle }}
                  >
                    II. DỰ TOÁN KINH PHÍ & HIỆU QUẢ TỐI ƯU HÓA NGÂN SÁCH
                  </h2>

                  <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg space-y-2 mb-3 text-xs">
                    <div className="flex justify-between items-center py-1 border-b border-slate-200">
                      <span>1. Dự toán mua bổ sung bản quyền Windows 11 Pro doanh nghiệp:</span>
                      <strong className="text-slate-900">{stats.winCost.toLocaleString("vi-VN")} VNĐ</strong>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-slate-200">
                      <span>2. Dự toán trang bị Microsoft 365 (Tối ưu theo gói chia sẻ):</span>
                      <strong className="text-slate-900">{stats.officeCost.toLocaleString("vi-VN")} VNĐ</strong>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-slate-200 text-emerald-800 bg-emerald-50/60 px-2 py-1.5 rounded">
                      <span className="font-semibold">
                        3. Ngân sách tiết kiệm được nhờ Tái sử dụng Key OEM BIOS gốc ({stats.oemReusableCount} máy):
                      </span>
                      <strong className="text-emerald-700 font-bold">-{stats.savedCostFromOem.toLocaleString("vi-VN")} VNĐ</strong>
                    </div>
                    <div className="flex justify-between items-center pt-2 font-bold text-sm text-red-700">
                      <span className="uppercase">TỔNG DỰ TOÁN ĐỀ XUẤT BAN GIÁM ĐỐC PHÊ DUYỆT:</span>
                      <span className="text-base">{stats.totalEstimatedCost.toLocaleString("vi-VN")} VNĐ</span>
                    </div>
                  </div>

                  <p className="font-semibold text-xs mb-1 text-slate-800">Lộ trình 3 giai đoạn xử lý nhanh gọn của IT:</p>
                  <ul className="list-decimal pl-5 space-y-1 text-xs text-slate-700">
                    <li><strong>Giai đoạn 1 (Làm sạch an ninh):</strong> Chạy script `Cleanup-KMS-Crack.ps1` gỡ bỏ toàn bộ công cụ bẻ khóa và các tác vụ ngầm độc hại.</li>
                    <li><strong>Giai đoạn 2 (Tận dụng bản quyền OEM gốc):</strong> Cài đặt lại đúng phiên bản theo key OEM trong phần cứng BIOS cho {stats.oemReusableCount} máy để tự nhận bản quyền số vĩnh viễn (Chi phí: 0 VNĐ).</li>
                    <li><strong>Giai đoạn 3 (Cấp phát bản quyền chính thức):</strong> Kích hoạt tài khoản Microsoft 365 và key Windows bổ sung cho các máy còn lại, dán tem quản lý tài sản IT.</li>
                  </ul>
                </div>

                {/* III. KIẾN NGHỊ BAN GIÁM ĐỐC (BOD) PHÊ DUYỆT */}
                <div>
                  <h2
                    className="font-bold text-slate-900 uppercase border-l-4 border-slate-900 pl-2.5 mb-3"
                    style={{ fontSize: printTheme.sizes.subtitle }}
                  >
                    III. ĐÁNH GIÁ RỦI RO & KIẾN NGHỊ BAN GIÁM ĐỐC (BOD)
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 bg-blue-50/50 border border-blue-200 rounded-lg space-y-1.5">
                      <span className="font-bold text-blue-950 block flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-blue-700" />
                        1. Khía cạnh Quản trị & Pháp lý Doanh nghiệp (BOD):
                      </span>
                      <p className="text-slate-700 leading-relaxed text-justify">
                        Việc sử dụng phần mềm không bản quyền tiềm ẩn rủi ro lớn khi bị cơ quan quản lý kiểm tra đột xuất. Theo Điều 225 Bộ luật Hình sự, pháp nhân thương mại vi phạm sở hữu trí tuệ có thể bị xử phạt hành chính đến 3 tỷ đồng hoặc đình chỉ hoạt động. Việc chuẩn hóa giúp công ty tự tin khi làm việc với đối tác, khách hàng và vượt qua các kỳ đánh giá an toàn thông tin ISO.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                      <span className="font-bold text-slate-900 block flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-slate-700" />
                        2. Khía cạnh Vận hành Hạ tầng & An toàn CNTT (ITO):
                      </span>
                      <p className="text-slate-700 leading-relaxed text-justify">
                        Khối ITO cam kết phương án tiết kiệm tối đa nhờ rà soát phần cứng BIOS (tiết kiệm {stats.savedCostFromOem.toLocaleString("vi-VN")} đ), chỉ mua đúng số lượng thực sự thiếu. Đồng thời ITO sẽ thiết lập chính sách khóa quyền cài đặt tự do của nhân viên để ngăn chặn hoàn toàn tình trạng cài phần mềm bẻ khóa tái diễn trong tương lai.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* PHẦN B: BÁO CÁO KỸ THUẬT CHI TIẾT (TECHNICAL IT AUDIT)     */}
            {/* Hiển thị khi reportView === 'detailed' hoặc 'full'         */}
            {/* ========================================================= */}
            {(reportView === "detailed" || reportView === "full") && (
              <div className={`space-y-6 ${reportView === "full" ? "mt-8 pt-8 border-t-2 border-slate-300" : ""}`}>
                <div>
                  <h2
                    className="font-bold text-slate-900 uppercase border-l-4 border-red-600 pl-2.5 mb-2 flex items-center justify-between"
                    style={{ fontSize: printTheme.sizes.subtitle }}
                  >
                    <span>
                      {reportView === "detailed"
                        ? "I. DANH SÁCH CHI TIẾT THIẾT BỊ VI PHẠM & PHƯƠNG ÁN XỬ LÝ"
                        : "IV. DANH SÁCH CHI TIẾT THIẾT BỊ VI PHẠM & PHƯƠNG ÁN XỬ LÝ"}
                    </span>
                    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-xs font-bold">
                      {stats.nonCompliantCount} máy tính cần xử lý
                    </Badge>
                  </h2>
                  <p className="text-xs text-slate-500 mb-3 italic">
                    Bảng phân tích bằng chứng kỹ thuật chuyên sâu (KMS, Scheduled Tasks, Key BIOS) và chỉ định phương án khắc phục cụ thể cho từng thiết bị:
                  </p>

                  <table
                    className="w-full table-fixed border-collapse border border-slate-300 text-left"
                    style={{ fontSize: printTheme.sizes.tableCell }}
                  >
                    <thead>
                      <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                        <th className="border border-slate-300 p-1.5 text-center font-bold w-[5%]">STT</th>
                        <th className="border border-slate-300 p-1.5 font-bold w-[18%]">Máy & Nhân sự</th>
                        <th className="border border-slate-300 p-1.5 font-bold w-[20%]">Hiện trạng bản quyền</th>
                        <th className="border border-slate-300 p-1.5 font-bold w-[24%]">Bằng chứng vi phạm</th>
                        <th className="border border-slate-300 p-1.5 font-bold w-[23%]">Phương án xử lý IT</th>
                        <th className="border border-slate-300 p-1.5 font-bold text-right w-[10%]">Dự toán</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.nonCompliantRecords.map((row, idx) => (
                        <tr key={row.hostname || idx} className="hover:bg-slate-50">
                          <td className="border border-slate-300 p-1.5 text-center font-mono align-top text-xs">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-300 p-1.5 align-top break-words">
                            <span className="font-bold text-slate-900 block text-xs">{row.user}</span>
                            <span className="text-[10px] text-slate-500 block">{row.department}</span>
                            <span className="text-[10px] font-mono text-slate-700 block mt-0.5">
                              {row.hostname || "Chưa có Hostname"} ({row.deviceType || "PC"})
                            </span>
                            {row.model && <span className="text-[9px] text-slate-400 block line-clamp-1">{row.model}</span>}
                          </td>
                          <td className="border border-slate-300 p-1.5 align-top space-y-1 break-words">
                            <div>
                              <span className="font-semibold text-slate-700 text-[10px] block">Windows:</span>
                              <span
                                className={`text-[10px] font-medium block ${
                                  row.winClassification === "Crack / KMS"
                                    ? "text-red-700"
                                    : row.winClassification === "Sai phiên bản"
                                    ? "text-amber-700"
                                    : "text-slate-700"
                                }`}
                              >
                                {row.windows || "Chưa rõ"} ({row.winClassification})
                              </span>
                            </div>
                            <div>
                              <span className="font-semibold text-slate-700 text-[10px] block">Office:</span>
                              <span
                                className={`text-[10px] font-medium block ${
                                  row.officeClassification.includes("Crack")
                                    ? "text-red-700"
                                    : "text-slate-700"
                                }`}
                              >
                                {row.officeVersion || "Không cài"} ({row.officeClassification})
                              </span>
                            </div>
                          </td>
                          <td className="border border-slate-300 p-1.5 align-top break-words">
                            {row.technicalEvidences.length > 0 ? (
                              <ul className="list-disc pl-3.5 space-y-0.5 text-[9.5px] text-red-600 font-medium">
                                {row.technicalEvidences.map((ev, i) => (
                                  <li key={i} className="leading-tight">{ev}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-slate-400 italic text-[10px]">Chưa phát hiện tool crack ngoại vi</span>
                            )}
                            {row.canReuseOemBios && (
                              <p className="mt-1 text-[9.5px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-1 py-0.5 rounded font-medium">
                                OEM Key BIOS: {row.oemKeyInFirmware}
                              </p>
                            )}
                          </td>
                          <td className="border border-slate-300 p-1.5 align-top break-words">
                            <p className="text-[10px] leading-relaxed font-medium text-slate-800">
                              {row.actionPlan}
                            </p>
                          </td>
                          <td className="border border-slate-300 p-1.5 text-right font-semibold text-xs align-top whitespace-nowrap">
                            {row.calculatedCost > 0 ? (
                              <span className="text-red-700 font-bold">
                                {row.calculatedCost.toLocaleString("vi-VN")} đ
                              </span>
                            ) : (
                              <span className="text-emerald-700 font-medium">0 đ (OEM)</span>
                            )}
                          </td>
                        </tr>
                      ))}

                      {/* Dòng tổng cộng chi phí */}
                      <tr className="bg-slate-100 font-bold">
                        <td colSpan={5} className="border border-slate-300 p-2 text-right uppercase text-xs">
                          Tổng dự toán kinh phí khắc phục ({stats.nonCompliantCount} máy tính):
                        </td>
                        <td className="border border-slate-300 p-2 text-right text-red-700 text-xs font-bold whitespace-nowrap">
                          {stats.totalEstimatedCost.toLocaleString("vi-VN")} đ
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. CHỮ KÝ XÁC NHẬN NỘI BỘ DOANH NGHIỆP */}
            <div
              className="grid grid-cols-3 gap-6 text-center mt-10 pt-5 border-t-2 border-slate-200"
              style={{ fontSize: printTheme.sizes.body }}
            >
              <div>
                <p className="font-bold text-slate-900 uppercase text-xs">1. Người lập báo cáo</p>
                <p className="italic text-[10px] text-slate-500">(Ký và ghi rõ họ tên)</p>
                <div className="h-16"></div>
                <p className="font-bold text-slate-800 text-xs">Chuyên viên IT</p>
                <p className="text-[10px] text-slate-500">Khối Vận hành CNTT (ITO)</p>
              </div>

              <div>
                <p className="font-bold text-slate-900 uppercase text-xs">2. Khối Vận hành CNTT (ITO)</p>
                <p className="italic text-[10px] text-slate-500">(Ký duyệt phương án kỹ thuật)</p>
                <div className="h-16"></div>
                <p className="font-bold text-slate-800 text-xs">Trưởng bộ phận ITO</p>
                <p className="text-[10px] text-slate-500">Khối Vận hành CNTT</p>
              </div>

              <div>
                <p className="font-bold text-slate-900 uppercase text-xs">3. Ban Giám đốc (BOD)</p>
                <p className="italic text-[10px] text-slate-500">(Phê duyệt chủ trương & ngân sách)</p>
                <div className="h-16"></div>
                <p className="font-bold text-slate-800 text-xs">Tổng Giám đốc / Đại diện BOD</p>
                <p className="text-[10px] text-slate-500">Ban Giám đốc Doanh nghiệp</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </DialogContent>
    </Dialog>
  );
};
