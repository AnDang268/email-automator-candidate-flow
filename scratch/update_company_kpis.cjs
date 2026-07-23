const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env");
const envContent = fs.readFileSync(envPath, "utf8");
const env = {};
envContent.split("\n").forEach((line) => {
  const match = line.match(/^\s*([^#=]+)\s*=\s*(.*)\s*$/);
  if (match) {
    env[match[1].trim()] = match[2]
      .trim()
      .replace(/^['"]|['"]$/g, "")
      .trim();
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey =
  env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Supabase URL or Service Role Key not found in .env");
  process.exit(1);
}

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  "Content-Type": "application/json",
};

const OFFICIAL_CTY_KPIS = [
  {
    id: "cty-kpi-1",
    perspective: "Tài chính",
    stt: 1,
    objective: "Doanh thu thuần",
    name: "Tổng doanh thu thuần",
    unit: "Tỷ đồng",
    weight: 0.4,
    direction: "higher_better",
    formula: "Doanh thu thực đạt đến 31/12/2026",
    target: 137,
    targetText: "137 tỷ",
    targetYear: "137 tỷ",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "P. Kinh doanh, Mkt và Mua hàng",
  },
  {
    id: "cty-kpi-2",
    perspective: "Tài chính",
    stt: 2,
    objective: "Tăng doanh thu sp mới",
    name: "Doanh thu các sản phẩm mới (thời gian thương mại hóa <12 tháng)",
    unit: "Tỷ đồng",
    weight: 0.05,
    direction: "higher_better",
    formula: "Doanh thu thực đạt đến 31/12/2026",
    target: 8,
    targetText: "8 tỷ",
    targetYear: "8 tỷ",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "P. Kế toán và tất cả",
  },
  {
    id: "cty-kpi-3",
    perspective: "Khách hàng",
    stt: 3,
    objective: "Đạt được quyền phân phối chính thức cho các nhãn hàng quốc tế",
    name: "Đạt được quyền phân phối chính thức cho Michelin và NTN",
    unit: "Số nhãn hàng",
    weight: 0.05,
    direction: "higher_better",
    formula: "Số lượng nhãn hàng đạt yêu cầu theo deadline",
    target: 2,
    targetText: "2 nhãn",
    targetYear: "2 nhãn",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "P. Mua hàng",
  },
  {
    id: "cty-kpi-4",
    perspective: "Khách hàng",
    stt: 4,
    objective: "Phát triển thị kênh công nghiệp",
    name: "Số lượng KH mới nhóm nhà máy gia công chế tạo máy",
    unit: "Số KH",
    weight: 0.05,
    direction: "higher_better",
    formula: "Số lượng KH mới duy trì việc mua hàng trong tối thiểu 3 tháng",
    target: 8,
    targetText: "8 KH",
    targetYear: "8 KH",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "P.Kinh doanh",
  },
  {
    id: "cty-kpi-5",
    perspective: "Quy trình nội bộ",
    stt: 5,
    objective: "Cải tiến hệ thống CRM",
    name: "Hệ thống CRM đáp ứng được yêu cầu quản lý và vận hành",
    unit: "%",
    weight: 0.05,
    direction: "higher_better",
    formula: "Các tính năng thực tế của CRM so với yêu cầu trong năm 2026",
    target: 1.0,
    targetText: "100%",
    targetYear: "100%",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "Phòng HCNS và tất cả",
  },
  {
    id: "cty-kpi-6",
    perspective: "Quy trình nội bộ",
    stt: 6,
    objective: "Tăng tỷ lệ tự động hóa quy trình",
    name: "30% quy trình nội bộ được tự động hóa",
    unit: "%",
    weight: 0.1,
    direction: "higher_better",
    formula: "Tỷ lệ quy trình tự động hóa/ Tổng số quy trình",
    target: 0.3,
    targetText: "30%",
    targetYear: "30%",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "P. Cung ứng",
  },
  {
    id: "cty-kpi-7",
    perspective: "Học hỏi & Phát triển",
    stt: 7,
    objective: "Nâng cao năng lực lãnh đạo của nhóm Leaders",
    name: "Số lượng Leaders xây dựng IDP và tham gia chương trình đào tạo Leadership",
    unit: "Số lượng",
    weight: 0.1,
    direction: "higher_better",
    formula: "Số lượng thực tế",
    target: 5,
    targetText: "5 người",
    targetYear: "5 người",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "Phòng HCNS và tất cả",
  },
  {
    id: "cty-kpi-8",
    perspective: "Học hỏi & Phát triển",
    stt: 8,
    objective: "Nâng cao năng lực triển khai dự án",
    name: "Số lượng các DA được triển khai thành công",
    unit: "Số lượng",
    weight: 0.1,
    direction: "higher_better",
    formula: "Số lượng thực tế",
    target: 5,
    targetText: "5 DA",
    targetYear: "5 DA",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "Phòng HCNS và tất cả",
  },
  {
    id: "cty-kpi-9",
    perspective: "Học hỏi & Phát triển",
    stt: 9,
    objective: "Đáp ứng đủ nguồn nhân lực cho mục tiêu phát triển của công ty",
    name: "Tỷ lệ đáp ứng nhân sự theo yêu cầu",
    unit: "%",
    weight: 0.1,
    direction: "higher_better",
    formula:
      "Số lượng nhân sự tuyển mới đạt thử việc/ Tổng số vị trí cần tuyển theo kế hoạch",
    target: 0.9,
    targetText: "90%",
    targetYear: "90%",
    targetQ1: "—",
    targetQ2: "—",
    targetQ3: "—",
    targetQ4: "—",
    responsibility: "Phòng HCNS và tất cả",
  },
];

const NEW_STRATEGIC_MAPPINGS = {
  "cty-kpi-5": {
    title: "CTY-5: Cải tiến hệ thống CRM (Chỉ số Công ty - Trọng số 5%)",
    desc: "Đảm bảo hạ tầng phần mềm CRM đáp ứng 100% nhu cầu quản lý doanh nghiệp.",
    impacts: ["it-kpi-2"],
    explanation:
      "<strong>Liên kết TRỰC TIẾP (50%):</strong> <ul><li class='mt-1.5'><strong>IT-2 (Cải tiến CRM):</strong> Đây là nhiệm vụ trọng tâm hàng đầu của IT. Phòng IT trực tiếp lập trình cổng đặt hàng NPP và tích hợp các trường thông tin. Điểm số của IT-2 đóng góp 50% mức độ đạt của Công ty tại chỉ số CTY-5.</li></ul>",
  },
  "cty-kpi-6": {
    title:
      "CTY-6: Tăng tỷ lệ tự động hóa quy trình (Chỉ số Công ty - Trọng số 10%)",
    desc: "Mục tiêu đưa tối thiểu 30% quy trình nội bộ vận hành tự động qua n8n/RPA.",
    impacts: ["it-kpi-6"],
    explanation:
      "<strong>Liên kết TRỰC TIẾP (50%):</strong> <ul><li class='mt-1.5'><strong>IT-6 (Đào tạo & Triển khai Automation):</strong> IT tổ chức 4 buổi học N8N hướng dẫn các phòng ban và trực tiếp xây dựng các flow cốt lõi. IT hoàn thành đúng tiến độ sẽ đóng góp 50% vào chỉ số CTY-6 trên BSC Công ty.</li></ul>",
  },
  "cty-kpi-8": {
    title:
      "CTY-8: Nâng cao năng lực triển khai dự án (Chỉ số Công ty - Trọng số 10%)",
    desc: "Yêu cầu golive thành công tối thiểu 5 dự án trọng điểm toàn hệ thống.",
    impacts: ["it-kpi-2", "it-kpi-3", "it-kpi-4", "it-kpi-5"],
    explanation:
      "<strong>Đóng góp năng lực chuyển đổi số:</strong> <ul><li class='mt-1.5'>Trong số 5 dự án lớn toàn công ty được đăng ký năm nay, các dự án do IT chịu trách nhiệm đã chiếm **3 dự án** gồm: (1) CRM cổng đặt hàng NPP, (2) App Kho & quét nhãn LotNo, (3) Kho dữ liệu & App dự báo mua hàng (Machine Learning).</li><li class='mt-1'>Việc IT đảm bảo tiến độ triển khai các dự án này là yếu tố kiên quyết giúp Công ty đạt chỉ tiêu 5 dự án triển khai thành công.</li></ul>",
  },
  "it-kpi-1": {
    title: "IT-1: Kiểm soát hiệu quả chi phí IT (Trọng số IT: 5%)",
    desc: "Đảm bảo chi phí phát sinh ngoài ngân sách không quá 5%. Double click để xem chi tiết trên hệ thống Ngân sách IT.",
    impacts: [],
    explanation:
      "<strong>Kiểm soát chi phí IT:</strong> IT kiểm soát chặt chẽ các khoản chi hoạt động và chi mua sắm thiết bị ngoài ngân sách năm 2026 dưới 5%. Việc kiểm soát ngân sách IT giúp giữ đúng kế hoạch phân bổ tài chính chung, tránh lãng phí.",
  },
  "it-kpi-2": {
    title: "IT-2: Cải tiến hệ thống CRM (Trọng số IT: 20%)",
    desc: "Nâng cấp tính năng CRM và cổng đặt hàng NPP.",
    impacts: ["cty-kpi-5", "cty-kpi-8"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> <ul><li><strong>Đóng góp trực tiếp:</strong> Đạt 100% chỉ số CRM Công ty (<strong>CTY-5</strong>).</li><li><strong>Tiến độ:</strong> Đóng góp 1 dự án golive thành công đúng hạn Q2 vào <strong>CTY-8</strong>.</li></ul>",
  },
  "it-kpi-3": {
    title: "IT-3: Quản lý & Vận hành Kho (App Kho) (Trọng số IT: 20%)",
    desc: "Giải pháp tem LotNo và nghiệm thu ứng dụng kho bãi.",
    impacts: ["cty-kpi-8"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> Đóng góp 1 dự án golive thành công đúng hạn Q2 vào <strong>CTY-8</strong>.",
  },
  "it-kpi-4": {
    title: "IT-4: Dự báo Mua hàng (Forecast App) (Trọng số IT: 25%)",
    desc: "Ứng dụng Machine Learning lập kế hoạch nhu cầu tồn kho.",
    impacts: ["cty-kpi-8"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> Đóng góp 1 dự án công nghệ chuyển đổi số chiến lược (dự báo bằng ML) hoàn thành đúng hạn Q4 vào chỉ số dự án lớn của Công ty (<strong>CTY-8</strong>).",
  },
  "it-kpi-5": {
    title: "IT-5: Đào tạo Machine Learning (Trọng số IT: 5%)",
    desc: "Huấn luyện kỹ năng phân tích sâu và tự chủ công nghệ thuật toán.",
    impacts: ["cty-kpi-8"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> Nâng cao trình độ nhân sự R&D của IT, hỗ trợ triển khai thành công ứng dụng dự báo mua hàng (<strong>CTY-8</strong>).",
  },
  "it-kpi-6": {
    title: "IT-6: Tự động hóa & Đào tạo N8N (Trọng số IT: 25%)",
    desc: "Cấu hình 6 luồng automation và tổ chức 4 buổi học cho toàn công ty.",
    impacts: ["cty-kpi-6"],
    explanation:
      "<strong>Tác động lên Công ty:</strong> Đóng góp trực tiếp 100% vào mục tiêu tự động hóa 30% quy trình nội bộ của toàn doanh nghiệp (<strong>CTY-6</strong>).",
  },
};

async function run() {
  console.log("Fetching current app_config definitions...");
  const defResponse = await fetch(
    `${supabaseUrl}/rest/v1/app_config?key=eq.bsc.kpis.definitions`,
    { headers },
  );
  const defData = await defResponse.json();
  if (defData.length === 0) {
    console.error("Config bsc.kpis.definitions not found.");
    return;
  }

  const definitions = JSON.parse(defData[0].value);
  console.log("Original CTY KPIs count:", definitions.CTY.length);

  // Replace CTY definitions
  definitions.CTY = OFFICIAL_CTY_KPIS;
  console.log("New CTY KPIs count:", definitions.CTY.length);

  console.log("Updating bsc.kpis.definitions in DB...");
  const defUpdateRes = await fetch(
    `${supabaseUrl}/rest/v1/app_config?key=eq.bsc.kpis.definitions`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        value: JSON.stringify(definitions),
      }),
    },
  );
  console.log("Definitions update status:", defUpdateRes.status);

  console.log("Updating bsc.strategic.mappings in DB...");
  const mapUpdateRes = await fetch(
    `${supabaseUrl}/rest/v1/app_config?key=eq.bsc.strategic.mappings`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        value: JSON.stringify(NEW_STRATEGIC_MAPPINGS),
      }),
    },
  );
  console.log("Mappings update status:", mapUpdateRes.status);
}

run().catch(console.error);
