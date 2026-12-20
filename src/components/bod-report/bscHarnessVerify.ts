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
