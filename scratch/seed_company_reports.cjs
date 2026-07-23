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
    console.log("Seeding CTY reports and tasks into Supabase...");

    // Get manager profile
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id")
      .limit(1);
    const managerId = profiles && profiles.length > 0 ? profiles[0].id : null;

    const quarters = [1, 2, 3, 4];
    const ctyReportIds = {};

    for (const q of quarters) {
      const { data: existing } = await supabase
        .from("bod_quarterly_reports")
        .select("id")
        .eq("department_id", "CTY")
        .eq("year", 2026)
        .eq("quarter", q)
        .maybeSingle();

      if (existing) {
        ctyReportIds[q] = existing.id;
        console.log(`CTY Report Q${q} already exists with ID:`, existing.id);
      } else {
        const { data: inserted, error: rErr } = await supabase
          .from("bod_quarterly_reports")
          .insert({
            department_id: "CTY",
            manager_id: managerId,
            year: 2026,
            quarter: q,
            status: "DRAFT",
          })
          .select("id")
          .single();

        if (rErr) throw rErr;
        ctyReportIds[q] = inserted.id;
        console.log(`Created CTY Report Q${q} with ID:`, inserted.id);
      }
    }

    // Clear existing tasks for CTY reports
    const repIds = Object.values(ctyReportIds);
    await supabase.from("bod_quarterly_tasks").delete().in("report_id", repIds);
    console.log("Cleared existing CTY tasks.");

    // Insert tasks for non-mapped Company KPIs
    const tasksToInsert = [];
    const nonMappedCtyKpis = [
      {
        id: "cty-kpi-1",
        code: "CTY-KPI-1",
        title: "Doanh thu thuần",
        desc: "Chỉ số Doanh thu thuần của Công ty",
      },
      {
        id: "cty-kpi-3",
        code: "CTY-KPI-3",
        title: "Tăng doanh thu sp mới",
        desc: "Doanh thu các sản phẩm mới",
      },
      {
        id: "cty-kpi-4",
        code: "CTY-KPI-4",
        title: "Quyền phân phối",
        desc: "Đạt được quyền phân phối chính thức",
      },
      {
        id: "cty-kpi-6",
        code: "CTY-KPI-6",
        title: "Phát triển kênh công nghiệp",
        desc: "Số lượng KH mới nhóm nhà máy gia công",
      },
      {
        id: "cty-kpi-10",
        code: "CTY-KPI-10",
        title: "Tăng chất lượng các sản phẩm cung cấp",
        desc: "Tỷ lệ khách hàng đánh giá hài lòng chất lượng",
      },
      {
        id: "cty-kpi-12",
        code: "CTY-KPI-12",
        title: "Đáp ứng đủ nguồn nhân lực",
        desc: "Tỷ lệ đáp ứng nhân sự theo yêu cầu",
      },
    ];

    for (const q of quarters) {
      const monthStr = String(q * 3).padStart(2, "0");
      for (const kpi of nonMappedCtyKpis) {
        tasksToInsert.push({
          report_id: ctyReportIds[q],
          title: `[${kpi.code}] ${kpi.title}`,
          description: kpi.desc,
          progress: 0, // default starting progress 0%
          status: "TODO",
          priority: "MEDIUM",
          due_date: `2026-${monthStr}-30`,
        });
      }
    }

    const { error: tErr } = await supabase
      .from("bod_quarterly_tasks")
      .insert(tasksToInsert);
    if (tErr) throw tErr;

    console.log("Successfully seeded CTY tasks!");
  } catch (err) {
    console.error("CTY Seeding error:", err);
  }
}

seed();
