import * as XLSX from "xlsx";
import { LicenseRecord } from "@/constants/licenseMockData";
import {
  calculateAuditStats,
  LicensePricingConfig,
} from "./licenseAuditEngine";

export const exportLicenseAuditExcel = (
  records: LicenseRecord[],
  config: LicensePricingConfig = {}
) => {
  const stats = calculateAuditStats(records, config);
  const todayStr = new Date().toLocaleDateString("vi-VN");

  const workbook = XLSX.utils.book_new();

  // ==========================================
  // SHEET 1: BÁO CÁO TỔNG THỂ & KHUYẾN NGHỊ
  // ==========================================
  const summarySheetData: (string | number)[][] = [
    ["CÔNG TY TNHH KIÊN THÀNH TÍN - KHỐI VẬN HÀNH CÔNG NGHỆ THÔNG TIN (ITO)"],
    ["BÁO CÁO KẾT QUẢ KIỂM ĐỊNH BẢN QUYỀN HỆ THỐNG VÀ PHƯƠNG ÁN XỬ LÝ (TRÌNH BOD & ITO)"],
    [`Ngày lập báo cáo: ${todayStr}`, "Kính gửi: Ban Giám đốc (BOD) & Khối Vận hành CNTT (ITO)", `Người lập: Chuyên viên IT`],
    [],
    ["I. TỔNG QUAN KẾT QUẢ KIỂM ĐỊNH"],
    ["Chỉ số", "Số lượng", "Tỷ lệ (%)", "Ghi chú đánh giá"],
    ["Tổng số máy tính trong hệ thống", stats.total, "100%", "Bao gồm PC để bàn và Laptop"],
    ["Số máy đã kiểm tra tự động", stats.checked, `${stats.auditRate}%`, "Đã chạy script kiểm tra bản quyền"],
    ["Số máy chưa kiểm tra", stats.unchecked, `${100 - stats.auditRate}%`, "Cần tiếp tục chạy script thu thập"],
    ["Số máy ĐẠT (Tuân thủ 100%)", stats.compliantCount, `${stats.complianceRate}%`, "Bản quyền chính hãng, không có tool crack/KMS"],
    ["Số máy KHÔNG ĐẠT (Vi phạm / Cần xử lý)", stats.nonCompliantCount, `${100 - stats.complianceRate}%`, "Dùng crack, sai phiên bản hoặc chưa kích hoạt"],
    [],
    ["II. THỐNG KÊ CHI TIẾT HỆ ĐIỀU HÀNH WINDOWS"],
    ["Phân loại Windows", "Số lượng máy", "Tỷ lệ trên máy đã KT", "Hướng giải quyết tổng thể"],
    ["Windows đúng bản quyền (Genuine / OEM / Retail)", stats.winGenuineCount, `${Math.round((stats.winGenuineCount / (stats.checked || 1)) * 100)}%`, "Hợp lệ, duy trì cập nhật Windows Update"],
    ["Windows dùng Crack / KMS lậu", stats.winCrackCount, `${Math.round((stats.winCrackCount / (stats.checked || 1)) * 100)}%`, "Mua bổ sung bản quyền Windows 11 Pro"],
    ["Windows Sai phiên bản (Có sẵn OEM Key trong BIOS)", stats.winWrongEditionCount, `${Math.round((stats.winWrongEditionCount / (stats.checked || 1)) * 100)}%`, "Cài lại đúng bản OEM gốc theo BIOS (Tiết kiệm 100% chi phí - 0đ)"],
    ["Windows chưa kích hoạt / Cần kiểm tra thêm", stats.winUnlicensedCount + stats.winManualCount, `${Math.round(((stats.winUnlicensedCount + stats.winManualCount) / (stats.checked || 1)) * 100)}%`, "Kiểm tra hóa đơn mua rời hoặc mua mới"],
    [],
    ["III. THỐNG KÊ CHI TIẾT PHẦN MỀM VĂN PHÒNG OFFICE"],
    ["Phân loại Office", "Số lượng máy", "Tỷ lệ trên máy đã KT", "Hướng giải quyết tổng thể"],
    ["Office chính hãng / Microsoft 365", stats.officeGenuineCount, `${Math.round((stats.officeGenuineCount / (stats.checked || 1)) * 100)}%`, "Hợp lệ, an toàn dữ liệu"],
    ["Office Crack / KMS / Ohook", stats.officeCrackCount, `${Math.round((stats.officeCrackCount / (stats.checked || 1)) * 100)}%`, "Gỡ bỏ crack, cấp Microsoft 365 hoặc Office LTSC"],
    ["Office chưa kích hoạt", stats.officeUnlicensedCount, `${Math.round((stats.officeUnlicensedCount / (stats.checked || 1)) * 100)}%`, "Kích hoạt bản quyền bổ sung"],
    ["Office cần kiểm tra / đối chiếu", stats.officeManualCount, `${Math.round((stats.officeManualCount / (stats.checked || 1)) * 100)}%`, "Kiểm tra gán tài khoản M365"],
    ["Không cài đặt Office (Không có nhu cầu)", stats.officeNotInstalledCount, `${Math.round((stats.officeNotInstalledCount / (stats.checked || 1)) * 100)}%`, "Không phát sinh chi phí"],
    [],
    ["IV. CẢNH BÁO RỦI RO AN TOÀN THÔNG TIN & MÃ ĐỘC"],
    ["Chỉ số rủi ro", "Số máy phát hiện", "Mức độ nguy hiểm", "Hành động IT bắt buộc"],
    ["Máy có công cụ crack lưu trên ổ đĩa (KMS Pico, MAS, AAct...)", stats.crackToolsCount, "Rất cao", "Chạy script IT Cleanup xóa file & quét Antivirus"],
    ["Máy có Scheduled Task KMS tự gia hạn ngầm", stats.suspiciousTasksCount, "Rất cao", "Gỡ bỏ task ngầm trong Windows Task Scheduler"],
    ["Máy trỏ tới KMS Server ngoại vi lạ trên Internet", stats.externalKmsCount, "Cao", "Xóa cấu hình KMS ngoại vi bằng lệnh slmgr /ckms"],
    [],
    ["V. DỰ TOÁN KINH PHÍ ĐỀ XUẤT VÀ TỐI ƯU HÓA"],
    ["Hạng mục", "Số lượng", "Đơn giá dự kiến (VNĐ)", "Thành tiền (VNĐ)"],
    ["Bản quyền Windows 11 Pro (Mua mới cho máy không có OEM)", Math.max(0, (stats.winCrackCount + stats.winUnlicensedCount + stats.winWrongEditionCount) - stats.oemReusableCount), config.winPrice || 3000000, stats.winCost],
    ["Bản quyền Office (Microsoft 365 hoặc Home & Business)", stats.officeCrackCount + stats.officeUnlicensedCount, "Phân bổ gói Family / Business", stats.officeCost],
    ["TỐI ƯU HÓA: Tận dụng Key OEM BIOS gốc (Cài lại miễn phí 0đ)", stats.oemReusableCount, "0 đ (Tiết kiệm từ BIOS gốc)", stats.savedCostFromOem],
    ["TỔNG KINH PHÍ ĐỀ XUẤT MUA SẮM (Sau khi tối ưu)", "", "", stats.totalEstimatedCost],
    [],
    ["VI. DANH SÁCH TÓM TẮT CÁC MÁY KHÔNG ĐẠT TIÊU CHUẨN"],
    ["STT", "Tên máy", "Người sử dụng", "Phòng ban", "Thiết bị", "Lỗi vi phạm chính", "Mức độ rủi ro", "Tận dụng OEM BIOS", "Chi phí dự kiến (VNĐ)"],
  ];

  stats.nonCompliantRecords.forEach((rec, idx) => {
    summarySheetData.push([
      idx + 1,
      rec.hostname || "Chưa có tên",
      rec.user,
      rec.department || "Chưa phân phòng",
      rec.deviceType || "PC",
      rec.violationSummary,
      rec.riskLevel,
      rec.canReuseOemBios ? "Có (Cài lại 0đ)" : "Không",
      rec.calculatedCost,
    ]);
  });

  // Bổ sung phần Đánh giá rủi ro chiến lược BOD & Vận hành ITO và Chữ ký 3 bên vào cuối Sheet 1
  summarySheetData.push(
    [],
    ["VII. ĐÁNH GIÁ RỦI RO CHIẾN LƯỢC DÀNH CHO BAN GIÁM ĐỐC (BOD) & VẬN HÀNH (ITO)"],
    ["1. Đối với Ban Giám đốc (BOD):", "Rủi ro pháp lý theo Điều 225 Bộ luật Hình sự (phạt đến 3 tỷ VNĐ/đình chỉ hoạt động) khi bị thanh tra liên ngành. Tối ưu chi phí nhờ tận dụng toàn bộ key OEM BIOS gốc."],
    ["2. Đối với Khối Vận hành (ITO):", "100% công cụ crack và KMS ngoại vi tiềm ẩn mã độc backdoor, ransomware tống tiền. ITO cần khóa quyền Admin local, dọn dẹp task ngầm và chuẩn hóa quy trình."],
    [],
    ["VIII. XÁC NHẬN & PHÊ DUYỆT 3 BÊN"],
    ["1. Người lập báo cáo", "", "2. Khối Vận hành CNTT (ITO)", "", "3. Ban Giám đốc phê duyệt (BOD)"],
    ["(Ký và ghi rõ họ tên)", "", "(Ký và xác nhận phương án)", "", "(Ký duyệt chủ trương & ngân sách)"],
    ["Chuyên viên IT / IT Officer", "", "Trưởng bộ phận ITO / IT Manager", "", "Tổng Giám đốc / Board of Directors"]
  );

  const wsSummary = XLSX.utils.aoa_to_sheet(summarySheetData);

  // Định dạng độ rộng cột sheet 1
  wsSummary["!cols"] = [
    { wch: 8 },  // Cột A
    { wch: 25 }, // Cột B
    { wch: 25 }, // Cột C
    { wch: 20 }, // Cột D
    { wch: 12 }, // Cột E
    { wch: 45 }, // Cột F
    { wch: 18 }, // Cột G
    { wch: 20 }, // Cột H
    { wch: 22 }, // Cột I
  ];

  XLSX.utils.book_append_sheet(workbook, wsSummary, "Tong_Quan_Kiem_Dinh");

  // ==========================================
  // SHEET 2: CHI TIẾT MÁY VI PHẠM & PHƯƠNG ÁN XỬ LÝ
  // ==========================================
  const detailRows = stats.nonCompliantRecords.map((r, idx) => ({
    "STT": idx + 1,
    "Tên máy (Hostname)": r.hostname || "Chưa rõ",
    "Người sử dụng": r.user,
    "Phòng ban": r.department,
    "Loại máy": r.deviceType,
    "Cấu hình (CPU / RAM / Ổ đĩa)": [r.cpu, r.ram, r.disk].filter(Boolean).join(" | "),
    "Model máy": r.model || "",
    "Serial Number": r.serialNumber || "",
    "Windows đang chạy": r.windows || "",
    "Phiên bản Windows": r.winVersion || "",
    "Kênh kích hoạt Windows": r.windowsChannel || "",
    "Product Key Windows": r.winKey || "",
    "OEM Key trong BIOS": r.oemKeyInFirmware || "Không có",
    "Phân loại Windows": r.winClassification,
    "Hiện trạng Windows": r.winStatus,
    "Office đang cài": r.officeInstalled,
    "Phiên bản Office": r.officeVersion || "",
    "Kênh Office": r.officeChannel || "",
    "Phân loại Office": r.officeClassification,
    "Hiện trạng Office": r.officeStatus,
    "Bằng chứng vi phạm kỹ thuật": r.technicalEvidences.join(" ; ") || "Không có",
    "Công cụ crack phát hiện": r.crackTools || "Không",
    "Scheduled Task KMS": r.suspiciousTasks || "Không",
    "Mức độ rủi ro": r.riskLevel,
    "PHƯƠNG ÁN XỬ LÝ KỸ THUẬT CỤ THỂ CỦA IT": r.actionPlan,
    "Mức độ ưu tiên": r.actionPriority,
    "Tận dụng Key OEM BIOS gốc": r.canReuseOemBios ? "Có (Tiết kiệm 0đ)" : "Không",
    "Chi phí khắc phục dự kiến (VNĐ)": r.calculatedCost,
    "Ngày kiểm tra": r.checkDate,
    "Người kiểm tra": r.checker,
  }));

  const wsDetail = XLSX.utils.json_to_sheet(detailRows);
  wsDetail["!cols"] = [
    { wch: 6 },  // STT
    { wch: 18 }, // Hostname
    { wch: 22 }, // Người sử dụng
    { wch: 18 }, // Phòng ban
    { wch: 10 }, // Loại máy
    { wch: 35 }, // Cấu hình
    { wch: 22 }, // Model
    { wch: 16 }, // Serial
    { wch: 25 }, // Windows
    { wch: 10 }, // Build
    { wch: 14 }, // Kênh Win
    { wch: 28 }, // Key Win
    { wch: 25 }, // OEM Key BIOS
    { wch: 18 }, // Phân loại Win
    { wch: 25 }, // Tình trạng Win
    { wch: 10 }, // Office đã cài
    { wch: 25 }, // Phiên bản Office
    { wch: 14 }, // Kênh Office
    { wch: 18 }, // Phân loại Office
    { wch: 25 }, // Tình trạng Office
    { wch: 45 }, // Bằng chứng vi phạm
    { wch: 22 }, // Crack tools
    { wch: 22 }, // Scheduled tasks
    { wch: 14 }, // Rủi ro
    { wch: 70 }, // Phương án xử lý cụ thể
    { wch: 14 }, // Ưu tiên
    { wch: 18 }, // Tận dụng OEM
    { wch: 20 }, // Chi phí
    { wch: 14 }, // Ngày KT
    { wch: 18 }, // Người KT
  ];

  XLSX.utils.book_append_sheet(workbook, wsDetail, "Chi_Tiet_Vi_Pham_Va_Xu_Ly");

  // ==========================================
  // SHEET 3: TOÀN BỘ MÁY TÍNH TRONG HỆ THỐNG
  // ==========================================
  const allRows = stats.allAnalyzedRecords.map((r, idx) => ({
    "STT": idx + 1,
    "Tên máy (Hostname)": r.hostname || "Chưa có",
    "Người sử dụng": r.user,
    "Phòng ban": r.department,
    "Loại máy": r.deviceType,
    "Trạng thái kiểm định": r.isChecked ? (r.isCompliant ? "ĐẠT (Hợp lệ)" : "KHÔNG ĐẠT (Vi phạm)") : "Chưa kiểm tra",
    "Phân loại Windows": r.winClassification,
    "Trạng thái Windows": r.winStatus,
    "Phân loại Office": r.officeClassification,
    "Trạng thái Office": r.officeStatus,
    "OEM Key BIOS": r.oemKeyInFirmware || "Không có",
    "Phương án xử lý của IT": r.actionPlan,
    "Chi phí dự kiến (VNĐ)": r.calculatedCost,
    "Ngày kiểm tra": r.checkDate || "Chưa kiểm tra",
    "Người kiểm tra": r.checker || "",
    "Ghi chú": r.notes || "",
  }));

  const wsAll = XLSX.utils.json_to_sheet(allRows);
  wsAll["!cols"] = [
    { wch: 6 },
    { wch: 18 },
    { wch: 22 },
    { wch: 18 },
    { wch: 10 },
    { wch: 22 },
    { wch: 18 },
    { wch: 25 },
    { wch: 20 },
    { wch: 25 },
    { wch: 25 },
    { wch: 60 },
    { wch: 18 },
    { wch: 14 },
    { wch: 18 },
    { wch: 30 },
  ];

  XLSX.utils.book_append_sheet(workbook, wsAll, "Toan_Bo_May_Tinh");

  // Tải file về máy người dùng
  const fileName = `BaoCaoKiemDinhBanQuyen_Trinh_BOD_ITO_${new Date().toISOString().split("T")[0]}.xlsx`;
  XLSX.writeFile(workbook, fileName);

  return fileName;
};
