const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");
dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function main() {
  console.log(
    "Updating database tasks for IT Q2 Report to match Excel results...",
  );

  const updates = [
    {
      title: "1.2 Thực hiện APP dự báo mua hàng độc lập",
      progress: 60,
      status: "IN_PROGRESS",
    },
    {
      title: "2.2 Triển khai APP Kho hàng cho phiên bản WEB",
      progress: 70,
      status: "IN_PROGRESS",
    },
    {
      title: "3.3 Đã bật tính năng NPP cho Online thực hiện",
      progress: 100,
      status: "COMPLETED",
    },
    {
      title: "3.4 Cải tiến luồng CRM đồng bộ sang công việc và Kho",
      progress: 80,
      status: "IN_PROGRESS",
    },
    {
      title: "3.5 Xử lý AI -> CRM (Sort thứ tự hàng hóa)",
      progress: 60,
      status: "IN_PROGRESS",
    },
    {
      title: "3.6 Tra cứu tồn kho theo đơn vị tính nhỏ nhất & sửa lỗi kho A",
      progress: 40,
      status: "IN_PROGRESS",
    },
    {
      title:
        "3.7 ZNS gửi thông tin đơn hàng và đồng bộ số bao/số thùng từ Kho lên CRM",
      progress: 20,
      status: "IN_PROGRESS",
    },
    {
      title: "5.2 Tự tìm hiểu Machine Learning cá nhân theo định hướng mới",
      progress: 30,
      status: "IN_PROGRESS",
    },
    {
      title: "4.2 Review các workflow & tìm chủ đề ",
      progress: 10,
      status: "IN_PROGRESS",
    },
  ];

  for (const item of updates) {
    const { data, error } = await supabase
      .from("bod_quarterly_tasks")
      .update({ progress: item.progress, status: item.status })
      .eq("report_id", "770490e0-acb4-40b1-a17e-d7b265c0b08b")
      .ilike("title", `%${item.title.substring(0, 10)}%`); // match by prefix

    if (error) {
      console.error(`Error updating task "${item.title}":`, error);
    } else {
      console.log(
        `Updated task "${item.title}" to progress: ${item.progress}%`,
      );
    }
  }

  console.log("Done!");
}

main();
