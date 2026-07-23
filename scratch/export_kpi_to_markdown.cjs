const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function exportReports() {
  console.log("🔄 Đang truy vấn dữ liệu từ Supabase...");

  // 1. Lấy tất cả báo cáo quý
  const { data: reports, error: rError } = await supabase
    .from("bod_quarterly_reports")
    .select("*")
    .order("year", { ascending: false })
    .order("quarter", { ascending: false });

  if (rError) {
    console.error("❌ Lỗi truy vấn báo cáo:", rError.message);
    return;
  }

  if (!reports || reports.length === 0) {
    console.log(
      "⚠️ Không tìm thấy báo cáo nào trong bảng bod_quarterly_reports.",
    );
    return;
  }

  let markdownContent = `# BÁO CÁO ĐỒNG BỘ TIẾN ĐỘ BSC & KPI 2026 - PHÒNG IT\n`;
  markdownContent += `*Tài liệu tự động xuất từ hệ thống quản lý nội bộ ngày: ${new Date().toLocaleDateString("vi-VN")}*\n\n`;

  for (const report of reports) {
    markdownContent += `## BÁO CÁO TIẾN ĐỘ: QUÝ ${report.quarter}/${report.year}\n`;
    markdownContent += `- **Phòng ban phụ trách**: ${report.department_id}\n`;
    markdownContent += `- **Trạng thái phê duyệt**: ${report.status}\n`;
    markdownContent += `- **Tóm tắt tổng quan**: ${report.summary || "Chưa cập nhật"}\n`;
    markdownContent += `- **Thách thức & Khó khăn**: ${report.challenges || "Chưa cập nhật"}\n`;
    markdownContent += `- **Giải pháp đề xuất**: ${report.solutions || "Chưa cập nhật"}\n`;
    markdownContent += `- **Ngày cập nhật cuối**: ${report.updated_at ? new Date(report.updated_at).toLocaleString("vi-VN") : "N/A"}\n\n`;

    // 2. Lấy các tasks chi tiết thuộc báo cáo này
    const { data: tasks, error: tError } = await supabase
      .from("bod_quarterly_tasks")
      .select("*")
      .eq("report_id", report.id)
      .order("priority", { ascending: false });

    if (tError) {
      console.error(
        `❌ Lỗi truy vấn tasks cho báo cáo ${report.id}:`,
        tError.message,
      );
      continue;
    }

    markdownContent += `### Danh sách hành động chi tiết & KPI Quý ${report.quarter}:\n`;
    if (!tasks || tasks.length === 0) {
      markdownContent += `*Không có nhiệm vụ chi tiết nào được lập lịch cho quý này.*\n\n`;
    } else {
      tasks.forEach((task, index) => {
        markdownContent += `#### ${index + 1}. ${task.title}\n`;
        markdownContent += `- **Mô tả chi tiết/Đầu ra mong muốn**: ${task.description || "N/A"}\n`;
        markdownContent += `- **Tiến độ hiện tại**: ${task.progress}%\n`;
        markdownContent += `- **Trạng thái**: ${task.status}\n`;
        markdownContent += `- **Mức độ ưu tiên**: ${task.priority}\n\n`;
      });
    }
    markdownContent += `---\n\n`;
  }

  // Ghi ra file markdown trong thư mục docs
  const outputPath = path.join(
    __dirname,
    "../docs/BOD_KPI_Export_For_NotebookLM.md",
  );
  fs.writeFileSync(outputPath, markdownContent, "utf-8");
  console.log(
    `✅ Xuất dữ liệu thành công ra file: docs/BOD_KPI_Export_For_NotebookLM.md`,
  );
  console.log(`📂 Bạn có thể lấy file này và upload trực tiếp vào NotebookLM!`);
}

exportReports();
