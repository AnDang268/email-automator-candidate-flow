import { supabase } from "@/integrations/supabase/client";

export interface BudgetItemSummary {
  name: string;
  planned: number;
  spent: number;
}

export interface DynamicBudgetResult {
  totalPlanned: number;
  actualSpent: number;
  overspent: number;
  items: BudgetItemSummary[];
  warnings: string[];
  sourceBreakdown: {
    pr: number;
    asset: number;
    resource: number;
    maintenance: number;
    contract: number;
  };
}

export const getQuarterRange = (p: string) => {
  if (p === "H1" || p === "Q1_Q2") return { start: 1, end: 2 };
  if (p === "H2" || p === "Q3_Q4") return { start: 3, end: 4 };
  if (p === "YEAR" || p === "ALL" || p === "Q1_Q4") return { start: 1, end: 4 };
  if (p.includes("_")) {
    const parts = p.split("_");
    const start = parseInt(parts[0].replace("Q", "")) || 1;
    const end = parseInt(parts[1].replace("Q", "")) || 1;
    return { start, end };
  }
  const q = parseInt(p.replace("Q", ""));
  return { start: q || 1, end: q || 1 };
};

/**
 * Lấy dữ liệu ngân sách và thực chi động từ 5 nguồn chi phí liên kết budget_item_id:
 * 1. purchase_requests (Yêu cầu mua sắm)
 * 2. assets (Phần cứng / Thiết bị)
 * 3. user_resources (Bản quyền phần mềm / Cloud / Tài nguyên số)
 * 4. asset_maintenance_logs (Bảo trì / Sửa chữa thiết bị)
 * 5. contracts (Hợp đồng cung cấp dịch vụ / Đối tác)
 * Đồng thời tự động lọc theo kỳ báo cáo (startDate - endDate) và áp dụng ghi đè thủ công (bsc.budget.override).
 */
