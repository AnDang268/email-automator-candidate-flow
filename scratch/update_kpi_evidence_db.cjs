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

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  "Content-Type": "application/json",
};

async function updateDb() {
  // Fetch current config
  const response = await fetch(
    `${supabaseUrl}/rest/v1/app_config?key=eq.bsc.kpis.definitions`,
    { headers },
  );
  const data = await response.json();
  if (data.length === 0) {
    console.log("Config bsc.kpis.definitions not found.");
    return;
  }

  const parsed = JSON.parse(data[0].value);
  console.log("Original IT KPIs length:", parsed.IT.length);

  // Add evidence to IT KPIs
  const itEvidence = {
    "it-kpi-1": [
      {
        src: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80",
        caption: "Báo cáo chi phí IT Q4 — Excel tổng hợp",
        date: "28/12/2026",
        author: "Trần Thúy Ngọc",
      },
      {
        src: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
        caption: "Dashboard giám sát ngân sách theo tuần",
        date: "20/12/2026",
        author: "IT Department",
      },
    ],
    "it-kpi-2": [
      {
        src: "https://images.unsplash.com/photo-1552581230-c0137413876e?auto=format&fit=crop&w=800&q=80",
        caption: "CRM go-live — Module khách hàng",
        date: "15/09/2026",
        author: "IT & Vendor",
      },
      {
        src: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
        caption: "CRM Pipeline bán hàng",
        date: "22/09/2026",
        author: "Admin",
      },
      {
        src: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=80",
        caption: "Biên bản UAT nghiệm thu",
        date: "30/09/2026",
        author: "Trần Thúy Ngọc",
      },
    ],
    "it-kpi-3": [
      {
        src: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80",
        caption: "APP kho — Màn hình scan barcode",
        date: "12/06/2026",
        author: "Lê Phan Cần",
      },
      {
        src: "https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?auto=format&fit=crop&w=800&q=80",
        caption: "Báo cáo tồn kho realtime",
        date: "25/06/2026",
        author: "Nguyễn Ngọc Tú",
      },
    ],
    "it-kpi-4": [
      {
        src: "https://images.unsplash.com/photo-1527474305487-b87b222841cc?auto=format&fit=crop&w=800&q=80",
        caption: "Kết quả training model dự báo",
        date: "05/11/2026",
        author: "IT & Vendor",
      },
      {
        src: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80",
        caption: "Dashboard đề xuất mua hàng",
        date: "18/11/2026",
        author: "IT Department",
      },
    ],
    "it-kpi-5": [
      {
        src: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80",
        caption: "Chứng chỉ khóa ML căn bản",
        date: "10/10/2026",
        author: "An Dang",
      },
    ],
    "it-kpi-6": [
      {
        src: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80",
        caption: "Workflow n8n — Auto sync CRM",
        date: "02/12/2026",
        author: "IT Department",
      },
      {
        src: "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80",
        caption: "Workflow n8n — Cảnh báo Slack",
        date: "10/12/2026",
        author: "Admin",
      },
    ],
  };

  parsed.IT.forEach((kpi) => {
    kpi.evidence = itEvidence[kpi.id] || [];
  });

  // Update back to database via PATCH
  console.log("Updating bsc.kpis.definitions in Supabase via PATCH...");
  const updateRes = await fetch(
    `${supabaseUrl}/rest/v1/app_config?key=eq.bsc.kpis.definitions`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        value: JSON.stringify(parsed),
      }),
    },
  );

  console.log("Status:", updateRes.status);
}

updateDb().catch(console.error);
