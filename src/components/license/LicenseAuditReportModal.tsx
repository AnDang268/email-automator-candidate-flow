import React, { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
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
} from "lucide-react";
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
        scale: 2, // Đảm bảo độ sắc nét cao
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");

      // Khởi tạo jsPDF theo cú pháp tương thích vị trí (Landscape A4 hoặc Portrait A4)
      // Báo cáo nhiều cột -> Dùng A4 Khổ ngang (landscape) hoặc khổ dọc (portrait)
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

      const fileName = `BaoCao_KiemDinh_BanQuyen_${new Date().toISOString().split("T")[0]}.pdf`;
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
      // 3. Khôi phục lại trạng thái DOM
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
        className="max-w-5xl w-[95vw] max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden bg-slate-100/90"
        style={{ fontFamily: printTheme.fontFamily }}
      >
        {/* Header Action Bar */}
        <div className="flex items-center justify-between px-6 py-3 bg-white border-b border-slate-200/80 shrink-0 select-none print:hidden">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-600" />
            <div>
              <DialogTitle className="text-sm font-bold text-slate-800">
                Xem trước Báo cáo Kiểm định Bản quyền & Phương án Xử lý
              </DialogTitle>
              <DialogDescription className="text-[11px] text-slate-500">
                Báo cáo chuẩn thể thức hành chính phục vụ in ấn A4, xuất file PDF và file Excel.
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleExportExcel}
              variant="outline"
              size="sm"
              className="h-8 text-xs font-medium border-slate-200 hover:bg-slate-50 text-slate-700"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              Xuất Excel (3 Sheet)
            </Button>

            <Button
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              variant="outline"
              size="sm"
              className="h-8 text-xs font-medium border-slate-200 hover:bg-slate-50 text-slate-700"
            >
              <Download className="w-3.5 h-3.5 mr-1 text-blue-600" />
              {isExportingPdf ? "Đang xuất PDF..." : "Tải PDF (.pdf)"}
            </Button>

            <Button
              onClick={handlePrint}
              variant="default"
              size="sm"
              className="h-8 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5 mr-1" />
              In báo cáo A4
            </Button>
          </div>
        </div>

        {/* Scrollable Report Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center">
          <div
            ref={reportRef}
            id="printable-license-report"
            className="w-full max-w-[210mm] bg-white shadow-md rounded-none border border-slate-200 p-8 sm:p-12 text-slate-900 print:shadow-none print:border-none print:p-0"
            style={{
              fontFamily: printTheme.fontFamily,
              fontSize: printTheme.sizes.body,
              minHeight: "297mm",
            }}
          >
            {/* CSS in ấn khổ A4 */}
            <style>{`
              @media print {
                @page {
                  size: A4;
                  margin: 15mm 15mm 15mm 15mm;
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

            {/* 1. Header Quốc hiệu & Tiêu ngữ */}
            <div className="flex justify-between items-start pb-4 border-b border-slate-200">
              <div className="text-center" style={{ fontSize: printTheme.sizes.small }}>
                <strong className="uppercase block font-bold text-slate-900 tracking-wider">
                  CÔNG TY TNHH KIÊN THÀNH TÍN
                </strong>
                <span className="italic block text-slate-600 mt-0.5 font-medium">
                  Khối Vận hành Công nghệ Thông tin (ITO)
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Số: ...... /BC-ITO-BOD
                </span>
              </div>

              <div className="text-center" style={{ fontSize: printTheme.sizes.small }}>
                <strong className="uppercase block font-bold tracking-wider">
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                </strong>
                <span className="underline font-semibold block mt-0.5">
                  Độc lập - Tự do - Hạnh phúc
                </span>
                <span className="italic block text-slate-500 mt-1">
                  TP. Hồ Chí Minh, ngày {todayStr}
                </span>
              </div>
            </div>

            {/* 2. Tiêu đề Báo cáo */}
            <div className="text-center my-6">
              <h1
                className="font-bold uppercase text-slate-900 tracking-wide"
                style={{ fontSize: printTheme.sizes.title }}
              >
                BÁO CÁO KẾT QUẢ KIỂM ĐỊNH BẢN QUYỀN HỆ THỐNG VÀ PHƯƠNG ÁN XỬ LÝ
              </h1>
              <p className="italic text-slate-600 mt-1 font-medium" style={{ fontSize: printTheme.sizes.small }}>
                (Báo cáo thẩm định chuyên môn phục vụ Ban Giám đốc - BOD & Bộ phận Vận hành CNTT - ITO)
              </p>
            </div>

            {/* Lời dẫn kính gửi BOD & ITO */}
            <div className="space-y-2 mb-5" style={{ fontSize: printTheme.sizes.body }}>
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-xs">
                <p><strong>Kính gửi:</strong></p>
                <ul className="list-disc pl-5 mt-1 space-y-0.5">
                  <li><strong>Ban Giám đốc Công ty (BOD)</strong> — Phê duyệt chủ trương & dự toán kinh phí chuẩn hóa bản quyền doanh nghiệp.</li>
                  <li><strong>Khối Vận hành Công nghệ Thông tin (ITO)</strong> — Chỉ đạo kỹ thuật, giám sát thực thi phương án xử lý và quản lý tài sản CNTT.</li>
                </ul>
              </div>
              <p className="text-justify leading-relaxed mt-2 text-xs">
                Căn cứ yêu cầu đảm bảo an toàn thông tin, phòng ngừa rủi ro pháp lý và nâng cao tính ổn định của hệ thống hạ tầng CNTT toàn công ty, Khối Vận hành CNTT (ITO) đã thực hiện rà soát, kiểm định tự động toàn diện giấy phép bản quyền Windows, Office và cấu hình phần cứng trên toàn bộ hệ thống máy tính nhân viên. Dưới đây là báo cáo tổng hợp chi tiết và tờ trình phương án xử lý:
              </p>
            </div>

            {/* I. TỔNG QUAN KẾT QUẢ KIỂM ĐỊNH (TỔNG THỂ) */}
            <div className="mb-6">
              <h2
                className="font-bold text-slate-900 uppercase border-l-4 border-slate-900 pl-2 mb-3"
                style={{ fontSize: printTheme.sizes.subtitle }}
              >
                I. TỔNG QUAN TÌNH TRẠNG BẢN QUYỀN TOÀN HỆ THỐNG
              </h2>

              {/* Bảng 1: Thống kê số lượng máy */}
              <p className="font-semibold text-xs mb-1.5 text-slate-800">
                1. Tỷ lệ kiểm tra & Tuân thủ bản quyền chung:
              </p>
              <table
                className="w-full border-collapse border border-slate-300 text-left mb-4"
                style={{ fontSize: printTheme.sizes.tableCell }}
              >
                <thead>
                  <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                    <th className="border border-slate-300 p-2 font-bold text-center w-12">STT</th>
                    <th className="border border-slate-300 p-2 font-bold">Chỉ số kiểm định</th>
                    <th className="border border-slate-300 p-2 font-bold text-center">Số lượng</th>
                    <th className="border border-slate-300 p-2 font-bold text-center">Tỷ lệ</th>
                    <th className="border border-slate-300 p-2 font-bold">Đánh giá kỹ thuật IT</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-1.5 text-center">1</td>
                    <td className="border border-slate-300 p-1.5 font-medium">Tổng số máy tính trong công ty</td>
                    <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.total} máy</td>
                    <td className="border border-slate-300 p-1.5 text-center font-semibold">100%</td>
                    <td className="border border-slate-300 p-1.5 text-slate-600">Toàn bộ PC để bàn và Laptop được cấp phát</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 text-center">2</td>
                    <td className="border border-slate-300 p-1.5 font-medium">Số máy đã kiểm tra tự động</td>
                    <td className="border border-slate-300 p-1.5 text-center font-bold text-blue-700">{stats.checked} máy</td>
                    <td className="border border-slate-300 p-1.5 text-center font-semibold text-blue-700">{stats.auditRate}%</td>
                    <td className="border border-slate-300 p-1.5 text-slate-600">Đã chạy script quét bản quyền & specs</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 text-center">3</td>
                    <td className="border border-slate-300 p-1.5 font-medium">Số máy chưa kiểm tra</td>
                    <td className="border border-slate-300 p-1.5 text-center font-bold text-amber-600">{stats.unchecked} máy</td>
                    <td className="border border-slate-300 p-1.5 text-center font-semibold text-amber-600">{100 - stats.auditRate}%</td>
                    <td className="border border-slate-300 p-1.5 text-slate-600">Nhân sự vắng mặt hoặc máy lưu kho</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="border border-slate-300 p-1.5 text-center font-bold">4</td>
                    <td className="border border-slate-300 p-1.5 font-bold text-emerald-800">
                      Số máy ĐẠT TIÊU CHUẨN (Hợp lệ 100%)
                    </td>
                    <td className="border border-slate-300 p-1.5 text-center font-bold text-emerald-700">{stats.compliantCount} máy</td>
                    <td className="border border-slate-300 p-1.5 text-center font-bold text-emerald-700">{stats.complianceRate}%</td>
                    <td className="border border-slate-300 p-1.5 text-emerald-800 font-medium">Bản quyền chuẩn, sạch mã độc/crack</td>
                  </tr>
                  <tr className="bg-red-50/50">
                    <td className="border border-slate-300 p-1.5 text-center font-bold">5</td>
                    <td className="border border-slate-300 p-1.5 font-bold text-red-800">
                      Số máy KHÔNG ĐẠT (Có vi phạm / Cần xử lý)
                    </td>
                    <td className="border border-slate-300 p-1.5 text-center font-bold text-red-700">{stats.nonCompliantCount} máy</td>
                    <td className="border border-slate-300 p-1.5 text-center font-bold text-red-700">{100 - stats.complianceRate}%</td>
                    <td className="border border-slate-300 p-1.5 text-red-700 font-medium">Dùng crack, sai phiên bản hoặc dính task ngầm</td>
                  </tr>
                </tbody>
              </table>

              {/* Bảng 2: Thống kê chi tiết Hệ điều hành Windows & Office */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-3">
                <div>
                  <p className="font-semibold text-xs mb-1 text-slate-800">
                    2. Phân loại Bản quyền Windows:
                  </p>
                  <table
                    className="w-full border-collapse border border-slate-300 text-left"
                    style={{ fontSize: printTheme.sizes.tableCell }}
                  >
                    <thead>
                      <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                        <th className="border border-slate-300 p-1.5 font-bold">Phân loại</th>
                        <th className="border border-slate-300 p-1.5 font-bold text-center">Số máy</th>
                        <th className="border border-slate-300 p-1.5 font-bold">Phương án</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-emerald-700 font-medium">Windows Đúng bản quyền</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.winGenuineCount}</td>
                        <td className="border border-slate-300 p-1.5 text-[10px]">Hợp lệ 100%</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-red-700 font-medium">Windows Crack / KMS lậu</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-red-600">{stats.winCrackCount}</td>
                        <td className="border border-slate-300 p-1.5 text-[10px]">Mua bổ sung Win 11 Pro</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-amber-700 font-medium">
                          Windows Sai phiên bản (Có key BIOS)
                        </td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-amber-600">{stats.winWrongEditionCount}</td>
                        <td className="border border-slate-300 p-1.5 text-[10px] text-emerald-700 font-semibold">Cài lại key BIOS (0đ)</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-slate-600">Chưa kích hoạt / Cần đối chiếu</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.winUnlicensedCount + stats.winManualCount}</td>
                        <td className="border border-slate-300 p-1.5 text-[10px]">Kiểm tra hóa đơn/mua mới</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <p className="font-semibold text-xs mb-1 text-slate-800">
                    3. Phân loại Bản quyền Microsoft Office:
                  </p>
                  <table
                    className="w-full border-collapse border border-slate-300 text-left"
                    style={{ fontSize: printTheme.sizes.tableCell }}
                  >
                    <thead>
                      <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                        <th className="border border-slate-300 p-1.5 font-bold">Phân loại</th>
                        <th className="border border-slate-300 p-1.5 font-bold text-center">Số máy</th>
                        <th className="border border-slate-300 p-1.5 font-bold">Phương án</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-emerald-700 font-medium">Office Chính hãng / M365</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.officeGenuineCount}</td>
                        <td className="border border-slate-300 p-1.5 text-[10px]">Hợp lệ 100%</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-red-700 font-medium">Office Crack / KMS / Ohook</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-red-600">{stats.officeCrackCount}</td>
                        <td className="border border-slate-300 p-1.5 text-[10px]">Gỡ crack, cấp M365</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-amber-700 font-medium">Office chưa kích hoạt</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold text-amber-600">{stats.officeUnlicensedCount}</td>
                        <td className="border border-slate-300 p-1.5 text-[10px]">Cấp tài khoản bản quyền</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 p-1.5 text-slate-500 italic">Không cài Office (Không nhu cầu)</td>
                        <td className="border border-slate-300 p-1.5 text-center font-bold">{stats.officeNotInstalledCount}</td>
                        <td className="border border-slate-300 p-1.5 text-[10px]">Không phát sinh chi phí</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cảnh báo rủi ro an ninh */}
              <div className="bg-amber-50/60 border border-amber-200 p-3 rounded text-[11px] text-amber-900 mt-2">
                <strong>Cảnh báo an toàn thông tin:</strong> Hệ thống phát hiện{" "}
                <strong className="text-red-700">{stats.crackToolsCount} máy</strong> chứa tệp công cụ crack (KMS Pico, MAS, AAct),{" "}
                <strong className="text-red-700">{stats.suspiciousTasksCount} máy</strong> có Scheduled Tasks tự gia hạn ngầm, và{" "}
                <strong className="text-red-700">{stats.externalKmsCount} máy</strong> trỏ tới KMS server công khai lạ ngoài Internet. Các công cụ này tiềm ẩn rủi ro cài cắm backdoor, đánh cắp mật khẩu và lây lan virus mã hóa tống tiền (Ransomware) trong mạng nội bộ.
              </div>
            </div>

            {/* II. DANH SÁCH CÁC MÁY KHÔNG ĐẠT TIÊU CHUẨN */}
            <div className="mb-6">
              <h2
                className="font-bold text-slate-900 uppercase border-l-4 border-slate-900 pl-2 mb-3"
                style={{ fontSize: printTheme.sizes.subtitle }}
              >
                II. DANH SÁCH CÁC MÁY TÍNH KHÔNG ĐẠT TIÊU CHUẨN ({stats.nonCompliantCount} máy)
              </h2>

              <table
                className="w-full border-collapse border border-slate-300 text-left mb-2"
                style={{ fontSize: printTheme.sizes.tableCell }}
              >
                <thead>
                  <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                    <th className="border border-slate-300 p-1.5 text-center font-bold w-9">STT</th>
                    <th className="border border-slate-300 p-1.5 font-bold">Người sử dụng</th>
                    <th className="border border-slate-300 p-1.5 font-bold">Phòng ban</th>
                    <th className="border border-slate-300 p-1.5 font-bold">Tên máy (Host)</th>
                    <th className="border border-slate-300 p-1.5 font-bold">Lỗi vi phạm chính</th>
                    <th className="border border-slate-300 p-1.5 font-bold text-center">Rủi ro</th>
                    <th className="border border-slate-300 p-1.5 font-bold text-right">Chi phí dự kiến</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.nonCompliantRecords.map((row, idx) => (
                    <tr key={row.hostname || idx} className="hover:bg-slate-50">
                      <td className="border border-slate-300 p-1.5 text-center font-mono">{idx + 1}</td>
                      <td className="border border-slate-300 p-1.5 font-semibold text-slate-800">{row.user}</td>
                      <td className="border border-slate-300 p-1.5 text-slate-600">{row.department}</td>
                      <td className="border border-slate-300 p-1.5 font-mono text-slate-800">{row.hostname}</td>
                      <td className="border border-slate-300 p-1.5 text-red-700 font-medium text-[10px]">
                        {row.violationSummary}
                      </td>
                      <td className="border border-slate-300 p-1.5 text-center">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                          row.riskLevel === "Nghiêm trọng" ? "bg-red-100 text-red-800" :
                          row.riskLevel === "Cao" ? "bg-orange-100 text-orange-800" :
                          "bg-amber-100 text-amber-800"
                        }`}>
                          {row.riskLevel}
                        </span>
                      </td>
                      <td className="border border-slate-300 p-1.5 text-right font-medium">
                        {row.calculatedCost > 0 ? (
                          <span className="text-red-700 font-bold">
                            {row.calculatedCost.toLocaleString("vi-VN")} đ
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-bold">0 đ (Tối ưu OEM)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={6} className="border border-slate-300 p-2 text-right uppercase">
                      Tổng kinh phí đề xuất khắc phục ({stats.nonCompliantCount} máy):
                    </td>
                    <td className="border border-slate-300 p-2 text-right text-red-700 text-xs font-bold">
                      {stats.totalEstimatedCost.toLocaleString("vi-VN")} đ
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* III. BÁO CÁO CHI TIẾT TỪNG MÁY VI PHẠM & PHƯƠNG ÁN XỬ LÝ */}
            <div className="mb-6">
              <h2
                className="font-bold text-slate-900 uppercase border-l-4 border-slate-900 pl-2 mb-3"
                style={{ fontSize: printTheme.sizes.subtitle }}
              >
                III. BÁO CÁO CHI TIẾT TỪNG MÁY VI PHẠM & PHƯƠNG ÁN XỬ LÝ CỤ THỂ
              </h2>
              <p className="text-xs text-slate-600 mb-2 italic">
                Bảng phân tích kỹ thuật chuyên sâu và chỉ định phương án khắc phục của IT cho từng máy tính:
              </p>

              <table
                className="w-full border-collapse border border-slate-300 text-left"
                style={{ fontSize: printTheme.sizes.tableCell }}
              >
                <thead>
                  <tr className="bg-slate-100" style={{ fontSize: printTheme.sizes.tableHeader }}>
                    <th className="border border-slate-300 p-1.5 text-center font-bold w-8">STT</th>
                    <th className="border border-slate-300 p-1.5 font-bold w-36">Máy tính & Nhân sự</th>
                    <th className="border border-slate-300 p-1.5 font-bold w-36">Hiện trạng Win / Office</th>
                    <th className="border border-slate-300 p-1.5 font-bold w-48">Bằng chứng kỹ thuật vi phạm</th>
                    <th className="border border-slate-300 p-1.5 font-bold">Phương án xử lý cụ thể của IT</th>
                    <th className="border border-slate-300 p-1.5 font-bold text-right w-24">Chi phí</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.nonCompliantRecords.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="border border-slate-300 p-1.5 text-center font-mono align-top">{idx + 1}</td>
                      <td className="border border-slate-300 p-1.5 align-top">
                        <span className="font-bold text-slate-900 block text-xs">{row.user}</span>
                        <span className="text-[10px] text-slate-500 block">{row.department}</span>
                        <span className="text-[10px] font-mono text-slate-700 block mt-0.5">{row.hostname} ({row.deviceType})</span>
                        {row.model && <span className="text-[9px] text-slate-400 block line-clamp-1">{row.model}</span>}
                      </td>
                      <td className="border border-slate-300 p-1.5 align-top space-y-1">
                        <div>
                          <span className="font-semibold text-slate-800 text-[10px] block">Windows:</span>
                          <span className={`text-[10px] font-medium block ${row.winClassification === "Crack / KMS" ? "text-red-700" : row.winClassification === "Sai phiên bản" ? "text-amber-700" : "text-slate-700"}`}>
                            {row.windows || "Chưa rõ"} ({row.winClassification})
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-800 text-[10px] block">Office:</span>
                          <span className={`text-[10px] font-medium block ${row.officeClassification.includes("Crack") ? "text-red-700" : "text-slate-700"}`}>
                            {row.officeVersion || "Không cài"} ({row.officeClassification})
                          </span>
                        </div>
                      </td>
                      <td className="border border-slate-300 p-1.5 align-top">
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
                            Đã tìm thấy OEM Key gốc trong BIOS ({row.oemKeyInFirmware})
                          </p>
                        )}
                      </td>
                      <td className="border border-slate-300 p-1.5 align-top">
                        <p className="text-[10px] leading-relaxed font-medium text-slate-800">
                          {row.actionPlan}
                        </p>
                      </td>
                      <td className="border border-slate-300 p-1.5 text-right font-semibold text-xs align-top">
                        {row.calculatedCost > 0 ? (
                          <span className="text-red-700">
                            {row.calculatedCost.toLocaleString("vi-VN")} đ
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-medium">0 đ</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* IV. DỰ TOÁN KINH PHÍ & LỘ TRÌNH THỰC HIỆN */}
            <div className="mb-8" style={{ fontSize: printTheme.sizes.body }}>
              <h2
                className="font-bold text-slate-900 uppercase border-l-4 border-slate-900 pl-2 mb-3"
                style={{ fontSize: printTheme.sizes.subtitle }}
              >
                IV. DỰ TOÁN KINH PHÍ VÀ LỘ TRÌNH THỰC HIỆN
              </h2>

              <div className="bg-slate-50 p-4 border border-slate-200 rounded space-y-2 mb-4 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span>Chi phí mua bổ sung bản quyền Windows 11 Pro:</span>
                  <strong className="text-slate-900">{stats.winCost.toLocaleString("vi-VN")} VNĐ</strong>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span>Chi phí mua bổ sung bản quyền Office (Microsoft 365):</span>
                  <strong className="text-slate-900">{stats.officeCost.toLocaleString("vi-VN")} VNĐ</strong>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200 text-emerald-800">
                  <span>Chi phí tiết kiệm được nhờ Tái kích hoạt Key OEM BIOS gốc ({stats.oemReusableCount} máy):</span>
                  <strong className="text-emerald-700">-{stats.savedCostFromOem.toLocaleString("vi-VN")} VNĐ</strong>
                </div>
                <div className="flex justify-between items-center pt-2 font-bold text-sm text-red-700">
                  <span className="uppercase">TỔNG KINH PHÍ ĐỀ XUẤT PHÊ DUYỆT:</span>
                  <span>{stats.totalEstimatedCost.toLocaleString("vi-VN")} VNĐ</span>
                </div>
              </div>

              <p className="font-semibold text-xs mb-1.5">Lộ trình triển khai dự kiến của IT (3 giai đoạn):</p>
              <ul className="list-decimal pl-5 space-y-1 text-xs text-slate-700">
                <li><strong>Giai đoạn 1 (Dọn dẹp mã độc):</strong> IT chạy script `Cleanup-KMS-Crack.ps1` để gỡ bỏ toàn bộ Scheduled Tasks và xóa file crack trên toàn bộ máy tính vi phạm.</li>
                <li><strong>Giai đoạn 2 (Tối ưu bản quyền phần cứng):</strong> Cài đặt lại đúng phiên bản Windows theo Key OEM BIOS gốc cho {stats.oemReusableCount} máy có sẵn bản quyền từ nhà máy (Chi phí: 0 VNĐ).</li>
                <li><strong>Giai đoạn 3 (Trang bị bản quyền chính thức):</strong> Mua bổ sung bản quyền Windows và Microsoft 365 cho các máy còn lại, kích hoạt và gắn nhãn quản lý tài sản phần mềm.</li>
              </ul>
            </div>

            {/* V. ĐÁNH GIÁ RỦI RO CHIẾN LƯỢC & KIẾN NGHỊ (DÀNH CHO BOD & ITO) */}
            <div className="mb-8" style={{ fontSize: printTheme.sizes.body }}>
              <h2
                className="font-bold text-slate-900 uppercase border-l-4 border-slate-900 pl-2 mb-3"
                style={{ fontSize: printTheme.sizes.subtitle }}
              >
                V. ĐÁNH GIÁ RỦI RO CHIẾN LƯỢC & KIẾN NGHỊ (DÀNH CHO BOD & ITO)
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Dành cho BOD */}
                <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-lg space-y-1.5">
                  <span className="font-bold text-blue-900 block flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-blue-700" />
                    1. Kiến nghị Cấp Quản trị & Điều hành (BOD):
                  </span>
                  <p className="text-slate-700 leading-relaxed text-justify">
                    <strong>• Rủi ro pháp lý & Uy tín thương hiệu:</strong> Việc sử dụng hệ điều hành và bộ ứng dụng văn phòng bẻ khóa (crack) tiềm ẩn rủi ro rất lớn khi bị thanh tra liên ngành (Thanh tra Bộ VHTTDL, Cục An ninh mạng C05). Theo Điều 225 Bộ luật Hình sự, pháp nhân thương mại vi phạm quyền tác giả có thể bị xử phạt lên tới 3 tỷ đồng hoặc đình chỉ hoạt động có thời hạn.
                  </p>
                  <p className="text-slate-700 leading-relaxed text-justify">
                    <strong>• Tính hiệu quả & Tối ưu ngân sách:</strong> Khối ITO đã rà soát tận dụng triệt để các Key OEM gốc gắn liền trong phần cứng BIOS ({stats.oemReusableCount} máy, tiết kiệm {stats.savedCostFromOem.toLocaleString("vi-VN")} đ), chỉ đề xuất phê duyệt kinh phí mua sắm cho các máy thực sự thiếu ({stats.totalEstimatedCost.toLocaleString("vi-VN")} đ). Kính trình BOD xem xét phê duyệt kinh phí để đưa công ty vào diện tuân thủ 100% bản quyền hợp pháp.
                  </p>
                </div>

                {/* Dành cho ITO */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                  <span className="font-bold text-slate-900 block flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-slate-700" />
                    2. Chỉ đạo Vận hành Hạ tầng & An toàn CNTT (ITO):
                  </span>
                  <p className="text-slate-700 leading-relaxed text-justify">
                    <strong>• Nguy cơ An ninh mạng (Ransomware):</strong> 100% công cụ crack (KMSPico, MAS, AAct, Ohook) và máy chủ KMS công khai đều bị đánh giá là phần mềm gián điệp, mở cổng hậu (Backdoor) trong mạng LAN. Đây là nguyên nhân hàng đầu khiến mã độc tống tiền (Ransomware) xâm nhập và mã hóa toàn bộ dữ liệu máy chủ doanh nghiệp.
                  </p>
                  <p className="text-slate-700 leading-relaxed text-justify">
                    <strong>• Trách nhiệm Vận hành ITO:</strong> Bộ phận ITO chịu trách nhiệm triển khai script làm sạch hệ thống, thu hồi quyền cài đặt tự do của nhân viên (giới hạn quyền Admin local), và thiết lập quy trình kiểm soát bản quyền nghiêm ngặt đối với mọi máy tính mới hoặc thiết bị cá nhân (BYOD) kết nối vào mạng nội bộ.
                  </p>
                </div>
              </div>
            </div>

            {/* VI. CHỮ KÝ DUYỆT 3 BÊN (IT OFFICER - ITO MANAGER - BOD) */}
            <div className="grid grid-cols-3 gap-6 text-center mt-10 pt-4 border-t border-slate-200" style={{ fontSize: printTheme.sizes.body }}>
              <div>
                <p className="font-bold text-slate-900 uppercase">1. Người lập báo cáo</p>
                <p className="italic text-[10px] text-slate-500" style={{ fontSize: printTheme.sizes.small }}>(Ký và ghi rõ họ tên)</p>
                <div className="h-20"></div>
                <p className="font-bold text-slate-800 text-xs">Chuyên viên IT / IT Officer</p>
                <p className="text-[10px] text-slate-500">Bộ phận Kỹ thuật CNTT</p>
              </div>

              <div>
                <p className="font-bold text-slate-900 uppercase">2. Khối Vận hành CNTT (ITO)</p>
                <p className="italic text-[10px] text-slate-500" style={{ fontSize: printTheme.sizes.small }}>(Ký và xác nhận phương án)</p>
                <div className="h-20"></div>
                <p className="font-bold text-slate-800 text-xs">Trưởng bộ phận ITO / IT Manager</p>
                <p className="text-[10px] text-slate-500">Khối Vận hành Công nghệ Thông tin</p>
              </div>

              <div>
                <p className="font-bold text-slate-900 uppercase">3. Ban Giám đốc (BOD)</p>
                <p className="italic text-[10px] text-slate-500" style={{ fontSize: printTheme.sizes.small }}>(Ký duyệt chủ trương & ngân sách)</p>
                <div className="h-20"></div>
                <p className="font-bold text-slate-800 text-xs">Tổng Giám đốc / Board of Directors</p>
                <p className="text-[10px] text-slate-500">Ban Giám đốc Công ty</p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