export async function fetchDynamicBudgetData(
  selectedYear: string | number,
  selectedPeriod: string,
): Promise<DynamicBudgetResult> {
  const yearStr = String(selectedYear);
  const yearInt = parseInt(yearStr, 10);
  const { start, end } = getQuarterRange(selectedPeriod);

  // 1. Kiểm tra cấu hình ghi đè thủ công từ BOD / Ban giám đốc (app_config)
  let overridePlan: number | null = null;
  let overrideSpent: number | null = null;

  try {
    const { data: configRecord } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "bsc.budget.override")
      .maybeSingle();

    if (configRecord && configRecord.value) {
      const val =
        typeof configRecord.value === "string"
          ? JSON.parse(configRecord.value)
          : configRecord.value;

      if (val && val[yearStr]) {
        const yearVal = val[yearStr];
        if (yearVal[selectedPeriod]) {
          if (yearVal[selectedPeriod].planned !== undefined) {
            overridePlan = yearVal[selectedPeriod].planned;
          }
          if (yearVal[selectedPeriod].spent !== undefined) {
            overrideSpent = yearVal[selectedPeriod].spent;
          }
        } else if (
          yearVal.planned !== undefined &&
          yearVal.spent !== undefined
        ) {
          if (selectedPeriod === "YEAR" || selectedPeriod === "ALL") {
            overridePlan = yearVal.planned;
            overrideSpent = yearVal.spent;
          }
        }
      }
    }
  } catch (err) {
    console.warn("Lỗi khi đọc bsc.budget.override:", err);
  }

  // 2. Xác định mốc thời gian bắt đầu & kết thúc theo kỳ báo cáo
  const startDate = new Date(yearInt, (start - 1) * 3, 1, 0, 0, 0, 0);
  const endDate = new Date(yearInt, end * 3, 0, 23, 59, 59, 999);

  // 3. Lấy danh sách danh mục ngân sách đã duyệt theo năm cùng cây app_categories để lọc chính xác theo cấu trúc cây
  const [{ data: rawItems, error: itemsError }, { data: rawCategories, error: catsError }] = await Promise.all([
    supabase.from("budget_items").select("*").eq("year", yearInt),
    supabase.from("app_categories").select("id, name, parent_id, type").eq("type", "BUDGET_GROUP"),
  ]);

  if (itemsError) {
    console.warn("Lỗi khi lấy budget_items:", itemsError);
  }
  if (catsError) {
    console.warn("Lỗi khi lấy app_categories:", catsError);
  }

  const dbGroups = rawCategories || [];
  const isDescendantOrSelf = (groupName: string | null, targetRootName: string): boolean => {
    if (!groupName) return false;
    let currentName: string | null = groupName;
    while (currentName) {
      if (currentName === targetRootName) return true;
      const currentGroup = dbGroups.find((g) => g.name === currentName);
      if (!currentGroup || !currentGroup.parent_id) break;
      const parent = dbGroups.find((g) => g.id === currentGroup.parent_id);
      currentName = parent ? parent.name : null;
    }
    return false;
  };

  // Lọc chỉ lấy cây ngân sách KTT (tự động loại bỏ bất kỳ nhóm con nào thuộc cây TFLEXVN như KTT_NNS)
  const items = (rawItems || []).filter((item) => {
    const parent = item.parent_category;
    if (isDescendantOrSelf(parent, "TFLEXVN")) return false;
    if (parent === "TFLEXVN" || item.category === "TFLEXVN") return false;
    const name = (item.name || "").toLowerCase();
    if (name.includes("tflexvn") || name.includes("tffexnvn")) return false;
    return true;
  });

  let dbPlanned = 0;
  let dbSpent = 0;
  let itemsList: BudgetItemSummary[] = [];
  const sourceBreakdown = {
    pr: 0,
    asset: 0,
    resource: 0,
    maintenance: 0,
    contract: 0,
  };

  if (items && items.length > 0) {
    const itemIds = items.map((i) => i.id);

    // 4. Truy vấn song song 5 nguồn chi phí phát sinh thực tế
    const [prRes, assetRes, resRes, maintRes, contractRes] = await Promise.all([
      supabase
        .from("purchase_requests")
        .select(
          "id, total_estimated_cost, status, budget_item_id, created_at, updated_at",
        )
        .in("budget_item_id", itemIds),
      supabase
        .from("assets")
        .select(
          "id, purchase_price, quantity, budget_item_id, purchase_date, created_at",
        )
        .in("budget_item_id", itemIds),
      supabase
        .from("user_resources")
        .select(
          "id, purchase_price, quantity, budget_item_id, allocated_date, created_at",
        )
        .in("budget_item_id", itemIds),
      supabase
        .from("asset_maintenance_logs")
        .select(
          "id, cost, budget_item_id, maintenance_date, created_at, status",
        )
        .in("budget_item_id", itemIds),
      supabase
        .from("contracts")
        .select(
          "id, contract_value, budget_item_id, start_date, created_at, status",
        )
        .in("budget_item_id", itemIds),
    ]);

    dbPlanned = items.reduce((acc, i) => acc + (i.planned_amount || 0), 0);

    // Tính chi phí từng nguồn theo kỳ
    const prSpent = (prRes.data || [])
      .filter((pr) => {
        const st = (pr.status || "").toUpperCase();
        if (st !== "COMPLETED" && st !== "APPROVED" && st !== "PURCHASED") {
          return false;
        }
        const d = new Date(pr.created_at || pr.updated_at);
        return d >= startDate && d <= endDate;
      })
      .reduce((acc, pr) => acc + (pr.total_estimated_cost || 0), 0);

    const assetSpent = (assetRes.data || [])
      .filter((a) => {
        const d = new Date(a.purchase_date || a.created_at);
        return d >= startDate && d <= endDate;
      })
      .reduce(
        (acc, a) => acc + (a.purchase_price || 0) * (a.quantity || 1),
        0,
      );

    const resSpent = (resRes.data || [])
      .filter((r) => {
        const d = new Date(r.allocated_date || r.created_at);
        return d >= startDate && d <= endDate;
      })
      .reduce(
        (acc, r) => acc + (r.purchase_price || 0) * (r.quantity || 1),
        0,
      );

    const maintSpent = (maintRes.data || [])
      .filter((m) => {
        const st = (m.status || "COMPLETED").toUpperCase();
        if (st === "CANCELLED" || st === "REJECTED") return false;
        const d = new Date(m.maintenance_date || m.created_at);
        return d >= startDate && d <= endDate;
      })
      .reduce((acc, m) => acc + (m.cost || 0), 0);

    const contractSpent = (contractRes.data || [])
      .filter((c) => {
        const st = (c.status || "ACTIVE").toUpperCase();
        if (st === "CANCELLED" || st === "TERMINATED") return false;
        const d = new Date(c.start_date || c.created_at);
        return d >= startDate && d <= endDate;
      })
      .reduce((acc, c) => acc + (c.contract_value || 0), 0);

    dbSpent = prSpent + assetSpent + resSpent + maintSpent + contractSpent;
    sourceBreakdown.pr = prSpent;
    sourceBreakdown.asset = assetSpent;
    sourceBreakdown.resource = resSpent;
    sourceBreakdown.maintenance = maintSpent;
    sourceBreakdown.contract = contractSpent;

    // Chi tiết phân bổ cho từng dòng ngân sách
    itemsList = items.map((item) => {
      const prs = (prRes.data || []).filter((pr) => {
        if (pr.budget_item_id !== item.id) return false;
        const st = (pr.status || "").toUpperCase();
        if (st !== "COMPLETED" && st !== "APPROVED" && st !== "PURCHASED") {
          return false;
        }
        const d = new Date(pr.created_at || pr.updated_at);
        return d >= startDate && d <= endDate;
      });

      const assets = (assetRes.data || []).filter((a) => {
        if (a.budget_item_id !== item.id) return false;
        const d = new Date(a.purchase_date || a.created_at);
        return d >= startDate && d <= endDate;
      });

      const resources = (resRes.data || []).filter((r) => {
        if (r.budget_item_id !== item.id) return false;
        const d = new Date(r.allocated_date || r.created_at);
        return d >= startDate && d <= endDate;
      });

      const maints = (maintRes.data || []).filter((m) => {
        if (m.budget_item_id !== item.id) return false;
        const st = (m.status || "COMPLETED").toUpperCase();
        if (st === "CANCELLED" || st === "REJECTED") return false;
        const d = new Date(m.maintenance_date || m.created_at);
        return d >= startDate && d <= endDate;
      });

      const contracts = (contractRes.data || []).filter((c) => {
        if (c.budget_item_id !== item.id) return false;
        const st = (c.status || "ACTIVE").toUpperCase();
        if (st === "CANCELLED" || st === "TERMINATED") return false;
        const d = new Date(c.start_date || c.created_at);
        return d >= startDate && d <= endDate;
      });

      const spent =
        prs.reduce((acc, p) => acc + (p.total_estimated_cost || 0), 0) +
        assets.reduce(
          (acc, a) => acc + (a.purchase_price || 0) * (a.quantity || 1),
          0,
        ) +
        resources.reduce(
          (acc, r) => acc + (r.purchase_price || 0) * (r.quantity || 1),
          0,
        ) +
        maints.reduce((acc, m) => acc + (m.cost || 0), 0) +
        contracts.reduce((acc, c) => acc + (c.contract_value || 0), 0);

      return {
        name: item.name,
        planned: item.planned_amount || 0,
        spent: spent,
      };
    });
  }

  // 5. Fallback chuẩn nếu chưa nạp danh mục ngân sách hoặc thực chi kỳ chưa ghi nhận
  const quarterBudgetsPlanned: Record<number, number> = {
    1: 150000000,
    2: 150000000,
    3: 183600000,
    4: 200000000,
  };

  const quarterBudgetsSpent: Record<number, number> = {
    1: 95500000,
    2: 114929533,
    3: 0,
    4: 0,
  };

  let totalPlanned = 0;
  let actualSpent = 0;

  const totalBaselinePlanned =
    quarterBudgetsPlanned[1] +
    quarterBudgetsPlanned[2] +
    quarterBudgetsPlanned[3] +
    quarterBudgetsPlanned[4];

  const recordedSpentFromItems = items.reduce(
    (acc, i) => acc + (i.actual_spent || 0),
    0,
  );

  if (dbPlanned > 0) {
    if (start === 1 && end === 4) {
      totalPlanned = dbPlanned;
    } else {
      // Phân bổ ngân sách kế hoạch theo số quý được chọn
      let baselineQuarterPlanned = 0;
      for (let q = start; q <= end; q++) {
        baselineQuarterPlanned += quarterBudgetsPlanned[q] || 152650000;
      }
      // Tỷ lệ chuẩn hóa theo tổng ngân sách cả năm của cây KTT
      totalPlanned = Math.round(
        baselineQuarterPlanned * (dbPlanned / (totalBaselinePlanned || dbPlanned)),
      );
    }
    actualSpent = dbSpent > 0 ? dbSpent : recordedSpentFromItems;
  } else {
    // Dùng mốc chuẩn phân bổ theo quý
    for (let q = start; q <= end; q++) {
      totalPlanned += quarterBudgetsPlanned[q] || 152650000;
      actualSpent += quarterBudgetsSpent[q] || 0;
    }
  }

  // 6. Ưu tiên cấu hình override thủ công nếu có
  if (overridePlan !== null) totalPlanned = overridePlan;
  if (overrideSpent !== null) actualSpent = overrideSpent;

  const overspent = Math.max(0, actualSpent - totalPlanned);

  return {
    totalPlanned,
    actualSpent,
    overspent,
    items:
      itemsList.length > 0
        ? itemsList
        : [
            {
              name: "Chi phí IT vận hành (ước tính)",
              planned: totalPlanned,
              spent: actualSpent,
            },
          ],
    warnings: [],
    sourceBreakdown,
  };
}
