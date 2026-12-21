/**
 * Deterministic VERIFY & Trace helper for BSC/KPI WBS Roll-up (Harness Engineering).
 * Ensures bod_quarterly_tasks data integrity before publishing/rendering dashboards.
 */

export interface WbsTaskInput {
  id?: string;
  wbs_code?: string | null;
  progress?: number | null;
  kpi_id?: string | null;
}

export interface BscVerifyCheck {
  name: string;
  passed: boolean;
  details: string;
}

export interface BscVerifyResult {
  runId: string;
  timestamp: string;
  publishable: boolean;
  status: "verified" | "failed";
  checks: BscVerifyCheck[];
}

const VALID_WBS_PREFIXES = new Set(["1", "2", "3", "4", "5", "6"]);

export function verifyBscQuarterlyTasks(
  tasks: WbsTaskInput[],
  kpiWeights?: number[],
): BscVerifyResult {
  const runId = `bsc-verify-${Date.now()}`;
  const checks: BscVerifyCheck[] = [];

  // 1. Check progress bounds [0, 100]
  const invalidProgress = tasks.filter(
    (t) =>
      typeof t.progress === "number" && (t.progress < 0 || t.progress > 100),
  );
  checks.push({
    name: "progress_bounds",
    passed: invalidProgress.length === 0,
    details:
      invalidProgress.length === 0
        ? "All task progress values are within [0, 100]."
        : `${invalidProgress.length} task(s) have out-of-range progress.`,
  });

  // 2. Check WBS prefix mapping (1.x..6.x -> IT-1..IT-6)
  const orphanWbs = tasks.filter((t) => {
    if (!t.wbs_code) return false;
    const prefix = t.wbs_code.trim().split(".")[0];
    return !VALID_WBS_PREFIXES.has(prefix);
  });
  checks.push({
    name: "wbs_prefix_mapping",
    passed: orphanWbs.length === 0,
    details:
      orphanWbs.length === 0
        ? "All WBS codes map cleanly to IT-1..IT-6."
        : `${orphanWbs.length} task(s) have unmapped WBS prefix.`,
  });

  // 3. Optional: Check KPI weight sum == 1.0 (100%)
  if (kpiWeights && kpiWeights.length > 0) {
    const sum = kpiWeights.reduce((acc, w) => acc + w, 0);
    const passed = Math.abs(sum - 1) < 0.001;
    checks.push({
      name: "kpi_weight_sum",
      passed,
      details: passed
        ? "KPI weights sum to 100%."
        : `KPI weights sum to ${(sum * 100).toFixed(1)}% (expected 100%).`,
    });
  }

  const publishable = checks.every((c) => c.passed);
  return {
    runId,
    timestamp: new Date().toISOString(),
    publishable,
    status: publishable ? "verified" : "failed",
    checks,
  };
}

export type ReportFrequency = "month" | "quarter" | "half_year" | "year";
export type KpiApprovalStatus = "draft" | "pending" | "approved" | "rejected";

export interface KpiThresholdConfig {
  min?: number;
  acceptable?: number;
  target: number;
  max?: number;
  actual?: number;
  weight?: number;
  /** "positive" = KPI Thuận (càng cao càng tốt), "negative" = KPI Ngược (càng thấp càng tốt) */
  direction?: "positive" | "negative";
}

export interface KpiThresholdEvaluation {
  achievementPct: number;
  weightedScore: number;
  band: "below_min" | "min_to_acceptable" | "acceptable_to_target" | "above_target";
}

/**
 * Evaluates KPI achievement against 4 thresholds (Min, Ngưỡng chấp nhận, Chỉ tiêu Target, Max)
 * supporting both KPI Thuận (positive) and KPI Ngược (negative) per BA_Dev_Spec §11.5.
 */
export function evaluateKpiThresholds(
  cfg: KpiThresholdConfig,
): KpiThresholdEvaluation {
  const direction = cfg.direction ?? "positive";
  const actual = cfg.actual ?? 0;
  const target = cfg.target > 0 ? cfg.target : 1;
  const weight = cfg.weight ?? 0;

  let achievementPct = 0;
  let band: KpiThresholdEvaluation["band"] = "below_min";

  if (direction === "positive") {
    const cappedActual =
      cfg.max !== undefined && actual > cfg.max ? cfg.max : actual;
    if (cfg.acceptable !== undefined && actual < cfg.acceptable) {
      achievementPct = 0;
      band =
        cfg.min !== undefined && actual >= cfg.min
          ? "min_to_acceptable"
          : "below_min";
    } else {
      achievementPct = Math.max(0, (cappedActual / target) * 100);
      band = actual >= target ? "above_target" : "acceptable_to_target";
    }
  } else {
    // KPI Ngược: càng thấp càng tốt
    const cappedActual =
      cfg.max !== undefined && actual < cfg.max ? cfg.max : actual;
    if (cfg.acceptable !== undefined && actual > cfg.acceptable) {
      achievementPct = 0;
      band =
        cfg.min !== undefined && actual <= cfg.min
          ? "min_to_acceptable"
          : "below_min";
    } else {
      const denom = cappedActual > 0 ? cappedActual : 1;
      achievementPct = Math.max(0, (target / denom) * 100);
      band = actual <= target ? "above_target" : "acceptable_to_target";
    }
  }

  achievementPct = Number(achievementPct.toFixed(1));
  const weightedScore = Number(((achievementPct / 100) * weight).toFixed(2));

  return {
    achievementPct,
    weightedScore,
    band,
  };
}

