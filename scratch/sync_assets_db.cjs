const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  "";
const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  try {
    console.log("Starting DB seeding with SERVICE_ROLE...");

    // 1. Seed departments
    const { error: d1Err } = await supabase
      .from("departments")
      .upsert({ code: "IT", name: "Phòng IT" });
    const { error: d2Err } = await supabase
      .from("departments")
      .upsert({ code: "CTY", name: "Công ty" });
    if (d1Err || d2Err) console.error("Dept seed err:", d1Err, d2Err);

    // Get manager profile
    const { data: profiles, error: pErr } = await supabase
      .from("profiles")
      .select("id")
      .limit(1);
    if (pErr) throw pErr;
    const managerId = profiles && profiles.length > 0 ? profiles[0].id : null;
    console.log("Manager ID:", managerId);

    // 2. Create reports
    const reportQuarters = [1, 2, 3, 4];
    const reportIds = {};

    for (const q of reportQuarters) {
      // Check if report exists
      const { data: existing } = await supabase
        .from("bod_quarterly_reports")
        .select("id")
        .eq("department_id", "IT")
        .eq("year", 2026)
        .eq("quarter", q)
        .maybeSingle();

      if (existing) {
        reportIds[q] = existing.id;
        console.log(`Report Q${q} already exists with ID:`, existing.id);
      } else {
        const { data: inserted, error: rErr } = await supabase
          .from("bod_quarterly_reports")
          .insert({
            department_id: "IT",
            manager_id: managerId,
            year: 2026,
            quarter: q,
            status: "DRAFT",
          })
          .select("id")
          .single();

        if (rErr) throw rErr;
        reportIds[q] = inserted.id;
        console.log(`Created Report Q${q} with ID:`, inserted.id);
      }
    }

    // 3. Clear existing tasks for these reports
    const repIdList = Object.values(reportIds);
    await supabase
      .from("bod_quarterly_tasks")
      .delete()
      .in("report_id", repIdList);
    console.log("Cleared existing tasks.");

    // 4. Insert tasks
    const tasksToInsert = [
      // Q1 tasks
      {
        report_id: reportIds[1],
        title: "1.1 Thu thập dữ liệu lịch sử",
        description:
          "[KPI 4 - Dự báo mua hàng] Đầu ra: các file nhập xuất tồn liên quan đến lịch sử (file excel, csv). Phụ trách: IT & PP & Vendor.",
        progress: 100,
        status: "COMPLETED",
        priority: "HIGH",
      },
      {
        report_id: reportIds[1],
        title: "1.2 Thiết kế và xây dựng kho dữ liệu để dự báo",
        description:
          "[KPI 4 - Dự báo mua hàng] Đầu ra: cấu trúc kho dữ liệu với các bảng chính/phụ, thủ tục tự động nạp dữ liệu hoàn chỉnh (database). Phụ trách: IT & Vendor.",
        progress: 100,
        status: "COMPLETED",
        priority: "HIGH",
      },
      {
        report_id: reportIds[1],
        title: "2.1 Giải pháp dán tem LotNo + Mã hàng",
        description:
          "[KPI 3 - Quản lý Kho] Đầu ra: gen code mã hàng + số lô, dán lên thùng hàng để scan. Phụ trách: IT + Kho.",
        progress: 100,
        status: "COMPLETED",
        priority: "CRITICAL",
      },
      {
        report_id: reportIds[1],
        title: "2.2 Xây dựng thủ tục lưu trữ cho theo dõi lô hàng",
        description:
          "[KPI 3 - Quản lý Kho] Đầu ra: thủ tục quản lý số lô: tạo mới, cập nhật, truy vết, báo cáo. Phụ trách: Kho.",
        progress: 100,
        status: "COMPLETED",
        priority: "HIGH",
      },
      {
        report_id: reportIds[1],
        title: "2.3 Đào tạo nhân viên kho sử dụng APP",
        description:
          "[KPI 3 - Quản lý Kho] Đầu ra: nhân viên kho được đào tạo và biết sử dụng (5 người) và có thể training lại. Phụ trách: Quản lý Kho.",
        progress: 100,
        status: "COMPLETED",
        priority: "MEDIUM",
      },
      {
        report_id: reportIds[1],
        title: "2.4 Chạy và giám sát giai đoạn & nghiệm thu",
        description:
          "[KPI 3 - Quản lý Kho] Đầu ra: hệ thống hoạt động với bảng điều khiển giám sát. Phụ trách: Nhóm vận hành (Kho, IT, Kế toán, Sales).",
        progress: 100,
        status: "COMPLETED",
        priority: "HIGH",
      },
      {
        report_id: reportIds[1],
        title: "3.1 Kiểm tra hiện trạng CRM và xác định thiếu sót",
        description:
          "[KPI 2 - CRM] Đầu ra: làm việc với bộ phận Sale online, để check các hạng mục. Phụ trách: IT.",
        progress: 100,
        status: "COMPLETED",
        priority: "MEDIUM",
      },
      {
        report_id: reportIds[1],
        title: "3.2 Bổ sung các thông tin và mapping theo flow",
        description:
          "[KPI 2 - CRM] Đầu ra: check kết quả khi xuất dữ liệu cho Team Sale online. Phụ trách: IT.",
        progress: 100,
        status: "COMPLETED",
        priority: "MEDIUM",
      },
      {
        report_id: reportIds[1],
        title: "3.3 Tùy chỉnh giao diện CRM để thu thập mã lý do",
        description:
          "[KPI 2 - CRM] Đầu ra: form CRM cập nhật với dropdown/mã lý do theo cấp. Phụ trách: IT.",
        progress: 100,
        status: "COMPLETED",
        priority: "HIGH",
      },
      {
        report_id: reportIds[1],
        title: "4.1 Xác định top 5 cơ hội tự động hóa phù hợp",
        description:
          "[KPI 6 - Automation] Đầu ra: danh sách ưu tiên với flow thực hiện, điểm nỗ lực. Phụ trách: IT.",
        progress: 100,
        status: "COMPLETED",
        priority: "MEDIUM",
      },

      // Q2 tasks
      {
        report_id: reportIds[2],
        title: "1.3 Phát triển mô hình và thuật toán dự báo",
        description:
          "[KPI 4 - Dự báo mua hàng] Đầu ra: mô hình học máy với độ chính xác >= 80% trên dữ liệu kiểm tra. Phụ trách: IT & Vendor.",
        progress: 100,
        status: "COMPLETED",
        priority: "CRITICAL",
      },
      {
        report_id: reportIds[2],
        title: "1.4 Xây dựng thủ tục lưu trữ cho lập kế hoạch nhu cầu",
        description:
          "[KPI 4 - Dự báo mua hàng] Đầu ra: bộ thủ tục với tham số đầu vào XML, xuất kết quả dự báo. Phụ trách: IT & Vendor.",
        progress: 100,
        status: "COMPLETED",
        priority: "HIGH",
      },
      {
        report_id: reportIds[2],
        title: "1.5 Tạo báo cáo để hiển thị kế hoạch",
        description:
          "[KPI 4 - Dự báo mua hàng] Đầu ra: bảng điều khiển tương tác với các chỉ số chính xác dự báo, chênh lệch nhu cầu, yêu cầu nguyên vật liệu. Phụ trách: IT & Vendor.",
        progress: 100,
        status: "COMPLETED",
        priority: "MEDIUM",
      },
      {
        report_id: reportIds[2],
        title: "1.6 Kiểm thử người dùng và đào tạo nhóm lập kế hoạch",
        description:
          "[KPI 4 - Dự báo mua hàng] Đầu ra: tài liệu đào tạo, 100% nhân viên lập kế hoạch được đào tạo, hệ thống được chấp nhận. Phụ trách: IT & PP.",
        progress: 100,
        status: "COMPLETED",
        priority: "MEDIUM",
      },
      {
        report_id: reportIds[2],
        title:
          "4.2 Khảo sát nhu cầu và chuẩn bị kế hoạch chuyển đổi triển khai Automation sang Q3",
        description:
          "[KPI 6 - Automation] Triển khai dời sang Q3. Q2 tập trung khảo sát luồng nghiệp vụ. Phụ trách: IT.",
        progress: 10,
        status: "IN_PROGRESS",
        priority: "HIGH",
      },
      {
        report_id: reportIds[2],
        title:
          "4.3 Nghiên cứu công cụ và chuẩn bị tài liệu hướng dẫn sử dụng N8N",
        description:
          "[KPI 6 - Automation] Chuẩn bị tài liệu đào tạo N8N. Phụ trách: IT.",
        progress: 10,
        status: "IN_PROGRESS",
        priority: "MEDIUM",
      },

      // Q3 tasks
      {
        report_id: reportIds[3],
        title:
          "4.4 Thiết kế, cấu hình và triển khai 6 luồng automation tự động hóa do IT và team cùng phối hợp xác định",
        description:
          "[KPI 6 - Automation] Đầu ra: 6 luồng automation vận hành chính thức. Phụ trách: IT.",
        progress: 0,
        status: "TODO",
        priority: "HIGH",
      },
      {
        report_id: reportIds[3],
        title: "4.5 Soạn thảo và hoàn thiện tài liệu hướng dẫn sử dụng N8N",
        description:
          "[KPI 6 - Automation] Đầu ra: Bộ tài liệu hướng dẫn sử dụng N8N hoàn thành. Phụ trách: IT.",
        progress: 0,
        status: "TODO",
        priority: "MEDIUM",
      },
      {
        report_id: reportIds[3],
        title:
          "4.6 Tổ chức 3 lớp hướng dẫn thực hành về N8N cho nhân sự các phòng ban",
        description:
          "[KPI 6 - Automation] Đầu ra: 4 buổi đào tạo (Q1, Q2, Q3, Q4) >= 30% nhân viên có thể tự quy trình đơn giản. Phụ trách: IT.",
        progress: 0,
        status: "TODO",
        priority: "MEDIUM",
      },

      // Q4 tasks
      {
        report_id: reportIds[4],
        title: "1.7 Vận hành chính thức & tối ưu hóa Forecast App",
        description:
          "[KPI 4 - Dự báo mua hàng] Đầu ra: 100% kế hoạch mua hàng được lập qua hệ thống, hỗ trợ người dùng. Phụ trách: IT & PP.",
        progress: 0,
        status: "TODO",
        priority: "HIGH",
      },
      {
        report_id: reportIds[4],
        title: "2.5 Nghiệm thu tổng thể & tối ưu hiệu năng App Kho",
        description:
          "[KPI 3 - Quản lý Kho] Đầu ra: hệ thống hoạt động ổn định, tỷ lệ quét tem lỗi < 0.1%. Phụ trách: IT & Kho.",
        progress: 0,
        status: "TODO",
        priority: "CRITICAL",
      },
      {
        report_id: reportIds[4],
        title: "3.5 Đánh giá cổng đặt hàng CRM NPP",
        description:
          "[KPI 2 - CRM] Đầu ra: báo cáo đánh giá sự hài lòng của NPP đạt > 90%. Phụ trách: IT & Sales.",
        progress: 0,
        status: "TODO",
        priority: "HIGH",
      },
      {
        report_id: reportIds[4],
        title: "4.5 Đánh giá & nâng cấp các luồng Automation nội bộ",
        description:
          "[KPI 6 - Automation] Đầu ra: 100% các luồng tự động hóa chạy ổn định. Phụ trách: IT.",
        progress: 0,
        status: "TODO",
        priority: "MEDIUM",
      },
      {
        report_id: reportIds[4],
        title: "5.3 Tổng kết ứng dụng Machine Learning",
        description:
          "[KPI 5 - Machine Learning] Đầu ra: báo cáo ứng dụng mô hình ML thực tế năm 2026. Phụ trách: IT.",
        progress: 0,
        status: "TODO",
        priority: "MEDIUM",
      },
    ];

    const { error: tErr } = await supabase
      .from("bod_quarterly_tasks")
      .insert(tasksToInsert);
    if (tErr) throw tErr;

    console.log("Successfully seeded tasks database rows using SERVICE_ROLE!");
  } catch (err) {
    console.error("Seeding error:", err);
  }
}

seed();
