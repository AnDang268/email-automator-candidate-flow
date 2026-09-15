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
  Laptop,
  FileText,
  Briefcase,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Columns,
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
import { KTT_LOGO_BASE64 } from "@/utils/logoBase64";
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
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(100);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 10, 150));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 10, 60));
  const handleZoomReset = () => setZoom(100);

  const stats = calculateAuditStats(data, config);
  const todayStr = new Date().toLocaleDateString("vi-VN");
  const isLandscape = orientation === "landscape";

  // Các chỉ số thống kê & dự toán bổ sung
  const nonComplianceRate = stats.checked > 0 ? Math.round((stats.nonCompliantCount / stats.checked) * 100) : 0;
  const winNeedBuyCount = Math.max(
    0,
    (stats.winCrackCount + stats.winWrongEditionCount + stats.winUnlicensedCount) - stats.oemReusableCount
  );
  const officeNeedBuyCount = stats.officeCrackCount + stats.officeUnlicensedCount;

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

  // Xuất file PDF từng trang chuẩn A4 (Ngang 297mm x 210mm hoặc Dọc 210mm x 297mm) bằng html2canvas + jsPDF
  const handleExportPdf = async () => {
    if (!reportRef.current) return;
    setIsExportingPdf(true);

    try {
      toast({
        title: "Đang tạo file PDF...",
        description: `Hệ thống đang xuất bản từng trang chuẩn khổ A4 ${isLandscape ? "Ngang" : "Dọc"} độ nét cao.`,
      });

      // Lấy tất cả các trang .a4-page-sheet được render
      const pageElements = reportRef.current.querySelectorAll<HTMLElement>(".a4-page-sheet");

      const pdf = new jsPDF(isLandscape ? "l" : "p", "mm", "a4");
      const pdfWidth = isLandscape ? 297 : 210;
      const pdfHeight = isLandscape ? 210 : 297;

      if (pageElements.length > 0) {
        for (let i = 0; i < pageElements.length; i++) {
          const pageEl = pageElements[i];
          if (i > 0) {
            pdf.addPage("a4", isLandscape ? "l" : "p");
          }

          // Render canvas độ nét cao với tỉ lệ chuẩn
          const canvas = await html2canvas(pageEl, {
            scale: 2, // 2x độ phân giải để bản in siêu nét
            backgroundColor: "#ffffff",
            useCORS: true,
            allowTaint: true,
            logging: false,
            windowWidth: isLandscape ? 1200 : 850,
          });

          const imgData = canvas.toDataURL("image/png");
          pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "FAST");
        }
      } else {
        const canvas = await html2canvas(reportRef.current, {
          scale: 2,
          backgroundColor: "#ffffff",
          useCORS: true,
          logging: false,
          windowWidth: isLandscape ? 1200 : 850,
        });
        const imgData = canvas.toDataURL("image/png");
        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "FAST");
      }

      const prefix =
        reportView === "executive"
          ? "BaoCao_QuanTri_BOD"
          : reportView === "detailed"
          ? "BaoCao_ChiTiet_ITO"
          : "BaoCao_ToanDien";
      const orientationSuffix = isLandscape ? "Ngang" : "Doc";
      const fileName = `${prefix}_${orientationSuffix}_${new Date().toISOString().split("T")[0]}.pdf`;
      pdf.save(fileName);

      toast({
        title: "Xuất file PDF thành công!",
        description: `Tệp ${fileName} đã được tải về chuẩn xác theo khổ in A4.`,
      });
    } catch (error) {
      console.error("Lỗi xuất PDF:", error);
      toast({
        title: "Lỗi xuất PDF",
        description: "Có lỗi xảy ra khi tạo tệp PDF. Bạn có thể sử dụng nút 'In báo cáo A4' để Lưu dạng PDF trực tiếp.",
        variant: "destructive",
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Chia nhỏ danh sách máy vi phạm thành các trang (Khổ ngang: 6 máy/trang để vừa chiều cao 210mm; Khổ dọc: 9 máy/trang)
  const DETAILED_CHUNK_SIZE = isLandscape ? 6 : 9;
  const nonCompliantChunks: (typeof stats.nonCompliantRecords)[] = [];
  for (let i = 0; i < stats.nonCompliantRecords.length; i += DETAILED_CHUNK_SIZE) {
    nonCompliantChunks.push(stats.nonCompliantRecords.slice(i, i + DETAILED_CHUNK_SIZE));
  }
  if (nonCompliantChunks.length === 0) {
    nonCompliantChunks.push([]);
  }

  // Component Header Doanh nghiệp dùng chung bằng bảng cố định (chống vỡ layout khi html2canvas chạy)
  const renderCorporateHeader = (subTitleText?: string) => (
    <table style={{ width: "100%", borderCollapse: "collapse", border: "none", marginBottom: isLandscape ? "10px" : "16px" }}>
      <tbody>
        <tr>
          <td style={{ width: "60%", verticalAlign: "top" }}>
            <table style={{ borderCollapse: "collapse", border: "none" }}>
              <tbody>
                <tr>
                  <td style={{ verticalAlign: "middle", paddingRight: "12px" }}>
                    <img
                      src={KTT_LOGO_BASE64}
                      alt="Logo Kiên Thành Tín"
                      style={{ width: isLandscape ? "44px" : "52px", height: isLandscape ? "44px" : "52px", objectFit: "contain", display: "block" }}
                    />
                  </td>
                  <td style={{ verticalAlign: "middle" }}>
                    <div style={{ fontWeight: 800, textTransform: "uppercase", fontSize: isLandscape ? "11.5px" : "12.5px", color: "#0f172a", letterSpacing: "0.02em", lineHeight: "1.25" }}>
                      CÔNG TY TNHH KIÊN THÀNH TÍN
                    </div>
                    <div style={{ fontSize: isLandscape ? "9.5px" : "10.5px", fontWeight: 600, color: "#334155", marginTop: "1px" }}>
                      Khối Vận hành Công nghệ Thông tin (ITO - IT Operations)
                    </div>
                    <div style={{ fontSize: isLandscape ? "8.5px" : "9.5px", color: "#64748b", marginTop: "1px" }}>
                      {subTitleText || "Hệ thống Quản lý Giám sát Bản quyền & Tài sản Thiết bị CNTT"}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
          <td style={{ width: "40%", verticalAlign: "top", textAlign: "right" }}>
            <div style={{ display: "inline-block", padding: "2px 8px", backgroundColor: "#f1f5f9", color: "#334155", fontFamily: "monospace", fontWeight: 700, fontSize: "9px", textTransform: "uppercase", border: "1px solid #cbd5e1", borderRadius: "4px", marginBottom: "2px" }}>
              MÃ TÀI LIỆU: KTT-ITO-LIC-{new Date().getFullYear()}
            </div>
            <div style={{ fontSize: isLandscape ? "9.5px" : "10.5px", color: "#475569", fontWeight: 500 }}>
              Ngày lập báo cáo: <strong>{todayStr}</strong>
            </div>
            <div style={{ fontSize: "9px", color: "#64748b" }}>
              Phạm vi: Toàn bộ máy tính & thiết bị công ty
            </div>
            <div style={{ fontSize: "9px", color: "#dc2626", fontWeight: 700, textTransform: "uppercase", marginTop: "1px", letterSpacing: "0.03em" }}>
              ● LƯU HÀNH NỘI BỘ - BẢO MẬT (CONFIDENTIAL)
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );

  // Component Khối Kính gửi định dạng bảng chuẩn (tránh bug flex/gap của html2canvas)
  const renderRecipientBlock = () => (
    <div style={{ backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "6px", padding: isLandscape ? "6px 10px" : "8px 12px", marginBottom: isLandscape ? "10px" : "14px" }}>
      <div style={{ fontWeight: 700, fontSize: isLandscape ? "10px" : "11px", marginBottom: "3px", color: "#0f172a" }}>Kính gửi:</div>
      <table style={{ width: "100%", borderCollapse: "collapse", border: "none", fontSize: isLandscape ? "9.5px" : "10.5px", lineHeight: "1.4" }}>
        <tbody>
          <tr>
            <td style={{ width: "50%", verticalAlign: "top", paddingRight: "10px" }}>
              <strong style={{ color: "#1e293b" }}>1. Ban Giám đốc (BOD):</strong> Thẩm định hiện trạng rủi ro, thông qua chủ trương và phê duyệt ngân sách chuẩn hóa bản quyền.
            </td>
            <td style={{ width: "50%", verticalAlign: "top", paddingLeft: "10px", borderLeft: "1px solid #cbd5e1" }}>
              <strong style={{ color: "#1e293b" }}>2. Khối Vận hành CNTT (ITO):</strong> Chỉ đạo kỹ thuật, trực tiếp thực thi phương án xử lý và quản lý tài sản phần mềm.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  // Component Bảng Chữ ký 3 bên định dạng Table
  const renderSignatureTable = () => (
    <table style={{ width: "100%", borderCollapse: "collapse", border: "none", marginTop: isLandscape ? "10px" : "20px", textAlign: "center", fontSize: printTheme.sizes.body }}>
      <tbody>
        <tr>
          <td style={{ width: "33.33%", verticalAlign: "top" }}>
            <p style={{ fontWeight: 700, textTransform: "uppercase", fontSize: isLandscape ? "10px" : "11px", color: "#0f172a", margin: 0 }}>1. Người lập báo cáo</p>
            <p style={{ fontStyle: "italic", fontSize: "9px", color: "#64748b", margin: "2px 0 0 0" }}>(Ký và ghi rõ họ tên)</p>
            <div style={{ height: isLandscape ? "35px" : "50px" }}></div>
            <p style={{ fontWeight: 700, fontSize: isLandscape ? "10px" : "11px", color: "#1e293b", margin: 0 }}>Chuyên viên IT</p>
            <p style={{ fontSize: "9px", color: "#64748b", margin: "1px 0 0 0" }}>Khối Vận hành CNTT (ITO)</p>
          </td>
          <td style={{ width: "33.33%", verticalAlign: "top" }}>
            <p style={{ fontWeight: 700, textTransform: "uppercase", fontSize: isLandscape ? "10px" : "11px", color: "#0f172a", margin: 0 }}>2. Khối Vận hành CNTT (ITO)</p>
            <p style={{ fontStyle: "italic", fontSize: "9px", color: "#64748b", margin: "2px 0 0 0" }}>(Ký duyệt phương án kỹ thuật)</p>
            <div style={{ height: isLandscape ? "35px" : "50px" }}></div>
            <p style={{ fontWeight: 700, fontSize: isLandscape ? "10px" : "11px", color: "#1e293b", margin: 0 }}>Trưởng bộ phận ITO</p>
            <p style={{ fontSize: "9px", color: "#64748b", margin: "1px 0 0 0" }}>Khối Vận hành CNTT</p>
          </td>
          <td style={{ width: "33.33%", verticalAlign: "top" }}>
            <p style={{ fontWeight: 700, textTransform: "uppercase", fontSize: isLandscape ? "10px" : "11px", color: "#0f172a", margin: 0 }}>3. Ban Giám đốc (BOD)</p>
            <p style={{ fontStyle: "italic", fontSize: "9px", color: "#64748b", margin: "2px 0 0 0" }}>(Phê duyệt chủ trương & ngân sách)</p>
            <div style={{ height: isLandscape ? "35px" : "50px" }}></div>
            <p style={{ fontWeight: 700, fontSize: isLandscape ? "10px" : "11px", color: "#1e293b", margin: 0 }}>Tổng Giám đốc / Đại diện BOD</p>
            <p style={{ fontSize: "9px", color: "#64748b", margin: "1px 0 0 0" }}>Ban Giám đốc Doanh nghiệp</p>
          </td>
        </tr>
      </tbody>
    </table>
  );

  // Render Bảng I: TỔNG QUAN TÌNH TRẠNG & CHỈ SỐ TUÂN THỦ BẢN QUYỀN
  const renderSection1Table = () => (
    <div>
      <div
        style={{
          fontSize: printTheme.sizes.subtitle,
          fontWeight: 700,
          textTransform: "uppercase",
          color: "#0f172a",
          borderLeft: "4px solid #0f172a",
          paddingLeft: "8px",
          marginBottom: "6px",
        }}
      >
        I. TỔNG QUAN TÌNH TRẠNG & CHỈ SỐ TUÂN THỦ
      </div>

      <table
        className="w-full table-fixed border-collapse border border-slate-300 text-left mb-1"
        style={{ fontSize: printTheme.sizes.tableCell }}
      >
        <thead>
          <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
            <th className="border border-slate-300 p-1.5 font-bold text-center w-[8%]">STT</th>
            <th className="border border-slate-300 p-1.5 font-bold w-[38%]">Chỉ số kiểm định</th>
            <th className="border border-slate-300 p-1.5 font-bold text-center w-[16%]">Số lượng</th>
            <th className="border border-slate-300 p-1.5 font-bold text-center w-[12%]">Tỷ lệ</th>
            <th className="border border-slate-300 p-1.5 font-bold w-[26%]">Đánh giá chuyên môn IT</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-300 p-1.5 text-center font-mono">1</td>
            <td className="border border-slate-300 p-1.5 font-medium">Tổng số máy tính quản lý</td>
            <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.total} máy</td>
            <td className="border border-slate-300 p-1.5 text-center font-semibold">100%</td>
            <td className="border border-slate-300 p-1.5 text-slate-600">Toàn bộ PC để bàn và Laptop</td>
          </tr>
          <tr>
            <td className="border border-slate-300 p-1.5 text-center font-mono">2</td>
            <td className="border border-slate-300 p-1.5 font-medium">Đã kiểm tra kỹ thuật thực tế</td>
            <td className="border border-slate-300 p-1.5 text-center font-bold text-blue-700">{stats.checked} máy</td>
            <td className="border border-slate-300 p-1.5 text-center font-semibold text-blue-700">{stats.auditRate}%</td>
            <td className="border border-slate-300 p-1.5 text-slate-600">Trích xuất Registry & WMI</td>
          </tr>
          <tr className="bg-emerald-50/50">
            <td className="border border-slate-300 p-1.5 text-center font-mono">3</td>
            <td className="border border-slate-300 p-1.5 font-semibold text-emerald-800">Đạt chuẩn bản quyền hợp pháp</td>
            <td className="border border-slate-300 p-1.5 text-center font-bold text-emerald-700">{stats.compliantCount} máy</td>
            <td className="border border-slate-300 p-1.5 text-center font-bold text-emerald-700">{stats.complianceRate}%</td>
            <td className="border border-slate-300 p-1.5 text-emerald-700">Windows & Office chính hãng</td>
          </tr>
          <tr className="bg-red-50/50">
            <td className="border border-slate-300 p-1.5 text-center font-mono">4</td>
            <td className="border border-slate-300 p-1.5 font-bold text-red-700">Không đạt chuẩn (Cần xử lý)</td>
            <td className="border border-slate-300 p-1.5 text-center font-bold text-red-700">{stats.nonCompliantCount} máy</td>
            <td className="border border-slate-300 p-1.5 text-center font-bold text-red-700">{nonComplianceRate}%</td>
            <td className="border border-slate-300 p-1.5 text-red-700 font-medium">Tool crack hoặc thiếu bản quyền</td>
          </tr>
          <tr>
            <td className="border border-slate-300 p-1.5 text-center font-mono">5</td>
            <td className="border border-slate-300 p-1.5 font-medium">Thiết bị có sẵn khóa OEM BIOS</td>
            <td className="border border-slate-300 p-1.5 text-center font-bold text-blue-700">{stats.oemReusableCount} máy</td>
            <td className="border border-slate-300 p-1.5 text-center font-medium">-</td>
            <td className="border border-slate-300 p-1.5 text-blue-700 font-medium">Tái kích hoạt 0 VNĐ</td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  // Render Bảng II: DỰ TOÁN KINH PHÍ & ĐỀ XUẤT MUA SẮM
  const renderSection2Table = () => (
    <div>
      <div
        style={{
          fontSize: printTheme.sizes.subtitle,
          fontWeight: 700,
          textTransform: "uppercase",
          color: "#0f172a",
          borderLeft: "4px solid #0f172a",
          paddingLeft: "8px",
          marginBottom: "6px",
        }}
      >
        II. DỰ TOÁN KINH PHÍ & ĐỀ XUẤT MUA SẮM
      </div>

      <table
        className="w-full table-fixed border-collapse border border-slate-300 text-left mb-1"
        style={{ fontSize: printTheme.sizes.tableCell }}
      >
        <thead>
          <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
            <th className="border border-slate-300 p-1.5 font-bold text-center w-[8%]">STT</th>
            <th className="border border-slate-300 p-1.5 font-bold w-[36%]">Hạng mục bản quyền</th>
            <th className="border border-slate-300 p-1.5 font-bold text-center w-[14%]">Số lượng</th>
            <th className="border border-slate-300 p-1.5 font-bold text-right w-[18%]">Đơn giá</th>
            <th className="border border-slate-300 p-1.5 font-bold text-right w-[24%]">Thành tiền (VNĐ)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-300 p-1.5 text-center font-mono">1</td>
            <td className="border border-slate-300 p-1.5 font-medium">Windows 10/11 Pro mới</td>
            <td className="border border-slate-300 p-1.5 text-center font-bold">{winNeedBuyCount} máy</td>
            <td className="border border-slate-300 p-1.5 text-right font-mono">{(config.winPrice || 3000000).toLocaleString("vi-VN")} đ</td>
            <td className="border border-slate-300 p-1.5 text-right font-mono font-medium">
              {stats.winCost.toLocaleString("vi-VN")} đ
            </td>
          </tr>
          <tr>
            <td className="border border-slate-300 p-1.5 text-center font-mono">2</td>
            <td className="border border-slate-300 p-1.5 font-medium">
              Office (Tối ưu Family chia sẻ)
            </td>
            <td className="border border-slate-300 p-1.5 text-center font-bold">{officeNeedBuyCount} người</td>
            <td className="border border-slate-300 p-1.5 text-right font-mono">~{Math.round((config.officeFamilyPrice || 4000000) / (config.officeSharedUsersCount || 6)).toLocaleString("vi-VN")} đ/năm</td>
            <td className="border border-slate-300 p-1.5 text-right font-mono font-medium">
              {stats.officeCost.toLocaleString("vi-VN")} đ
            </td>
          </tr>
          <tr className="bg-emerald-50">
            <td className="border border-slate-300 p-1.5 text-center font-mono font-bold text-emerald-700">★</td>
            <td colSpan={3} className="border border-slate-300 p-1.5 font-bold text-emerald-800">
              Tiết kiệm từ khóa BIOS OEM gốc có sẵn ({stats.oemReusableCount} máy):
            </td>
            <td className="border border-slate-300 p-1.5 text-right font-mono font-bold text-emerald-700">
              - {stats.savedCostFromOem.toLocaleString("vi-VN")} đ
            </td>
          </tr>
          <tr className="bg-slate-100 font-bold">
            <td colSpan={4} className="border border-slate-300 p-2 text-right uppercase text-slate-900">
              Tổng ngân sách đề xuất phê duyệt:
            </td>
            <td className="border border-slate-300 p-2 text-right font-mono text-red-700 text-xs font-black">
              {stats.totalEstimatedCost.toLocaleString("vi-VN")} đ
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  // Section III: Lộ trình 3 giai đoạn
  const renderSection3Roadmap = () => (
    <div style={{ marginBottom: isLandscape ? "0" : "14px" }}>
      <div
        style={{
          fontSize: printTheme.sizes.subtitle,
          fontWeight: 700,
          textTransform: "uppercase",
          color: "#0f172a",
          borderLeft: "4px solid #0f172a",
          paddingLeft: "8px",
          marginBottom: "6px",
        }}
      >
        III. LỘ TRÌNH 3 GIAI ĐOẠN XỬ LÝ NHANH GỌN CỦA IT
      </div>
      <div style={{ backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "6px", padding: isLandscape ? "8px 12px" : "10px 14px", fontSize: isLandscape ? "9.5px" : "10.5px", lineHeight: "1.5" }}>
        <div style={{ marginBottom: "5px" }}>
          <strong style={{ color: "#0f172a" }}>1. Giai đoạn 1 (Làm sạch an ninh):</strong> Chạy script dọn dẹp crack, gỡ bỏ toàn bộ server KMS lậu và các tác vụ ngầm độc hại.
        </div>
        <div style={{ marginBottom: "5px" }}>
          <strong style={{ color: "#0f172a" }}>2. Giai đoạn 2 (Tận dụng OEM gốc):</strong> Cài đặt lại đúng phiên bản theo key OEM trong phần cứng BIOS cho <strong>{stats.oemReusableCount} máy</strong> để tự nhận bản quyền số vĩnh viễn (Chi phí 0 VNĐ).
        </div>
        <div>
          <strong style={{ color: "#0f172a" }}>3. Giai đoạn 3 (Cấp phát bản quyền chính thức):</strong> Kích hoạt tài khoản Microsoft 365 và key Windows bổ sung cho các máy còn lại, dán tem quản lý tài sản IT.
        </div>
      </div>
    </div>
  );

  // Section IV: Đánh giá rủi ro & kiến nghị
  const renderSection4Risk = () => (
    <div style={{ marginBottom: isLandscape ? "0" : "16px" }}>
      <div
        style={{
          fontSize: printTheme.sizes.subtitle,
          fontWeight: 700,
          textTransform: "uppercase",
          color: "#0f172a",
          borderLeft: "4px solid #0f172a",
          paddingLeft: "8px",
          marginBottom: "6px",
        }}
      >
        IV. ĐÁNH GIÁ RỦI RO & KIẾN NGHỊ BAN GIÁM ĐỐC (BOD)
      </div>

      <div className="space-y-2">
        <div style={{ backgroundColor: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "6px", padding: isLandscape ? "7px 10px" : "10px 12px" }}>
          <div style={{ fontWeight: 700, color: "#1e3a8a", fontSize: isLandscape ? "10px" : "11px", marginBottom: "2px" }}>
            1. Khía cạnh Quản trị & Pháp lý Doanh nghiệp:
          </div>
          <div style={{ fontSize: isLandscape ? "9px" : "10px", color: "#1e293b", lineHeight: "1.4" }}>
            Việc sử dụng phần mềm không bản quyền tiềm ẩn rủi ro lớn khi có cơ quan chức năng kiểm tra đột xuất. Chuẩn hóa bản quyền giúp công ty tự tin làm việc với đối tác, khách hàng lớn và vượt qua các kỳ đánh giá an toàn ISO.
          </div>
        </div>
        <div style={{ backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "6px", padding: isLandscape ? "7px 10px" : "10px 12px" }}>
          <div style={{ fontWeight: 700, color: "#0f172a", fontSize: isLandscape ? "10px" : "11px", marginBottom: "2px" }}>
            2. Khía cạnh Vận hành Hạ tầng & An toàn CNTT:
          </div>
          <div style={{ fontSize: isLandscape ? "9px" : "10px", color: "#1e293b", lineHeight: "1.4" }}>
            Khối ITO cam kết phương án tiết kiệm tối đa nhờ rà soát phần cứng BIOS OEM, chỉ mua đúng số lượng thực sự thiếu. Đồng thời thiết lập chính sách khóa quyền cài đặt để ngăn chặn tái diễn.
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-layout="full-screen"
        className={cn(
          "flex flex-col p-0 gap-0 overflow-hidden bg-slate-900 border border-slate-700 shadow-2xl transition-all duration-200 print:border-none print:shadow-none print:bg-white print:p-0",
          isFullscreen
            ? "!fixed !inset-0 !left-0 !top-0 !translate-x-0 !translate-y-0 !w-screen !h-screen !max-w-none !max-h-none !rounded-none z-[100]"
            : "!fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 !w-[98vw] !max-w-[1700px] !h-[96vh] !max-h-[96vh] rounded-xl z-50"
        )}
        style={{
          width: isFullscreen ? "100vw" : "98vw",
          maxWidth: isFullscreen ? "100vw" : "1700px",
          height: isFullscreen ? "100vh" : "96vh",
          maxHeight: isFullscreen ? "100vh" : "96vh",
          top: isFullscreen ? "0" : "50%",
          left: isFullscreen ? "0" : "50%",
          transform: isFullscreen ? "none" : "translate(-50%, -50%)",
          borderRadius: isFullscreen ? 0 : "0.75rem",
          fontFamily: printTheme.fontFamily,
        }}
      >
        {/* TOP BAR: BROWSER PRINT PREVIEW CHROME (Đồng bộ chuẩn khung in rộng rãi như Trang chính) */}
        <div className="bg-slate-900 text-white px-5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0 select-none print:hidden">
          {/* Cụm trái: Logo & Tiêu đề */}
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={KTT_LOGO_BASE64}
              alt="Logo Kiên Thành Tín"
              className="h-8 w-8 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-sm font-bold text-white truncate">
                  Xem trước Bản in Báo cáo Bản quyền IT
                </DialogTitle>
                <Badge className="bg-slate-800 text-slate-300 border-slate-700 text-[10px] px-1.5 py-0 font-medium">
                  {isLandscape ? "Khổ A4 Ngang (297 × 210 mm)" : "Khổ A4 Dọc (210 × 297 mm)"}
                </Badge>
              </div>
              <DialogDescription className="text-[11px] text-slate-400 truncate mt-0.5">
                Mã tài liệu: KTT-ITO-LIC-{new Date().getFullYear()} • Lưu hành nội bộ - Bảo mật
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

          {/* Cụm phải: Orientation Switcher, Zoom controls, Action buttons & Window controls */}
          <div className="flex items-center gap-2 shrink-0 pr-8">
            {/* Bộ chuyển đổi Khổ ngang / Khổ dọc */}
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-slate-300">
              <button
                type="button"
                onClick={() => setOrientation("landscape")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                  orientation === "landscape"
                    ? "bg-indigo-600 text-white shadow-sm font-bold"
                    : "text-slate-300 hover:text-white"
                }`}
                title="Khổ ngang chuẩn A4 (297 × 210 mm) - Xem bảng dữ liệu rộng rãi như trang chính"
              >
                <Columns className="w-3.5 h-3.5" />
                Khổ ngang
              </button>
              <button
                type="button"
                onClick={() => setOrientation("portrait")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                  orientation === "portrait"
                    ? "bg-indigo-600 text-white shadow-sm font-bold"
                    : "text-slate-300 hover:text-white"
                }`}
                title="Khổ dọc chuẩn A4 (210 × 297 mm)"
              >
                <FileText className="w-3.5 h-3.5" />
                Khổ dọc
              </button>
            </div>

            {/* Bộ điều khiển thu phóng trang A4 */}
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-slate-300">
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
              {isExportingPdf ? "Đang tạo..." : "Tải PDF (.pdf)"}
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
              Tổng máy: <strong className="text-white">{stats.total}</strong>
            </span>
            <span className="text-slate-600">•</span>
            <span>
              Đã kiểm tra: <strong className="text-blue-400">{stats.checked} máy ({stats.auditRate}%)</strong>
            </span>
            <span className="text-slate-600">•</span>
            <span>
              Đạt chuẩn: <strong className="text-emerald-400">{stats.compliantCount} máy ({stats.complianceRate}%)</strong>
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
            * Đang hiển thị: <span className="text-slate-200 font-semibold">{isLandscape ? "Khổ ngang (297×210mm)" : "Khổ dọc (210×297mm)"}</span>. Nhấn &apos;In báo cáo A4&apos; hoặc &apos;Tải PDF&apos; để xuất bản.
          </div>
        </div>

        {/* KHUNG XEM TRƯỚC BẢN IN A4 (Print Canvas Desk rộng rãi) */}
        <div className="flex-1 overflow-auto p-4 sm:p-8 flex flex-col items-center bg-slate-300/80 dark:bg-slate-950 relative">
          <div
            ref={reportRef}
            id="printable-license-report"
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: "top center",
              marginBottom: zoom > 100 ? `${(zoom - 100) * 4.5}mm` : "3rem",
            }}
            className="transition-transform duration-150 flex flex-col items-center gap-8 print:transform-none print:m-0 print:gap-0"
          >
            {/* CSS Print chuyên dụng chuẩn A4 */}
            <style>{`
              @media print {
                @page {
                  size: A4 ${orientation};
                  margin: 8mm 8mm 8mm 8mm;
                }
                body {
                  background-color: #fff !important;
                  color: #000 !important;
                }
                .a4-page-sheet {
                  width: 100% !important;
                  min-width: 0 !important;
                  max-width: none !important;
                  min-height: ${isLandscape ? "194mm" : "277mm"} !important;
                  height: auto !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  margin-bottom: 0 !important;
                  box-shadow: none !important;
                  border: none !important;
                  transform: none !important;
                  page-break-after: always !important;
                  break-after: page !important;
                }
                .a4-page-sheet:last-child {
                  page-break-after: auto !important;
                  break-after: auto !important;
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
              }
            `}</style>

            {/* ========================================================================= */}
            {/* 1. NỘI DUNG BÁO CÁO QUẢN TRỊ (BOD) HOẶC PHẦN ĐẦU CỦA BÁO CÁO TOÀN DIỆN      */}
            {/* Gồm 2 trang A4 chuẩn xác: Trang 1 (KPI & Ngân sách) và Trang 2 (Rủi ro & Ký) */}
            {/* ========================================================================= */}
            {(reportView === "executive" || reportView === "full") && (
              <>
                {/* --- TRANG 1 / 2 BÁO CÁO QUẢN TRỊ --- */}
                <div
                  className={cn(
                    "a4-page-sheet bg-white text-slate-900 shadow-[0_12px_45px_rgba(0,0,0,0.22)] border border-slate-300 relative flex flex-col justify-between print:shadow-none print:border-none print:p-0 print:m-0 print:w-full print:max-w-none print:min-h-0",
                    isLandscape
                      ? "w-[297mm] min-w-[297mm] max-w-[297mm] min-h-[210mm] p-7"
                      : "w-[210mm] min-w-[210mm] max-w-[210mm] min-h-[297mm] p-10 sm:p-12"
                  )}
                  style={{ fontFamily: printTheme.fontFamily, fontSize: printTheme.sizes.body }}
                >
                  <div>
                    {/* Header Doanh nghiệp KTT */}
                    {renderCorporateHeader()}

                    {/* Tiêu đề Báo cáo */}
                    <div style={{ textAlign: "center", margin: isLandscape ? "10px 0" : "18px 0" }}>
                      <h1
                        style={{
                          fontSize: printTheme.sizes.title,
                          fontWeight: 800,
                          textTransform: "uppercase",
                          color: "#0f172a",
                          letterSpacing: "0.02em",
                          margin: 0,
                        }}
                      >
                        BÁO CÁO QUẢN TRỊ BẢN QUYỀN HỆ THỐNG & DỰ TOÁN NGÂN SÁCH
                      </h1>
                      <p style={{ fontStyle: "italic", fontSize: printTheme.sizes.small, color: "#475569", marginTop: "3px", fontWeight: 500 }}>
                        (Tờ trình thẩm định chuyên môn phục vụ Ban Giám đốc - BOD xem xét & phê duyệt chủ trương)
                      </p>
                    </div>

                    {/* Khối Kính gửi */}
                    {renderRecipientBlock()}

                    {/* Nội dung bảng Trang 1: Khổ ngang chia 2 cột song song; Khổ dọc hiển thị dạng cột đơn */}
                    {isLandscape ? (
                      <div className="grid grid-cols-2 gap-5 mb-2">
                        {renderSection1Table()}
                        {renderSection2Table()}
                      </div>
                    ) : (
                      <div className="space-y-4 mb-2">
                        {renderSection1Table()}
                        {renderSection2Table()}
                      </div>
                    )}
                  </div>

                  {/* Footer Trang 1 */}
                  <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "9px", color: "#64748b" }}>
                    <span>CÔNG TY TNHH KIÊN THÀNH TÍN - HỒ SƠ KIỂM ĐỊNH BẢN QUYỀN IT</span>
                    <span>Trang 1 / 2 • Lưu hành nội bộ</span>
                  </div>
                </div>

                {/* --- TRANG 2 / 2 BÁO CÁO QUẢN TRỊ --- */}
                <div
                  className={cn(
                    "a4-page-sheet bg-white text-slate-900 shadow-[0_12px_45px_rgba(0,0,0,0.22)] border border-slate-300 relative flex flex-col justify-between print:shadow-none print:border-none print:p-0 print:m-0 print:w-full print:max-w-none print:min-h-0",
                    isLandscape
                      ? "w-[297mm] min-w-[297mm] max-w-[297mm] min-h-[210mm] p-7"
                      : "w-[210mm] min-w-[210mm] max-w-[210mm] min-h-[297mm] p-10 sm:p-12"
                  )}
                  style={{ fontFamily: printTheme.fontFamily, fontSize: printTheme.sizes.body }}
                >
                  <div>
                    {/* Header Thu gọn cho Trang 2 */}
                    {renderCorporateHeader("Phần 2: Kế hoạch triển khai, Phân tích rủi ro & Phê duyệt")}

                    {/* Nội dung Trang 2: Khổ ngang chia 2 cột; Khổ dọc hiển thị nối tiếp */}
                    {isLandscape ? (
                      <div className="grid grid-cols-2 gap-5 mb-3">
                        {renderSection3Roadmap()}
                        {renderSection4Risk()}
                      </div>
                    ) : (
                      <div className="space-y-4 mb-4">
                        {renderSection3Roadmap()}
                        {renderSection4Risk()}
                      </div>
                    )}

                    {/* V. BẢNG KÝ DUYỆT 3 BÊN */}
                    {renderSignatureTable()}
                  </div>

                  {/* Footer Trang 2 */}
                  <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "9px", color: "#64748b" }}>
                    <span>CÔNG TY TNHH KIÊN THÀNH TÍN - HỒ SƠ KIỂM ĐỊNH BẢN QUYỀN IT</span>
                    <span>Trang 2 / 2 • Phê duyệt chủ trương ngân sách</span>
                  </div>
                </div>
              </>
            )}

            {/* ========================================================================= */}
            {/* 2. NỘI DUNG BÁO CÁO KỸ THUẬT CHI TIẾT (ITO)                              */}
            {/* Danh sách từng máy vi phạm, phân bổ mỗi trang A4 chống tràn trang         */}
            {/* ========================================================================= */}
            {(reportView === "detailed" || reportView === "full") && (
              <>
                {nonCompliantChunks.map((chunk, chunkIdx) => {
                  const isLastChunk = chunkIdx === nonCompliantChunks.length - 1;
                  const pageNum = (reportView === "full" ? 2 : 0) + chunkIdx + 1;
                  const totalPages = (reportView === "full" ? 2 : 0) + nonCompliantChunks.length;

                  return (
                    <div
                      key={chunkIdx}
                      className={cn(
                        "a4-page-sheet bg-white text-slate-900 shadow-[0_12px_45px_rgba(0,0,0,0.22)] border border-slate-300 relative flex flex-col justify-between print:shadow-none print:border-none print:p-0 print:m-0 print:w-full print:max-w-none print:min-h-0",
                        isLandscape
                          ? "w-[297mm] min-w-[297mm] max-w-[297mm] min-h-[210mm] p-7"
                          : "w-[210mm] min-w-[210mm] max-w-[210mm] min-h-[297mm] p-10 sm:p-12"
                      )}
                      style={{ fontFamily: printTheme.fontFamily, fontSize: printTheme.sizes.body }}
                    >
                      <div>
                        {/* Header Doanh nghiệp */}
                        {renderCorporateHeader(`Báo cáo Kỹ thuật Chi tiết - Danh sách máy vi phạm (Tập ${chunkIdx + 1})`)}

                        {chunkIdx === 0 && (
                          <>
                            <div style={{ textAlign: "center", margin: isLandscape ? "8px 0" : "14px 0" }}>
                              <h1
                                style={{
                                  fontSize: printTheme.sizes.title,
                                  fontWeight: 800,
                                  textTransform: "uppercase",
                                  color: "#0f172a",
                                  letterSpacing: "0.02em",
                                  margin: 0,
                                }}
                              >
                                BÁO CÁO KỸ THUẬT CHI TIẾT VI PHẠM & PHƯƠNG ÁN XỬ LÝ IT
                              </h1>
                              <p style={{ fontStyle: "italic", fontSize: printTheme.sizes.small, color: "#475569", marginTop: "2px", fontWeight: 500 }}>
                                (Danh mục chi tiết từng thiết bị vi phạm bản quyền kèm bằng chứng kỹ thuật và lộ trình khắc phục)
                              </p>
                            </div>
                            {renderRecipientBlock()}
                          </>
                        )}

                        {/* Bảng Danh sách Chi tiết Thiết bị */}
                        <div style={{ marginBottom: "10px" }}>
                          <div style={{ fontSize: "11px", fontWeight: 700, color: "#0f172a", marginBottom: "6px" }}>
                            DANH SÁCH MÁY TÍNH CẦN XỬ LÝ (Tập {chunkIdx + 1}/{nonCompliantChunks.length} • {chunk.length} máy):
                          </div>

                          <table
                            className="w-full table-fixed border-collapse border border-slate-300 text-left"
                            style={{ fontSize: isLandscape ? "10px" : "9.5px" }}
                          >
                            <thead>
                              <tr className="bg-slate-100" style={{ fontSize: isLandscape ? "9.5px" : "9px" }}>
                                <th className="border border-slate-300 p-1.5 text-center font-bold w-[4%]">STT</th>
                                <th className="border border-slate-300 p-1.5 font-bold w-[20%]">Người dùng / Máy</th>
                                <th className="border border-slate-300 p-1.5 font-bold w-[18%]">Trạng thái BQ</th>
                                <th className="border border-slate-300 p-1.5 font-bold w-[28%]">Bằng chứng kỹ thuật</th>
                                <th className="border border-slate-300 p-1.5 font-bold w-[20%]">Phương án xử lý IT</th>
                                <th className="border border-slate-300 p-1.5 font-bold text-right w-[10%]">Chi phí</th>
                              </tr>
                            </thead>
                            <tbody>
                              {chunk.map((row, idx) => {
                                const stt = chunkIdx * DETAILED_CHUNK_SIZE + idx + 1;
                                return (
                                  <tr key={row.hostname || idx} className="hover:bg-slate-50">
                                    <td className="border border-slate-300 p-1.5 text-center font-mono">{stt}</td>
                                    <td className="border border-slate-300 p-1.5">
                                      <strong className="block text-slate-900">{row.user}</strong>
                                      <span className="text-[9px] text-slate-500 font-mono block">{row.hostname}</span>
                                      <span className="text-[8.5px] text-slate-400 block">{row.department}</span>
                                    </td>
                                    <td className="border border-slate-300 p-1.5">
                                      <div className="space-y-0.5">
                                        <div className="flex items-center gap-1">
                                          <span className="text-[9px] font-semibold text-slate-700">Win:</span>
                                          <span className={`text-[9px] font-bold ${row.winStatus === "Chính hãng" ? "text-emerald-700" : "text-red-600"}`}>
                                            {row.winStatus}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                          <span className="text-[9px] font-semibold text-slate-700">Office:</span>
                                          <span className={`text-[9px] font-bold ${row.officeStatus === "Chính hãng" ? "text-emerald-700" : "text-red-600"}`}>
                                            {row.officeStatus}
                                          </span>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="border border-slate-300 p-1.5 text-slate-700">
                                      {row.technicalEvidences && row.technicalEvidences.length > 0 ? (
                                        <div className="space-y-0.5 text-[9px] text-red-700 font-medium leading-tight">
                                          {row.technicalEvidences.slice(0, 2).map((ev, eIdx) => (
                                            <div key={eIdx}>• {ev}</div>
                                          ))}
                                        </div>
                                      ) : (
                                        <span className="text-[9px] text-slate-400 italic">Chưa kích hoạt / Không có bằng chứng</span>
                                      )}
                                    </td>
                                    <td className="border border-slate-300 p-1.5 text-slate-700 text-[9px] leading-tight">
                                      {row.actionPlan}
                                    </td>
                                    <td className="border border-slate-300 p-1.5 text-right font-mono font-medium text-slate-900 text-[9px]">
                                      {row.calculatedCost > 0 ? `${row.calculatedCost.toLocaleString("vi-VN")} đ` : "0 đ (OEM)"}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Nếu là trang chi tiết cuối cùng thì hiển thị Bảng Tổng kết & Bảng ký duyệt */}
                        {isLastChunk && (
                          <>
                            <div style={{ backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "6px", padding: "6px 12px", marginBottom: "10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "#0f172a" }}>
                                Tổng kinh phí đề xuất khắc phục ({stats.nonCompliantCount} máy):
                              </span>
                              <span style={{ fontSize: "12.5px", fontWeight: 800, color: "#b91c1c", fontFamily: "monospace" }}>
                                {stats.totalEstimatedCost.toLocaleString("vi-VN")} đ
                              </span>
                            </div>

                            {renderSignatureTable()}
                          </>
                        )}
                      </div>

                      {/* Footer Trang chi tiết */}
                      <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: "6px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "9px", color: "#64748b" }}>
                        <span>CÔNG TY TNHH KIÊN THÀNH TÍN - HỒ SƠ BẢN QUYỀN KỸ THUẬT</span>
                        <span>Trang {pageNum} / {totalPages} • Lưu hành nội bộ</span>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