const PERSPECTIVE_ORDER: Record<string, number> = {
  "Học hỏi & Phát triển": 1,
  "Quy trình nội bộ": 2,
  "Khách hàng": 3,
  "Tài chính": 4,
};

/**
 * Validates causal links on the BSC Strategic Map per BA_Dev_Spec §11.3 (Nguyên tắc 01-04).
 */
export function validateStrategicMapLinks(
  nodes: Array<{ id: string; perspective: string; supportedBy?: string[] }>,
): BscVerifyCheck[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const sameLevel: string[] = [];
  const topDown: string[] = [];
  const skipTooFar: string[] = [];

  for (const upper of nodes) {
    const upperLevel = PERSPECTIVE_ORDER[upper.perspective];
    if (!upperLevel || !upper.supportedBy?.length) continue;
    for (const lowerId of upper.supportedBy) {
      const lower = nodeMap.get(lowerId);
      const lowerLevel = lower ? PERSPECTIVE_ORDER[lower.perspective] : undefined;
      if (!lowerLevel) continue;
      const diff = upperLevel - lowerLevel;
      if (diff === 0) sameLevel.push(`${lowerId}->${upper.id}`);
      else if (diff < 0) topDown.push(`${lowerId}->${upper.id}`);
      else if (diff > 2) skipTooFar.push(`${lowerId}->${upper.id}`);
    }
  }

  return [
    {
      name: "map_no_same_perspective_link",
      passed: sameLevel.length === 0,
      details:
        sameLevel.length === 0
          ? "Không có đường dẫn ngang cùng phương diện (Nguyên tắc 03)."
          : `Vi phạm Nguyên tắc 03 (nối ngang): ${sameLevel.join(", ")}`,
    },
    {
      name: "map_no_top_down_link",
      passed: topDown.length === 0,
      details:
        topDown.length === 0
          ? "Không có đường dẫn ngược từ trên xuống (Nguyên tắc 04)."
          : `Vi phạm Nguyên tắc 04 (nối ngược): ${topDown.join(", ")}`,
    },
    {
      name: "map_max_two_levels",
      passed: skipTooFar.length === 0,
      details:
        skipTooFar.length === 0
          ? "Mọi đường dẫn chỉ nối lên 1–2 bậc (Nguyên tắc 01)."
          : `Vi phạm Nguyên tắc 01 (vượt quá 2 bậc): ${skipTooFar.join(", ")}`,
    },
  ];
}

/**
 * Validates department BSC perspective weights per BA_Dev_Spec §11.6.
 */
export function validateDepartmentWeights(
  weightsByPerspective: Record<string, number>,
  primaryPerspectives: string[] = [],
): BscVerifyCheck[] {
  const total = Object.values(weightsByPerspective).reduce((a, b) => a + b, 0);
  const checks: BscVerifyCheck[] = [
    {
      name: "dept_weight_sum_100",
      passed: Math.abs(total - 100) < 0.01,
      details:
        Math.abs(total - 100) < 0.01
          ? "Tổng tỷ trọng 4 phương diện phòng ban bằng 100%."
          : `Tổng tỷ trọng phòng ban là ${total}% (yêu cầu 100%).`,
    },
  ];

  if (primaryPerspectives.length === 1) {
    const w = weightsByPerspective[primaryPerspectives[0]] ?? 0;
    checks.push({
      name: "dept_primary_1_min_50",
      passed: w >= 50,
      details:
        w >= 50
          ? `Phương diện chính (${primaryPerspectives[0]}) đạt ${w}% (≥ 50%).`
          : `Phương diện chính (${primaryPerspectives[0]}) chỉ ${w}% (yêu cầu ≥ 50%).`,
    });
  } else if (primaryPerspectives.length === 2) {
    const sum2 =
      (weightsByPerspective[primaryPerspectives[0]] ?? 0) +
      (weightsByPerspective[primaryPerspectives[1]] ?? 0);
    checks.push({
      name: "dept_primary_2_min_70",
      passed: sum2 >= 70,
      details:
        sum2 >= 70
          ? `Tổng 2 phương diện chính đạt ${sum2}% (≥ 70%).`
          : `Tổng 2 phương diện chính chỉ ${sum2}% (yêu cầu ≥ 70%).`,
    });
  }

  return checks;
}

export interface WbsMappingResult<T extends WbsTaskInput> {
  matched: Array<T & { resolvedKpiCode: string }>;
  orphans: T[];
}

/**
 * Auto-maps manually-entered or bulk-imported WBS tasks to KPIs by WBS prefix
 * (e.g. 1.x -> KPI-1 / IT-1) and isolates unmatched orphan tasks for bulk reassignment.
 */
export function mapWbsTasksToKpis<T extends WbsTaskInput>(
  tasks: T[],
  prefixToKpi: Record<string, string> = {
    "1": "IT-1",
    "2": "IT-2",
    "3": "IT-3",
    "4": "IT-4",
    "5": "IT-5",
    "6": "IT-6",
  },
): WbsMappingResult<T> {
  const matched: Array<T & { resolvedKpiCode: string }> = [];
  const orphans: T[] = [];

  for (const task of tasks) {
    if (task.kpi_id) {
      matched.push({ ...task, resolvedKpiCode: task.kpi_id });
      continue;
    }
    const prefix = task.wbs_code?.trim().split(".")[0] ?? "";
    const kpiCode = prefixToKpi[prefix];
    if (kpiCode) {
      matched.push({ ...task, resolvedKpiCode: kpiCode });
    } else {
      orphans.push(task);
    }
  }

  return { matched, orphans };
}
