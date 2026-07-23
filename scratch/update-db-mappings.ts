import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

async function run() {
  const { data: configRecord, error: fetchErr } = await supabase
    .from("app_config")
    .select("value")
    .eq("key", "bsc.strategic.mappings")
    .single();

  if (fetchErr || !configRecord) {
    console.error("Error fetching mappings:", fetchErr);
    return;
  }

  const mappings = JSON.parse(configRecord.value);

  // Update cty-kpi-8 mapping explanation
  if (mappings["cty-kpi-8"]) {
    mappings["cty-kpi-8"].explanation =
      "<strong>Liên kết TRỰC TIẾP (50%):</strong> <ul><li class='mt-1.5'><strong>IT-2 (Cải tiến CRM):</strong> Đây là nhiệm vụ trọng tâm hàng đầu của IT. Phòng IT trực tiếp lập trình cổng đặt hàng NPP và tích hợp các trường thông tin. Điểm số của IT-2 đóng góp 50% mức độ đạt của Công ty tại chỉ số CTY-8.</li></ul>";
  }

  // Update cty-kpi-9 mapping explanation
  if (mappings["cty-kpi-9"]) {
    mappings["cty-kpi-9"].explanation =
      "<strong>Liên kết TRỰC TIẾP (50%):</strong> <ul><li class='mt-1.5'><strong>IT-6 (Đào tạo & Triển khai Automation):</strong> IT tổ chức 4 buổi học N8N hướng dẫn các phòng ban và trực tiếp xây dựng các flow cốt lõi. IT hoàn thành đúng tiến độ sẽ đóng góp 50% vào chỉ số CTY-9 trên BSC Công ty.</li></ul>";
  }

  const { error: updateErr } = await supabase
    .from("app_config")
    .update({ value: JSON.stringify(mappings) })
    .eq("key", "bsc.strategic.mappings");

  if (updateErr) {
    console.error("Error updating mappings:", updateErr);
  } else {
    console.log("✅ Strategic mappings successfully updated in database!");
  }
}

run();
