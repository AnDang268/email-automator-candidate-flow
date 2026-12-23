export type BscPerspective =
  | "Tài chính"
  | "Khách hàng"
  | "Quy trình nội bộ"
  | "Học hỏi & Phát triển";

export interface BscPeriodConfig {
  year: string;
  quarter?: string;
  weights: Record<BscPerspective, number>;
  thresholds: {
    pass: number; // e.g. 75
    warning: number; // e.g. 50
  };
  capMaxPercent?: number; // e.g. 120 or undefined for uncapped
  locked?: boolean;
}

export interface BscMeasureInput {
  perspective: BscPerspective;
  direction: "positive" | "negative";
  min: number;
  acceptable: number;
  target: number;
  max: number;
  actual: number;
}

export const DEFAULT_BSC_PERIOD_CONFIGS: Record<string, BscPeriodConfig> = {
  "2026": {
    year: "2026",
    weights: {
      "Tài chính": 40,
      "Khách hàng": 25,
      "Quy trình nội bộ": 20,
      "Học hỏi & Phát triển": 15,
    },
    thresholds: { pass: 75, warning: 50 },
    capMaxPercent: 120,
    locked: true,
  },
  "2027": {
    year: "2027",
    weights: {
      "Tài chính": 40,
      "Khách hàng": 25,
      "Quy trình nội bộ": 20,
      "Học hỏi & Phát triển": 15,
    },
    thresholds: { pass: 75, warning: 50 },
    capMaxPercent: 120,
    locked: false,
  },
};

export function getBscPeriodConfig(year: string, quarter?: string): BscPeriodConfig {
  return (
    DEFAULT_BSC_PERIOD_CONFIGS[year] ?? {
      year,
      quarter,
      weights: {
        "Tài chính": 40,
        "Khách hàng": 25,
        "Quy trình nội bộ": 20,
        "Học hỏi & Phát triển": 15,
      },
      thresholds: { pass: 75, warning: 50 },
      capMaxPercent: 120,
      locked: false,
    }
  );
}

/**
 * Tính % hoàn thành của 1 KPI theo chiều Xuôi (positive) hoặc Ngược (negative).
 * Pure function — không phụ thuộc state toàn cục.
 */
export function calcKpiProgress(
  m: Pick<BscMeasureInput, "direction" | "target" | "actual">,
  capMaxPercent?: number,
): number {
  if (m.target <= 0) return 0;
  let pct =
    m.direction === "negative"
      ? m.actual > 0
        ? (m.target / m.actual) * 100
        : 0
      : (m.actual / m.target) * 100;
  if (capMaxPercent !== undefined && pct > capMaxPercent) {
    pct = capMaxPercent;
  }
  return Math.max(0, pct);
}

/**
 * Tính tổng hợp điểm BSC toàn công ty theo cấu hình năm/quý.
 */
export function calcBscSummary(
  measures: BscMeasureInput[],
  config: BscPeriodConfig,
) {
  const perspectives: BscPerspective[] = [
    "Tài chính",
    "Khách hàng",
    "Quy trình nội bộ",
    "Học hỏi & Phát triển",
  ];

  const byPerspective = perspectives.map((p) => {
    const items = measures.filter((m) => m.perspective === p);
    const avgProgress = items.length
      ? items.reduce((sum, m) => sum + calcKpiProgress(m, config.capMaxPercent), 0) /
        items.length
      : 0;
    const weight = config.weights[p] ?? 0;
    const weightedScore = (avgProgress * weight) / 100;
    return { perspective: p, count: items.length, avgProgress, weight, weightedScore };
  });

  const totalScore = byPerspective.reduce((s, x) => s + x.weightedScore, 0);
  const progresses = byPerspective.map((x) => x.avgProgress);
  const maxMinGap =
    progresses.length > 0 ? Math.max(...progresses) - Math.min(...progresses) : 0;

  const statusLabel =
    totalScore >= config.thresholds.pass
      ? "Đạt yêu cầu"
      : totalScore >= config.thresholds.warning
        ? "Cảnh báo"
        : "Chưa đạt";

  return {
    year: config.year,
    quarter: config.quarter,
    totalScore,
    maxMinGap,
    statusLabel,
    byPerspective,
    calculatedAt: new Date().toISOString(),
  };
}
