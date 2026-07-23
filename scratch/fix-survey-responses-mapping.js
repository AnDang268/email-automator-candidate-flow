import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const newAnswers = {
  "4a9addb6-aa4a-4f8a-9865-3976f4d6e32f": "Đặng Hoàng An",
  "25d3ab83-f25d-47f5-a430-03d1be012fff": "Kinh Doanh",
  "50f7cd4d-664d-4bdd-8aeb-ed6d18cd3e4d": "1–3 tháng",
  "8701dfe3-7630-4ae3-baa6-0295f6ef29b5": "Thỉnh thoảng",
  "28af64d3-eabe-4feb-90dd-adfd290f93d8": [
    "Tạo đơn hàng nhanh hơn so với nhập tay",
  ],
  "e6972d39-6403-4cd9-a4ae-beea6b4262ca": "50–80%",
  "68b898b5-e3bd-48b7-97f7-e6ea510f5ad1": "Muốn tiếp tục, nhưng cần cải thiện",
  "750d3e8e-67b1-4064-8e44-4b15d4453b53":
    "AI Agent hoạt động rất tốt giúp tiết kiệm 70% thời gian xử lý đơn hàng của phòng kinh doanh.",
  "42d4e307-6146-410c-9797-1e9e97d830a7": "Không đổi đáng kể",
  "4fc4a756-860d-4eae-81b5-17710b2d0fea": ["Chưa gặp lỗi nào"],
  "1854c8d6-8ff0-4429-a78e-e5cbd91733f6": "Vài lần / tháng",
  "6efbb26d-17ee-44e9-8019-b9b5edd9852c": 4,
  "6737a714-91b7-4b99-b824-00c16aa821c4": "Đồng ý tiếp tục sử dụng",
  "fb9649a4-feba-4271-911a-b28e2b04bff5": "Lý do là hiệu quả cao",
  "bf6c85f2-cea4-4b76-9ad2-f8bf40d50c29": 4,
  "9d6e8bf9-1dbc-45b0-93f9-28bbdbf188e6": 4,
  "1d41591b-7f81-435a-8a66-7286bfd921bf": 4,
  "60accc11-1dd7-45f5-a5c7-f730e6df0ca8": 4,
  "b55f8fa8-a373-4014-92d7-07a1d4e0265e": 4,
  "dd9f0815-d53c-4457-b3c1-394338348e1c":
    "Thỉnh thoảng nhận diện sai ký tự từ file ảnh mờ.",
  "fd2ddbfe-7fbc-4567-9c4e-5ee086da6ff6": 4,
};

async function fix() {
  console.log("🛠️ Re-mapping answers for Đặng Hoàng An's response...");
  const { error } = await supabase
    .from("survey_responses")
    .update({ answers: newAnswers })
    .eq("email", "andang0376435133@gmail.com");

  if (error) {
    console.error("❌ Error fixing response:", error);
  } else {
    console.log(
      "✅ Successfully mapped Đặng Hoàng An's response answers to current question IDs!",
    );
  }
}

fix();
