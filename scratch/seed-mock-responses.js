import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

// Load env vars
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const depts = [
  "Kinh doanh",
  "Kỹ thuật",
  "Kế toán",
  "Hành chính",
  "Nhân sự",
  "IT",
];
const firstNames = [
  "Nguyễn",
  "Trần",
  "Lê",
  "Phạm",
  "Hoàng",
  "Huỳnh",
  "Phan",
  "Vũ",
  "Đặng",
  "Bùi",
  "Đỗ",
  "Hồ",
];
const middleNames = [
  "Văn",
  "Thị",
  "Minh",
  "Hoàng",
  "Thanh",
  "Đức",
  "Hữu",
  "Anh",
  "Ngọc",
  "Quang",
];
const lastNames = [
  "An",
  "Bình",
  "Chương",
  "Dũng",
  "Em",
  "Giang",
  "Hải",
  "Khánh",
  "Linh",
  "Minh",
  "Nam",
  "Oanh",
  "Phúc",
  "Quỳnh",
  "Sơn",
  "Tuấn",
  "Việt",
  "Vy",
];

function generateName() {
  const f = firstNames[Math.floor(Math.random() * firstNames.length)];
  const m = middleNames[Math.floor(Math.random() * middleNames.length)];
  const l = lastNames[Math.floor(Math.random() * lastNames.length)];
  return `${f} ${m} ${l}`;
}

const feedbacks = [
  "AI Agent hoạt động rất nhanh và phản hồi chính xác câu hỏi.",
  "Độ trễ thấp, giao diện trực quan và dễ thao tác.",
  "Cần bổ sung thêm tài liệu hướng dẫn chi tiết hơn cho người mới.",
  "Hệ thống ổn định, giảm thiểu rất nhiều thời gian nhập liệu tay.",
  "Rất hài lòng với khả năng xử lý lỗi tự động của hệ thống.",
  "Đôi lúc AI hiểu sai ý ngữ cảnh nhưng nhìn chung là rất tốt.",
  "Hy vọng hệ thống có thêm tính năng xuất biểu đồ tùy biến.",
  "Tốc độ phản hồi cực kỳ ấn tượng, vượt ngoài mong đợi.",
  "Tuyệt vời! Giải quyết tốt các vấn đề tồn đọng trước đây.",
  "Giao diện cần tối ưu thêm trên phiên bản thiết bị di động.",
];

async function seed() {
  console.log("🔍 Fetching active surveys...");
  const { data: surveys, error: surveyErr } = await supabase
    .from("surveys")
    .select("*");

  if (surveyErr) {
    console.error("❌ Error fetching surveys:", surveyErr);
    return;
  }

  if (!surveys || surveys.length === 0) {
    console.log(
      "⚠️ No surveys found in the database. Please create a survey first.",
    );
    return;
  }

  console.log(`Found ${surveys.length} surveys. Seeding mock responses...`);

  for (const s of surveys) {
    console.log(`\n📋 Processing survey: "${s.title}" (ID: ${s.id})`);

    // Fetch questions for this survey
    const { data: questions, error: qErr } = await supabase
      .from("survey_questions")
      .select("*")
      .eq("survey_id", s.id)
      .order("sort_order", { ascending: true });

    if (qErr) {
      console.error(`❌ Error fetching questions for survey ${s.id}:`, qErr);
      continue;
    }

    if (!questions || questions.length === 0) {
      console.log(`⚠️ No questions found for survey ${s.id}. Skipping.`);
      continue;
    }

    console.log(
      `Found ${questions.length} questions. Generating 25 mock responses...`,
    );

    const responsesToInsert = [];

    for (let i = 0; i < 25; i++) {
      const name = generateName();
      const dept = depts[Math.floor(Math.random() * depts.length)];
      const email = `${name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, ".")}@kienthanhtin.com`;
      const phone = `09${Math.floor(10000000 + Math.random() * 90000000)}`;

      const answers = {};

      questions.forEach((q) => {
        if (q.type === "likert") {
          // Likert scale: 1 to 5. Favor higher ratings (3, 4, 5) but add some lower ratings
          const rand = Math.random();
          let rating = 5;
          if (rand < 0.05) rating = 1;
          else if (rand < 0.15) rating = 2;
          else if (rand < 0.35) rating = 3;
          else if (rand < 0.7) rating = 4;
          answers[q.id] = rating.toString();
        } else if (q.type === "nps") {
          // NPS scale: 0 to 10. Favor 7-10
          const rand = Math.random();
          let npsVal = 10;
          if (rand < 0.05)
            npsVal = Math.floor(Math.random() * 5); // 0-4
          else if (rand < 0.15)
            npsVal = 5 + Math.floor(Math.random() * 2); // 5-6
          else if (rand < 0.35)
            npsVal = 7 + Math.floor(Math.random() * 2); // 7-8
          else npsVal = 9 + Math.floor(Math.random() * 2); // 9-10
          answers[q.id] = npsVal.toString();
        } else if (q.type === "radio" || q.type === "select") {
          // Choose one option
          const options = q.options || [];
          if (options.length > 0) {
            answers[q.id] = options[Math.floor(Math.random() * options.length)];
          } else {
            answers[q.id] = "Đồng ý";
          }
        } else if (q.type === "checkbox") {
          // Choose one or more options
          const options = q.options || [];
          if (options.length > 0) {
            const count = Math.floor(Math.random() * 2) + 1; // select 1 or 2
            const shuffled = [...options].sort(() => 0.5 - Math.random());
            answers[q.id] = shuffled.slice(0, count);
          } else {
            answers[q.id] = ["Đồng ý"];
          }
        } else if (q.type === "text" || q.type === "paragraph") {
          // For feedback comments
          answers[q.id] =
            feedbacks[Math.floor(Math.random() * feedbacks.length)];
        }
      });

      responsesToInsert.push({
        survey_id: s.id,
        email,
        phone,
        respondent_info: {
          name,
          department: dept,
          browser:
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        },
        answers,
        submitted_at: new Date(
          Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000,
        ).toISOString(), // random in past 7 days
      });
    }

    // Insert responses into database
    const { error: insertErr } = await supabase
      .from("survey_responses")
      .insert(responsesToInsert);

    if (insertErr) {
      console.error(
        `❌ Error inserting responses for survey ${s.id}:`,
        insertErr,
      );
    } else {
      console.log(`✅ Successfully seeded 25 mock responses for "${s.title}"!`);
    }
  }
}

seed();
