const ExcelJS = require("exceljs");
const path = require("path");

async function main() {
  const filePath = path.join(
    __dirname,
    "..",
    "docs",
    "08.IT.BSC - KPI 2026_Result.xlsx",
  );
  console.log(`⏳ Đang đọc file Excel: ${filePath}...`);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const sheet = workbook.getWorksheet("IT");
  if (!sheet) {
    console.error("❌ Không tìm thấy sheet IT!");
    return;
  }

  console.log("🔄 Đang cập nhật kết quả cột Kết quả (Cột O) cho Q2...");

  // Hàng 8: KPI 1 (it-kpi-1): Chi phí
  sheet.getCell("O8").value =
    `- 50% \n- Thực chi: 115.8M / 150M (Ngân sách Q2)`;

  // Hàng 9: KPI 2 (it-kpi-2): CRM
  sheet.getCell("O9").value =
    `- 70% \n- Đạt trung bình 70% các đầu việc CRM (đã triển khai NPP Online, tra cứu tồn kho theo DVT nhỏ nhất, sắp xếp hàng hóa bằng AI, đồng bộ CRM-Kho đạt 80%, ZNS đạt 20%).`;

  // Hàng 10: KPI 3 (it-kpi-3): App Kho
  sheet.getCell("O10").value =
    `- 70% \n- Đạt 70% (đã triển khai phiên bản web APP Kho hàng, hướng dẫn team test kiểm thử hoàn tất 70%).`;

  // Hàng 11: KPI 4 (it-kpi-4): Mua hàng
  sheet.getCell("O11").value =
    `- 60% \n- Đạt 60% (đã triển khai phiên bản APP dự báo mua hàng độc lập chạy thử nghiệm).`;

  // Hàng 12: KPI 5 (it-kpi-5): ML
  sheet.getCell("O12").value =
    `- 40% \n- Đạt 40% (nhân sự tự nghiên cứu Machine Learning cá nhân theo hướng ứng dụng phân tích dữ liệu BOD).`;

  // Hàng 13: KPI 6 (it-kpi-6): Automation
  sheet.getCell("O13").value =
    `- 20% \n- Đạt 20% (đang tiến hành review các workflow & xây dựng danh sách chủ đề tự động hóa).`;

  await workbook.xlsx.writeFile(filePath);
  console.log("✅ Đã cập nhật kết quả Excel thành công và bảo toàn định dạng!");
}

main().catch((err) => {
  console.error("❌ Lỗi khi cập nhật Excel:", err);
});
